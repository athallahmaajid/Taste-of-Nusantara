import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ConfirmDialog } from '../components/admin/ConfirmDialog'
import {
  PelangganEditorDialog,
  type PelangganDraft,
} from '../components/admin/PelangganEditorDialog'
import { Pagination } from '../components/admin/Pagination'
import {
  ChevronLeftIcon,
  InboxIcon,
  InfoIcon,
  PencilIcon,
  PlusIcon,
  RotateIcon,
  SearchIcon,
  TrashIcon,
} from '../components/Icons'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import {
  API_BASE,
  createPelanggan,
  deletePelanggan,
  fetchPelanggan,
  getErrorMessage,
  updatePelanggan,
  type ApiPelanggan,
} from '../lib/api'
import {
  TIPE_MEMBERS,
  type MemberFilter,
  type Pelanggan,
  type PelangganSort,
} from '../types'

const PAGE_SIZE = 8

const TD = 'border-b border-line px-4 py-3 text-left align-middle'
const TD_RIGHT = 'border-b border-line px-4 py-3 text-right align-middle'
const TR =
  'transition-colors odd:bg-white even:bg-[#fdfaf3] hover:bg-[#f7efe0] motion-reduce:transition-none'
const BUTTON_BASE =
  'inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full px-[18px] py-2.5 text-[14.5px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rust active:translate-y-px motion-reduce:transition-none'
const BUTTON_SECONDARY =
  'border border-line bg-white text-brown hover:border-rust hover:bg-rust-tint hover:text-rust disabled:cursor-progress disabled:opacity-60'
const BUTTON_PRIMARY =
  'border border-rust bg-rust text-white hover:border-rust-dark hover:bg-rust-dark'
const ICON_BTN =
  'grid size-11 cursor-pointer place-items-center rounded-lg border border-line bg-white text-muted transition-colors hover:border-rust hover:bg-rust-tint hover:text-rust focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rust disabled:cursor-progress disabled:opacity-60 motion-reduce:transition-none'
const ICON_BTN_DANGER =
  'grid size-11 cursor-pointer place-items-center rounded-lg border border-line bg-white text-muted transition-colors hover:border-danger hover:bg-danger-tint hover:text-danger focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rust disabled:cursor-progress disabled:opacity-60 motion-reduce:transition-none'
const MEMBER_CHIP =
  'inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap'
const MEMBER_CHIP_REGULER = 'bg-sky-chip text-navy'
const MEMBER_CHIP_GOLD = 'bg-[#f6e7bc] text-[#77590f]'

interface ConfirmState {
  title: string
  description: ReactNode
  confirmLabel: string
  danger: boolean
  onConfirm: () => void
}

const DATE_FORMATTER = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})

function formatTanggal(iso: string): string {
  if (!iso) return '-'
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? '-' : DATE_FORMATTER.format(date)
}

function toPelanggan(item: ApiPelanggan): Pelanggan {
  return {
    id: String(item.id),
    nama: typeof item.nama === 'string' ? item.nama : '',
    email: typeof item.email === 'string' ? item.email : '',
    no_hp: typeof item.no_hp === 'string' ? item.no_hp : '',
    tipe_member: item.tipe_member === 'Gold' ? 'Gold' : 'Reguler',
    created_at: typeof item.created_at === 'string' ? item.created_at : '',
  }
}

function memberChipClass(tipe: Pelanggan['tipe_member']): string {
  return (
    MEMBER_CHIP +
    ' ' +
    (tipe === 'Gold' ? MEMBER_CHIP_GOLD : MEMBER_CHIP_REGULER)
  )
}

function computeVisible(
  pelanggans: Pelanggan[],
  query: string,
  member: MemberFilter,
  sort: PelangganSort,
): Pelanggan[] {
  const q = query.trim().toLowerCase()
  const list = pelanggans.filter((pelanggan) => {
    const cocokMember = member === 'semua' || pelanggan.tipe_member === member
    const cocokQuery =
      !q ||
      pelanggan.nama.toLowerCase().includes(q) ||
      pelanggan.email.toLowerCase().includes(q) ||
      pelanggan.no_hp.toLowerCase().includes(q)
    return cocokMember && cocokQuery
  })

  list.sort((a, b) => {
    if (sort === 'terlama') return a.created_at.localeCompare(b.created_at)
    if (sort === 'nama') return a.nama.localeCompare(b.nama, 'id')
    return b.created_at.localeCompare(a.created_at)
  })

  return list
}

export function KelolaPelangganPage() {
  const [pelanggans, setPelanggans] = useState<Pelanggan[]>([])
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>(
    'loading',
  )
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [member, setMember] = useState<MemberFilter>('semua')
  const [sort, setSort] = useState<PelangganSort>('terbaru')
  const [page, setPage] = useState(1)
  const [editor, setEditor] = useState<{ pelanggan: Pelanggan | null } | null>(
    null,
  )
  const [confirm, setConfirm] = useState<ConfirmState | null>(null)
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const { showToast } = useToast()
  const { session, logout } = useAuth()
  const navigate = useNavigate()

  const load = useCallback(async () => {
    setStatus('loading')
    setError(null)
    try {
      const data = await fetchPelanggan()
      setPelanggans(data.map(toPelanggan))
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
    () => computeVisible(pelanggans, query, member, sort),
    [pelanggans, query, member, sort],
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
    const gold = pelanggans.filter(
      (pelanggan) => pelanggan.tipe_member === 'Gold',
    ).length
    return { total: pelanggans.length, gold, reguler: pelanggans.length - gold }
  }, [pelanggans])

  const isFiltered = query.trim() !== '' || member !== 'semua'
  const isLoading = status === 'loading'

  function resetFilters() {
    setQuery('')
    setMember('semua')
    setPage(1)
  }

  async function handleRefresh() {
    try {
      await load()
      showToast('Data pelanggan dimuat ulang dari server.')
    } catch (caught) {
      showToast(`Gagal memuat pelanggan: ${getErrorMessage(caught)}`, {
        tone: 'err',
      })
    }
  }

  async function handleSave(draft: PelangganDraft, id: string | null) {
    setSaving(true)
    try {
      if (id) {
        const updated = toPelanggan(await updatePelanggan(id, draft))
        setPelanggans((prev) =>
          prev.map((pelanggan) => (pelanggan.id === id ? updated : pelanggan)),
        )
        setEditor(null)
        showToast(`Pelanggan "${updated.nama}" berhasil diubah.`)
        return
      }

      const created = toPelanggan(await createPelanggan(draft))
      const nextPelanggans = [created, ...pelanggans]
      setPelanggans(nextPelanggans)
      setEditor(null)

      const list = computeVisible(nextPelanggans, query, member, sort)
      const index = list.findIndex((pelanggan) => pelanggan.id === created.id)
      const terlihat = index > -1
      if (terlihat) setPage(Math.floor(index / PAGE_SIZE) + 1)

      showToast(
        terlihat
          ? `Pelanggan "${created.nama}" berhasil ditambahkan.`
          : `Pelanggan "${created.nama}" berhasil ditambahkan, tetapi tersembunyi oleh filter yang sedang aktif.`,
        { tone: terlihat ? 'ok' : 'warn' },
      )
    } catch (caught) {
      showToast(`Gagal menyimpan pelanggan: ${getErrorMessage(caught)}`, {
        tone: 'err',
      })
    } finally {
      setSaving(false)
    }
  }

  function askDelete(pelanggan: Pelanggan) {
    setConfirm({
      title: 'Hapus pelanggan?',
      description: (
        <>
          Pelanggan <strong>{pelanggan.nama}</strong> ({pelanggan.email}) akan
          dihapus dari server. Tindakan ini tidak dapat dibatalkan.
        </>
      ),
      confirmLabel: 'Ya, hapus',
      danger: true,
      onConfirm: () => {
        setDeletingId(pelanggan.id)
        void deletePelanggan(pelanggan.id)
          .then(() => {
            setPelanggans((prev) =>
              prev.filter((item) => item.id !== pelanggan.id),
            )
            showToast(`Pelanggan "${pelanggan.nama}" dihapus.`)
          })
          .catch((caught) =>
            showToast(
              `Gagal menghapus pelanggan: ${getErrorMessage(caught)}`,
              { tone: 'err' },
            ),
          )
          .finally(() => setDeletingId(null))
      },
    })
  }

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
                state: { from: '/kelola-pelanggan' },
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
            to="/kelola-reservasi"
            className="inline-flex min-h-11 items-center gap-1.5 px-1.5 text-sm text-muted no-underline transition-colors hover:text-rust focus-visible:rounded focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-rust motion-reduce:transition-none"
          >
            Kelola Reservasi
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
              Panel Kelola Pelanggan
            </p>
            <h1 className="m-0 font-display text-[clamp(30px,4.5vw,42px)] leading-none text-brown">
              Kelola Pelanggan
            </h1>
            <p className="mt-2 max-w-[56ch] text-[15px] leading-relaxed text-muted">
              Tambah, ubah, dan hapus data pelanggan. Semua perubahan langsung
              disimpan di server.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 max-[640px]:w-full">
            <button
              type="button"
              id="btn-muat-ulang-pelanggan"
              onClick={() => void handleRefresh()}
              disabled={isLoading}
              className={BUTTON_BASE + ' ' + BUTTON_SECONDARY + ' flex-1 max-[640px]:justify-center'}
            >
              <RotateIcon className="size-[17px] flex-none" />
              {isLoading ? 'Memuat…' : 'Muat ulang'}
            </button>
            <button
              type="button"
              id="btn-tambah-pelanggan"
              onClick={() => setEditor({ pelanggan: null })}
              className={BUTTON_BASE + ' ' + BUTTON_PRIMARY + ' flex-1 rounded-lg max-[640px]:justify-center'}
            >
              <PlusIcon className="size-[18px] flex-none" />
              Tambah Pelanggan
            </button>
          </div>
        </div>

        <p className="mb-6 flex items-start gap-2.5 rounded-lg border border-info-border bg-info-tint px-[15px] py-[13px] text-sm leading-relaxed text-navy">
          <InfoIcon className="mt-0.5 size-[18px] flex-none" />
          <span>
            <strong>Terhubung ke server.</strong> Data pelanggan dimuat dari
            endpoint{' '}
            <code className="rounded bg-navy/10 px-[5px] py-px font-mono text-[12.5px] break-all">
              {API_BASE}/api/pelanggan
            </code>
            . Setiap perubahan langsung tersimpan di server.
          </span>
        </p>

        {error && (
          <div
            role="alert"
            className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#e4b4ae] bg-danger-tint px-[15px] py-[13px] text-sm leading-relaxed text-[#8a1c12]"
          >
            <p className="m-0">
              <strong>Gagal memuat pelanggan dari server.</strong> {error}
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
              Total pelanggan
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
              Member Gold
            </span>
            <span className="mt-1.5 block font-display text-[32px] leading-[1.1] tabular-nums text-brown">
              {stats.gold}
            </span>
            <span className="mt-2 flex items-center text-[12.5px] text-[#77590f]">
              <span
                className="mr-[7px] size-2 flex-none rounded-full bg-[#e3b83c] shadow-[0_0_0_3px_rgba(227,184,60,0.2)]"
                aria-hidden="true"
              />
              Member Gold
            </span>
          </li>
          <li className="rounded-[10px] border border-line bg-white px-[18px] py-4">
            <span className="block text-[11px] font-bold uppercase tracking-[.08em] text-muted">
              Member Reguler
            </span>
            <span className="mt-1.5 block font-display text-[32px] leading-[1.1] tabular-nums text-brown">
              {stats.reguler}
            </span>
            <span className="mt-2 flex items-center text-[12.5px] text-muted">
              <span
                className="mr-[7px] size-2 flex-none rounded-full bg-navy/40 shadow-[0_0_0_3px_rgba(27,47,79,0.12)]"
                aria-hidden="true"
              />
              Member Reguler
            </span>
          </li>
          <li className="rounded-[10px] border border-line bg-white px-[18px] py-4">
            <span className="block text-[11px] font-bold uppercase tracking-[.08em] text-muted">
              Hasil filter
            </span>
            <span className="mt-1.5 block font-display text-[32px] leading-[1.1] tabular-nums text-brown">
              {visible.length}
            </span>
            <span className="mt-2 flex items-center text-[12.5px] text-muted">
              Sesuai pencarian &amp; filter
            </span>
          </li>
        </ul>

        <div className="mb-4 flex flex-wrap items-end gap-x-[18px] gap-y-4 rounded-[10px] border border-line bg-white p-4 max-[640px]:flex-col max-[640px]:items-stretch">
          <div className="flex min-w-0 flex-[1_1_240px] flex-col gap-1.5 max-[640px]:w-full">
            <label
              htmlFor="cari-pelanggan"
              className="text-xs font-bold uppercase tracking-[.05em] text-ink"
            >
              Cari pelanggan
            </label>
            <span className="relative block">
              <SearchIcon className="pointer-events-none absolute left-3 top-1/2 size-[17px] -translate-y-1/2 text-muted" />
              <input
                type="search"
                id="cari-pelanggan"
                name="cari-pelanggan"
                placeholder="Contoh: budi, email, atau no HP..."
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
              id="filter-member-label"
            >
              Tipe member
            </span>
            <div
              className="flex flex-wrap gap-2"
              role="group"
              aria-labelledby="filter-member-label"
              id="filter-member-chips"
            >
              {(['semua', ...TIPE_MEMBERS] as MemberFilter[]).map((item) => {
                const active = member === item
                return (
                  <button
                    key={item}
                    type="button"
                    data-member={item}
                    aria-pressed={active}
                    onClick={() => {
                      setMember(item)
                      setPage(1)
                    }}
                    className={
                      'min-h-11 cursor-pointer rounded-full border px-4 py-[9px] text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rust motion-reduce:transition-none ' +
                      (active
                        ? 'border-rust bg-rust text-white'
                        : 'border-line bg-white text-muted hover:border-rust hover:text-rust')
                    }
                  >
                    {item === 'semua' ? 'Semua' : item}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="flex flex-col gap-1.5 max-[640px]:w-full">
            <label
              htmlFor="urut-pelanggan"
              className="text-xs font-bold uppercase tracking-[.05em] text-ink"
            >
              Urutkan
            </label>
            <select
              id="urut-pelanggan"
              name="urut-pelanggan"
              value={sort}
              onChange={(event) => {
                setSort(event.target.value as PelangganSort)
                setPage(1)
              }}
              className="min-h-11 w-full rounded-lg border border-line bg-[#fffdf8] px-3 py-2.5 text-[15px] text-brown transition-colors hover:border-[#d3bf9c] focus:border-rust focus:outline-none focus:ring-3 focus:ring-rust/20"
            >
              <option value="terbaru">Terdaftar terbaru</option>
              <option value="terlama">Terdaftar terlama</option>
              <option value="nama">Nama A - Z</option>
            </select>
          </div>
        </div>

        <div className="overflow-hidden rounded-[10px] border border-line bg-white">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-[14.5px]">
              <caption className="sr-only">
                Daftar pelanggan Taste of Nusantara beserta kontak, tipe
                member, tanggal terdaftar, dan aksi ubah atau hapus
              </caption>
              <thead>
                <tr>
                  <th
                    scope="col"
                    className="whitespace-nowrap bg-navy px-4 py-[13px] text-left text-[11px] font-bold uppercase tracking-[.08em] text-[#e6edf6]"
                  >
                    Pelanggan
                  </th>
                  <th
                    scope="col"
                    className="max-[640px]:hidden whitespace-nowrap bg-navy px-4 py-[13px] text-left text-[11px] font-bold uppercase tracking-[.08em] text-[#e6edf6]"
                  >
                    No HP
                  </th>
                  <th
                    scope="col"
                    className="max-[560px]:hidden whitespace-nowrap bg-navy px-4 py-[13px] text-left text-[11px] font-bold uppercase tracking-[.08em] text-[#e6edf6]"
                  >
                    Member
                  </th>
                  <th
                    scope="col"
                    className="max-[760px]:hidden whitespace-nowrap bg-navy px-4 py-[13px] text-left text-[11px] font-bold uppercase tracking-[.08em] text-[#e6edf6]"
                  >
                    Terdaftar
                  </th>
                  <th
                    scope="col"
                    className="whitespace-nowrap bg-navy px-4 py-[13px] text-right text-[11px] font-bold uppercase tracking-[.08em] text-[#e6edf6]"
                  >
                    Aksi
                  </th>
                </tr>
              </thead>
              <tbody id="pelanggan-body">
                {isLoading && pelanggans.length === 0 ? (
                  <tr className="hover:bg-transparent">
                    <td colSpan={5} className="px-5 py-9 text-center">
                      <div
                        className="grid justify-items-center gap-2 text-center"
                        aria-live="polite"
                      >
                        <span className="size-8 animate-spin rounded-full border-2 border-line border-t-rust motion-reduce:animate-none" />
                        <p className="mt-1 text-sm font-semibold text-brown">
                          Memuat pelanggan dari server…
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : pageItems.length === 0 ? (
                  <tr className="hover:bg-transparent">
                    <td colSpan={5} className="px-5 py-9 text-center">
                      <div className="grid justify-items-center gap-2 text-center">
                        <InboxIcon className="size-[34px] text-[#c4b298]" />
                        {isFiltered ? (
                          <>
                            <p className="mt-1 text-base font-semibold text-brown">
                              Tidak ada pelanggan yang cocok
                            </p>
                            <p className="m-0 text-sm leading-relaxed text-muted">
                              Coba ubah kata kunci pencarian atau pilih tipe
                              member &quot;Semua&quot;.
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
                              Belum ada pelanggan
                            </p>
                            <p className="m-0 text-sm leading-relaxed text-muted">
                              Daftar masih kosong. Mulai dengan menambahkan
                              pelanggan pertama.
                            </p>
                            <button
                              type="button"
                              onClick={() => setEditor({ pelanggan: null })}
                              className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full border border-line bg-white px-[18px] py-2.5 text-[14.5px] font-semibold text-brown transition-colors hover:border-rust hover:bg-rust-tint hover:text-rust focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rust motion-reduce:transition-none"
                            >
                              Tambah pelanggan
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ) : (
                  pageItems.map((pelanggan) => (
                    <tr key={pelanggan.id} data-id={pelanggan.id} className={TR}>
                      <th scope="row" className={TD + ' font-normal'}>
                        <span className="block text-[15px] font-semibold text-brown">
                          {pelanggan.nama}
                        </span>
                        <span className="mt-0.5 block text-[12.5px] leading-normal text-muted">
                          {pelanggan.email}
                        </span>
                        <span className="mt-[7px] hidden flex-wrap gap-x-2 gap-y-1.5 max-[640px]:flex">
                          <span className="text-[12.5px] tabular-nums text-muted">
                            {pelanggan.no_hp}
                          </span>
                          <span className="hidden max-[560px]:inline-flex">
                            <span className={memberChipClass(pelanggan.tipe_member)}>
                              {pelanggan.tipe_member}
                            </span>
                          </span>
                        </span>
                      </th>
                      <td className={'max-[640px]:hidden ' + TD}>
                        <span className="whitespace-nowrap tabular-nums">
                          {pelanggan.no_hp}
                        </span>
                      </td>
                      <td className={'max-[560px]:hidden ' + TD}>
                        <span className={memberChipClass(pelanggan.tipe_member)}>
                          {pelanggan.tipe_member}
                        </span>
                      </td>
                      <td className={'max-[760px]:hidden ' + TD}>
                        <span className="whitespace-nowrap text-muted">
                          {formatTanggal(pelanggan.created_at)}
                        </span>
                      </td>
                      <td className={TD_RIGHT}>
                        <div className="flex justify-end gap-1.5">
                          <button
                            type="button"
                            className={ICON_BTN}
                            data-action="edit"
                            data-id={pelanggan.id}
                            aria-label={'Ubah ' + pelanggan.nama}
                            title="Ubah"
                            onClick={() => setEditor({ pelanggan })}
                          >
                            <PencilIcon />
                          </button>
                          <button
                            type="button"
                            className={ICON_BTN_DANGER}
                            data-action="delete"
                            data-id={pelanggan.id}
                            aria-label={'Hapus ' + pelanggan.nama}
                            title="Hapus"
                            disabled={deletingId === pelanggan.id}
                            onClick={() => askDelete(pelanggan)}
                          >
                            <TrashIcon />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-[#fdfaf3] px-4 py-[14px] max-[560px]:justify-center">
            <p
              className="m-0 text-[13px] text-muted"
              id="page-info-pelanggan"
              aria-live="polite"
            >
              {visible.length === 0
                ? 'Tidak ada pelanggan untuk ditampilkan'
                : `Menampilkan ${(safePage - 1) * PAGE_SIZE + 1}–${
                    (safePage - 1) * PAGE_SIZE + pageItems.length
                  } dari ${visible.length} pelanggan`}
            </p>
            <Pagination
              totalPages={totalPages}
              current={safePage}
              onChange={setPage}
            />
          </div>
        </div>
      </main>

      <PelangganEditorDialog
        open={editor !== null}
        pelanggan={editor?.pelanggan ?? null}
        pelanggans={pelanggans}
        busy={saving}
        onClose={() => setEditor(null)}
        onSave={handleSave}
      />

      <ConfirmDialog
        open={confirm !== null}
        title={confirm?.title ?? ''}
        description={confirm?.description ?? ''}
        confirmLabel={confirm?.confirmLabel ?? 'Ya, lanjutkan'}
        danger={confirm?.danger ?? true}
        onCancel={() => setConfirm(null)}
        onConfirm={() => {
          confirm?.onConfirm()
          setConfirm(null)
        }}
      />
    </div>
  )
}
