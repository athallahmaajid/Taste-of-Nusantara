import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Pagination } from '../components/admin/Pagination'
import { Dialog } from '../components/Dialog'
import {
  ChevronLeftIcon,
  CloseIcon,
  EyeIcon,
  InboxIcon,
  InfoIcon,
  RotateIcon,
  SearchIcon,
} from '../components/Icons'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import {
  API_BASE,
  fetchReservations,
  getErrorMessage,
  type ApiReservasi,
} from '../lib/api'
import type {
  Reservasi,
  ReservasiSort,
  ReservasiStatus,
  ReservasiStatusFilter,
} from '../types'

const PAGE_SIZE = 8

const TD = 'border-b border-line px-4 py-3 text-left align-middle'
const TD_RIGHT = 'border-b border-line px-4 py-3 text-right align-middle'
const TR =
  'transition-colors odd:bg-white even:bg-[#fdfaf3] hover:bg-[#f7efe0] motion-reduce:transition-none'
const ICON_BTN =
  'grid size-11 cursor-pointer place-items-center rounded-lg border border-line bg-white text-muted transition-colors hover:border-rust hover:bg-rust-tint hover:text-rust focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rust motion-reduce:transition-none'
const STATUS_CHIP =
  'inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap'
const STATUS_CHIP_CLASS: Record<ReservasiStatus, string> = {
  'hari-ini': 'bg-[#d9ecd2] text-[#1c5420]',
  mendatang: 'bg-sky-chip text-navy',
  selesai: 'bg-sand text-muted',
}
const STATUS_LABEL: Record<ReservasiStatus, string> = {
  'hari-ini': 'Hari ini',
  mendatang: 'Mendatang',
  selesai: 'Selesai',
}

const DATE_FORMATTER = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})
const DATE_LENGKAP_FORMATTER = new Intl.DateTimeFormat('id-ID', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})
const DATETIME_FORMATTER = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

/** Jam dari Postgres berbentuk "HH:MM:SS" — tampilkan "HH:MM". */
function jamSingkat(jam: string): string {
  return jam ? jam.slice(0, 5) : '-'
}

function tanggalLocal(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function formatTanggal(tanggal: string): string {
  const [year, month, day] = tanggal.split('-').map(Number)
  if (!year || !month || !day) return tanggal || '-'
  return DATE_FORMATTER.format(new Date(year, month - 1, day))
}

function formatTanggalLengkap(tanggal: string): string {
  const [year, month, day] = tanggal.split('-').map(Number)
  if (!year || !month || !day) return tanggal || '-'
  return DATE_LENGKAP_FORMATTER.format(new Date(year, month - 1, day))
}

function formatDibuat(iso: string): string {
  if (!iso) return '-'
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? '-' : DATETIME_FORMATTER.format(date)
}

/** Status waktu reservasi dibandingkan saat ini (waktu lokal peramban). */
function statusReservasi(reservasi: Reservasi, now: Date): ReservasiStatus {
  const today = tanggalLocal(now)
  if (reservasi.tanggal < today) return 'selesai'
  if (reservasi.tanggal > today) return 'mendatang'
  const waktuReservasi = new Date(
    `${reservasi.tanggal}T${jamSingkat(reservasi.jam)}:00`,
  )
  return waktuReservasi.getTime() <= now.getTime() ? 'selesai' : 'hari-ini'
}

function toReservasi(item: ApiReservasi): Reservasi {
  return {
    id: String(item.id),
    nama: typeof item.nama === 'string' ? item.nama : '',
    tanggal: typeof item.tanggal === 'string' ? item.tanggal : '',
    jam: typeof item.jam === 'string' ? item.jam : '',
    jumlah_orang: Number(item.jumlah_orang) || 0,
    created_at: typeof item.created_at === 'string' ? item.created_at : '',
  }
}

function kunciWaktu(reservasi: Reservasi): string {
  return `${reservasi.tanggal}T${jamSingkat(reservasi.jam)}`
}

function computeVisible(
  reservasis: Reservasi[],
  query: string,
  tanggal: string,
  statusFilter: ReservasiStatusFilter,
  sort: ReservasiSort,
  now: Date,
): Reservasi[] {
  const q = query.trim().toLowerCase()
  const list = reservasis.filter((reservasi) => {
    const cocokQuery = !q || reservasi.nama.toLowerCase().includes(q)
    const cocokTanggal = !tanggal || reservasi.tanggal === tanggal
    const cocokStatus =
      statusFilter === 'semua' ||
      statusReservasi(reservasi, now) === statusFilter
    return cocokQuery && cocokTanggal && cocokStatus
  })

  list.sort((a, b) => {
    if (sort === 'terbaru') return b.created_at.localeCompare(a.created_at)
    if (sort === 'nama') return a.nama.localeCompare(b.nama, 'id')
    if (sort === 'terbanyak') {
      const diff = b.jumlah_orang - a.jumlah_orang
      return diff !== 0 ? diff : kunciWaktu(a).localeCompare(kunciWaktu(b))
    }
    return kunciWaktu(a).localeCompare(kunciWaktu(b))
  })

  return list
}

function DetailRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-line py-3 last:border-b-0">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="m-0 text-right text-[15px] font-semibold text-brown">
        {children}
      </dd>
    </div>
  )
}

function ReservasiDetailDialog({
  reservasi,
  now,
  onClose,
}: {
  reservasi: Reservasi | null
  now: Date
  onClose: () => void
}) {
  if (!reservasi) return null
  const status = statusReservasi(reservasi, now)

  return (
    <Dialog
      open
      onClose={onClose}
      labelledBy="dlg-reservasi-title"
      panelClassName="w-[min(480px,calc(100vw-32px))] p-0"
    >
      <div className="flex items-start justify-between gap-3 border-b border-line bg-[#fffdf8] px-[22px] pb-3.5 pt-5 max-[560px]:px-4">
        <h2
          className="m-0 font-display text-[26px] leading-tight"
          id="dlg-reservasi-title"
        >
          Detail Reservasi
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup dialog"
          className="-mr-1.5 -mt-1.5 grid size-11 flex-none cursor-pointer place-items-center rounded-lg border border-transparent bg-transparent text-muted transition-colors hover:bg-[#f3e8d4] hover:text-brown focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rust motion-reduce:transition-none"
        >
          <CloseIcon />
        </button>
      </div>

      <div className="px-[22px] pb-2 pt-3 max-[560px]:px-4">
        <dl className="m-0">
          <DetailRow label="Nama tamu">{reservasi.nama}</DetailRow>
          <DetailRow label="Tanggal kedatangan">
            {formatTanggalLengkap(reservasi.tanggal)}
          </DetailRow>
          <DetailRow label="Jam kedatangan">{jamSingkat(reservasi.jam)} WIB</DetailRow>
          <DetailRow label="Jumlah orang">
            {reservasi.jumlah_orang} orang
          </DetailRow>
          <DetailRow label="Status">
            <span className={STATUS_CHIP + ' ' + STATUS_CHIP_CLASS[status]}>
              {STATUS_LABEL[status]}
            </span>
          </DetailRow>
          <DetailRow label="Reservasi dibuat">
            {formatDibuat(reservasi.created_at)}
          </DetailRow>
        </dl>
      </div>

      <div className="flex flex-wrap justify-end gap-2.5 px-[22px] pb-[22px] pt-4 max-[560px]:px-4">
        <button
          type="button"
          onClick={onClose}
          className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full border border-line bg-white px-[18px] py-2.5 text-[14.5px] font-semibold text-brown transition-colors hover:border-rust hover:bg-rust-tint hover:text-rust focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rust motion-reduce:transition-none max-[560px]:flex-1"
        >
          Tutup
        </button>
      </div>
    </Dialog>
  )
}

export function KelolaReservasiPage() {
  const [reservasis, setReservasis] = useState<Reservasi[]>([])
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [tanggal, setTanggal] = useState('')
  const [statusFilter, setStatusFilter] =
    useState<ReservasiStatusFilter>('semua')
  const [sort, setSort] = useState<ReservasiSort>('terdekat')
  const [page, setPage] = useState(1)
  const [detail, setDetail] = useState<Reservasi | null>(null)
  const { showToast } = useToast()
  const { session, logout } = useAuth()
  const navigate = useNavigate()

  const now = useMemo(() => new Date(), [reservasis, status])

  const load = useCallback(async () => {
    setStatus('loading')
    setError(null)
    try {
      const data = await fetchReservations()
      setReservasis(data.map(toReservasi))
      setStatus('ready')
    } catch (caught) {
      setError(getErrorMessage(caught))
      setStatus('error')
      throw caught
    }
  }, [])

  useEffect(() => {
    void load().catch(() => {
      /* error sudah disimpan di state dan ditampilkan di banner */
    })
  }, [load])

  const visible = useMemo(
    () => computeVisible(reservasis, query, tanggal, statusFilter, sort, now),
    [reservasis, query, tanggal, statusFilter, sort, now],
  )

  const totalPages = Math.max(1, Math.ceil(visible.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const pageItems = visible.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  )

  useEffect(() => {
    if (page > totalPages) setPage(totalPages)
  }, [page, totalPages])

  const stats = useMemo(() => {
    let hariIni = 0
    let mendatang = 0
    let totalTamu = 0
    for (const reservasi of reservasis) {
      const s = statusReservasi(reservasi, now)
      if (s === 'hari-ini') hariIni++
      if (s === 'mendatang') mendatang++
      totalTamu += reservasi.jumlah_orang
    }
    return { total: reservasis.length, hariIni, mendatang, totalTamu }
  }, [reservasis, now])

  const isFiltered =
    query.trim() !== '' || tanggal !== '' || statusFilter !== 'semua'
  const isLoading = status === 'loading'

  function resetFilters() {
    setQuery('')
    setTanggal('')
    setStatusFilter('semua')
    setPage(1)
  }

  async function handleRefresh() {
    try {
      await load()
      showToast('Data reservasi dimuat ulang dari server.')
    } catch (caught) {
      showToast(`Gagal memuat reservasi: ${getErrorMessage(caught)}`, {
        tone: 'err',
      })
    }
  }

  const statusChips: { value: ReservasiStatusFilter; label: string }[] = [
    { value: 'semua', label: 'Semua' },
    { value: 'hari-ini', label: 'Hari ini' },
    { value: 'mendatang', label: 'Mendatang' },
    { value: 'selesai', label: 'Selesai' },
  ]

  return (
    <div className="flex min-h-dvh flex-col bg-cream font-body text-brown">
      <header className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2 px-4 py-3.5 sm:px-6 lg:px-10">
        <Link
          to="/"
          className="font-display text-[clamp(22px,3vw,28px)] text-navy no-underline"
        >
          Taste of Nusantara
        </Link>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          {session && (
            <span className="hidden text-sm text-muted sm:inline">
              {session.nama || session.email}
            </span>
          )}
          <button
            type="button"
            onClick={() => {
              logout()
              navigate('/auth', {
                replace: true,
                state: { from: '/kelola-reservasi' },
              })
            }}
            className="inline-flex min-h-11 cursor-pointer items-center rounded-full border border-line bg-white px-4 py-2 text-sm font-semibold text-brown transition-colors hover:border-rust hover:bg-rust-tint hover:text-rust focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rust motion-reduce:transition-none"
          >
            Keluar
          </button>
          <Link
            to="/kelola-menu"
            className="inline-flex min-h-11 items-center gap-1.5 px-1.5 text-sm text-muted no-underline transition-colors hover:text-rust focus-visible:rounded focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-rust motion-reduce:transition-none"
          >
            Kelola Menu
          </Link>
          <Link
            to="/kelola-pelanggan"
            className="inline-flex min-h-11 items-center gap-1.5 px-1.5 text-sm text-muted no-underline transition-colors hover:text-rust focus-visible:rounded focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-rust motion-reduce:transition-none"
          >
            Kelola Pelanggan
          </Link>
          <Link
            to="/katalog"
            className="inline-flex min-h-11 items-center gap-1.5 px-1.5 text-sm text-muted no-underline transition-colors hover:text-rust focus-visible:rounded focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-rust motion-reduce:transition-none"
          >
            <ChevronLeftIcon className="size-4 flex-none" />
            Lihat Our Menu
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1180px] flex-1 px-4 pb-14 pt-2.5 sm:px-6 lg:px-10">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-4 max-[640px]:flex-col max-[640px]:items-stretch">
          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-[.16em] text-navy">
              Panel Kelola Reservasi
            </p>
            <h1 className="m-0 font-display text-[clamp(30px,4.5vw,42px)] leading-none text-brown">
              Kelola Reservasi
            </h1>
            <p className="mt-2 max-w-[56ch] text-[15px] leading-relaxed text-muted">
              Lihat reservasi meja yang masuk dari formulir di halaman depan.
              Halaman ini hanya tampil bila Anda sudah masuk.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 max-[640px]:w-full">
            <button
              type="button"
              id="btn-muat-ulang-reservasi"
              onClick={() => void handleRefresh()}
              disabled={isLoading}
              className="inline-flex min-h-[46px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-full border border-line bg-white px-[18px] py-[11px] text-[14.5px] font-semibold text-brown transition-colors hover:border-rust hover:bg-rust-tint hover:text-rust focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rust active:translate-y-px disabled:cursor-progress disabled:opacity-60 motion-reduce:transition-none max-[640px]:justify-center"
            >
              <RotateIcon className="size-[17px] flex-none" />
              {isLoading ? 'Memuat…' : 'Muat ulang'}
            </button>
          </div>
        </div>

        <p className="mb-6 flex items-start gap-2.5 rounded-lg border border-info-border bg-info-tint px-[15px] py-[13px] text-sm leading-relaxed text-navy">
          <InfoIcon className="mt-0.5 size-[18px] flex-none" />
          <span>
            <strong>Khusus admin.</strong> Daftar ini dimuat dari endpoint{' '}
            <code className="rounded bg-navy/10 px-[5px] py-px font-mono text-[12.5px] break-all">
              {API_BASE}/api/reservations
            </code>{' '}
            yang hanya bisa diakses dengan token admin. Reservasi baru masuk
            lewat formulir reservasi di halaman depan.
          </span>
        </p>

        {error && (
          <div
            role="alert"
            className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#e4b4ae] bg-danger-tint px-[15px] py-[13px] text-sm leading-relaxed text-[#8a1c12]"
          >
            <p className="m-0">
              <strong>Gagal memuat reservasi dari server.</strong> {error}
            </p>
            <button
              type="button"
              onClick={() => void handleRefresh()}
              className="min-h-10 cursor-pointer rounded-full border border-[#c98f87] bg-white px-4 py-2 text-sm font-semibold text-[#8a1c12] transition-colors hover:bg-[#f7e3df]"
            >
              Coba lagi
            </button>
          </div>
        )}

        <ul className="mb-6 grid list-none grid-cols-[repeat(auto-fit,minmax(160px,1fr))] gap-3 p-0">
          <li className="rounded-[10px] border border-line bg-white px-[18px] py-4">
            <span className="block text-[11px] font-bold uppercase tracking-[.08em] text-muted">
              Total reservasi
            </span>
            <span className="mt-1.5 block font-display text-[32px] leading-[1.1] tabular-nums text-brown">
              {stats.total}
            </span>
            <span className="mt-2 flex items-center text-[12.5px] text-muted">
              Terdaftar di daftar
            </span>
          </li>
          <li className="rounded-[10px] border border-line bg-white px-[18px] py-4">
            <span className="block text-[11px] font-bold uppercase tracking-[.08em] text-muted">
              Hari ini
            </span>
            <span className="mt-1.5 block font-display text-[32px] leading-[1.1] tabular-nums text-brown">
              {stats.hariIni}
            </span>
            <span className="mt-2 flex items-center text-[12.5px] text-[#1c5420]">
              <span
                className="mr-[7px] size-2 flex-none rounded-full bg-ok shadow-[0_0_0_3px_rgba(47,125,58,0.16)]"
                aria-hidden="true"
              />
              Belum lewat jam kedatangan
            </span>
          </li>
          <li className="rounded-[10px] border border-line bg-white px-[18px] py-4">
            <span className="block text-[11px] font-bold uppercase tracking-[.08em] text-muted">
              Mendatang
            </span>
            <span className="mt-1.5 block font-display text-[32px] leading-[1.1] tabular-nums text-brown">
              {stats.mendatang}
            </span>
            <span className="mt-2 flex items-center text-[12.5px] text-muted">
              Reservasi setelah hari ini
            </span>
          </li>
          <li className="rounded-[10px] border border-line bg-white px-[18px] py-4">
            <span className="block text-[11px] font-bold uppercase tracking-[.08em] text-muted">
              Total tamu
            </span>
            <span className="mt-1.5 block font-display text-[32px] leading-[1.1] tabular-nums text-brown">
              {stats.totalTamu}
            </span>
            <span className="mt-2 flex items-center text-[12.5px] text-muted">
              Jumlah orang dari semua reservasi
            </span>
          </li>
        </ul>

        <div className="mb-4 flex flex-wrap items-end gap-x-[18px] gap-y-4 rounded-[10px] border border-line bg-white p-4 max-[640px]:flex-col max-[640px]:items-stretch">
          <div className="flex min-w-0 flex-[1_1_200px] flex-col gap-1.5 max-[640px]:w-full">
            <label
              htmlFor="cari-reservasi"
              className="text-xs font-bold uppercase tracking-[.05em] text-ink"
            >
              Cari tamu
            </label>
            <span className="relative block">
              <SearchIcon className="pointer-events-none absolute left-3 top-1/2 size-[17px] -translate-y-1/2 text-muted" />
              <input
                type="search"
                id="cari-reservasi"
                name="cari-reservasi"
                placeholder="Contoh: budi..."
                autoComplete="off"
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value)
                  setPage(1)
                }}
                className="min-h-11 w-full rounded-lg border border-line bg-[#fffdf8] py-2.5 pl-[37px] pr-3 text-[15px] text-brown transition-colors placeholder:text-[#7a6a57] hover:border-[#d3bf9c] focus:border-rust focus:outline-none focus:ring-3 focus:ring-rust/20"
              />
            </span>
          </div>

          <div className="flex flex-col gap-1.5">
            <span
              className="text-xs font-bold uppercase tracking-[.05em] text-ink"
              id="filter-status-label"
            >
              Status
            </span>
            <div
              className="flex flex-wrap gap-2"
              role="group"
              aria-labelledby="filter-status-label"
              id="filter-status-chips"
            >
              {statusChips.map((item) => {
                const active = statusFilter === item.value
                return (
                  <button
                    key={item.value}
                    type="button"
                    data-status={item.value}
                    aria-pressed={active}
                    onClick={() => {
                      setStatusFilter(item.value)
                      setPage(1)
                    }}
                    className={
                      'min-h-11 cursor-pointer rounded-full border px-4 py-[9px] text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rust motion-reduce:transition-none ' +
                      (active
                        ? 'border-rust bg-rust text-white'
                        : 'border-line bg-white text-muted hover:border-rust hover:text-rust')
                    }
                  >
                    {item.label}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="filter-tanggal"
              className="text-xs font-bold uppercase tracking-[.05em] text-ink"
            >
              Tanggal tertentu
            </label>
            <input
              type="date"
              id="filter-tanggal"
              name="filter-tanggal"
              value={tanggal}
              onChange={(event) => {
                setTanggal(event.target.value)
                setPage(1)
              }}
              className="min-h-11 rounded-lg border border-line bg-[#fffdf8] px-3 py-2.5 text-[15px] text-brown transition-colors hover:border-[#d3bf9c] focus:border-rust focus:outline-none focus:ring-3 focus:ring-rust/20"
            />
          </div>

          <div className="flex flex-col gap-1.5 max-[640px]:w-full">
            <label
              htmlFor="urut-reservasi"
              className="text-xs font-bold uppercase tracking-[.05em] text-ink"
            >
              Urutkan
            </label>
            <select
              id="urut-reservasi"
              name="urut-reservasi"
              value={sort}
              onChange={(event) => {
                setSort(event.target.value as ReservasiSort)
                setPage(1)
              }}
              className="min-h-11 w-full rounded-lg border border-line bg-[#fffdf8] px-3 py-2.5 text-[15px] text-brown transition-colors hover:border-[#d3bf9c] focus:border-rust focus:outline-none focus:ring-3 focus:ring-rust/20"
            >
              <option value="terdekat">Tanggal terdekat</option>
              <option value="terbaru">Baru dibuat</option>
              <option value="nama">Nama tamu A - Z</option>
              <option value="terbanyak">Jumlah orang terbanyak</option>
            </select>
          </div>
        </div>

        <div className="overflow-hidden rounded-[10px] border border-line bg-white">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-[14.5px]">
              <caption className="sr-only">
                Daftar reservasi meja Taste of Nusantara beserta tanggal,
                jam, jumlah orang, dan status kedatangan
              </caption>
              <thead>
                <tr>
                  <th
                    scope="col"
                    className="whitespace-nowrap bg-navy px-4 py-[13px] text-left text-[11px] font-bold uppercase tracking-[.08em] text-[#e6edf6]"
                  >
                    Tamu
                  </th>
                  <th
                    scope="col"
                    className="max-[700px]:hidden whitespace-nowrap bg-navy px-4 py-[13px] text-left text-[11px] font-bold uppercase tracking-[.08em] text-[#e6edf6]"
                  >
                    Tanggal
                  </th>
                  <th
                    scope="col"
                    className="max-[560px]:hidden whitespace-nowrap bg-navy px-4 py-[13px] text-left text-[11px] font-bold uppercase tracking-[.08em] text-[#e6edf6]"
                  >
                    Jam
                  </th>
                  <th
                    scope="col"
                    className="whitespace-nowrap bg-navy px-4 py-[13px] text-right text-[11px] font-bold uppercase tracking-[.08em] text-[#e6edf6]"
                  >
                    Jumlah
                  </th>
                  <th
                    scope="col"
                    className="max-[560px]:hidden whitespace-nowrap bg-navy px-4 py-[13px] text-left text-[11px] font-bold uppercase tracking-[.08em] text-[#e6edf6]"
                  >
                    Status
                  </th>
                  <th
                    scope="col"
                    className="whitespace-nowrap bg-navy px-4 py-[13px] text-right text-[11px] font-bold uppercase tracking-[.08em] text-[#e6edf6]"
                  >
                    Aksi
                  </th>
                </tr>
              </thead>
              <tbody id="reservasi-body">
                {isLoading && reservasis.length === 0 ? (
                  <tr className="hover:bg-transparent">
                    <td colSpan={6} className="px-5 py-9 text-center">
                      <div
                        className="grid justify-items-center gap-2 text-center"
                        aria-live="polite"
                      >
                        <span className="size-8 animate-spin rounded-full border-2 border-line border-t-rust motion-reduce:animate-none" />
                        <p className="mt-1 text-sm font-semibold text-brown">
                          Memuat reservasi dari server…
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : pageItems.length === 0 ? (
                  <tr className="hover:bg-transparent">
                    <td colSpan={6} className="px-5 py-9 text-center">
                      <div className="grid justify-items-center gap-2 text-center">
                        <InboxIcon className="size-[34px] text-[#c4b298]" />
                        {isFiltered ? (
                          <>
                            <p className="mt-1 text-base font-semibold text-brown">
                              Tidak ada reservasi yang cocok
                            </p>
                            <p className="m-0 text-sm leading-relaxed text-muted">
                              Coba ubah kata kunci, tanggal, atau filter
                              status yang sedang aktif.
                            </p>
                            <button
                              type="button"
                              onClick={resetFilters}
                              className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full border border-line bg-white px-[18px] py-2.5 text-[14.5px] font-semibold text-brown transition-colors hover:border-rust hover:bg-rust-tint hover:text-rust focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rust motion-reduce:transition-none"
                            >
                              Atur ulang filter
                            </button>
                          </>
                        ) : (
                          <>
                            <p className="mt-1 text-base font-semibold text-brown">
                              Belum ada reservasi
                            </p>
                            <p className="m-0 text-sm leading-relaxed text-muted">
                              Belum ada tamu yang memesan meja lewat formulir
                              reservasi.
                            </p>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ) : (
                  pageItems.map((reservasi) => {
                    const status = statusReservasi(reservasi, now)
                    return (
                      <tr key={reservasi.id} data-id={reservasi.id} className={TR}>
                        <th scope="row" className={TD + ' font-normal'}>
                          <span className="block text-[15px] font-semibold text-brown">
                            {reservasi.nama}
                          </span>
                          <span className="mt-0.5 block text-[12.5px] leading-normal text-muted">
                            Dibuat {formatDibuat(reservasi.created_at)}
                          </span>
                          <span className="mt-[7px] hidden flex-wrap gap-x-2 gap-y-1.5 max-[700px]:flex">
                            <span className="text-[12.5px] text-muted">
                              {formatTanggal(reservasi.tanggal)} ·{' '}
                              {jamSingkat(reservasi.jam)} WIB
                            </span>
                            <span className="hidden max-[560px]:inline-flex">
                              <span
                                className={
                                  STATUS_CHIP + ' ' + STATUS_CHIP_CLASS[status]
                                }
                              >
                                {STATUS_LABEL[status]}
                              </span>
                            </span>
                          </span>
                        </th>
                        <td className={'max-[700px]:hidden ' + TD}>
                          <span className="whitespace-nowrap">
                            {formatTanggal(reservasi.tanggal)}
                          </span>
                        </td>
                        <td className={'max-[560px]:hidden ' + TD}>
                          <span className="whitespace-nowrap tabular-nums">
                            {jamSingkat(reservasi.jam)}
                          </span>
                        </td>
                        <td className={TD_RIGHT}>
                          <span className="whitespace-nowrap font-semibold tabular-nums text-brown">
                            {reservasi.jumlah_orang} orang
                          </span>
                        </td>
                        <td className={'max-[560px]:hidden ' + TD}>
                          <span
                            className={
                              STATUS_CHIP + ' ' + STATUS_CHIP_CLASS[status]
                            }
                          >
                            {STATUS_LABEL[status]}
                          </span>
                        </td>
                        <td className={TD_RIGHT}>
                          <button
                            type="button"
                            className={ICON_BTN}
                            data-action="detail"
                            data-id={reservasi.id}
                            aria-label={'Detail reservasi ' + reservasi.nama}
                            title="Detail"
                            onClick={() => setDetail(reservasi)}
                          >
                            <EyeIcon />
                          </button>
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-[#fdfaf3] px-4 py-[14px] max-[560px]:justify-center">
            <p
              className="m-0 text-[13px] text-muted"
              id="page-info-reservasi"
              aria-live="polite"
            >
              {visible.length === 0
                ? 'Tidak ada reservasi untuk ditampilkan'
                : `Menampilkan ${(safePage - 1) * PAGE_SIZE + 1}–${
                    (safePage - 1) * PAGE_SIZE + pageItems.length
                  } dari ${visible.length} reservasi`}
            </p>
            <Pagination
              totalPages={totalPages}
              current={safePage}
              onChange={setPage}
            />
          </div>
        </div>
      </main>

      <ReservasiDetailDialog
        reservasi={detail}
        now={now}
        onClose={() => setDetail(null)}
      />
    </div>
  )
}
