// Klien API untuk backend Taste of Nusantara.
//
// Backend mengamankan endpoint menu dengan Bearer token. Token diperoleh dari
// endpoint /api/auth/token memakai kredensial client yang diatur lewat variabel
// lingkungan Vite. Kredensial ini ikut ter-bundle ke browser, jadi backend
// sebaiknya hanya memakainya untuk aplikasi internal/demo.

const DEFAULT_API_BASE = 'https://resto-backend-navy.vercel.app'
const ACCESS_TOKEN_FALLBACK_MS = 15 * 60 * 1000
const TOKEN_STORAGE_KEY = 'resto_api_tokens_v1'
const EXPIRY_SAFETY_MS = 30 * 1000

export const API_BASE = (
  import.meta.env.API_BASE || DEFAULT_API_BASE
).replace(/\/+$/, '')

const CLIENT_ID = import.meta.env.VITE_API_CLIENT_ID ?? ''
const CLIENT_SECRET = import.meta.env.VITE_API_CLIENT_SECRET ?? ''

export interface ApiMenu {
  id: string
  nama: string
  kategori: string
  harga: number
  foto?: string | null
  deskripsi?: string | null
  status?: string | null
  created_at?: string
}

export interface MenuPayload {
  nama: string
  kategori: string
  harga: number
  foto: string
  deskripsi: string
  status: 'on' | 'off'
}

export interface PelangganPayload {
  nama: string
  email: string
  no_hp: string
  tipe_member: string
}

export interface ApiPelanggan {
  id: string
  nama: string
  email: string
  no_hp: string
  tipe_member: string
  created_at?: string
}

export interface ApiReservasi {
  id: string
  nama: string
  tanggal: string
  jam: string
  jumlah_orang: number
  created_at?: string
}

export interface ReservationPayload {
  nama: string
  tanggal: string
  jam: string
  jumlah_orang: number
}

interface ApiEnvelope<T> {
  message?: string
  data: T
}

interface TokenPair {
  accessToken: string
  refreshToken: string
  expiresAt: number
}

export class ApiError extends Error {
  status: number
  code?: string

  constructor(message: string, status = 0, code?: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
  }
}

export function getErrorMessage(error: unknown): string {
  if (error instanceof ApiError || error instanceof Error) return error.message
  return 'Terjadi kesalahan yang tidak dikenal.'
}

/* -------------------------------------------------------------------------- */
/* Token                                                                      */
/* -------------------------------------------------------------------------- */

function readStoredTokens(): TokenPair | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(TOKEN_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<TokenPair>
    if (
      typeof parsed.accessToken !== 'string' ||
      typeof parsed.refreshToken !== 'string' ||
      typeof parsed.expiresAt !== 'number'
    ) {
      return null
    }
    return {
      accessToken: parsed.accessToken,
      refreshToken: parsed.refreshToken,
      expiresAt: parsed.expiresAt,
    }
  } catch {
    return null
  }
}

function storeTokens(tokens: TokenPair | null): void {
  if (typeof window === 'undefined') return
  try {
    if (tokens) {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, JSON.stringify(tokens))
    } else {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY)
    }
  } catch {
    /* localStorage diblokir: token tetap dipakai dari memori */
  }
}

let currentTokens: TokenPair | null = readStoredTokens()
let pendingTokens: Promise<TokenPair> | null = null

async function safeFetch(
  input: RequestInfo | URL,
  init?: RequestInit,
): Promise<Response> {
  try {
    return await fetch(input, init)
  } catch {
    throw new ApiError(
      `Tidak dapat terhubung ke ${API_BASE}. Periksa koneksi internet atau status server.`,
      0,
      'NETWORK_ERROR',
    )
  }
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json()
  } catch {
    return null
  }
}

function pickString(source: unknown, key: string): string | undefined {
  if (!source || typeof source !== 'object') return undefined
  const value = (source as Record<string, unknown>)[key]
  return typeof value === 'string' && value ? value : undefined
}

function pickMessage(source: unknown, fallback: string): string {
  return pickString(source, 'message') ?? pickString(source, 'error') ?? fallback
}

function authErrorMessage(
  status: number,
  code: string | undefined,
  fallback: string,
): string {
  if (code === 'AUTH_CONFIG_MISSING') {
    return 'Server backend belum mengatur kredensial API (API_CLIENT_ID / API_CLIENT_SECRET). Hubungi pengelola server.'
  }
  if (code === 'INVALID_CREDENTIALS') {
    return 'Kredensial API ditolak server. Periksa VITE_API_CLIENT_ID dan VITE_API_CLIENT_SECRET.'
  }
  if (code === 'TOKEN_EXPIRED') {
    return 'Sesi API kedaluwarsa. Silakan muat ulang halaman.'
  }
  return status >= 500
    ? `Server autentikasi sedang bermasalah (HTTP ${status}).`
    : fallback
}

async function requestNewTokens(): Promise<TokenPair> {
  if (!CLIENT_ID || !CLIENT_SECRET) {
    throw new ApiError(
      'Kredensial API frontend belum diatur. Isi VITE_API_CLIENT_ID dan VITE_API_CLIENT_SECRET, lalu jalankan ulang aplikasi.',
      0,
      'FRONTEND_AUTH_CONFIG_MISSING',
    )
  }

  const response = await safeFetch(`${API_BASE}/api/auth/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ clientId: CLIENT_ID, clientSecret: CLIENT_SECRET }),
  })
  const body = await readJson(response)
  const code = pickString(body, 'code')

  if (!response.ok) {
    throw new ApiError(
      authErrorMessage(
        response.status,
        code,
        pickMessage(body, 'Gagal meminta token akses.'),
      ),
      response.status,
      code,
    )
  }

  const record = (body ?? {}) as Record<string, unknown>
  if (
    typeof record.accessToken !== 'string' ||
    typeof record.refreshToken !== 'string'
  ) {
    throw new ApiError(
      'Respons token dari server tidak valid.',
      response.status,
      'INVALID_TOKEN_RESPONSE',
    )
  }

  const expiresIn =
    typeof record.expiresIn === 'number' && record.expiresIn > 0
      ? record.expiresIn
      : ACCESS_TOKEN_FALLBACK_MS / 1000

  return {
    accessToken: record.accessToken,
    refreshToken: record.refreshToken,
    expiresAt: Date.now() + expiresIn * 1000,
  }
}

async function refreshOrIssueTokens(): Promise<TokenPair> {
  const refreshToken = currentTokens?.refreshToken
  if (refreshToken) {
    const response = await safeFetch(`${API_BASE}/api/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    })

    if (response.ok) {
      const body = (await readJson(response)) as Record<string, unknown> | null
      if (body && typeof body.accessToken === 'string') {
        const expiresIn =
          typeof body.expiresIn === 'number' && body.expiresIn > 0
            ? body.expiresIn
            : ACCESS_TOKEN_FALLBACK_MS / 1000
        return {
          accessToken: body.accessToken,
          refreshToken,
          expiresAt: Date.now() + expiresIn * 1000,
        }
      }
    }
  }

  return requestNewTokens()
}

function hasFreshAccessToken(tokens: TokenPair | null): tokens is TokenPair {
  return Boolean(
    tokens && tokens.expiresAt - EXPIRY_SAFETY_MS > Date.now(),
  )
}

async function ensureTokens(): Promise<TokenPair> {
  if (hasFreshAccessToken(currentTokens)) return currentTokens

  if (!pendingTokens) {
    pendingTokens = refreshOrIssueTokens()
      .then((tokens) => {
        currentTokens = tokens
        storeTokens(tokens)
        return tokens
      })
      .finally(() => {
        pendingTokens = null
      })
  }

  return pendingTokens
}

/* -------------------------------------------------------------------------- */
/* Request                                                                    */
/* -------------------------------------------------------------------------- */

async function authorizedRequest<T>(
  path: string,
  init: RequestInit = {},
  canRetry = true,
): Promise<T> {
  const tokens = await ensureTokens()
  const headers = new Headers(init.headers)
  headers.set('Authorization', `Bearer ${tokens.accessToken}`)
  headers.set('X-Refresh-Token', tokens.refreshToken)
  if (init.body !== undefined && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  const response = await safeFetch(`${API_BASE}${path}`, { ...init, headers })

  // Middleware backend memperbarui access token otomatis saat access token
  // kedaluwarsa dan refresh token masih valid.
  const renewedAccessToken = response.headers.get('X-Access-Token')
  if (renewedAccessToken) {
    const renewed: TokenPair = {
      ...tokens,
      accessToken: renewedAccessToken,
      expiresAt: Date.now() + ACCESS_TOKEN_FALLBACK_MS,
    }
    currentTokens = renewed
    storeTokens(renewed)
  }

  const body = await readJson(response)

  if (response.status === 401 && canRetry) {
    // Paksa pengambilan token baru, lalu ulangi sekali.
    currentTokens = currentTokens ? { ...currentTokens, expiresAt: 0 } : null
    return authorizedRequest<T>(path, init, false)
  }

  if (!response.ok) {
    throw new ApiError(
      pickMessage(body, `Permintaan ke ${path} gagal (HTTP ${response.status}).`),
      response.status,
      pickString(body, 'code'),
    )
  }

  return body as T
}

async function publicRequest<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const headers = new Headers(init.headers)
  if (init.body !== undefined && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  const response = await safeFetch(`${API_BASE}${path}`, { ...init, headers })
  const body = await readJson(response)

  if (!response.ok) {
    throw new ApiError(
      pickMessage(body, `Permintaan ke ${path} gagal (HTTP ${response.status}).`),
      response.status,
      pickString(body, 'code'),
    )
  }

  return body as T
}

/* -------------------------------------------------------------------------- */
/* Menu                                                                       */
/* -------------------------------------------------------------------------- */

export async function fetchMenus(): Promise<ApiMenu[]> {
  const response = await authorizedRequest<ApiEnvelope<ApiMenu[]>>('/menu')
  return Array.isArray(response.data) ? response.data : []
}

export async function createMenu(payload: MenuPayload): Promise<ApiMenu> {
  const response = await authorizedRequest<ApiEnvelope<ApiMenu>>('/menu', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
  return response.data
}

export async function updateMenu(
  id: string,
  payload: MenuPayload,
): Promise<ApiMenu> {
  const response = await authorizedRequest<ApiEnvelope<ApiMenu>>(
    `/menu/${encodeURIComponent(id)}`,
    { method: 'PUT', body: JSON.stringify(payload) },
  )
  return response.data
}

export async function deleteMenu(id: string): Promise<ApiMenu> {
  const response = await authorizedRequest<ApiEnvelope<ApiMenu>>(
    `/menu/${encodeURIComponent(id)}`,
    { method: 'DELETE' },
  )
  return response.data
}

/* -------------------------------------------------------------------------- */
/* Pelanggan                                                                  */
/* -------------------------------------------------------------------------- */

export async function fetchPelanggan(): Promise<ApiPelanggan[]> {
  const response =
    await authorizedRequest<ApiEnvelope<ApiPelanggan[]>>('/api/pelanggan')
  return Array.isArray(response.data) ? response.data : []
}

export async function createPelanggan(
  payload: PelangganPayload,
): Promise<ApiPelanggan> {
  const response = await authorizedRequest<ApiEnvelope<ApiPelanggan>>(
    '/api/pelanggan',
    { method: 'POST', body: JSON.stringify(payload) },
  )
  return response.data
}

export async function updatePelanggan(
  id: string,
  payload: PelangganPayload,
): Promise<ApiPelanggan> {
  const response = await authorizedRequest<ApiEnvelope<ApiPelanggan>>(
    `/api/pelanggan/${encodeURIComponent(id)}`,
    { method: 'PUT', body: JSON.stringify(payload) },
  )
  return response.data
}

export async function deletePelanggan(id: string): Promise<ApiPelanggan> {
  const response = await authorizedRequest<ApiEnvelope<ApiPelanggan>>(
    `/api/pelanggan/${encodeURIComponent(id)}`,
    { method: 'DELETE' },
  )
  return response.data
}

/* -------------------------------------------------------------------------- */
/* Reservasi                                                                  */
/* -------------------------------------------------------------------------- */

export async function createReservation(
  payload: ReservationPayload,
): Promise<void> {
  try {
    await publicRequest<ApiEnvelope<unknown>>('/api/reservations', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      throw new ApiError(
        'Endpoint reservasi belum tersedia di server.',
        error.status,
        'RESERVATION_ENDPOINT_MISSING',
      )
    }
    throw error
  }
}

/** Daftar reservasi untuk admin — endpoint ini butuh Bearer token. */
export async function fetchReservations(): Promise<ApiReservasi[]> {
  const response =
    await authorizedRequest<ApiEnvelope<ApiReservasi[]>>('/api/reservations')
  return Array.isArray(response.data) ? response.data : []
}
