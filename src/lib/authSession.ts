import { readStorage, removeStorage, STORAGE_KEYS, writeStorage } from './storage'

export interface AuthSession {
  email: string
  nama: string
  at: number
}

function isValidSession(value: unknown): value is AuthSession {
  if (!value || typeof value !== 'object') return false
  const record = value as Record<string, unknown>
  return (
    typeof record.email === 'string' &&
    record.email.trim() !== '' &&
    typeof record.at === 'number' &&
    Number.isFinite(record.at)
  )
}

/** Memuat sesi yang tersimpan. Data rusak / tidak lengkap dianggap belum masuk. */
export function loadSession(): AuthSession | null {
  const stored = readStorage<unknown>(STORAGE_KEYS.session, null)
  if (!isValidSession(stored)) return null
  return {
    email: stored.email,
    nama: typeof stored.nama === 'string' ? stored.nama : '',
    at: stored.at,
  }
}

export function saveSession(email: string, nama: string): AuthSession {
  const session: AuthSession = { email, nama, at: Date.now() }
  writeStorage(STORAGE_KEYS.session, session)
  return session
}

export function clearSession(): void {
  removeStorage(STORAGE_KEYS.session)
}
