import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ConfirmDialog } from '../components/admin/ConfirmDialog'
import {
  MenuEditorDialog,
  type MenuDraft,
} from '../components/admin/MenuEditorDialog'
import { Pagination } from '../components/admin/Pagination'
import {
  ChevronLeftIcon,
  InboxIcon,
  InfoIcon,
  PencilIcon,
  PhotoIcon,
  PlusIcon,
  RotateIcon,
  SearchIcon,
  TrashIcon,
} from '../components/Icons'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { useMenus } from '../context/MenuContext'
import { MENU_CATEGORIES } from '../data/menuSeed'
import { API_BASE, getErrorMessage } from '../lib/api'
import { formatRupiah, resolveImage } from '../lib/format'
import type { CategoryFilter, Menu, SortMode } from '../types'

const PAGE_SIZE = 8

const TD = 'border-b border-line px-4 py-3 text-left align-middle'
const TD_RIGHT = 'border-b border-line px-4 py-3 text-right align-middle'
const TR =
  'transition-colors odd:bg-white even:bg-[#fdfaf3] hover:bg-[#f7efe0] motion-reduce:transition-none'
const THUMB_WRAP =
  'grid size-11 place-items-center overflow-hidden rounded-md border border-line bg-sand'
const CAT_CHIP =
  'inline-flex items-center rounded-full bg-sky-chip px-2.5 py-1 text-xs font-semibold whitespace-nowrap text-navy'
const STATUS_BASE =
  'inline-flex items-center gap-[7px] text-[12.5px] font-semibold whitespace-nowrap'
const DOT_ON = 'size-2 flex-none rounded-full bg-ok shadow-[0_0_0_3px_rgba(47,125,58,0.16)]'
const DOT_OFF =
  'size-2 flex-none rounded-full bg-off shadow-[0_0_0_3px_rgba(160,142,120,0.18)]'
const ICON_BTN =
  'grid size-11 cursor-pointer place-items-center rounded-lg border border-line bg-white text-muted transition-colors hover:border-rust hover:bg-rust-tint hover:text-rust focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rust motion-reduce:transition-none'
const ICON_BTN_DANGER =
  'grid size-11 cursor-pointer place-items-center rounded-lg border border-line bg-white text-muted transition-colors hover:border-danger hover:bg-danger-tint hover:text-danger focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rust motion-reduce:transition-none'

interface ConfirmState {
  title: string
  description: ReactNode
  confirmLabel: string
  danger: boolean
  onConfirm: () => void
}

function computeVisible(
  menus: Menu[],
  query: string,
  kategori: CategoryFilter,
  sort: SortMode,
): Menu[] {
  const q = query.trim().toLowerCase()
  const list = menus.filter((menu) => {
    const cocokKategori =
      kategori === 'semua' || menu.kategori === kategori
    const cocokQuery =
      !q ||
      menu.nama.toLowerCase().includes(q) ||
      menu.kategori.toLowerCase().includes(q) ||
      menu.deskripsi.toLowerCase().includes(q)
    return cocokKategori && cocokQuery
  })

  list.sort((a, b) => {
    if (sort === 'harga-asc') return a.harga - b.harga
    if (sort === 'harga-desc') return b.harga - a.harga
    if (sort === 'kategori') {
      const diff =
        MENU_CATEGORIES.indexOf(a.kategori) - MENU_CATEGORIES.indexOf(b.kategori)
      if (diff !== 0) return diff
    }
    return a.nama.localeCompare(b.nama, 'id')
  })

  return list
}

function MenuThumb({ foto }: { foto: string }) {
  const [broken, setBroken] = useState(false)

  useEffect(() => {
    setBroken(false)
  }, [foto])

  if (!foto || broken) return <PhotoIcon />

  return (
    <img
      src={resolveImage(foto)}
      alt=""
      width={44}
      height={44}
      loading="lazy"
      className="block size-full object-cover"
      onError={() => setBroken(true)}
    />
  )
}

export function AdminPage() {
  const {
    menus,
    status,
    error,
    refresh,
    createMenu,
    updateMenu,
    deleteMenu,
  } = useMenus()
  const [query, setQuery] = useState('')
  const [kategori, setKategori] = useState<CategoryFilter>('semua')
  const [sort, setSort] = useState<SortMode>('nama')
  const [page, setPage] = useState(1)
  const [editor, setEditor] = useState<{ menu: Menu | null } | null>(null)
  const [confirm, setConfirm] = useState<ConfirmState | null>(null)
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const { showToast } = useToast()
  const { session, logout } = useAuth()
  const navigate = useNavigate()

  const visible = useMemo(
    () => computeVisible(menus, query, kategori, sort),
    [menus, query, kategori, sort],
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
    const on = menus.filter((menu) => menu.status === 'on').length
    const categories = new Set(menus.map((menu) => menu.kategori))
    return {
      total: menus.length,
      on,
      off: menus.length - on,
      categories: categories.size,
    }
  }, [menus])

  const isFiltered = query.trim() !== '' || kategori !== 'semua'

  function resetFilters() {
    setQuery('')
    setKategori('semua')
    setPage(1)
  }

  async function handleSave(draft: MenuDraft, id: string | null) {
    setSaving(true)
    try {
      if (id) {
        const updated = await updateMenu(id, draft)
        setEditor(null)
        showToast(`Menu "${updated.nama}" berhasil diubah.`)
        return
      }

      const created = await createMenu(draft)
      setEditor(null)

      const list = computeVisible([created, ...menus], query, kategori, sort)
      const index = list.findIndex((menu) => menu.id === created.id)
      const terlihat = index > -1
      if (terlihat) setPage(Math.floor(index / PAGE_SIZE) + 1)

      showToast(
        terlihat
          ? `Menu "${created.nama}" berhasil ditambahkan.`
          : `Menu "${created.nama}" berhasil ditambahkan, tetapi tersembunyi oleh filter yang sedang aktif.`,
        { tone: terlihat ? 'ok' : 'warn' },
      )
    } catch (caught) {
      showToast(`Gagal menyimpan menu: ${getErrorMessage(caught)}`, {
        tone: 'err',
      })
    } finally {
      setSaving(false)
    }
  }

  function askDelete(menu: Menu) {
    setConfirm({
      title: 'Hapus menu?',
      description: (
        <>
          Menu <strong>{menu.nama}</strong> akan dihapus dari server. Tindakan
          ini tidak dapat dibatalkan.
        </>
      ),
      confirmLabel: 'Ya, hapus',
      danger: true,
      onConfirm: () => {
        setDeletingId(menu.id)
        void deleteMenu(menu.id)
          .then(() => showToast(`Menu "${menu.nama}" dihapus.`))
          .catch((caught) =>
            showToast(`Gagal menghapus menu: ${getErrorMessage(caught)}`, {
              tone: 'err',
            }),
          )
          .finally(() => setDeletingId(null))
      },
    })
  }

  async function handleRefresh() {
    try {
      await refresh()
      showToast('Data menu dimuat ulang dari server.')
    } catch (caught) {
      showToast(`Gagal memuat menu: ${getErrorMessage(caught)}`, {
        tone: 'err',
      })
    }
  }

  const isLoading = status === 'loading'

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
                state: { from: '/kelola-menu' },
              })
            }}
            className="inline-flex min-h-11 cursor-pointer items-center rounded-full border border-line bg-white px-4 py-2 text-sm font-semibold text-brown transition-colors hover:border-rust hover:bg-rust-tint hover:text-rust focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rust motion-reduce:transition-none"
          >
            Keluar
          </button>
          <Link
            to="/kelola-pelanggan"
            className="inline-flex min-h-11 items-center gap-1.5 px-1.5 text-sm text-muted no-underline transition-colors hover:text-rust focus-visible:rounded focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-rust motion-reduce:transition-none"
          >
            Kelola Pelanggan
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
              Panel Kelola Menu
            </p>
            <h1 className="m-0 font-display text-[clamp(30px,4.5vw,42px)] leading-none text-brown">
              Kelola Menu
            </h1>
            <p className="mt-2 max-w-[56ch] text-[15px] leading-relaxed text-muted">
              Tambah, ubah, dan hapus menu. Semua perubahan langsung disimpan di
              server.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 max-[640px]:w-full">
            <button
              type="button"
              id="btn-reset"
              onClick={() => void handleRefresh()}
              disabled={isLoading}
              className="inline-flex min-h-[46px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-full border border-line bg-white px-[18px] py-[11px] text-[14.5px] font-semibold text-brown transition-colors hover:border-rust hover:bg-rust-tint hover:text-rust focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rust active:translate-y-px disabled:cursor-progress disabled:opacity-60 motion-reduce:transition-none max-[640px]:justify-center"
            >
              <RotateIcon className="size-[17px] flex-none" />
              {isLoading ? 'Memuat…' : 'Muat ulang'}
            </button>
            <button
              type="button"
              id="btn-tambah"
              onClick={() => setEditor({ menu: null })}
              className="inline-flex min-h-[46px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg border border-rust bg-rust px-5 py-[11px] text-[15px] font-semibold text-white transition-colors hover:border-rust-dark hover:bg-rust-dark focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-brown active:translate-y-px motion-reduce:transition-none max-[640px]:justify-center"
            >
              <PlusIcon className="size-[18px] flex-none" />
              Tambah Menu
            </button>
          </div>
        </div>

        <p className="mb-6 flex items-start gap-2.5 rounded-lg border border-info-border bg-info-tint px-[15px] py-[13px] text-sm leading-relaxed text-navy">
          <InfoIcon className="mt-0.5 size-[18px] flex-none" />
          <span>
            <strong>Terhubung ke server.</strong> Data menu dimuat dari Supabase
            melalui{' '}
            <code className="rounded bg-navy/10 px-[5px] py-px font-mono text-[12.5px] break-all">
              {API_BASE}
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
              <strong>Gagal memuat menu dari server.</strong> {error}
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
              Total menu
            </span>
            <span
              className="mt-1.5 block font-display text-[32px] leading-[1.1] tabular-nums text-brown"
              id="stat-total"
            >
              {stats.total}
            </span>
            <span className="mt-2 flex items-center text-[12.5px] text-muted">
              Terdaftar di daftar
            </span>
          </li>
          <li className="rounded-[10px] border border-line bg-white px-[18px] py-4">
            <span className="block text-[11px] font-bold uppercase tracking-[.08em] text-muted">
              Tersedia
            </span>
            <span
              className="mt-1.5 block font-display text-[32px] leading-[1.1] tabular-nums text-brown"
              id="stat-on"
            >
              {stats.on}
            </span>
            <span className="mt-2 flex items-center gap-[7px] text-[12.5px] font-semibold text-ok-text">
              <span className={DOT_ON} aria-hidden="true" />
              Boleh ditampilkan
            </span>
          </li>
          <li className="rounded-[10px] border border-line bg-white px-[18px] py-4">
            <span className="block text-[11px] font-bold uppercase tracking-[.08em] text-muted">
              Nonaktif
            </span>
            <span
              className="mt-1.5 block font-display text-[32px] leading-[1.1] tabular-nums text-brown"
              id="stat-off"
            >
              {stats.off}
            </span>
            <span className="mt-2 flex items-center gap-[7px] text-[12.5px] font-semibold text-muted">
              <span className={DOT_OFF} aria-hidden="true" />
              Disembunyikan
            </span>
          </li>
          <li className="rounded-[10px] border border-line bg-white px-[18px] py-4">
            <span className="block text-[11px] font-bold uppercase tracking-[.08em] text-muted">
              Kategori
            </span>
            <span
              className="mt-1.5 block font-display text-[32px] leading-[1.1] tabular-nums text-brown"
              id="stat-kat"
            >
              {stats.categories}
            </span>
            <span className="mt-2 flex items-center text-[12.5px] text-muted">
              Jumlah kategori terisi
            </span>
          </li>
        </ul>

        <div className="mb-4 flex flex-wrap items-end gap-x-[18px] gap-y-4 rounded-[10px] border border-line bg-white p-4 max-[640px]:flex-col max-[640px]:items-stretch">
          <div className="flex min-w-0 flex-[1_1_240px] flex-col gap-1.5 max-[640px]:w-full">
            <label
              htmlFor="cari"
              className="text-xs font-bold uppercase tracking-[.05em] text-ink"
            >
              Cari menu
            </label>
            <span className="relative block">
              <SearchIcon className="pointer-events-none absolute left-3 top-1/2 size-[17px] -translate-y-1/2 text-muted" />
              <input
                type="search"
                id="cari"
                name="cari"
                placeholder="Contoh: soto, es teh..."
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
              id="filter-label"
            >
              Kategori
            </span>
            <div
              className="flex flex-wrap gap-2"
              role="group"
              aria-labelledby="filter-label"
              id="filter-chips"
            >
              {(['semua', ...MENU_CATEGORIES] as CategoryFilter[]).map((item) => {
                const active = kategori === item
                return (
                  <button
                    key={item}
                    type="button"
                    data-kategori={item}
                    aria-pressed={active}
                    onClick={() => {
                      setKategori(item)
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
              htmlFor="urut"
              className="text-xs font-bold uppercase tracking-[.05em] text-ink"
            >
              Urutkan
            </label>
            <select
              id="urut"
              name="urut"
              value={sort}
              onChange={(event) => {
                setSort(event.target.value as SortMode)
                setPage(1)
              }}
              className="min-h-11 w-full rounded-lg border border-line bg-[#fffdf8] px-3 py-2.5 text-[15px] text-brown transition-colors hover:border-[#d3bf9c] focus:border-rust focus:outline-none focus:ring-3 focus:ring-rust/20"
            >
              <option value="nama">Nama A - Z</option>
              <option value="harga-asc">Harga terendah</option>
              <option value="harga-desc">Harga tertinggi</option>
              <option value="kategori">Kategori</option>
            </select>
          </div>
        </div>

        <div className="overflow-hidden rounded-[10px] border border-line bg-white">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-[14.5px]">
              <caption className="sr-only">
                Daftar menu Taste of Nusantara beserta kategori, harga, status, dan
                aksi ubah atau hapus
              </caption>
              <thead>
                <tr>
                  <th
                    scope="col"
                    className="max-[760px]:hidden whitespace-nowrap bg-navy px-4 py-[13px] text-left text-[11px] font-bold uppercase tracking-[.08em] text-[#e6edf6]"
                  >
                    Foto
                  </th>
                  <th
                    scope="col"
                    className="whitespace-nowrap bg-navy px-4 py-[13px] text-left text-[11px] font-bold uppercase tracking-[.08em] text-[#e6edf6]"
                  >
                    Menu
                  </th>
                  <th
                    scope="col"
                    className="max-[560px]:hidden whitespace-nowrap bg-navy px-4 py-[13px] text-left text-[11px] font-bold uppercase tracking-[.08em] text-[#e6edf6]"
                  >
                    Kategori
                  </th>
                  <th
                    scope="col"
                    className="whitespace-nowrap bg-navy px-4 py-[13px] text-right text-[11px] font-bold uppercase tracking-[.08em] text-[#e6edf6]"
                  >
                    Harga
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
              <tbody id="menu-body">
                {isLoading && menus.length === 0 ? (
                  <tr className="hover:bg-transparent">
                    <td colSpan={6} className="px-5 py-9 text-center">
                      <div className="grid justify-items-center gap-2 text-center" aria-live="polite">
                        <span className="size-8 animate-spin rounded-full border-2 border-line border-t-rust motion-reduce:animate-none" />
                        <p className="mt-1 text-sm font-semibold text-brown">
                          Memuat menu dari server…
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
                              Tidak ada menu yang cocok
                            </p>
                            <p className="m-0 text-sm leading-relaxed text-muted">
                              Coba ubah kata kunci pencarian atau pilih kategori
                              &quot;Semua&quot;.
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
                              Belum ada menu
                            </p>
                            <p className="m-0 text-sm leading-relaxed text-muted">
                              Daftar masih kosong. Mulai dengan menambahkan menu
                              pertama.
                            </p>
                            <button
                              type="button"
                              onClick={() => setEditor({ menu: null })}
                              className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full border border-line bg-white px-[18px] py-2.5 text-[14.5px] font-semibold text-brown transition-colors hover:border-rust hover:bg-rust-tint hover:text-rust focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rust motion-reduce:transition-none"
                            >
                              Tambah menu
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ) : (
                  pageItems.map((menu) => (
                    <tr key={menu.id} data-id={menu.id} className={TR}>
                      <td className={'max-[760px]:hidden ' + TD}>
                        <span className={THUMB_WRAP}>
                          <MenuThumb foto={menu.foto} />
                        </span>
                      </td>
                      <th scope="row" className={TD + ' font-normal'}>
                        <span className="block text-[15px] font-semibold text-brown">
                          {menu.nama}
                        </span>
                        <span className="mt-0.5 block text-[11.5px] tabular-nums tracking-[.03em] text-muted">
                          {menu.id}
                        </span>
                        {menu.deskripsi && (
                          <span className="mt-1 line-clamp-1 block text-[13px] leading-normal text-muted">
                            {menu.deskripsi}
                          </span>
                        )}
                        <span className="mt-[7px] hidden flex-wrap gap-x-2 gap-y-1.5 max-[560px]:flex">
                          <span className={CAT_CHIP}>{menu.kategori}</span>
                          <span
                            className={
                              STATUS_BASE +
                              ' ' +
                              (menu.status === 'on' ? 'text-ok-text' : 'text-muted')
                            }
                          >
                            <span
                              className={
                                menu.status === 'on' ? DOT_ON : DOT_OFF
                              }
                              aria-hidden="true"
                            />
                            {menu.status === 'on' ? 'Tersedia' : 'Nonaktif'}
                          </span>
                        </span>
                      </th>
                      <td className={'max-[560px]:hidden ' + TD}>
                        <span className={CAT_CHIP}>{menu.kategori}</span>
                      </td>
                      <td className={TD_RIGHT}>
                        <span className="whitespace-nowrap font-semibold tabular-nums text-brown">
                          {formatRupiah(menu.harga)}
                        </span>
                      </td>
                      <td className={'max-[560px]:hidden ' + TD}>
                        <span
                          className={
                            STATUS_BASE +
                            ' ' +
                            (menu.status === 'on' ? 'text-ok-text' : 'text-muted')
                          }
                        >
                          <span
                            className={menu.status === 'on' ? DOT_ON : DOT_OFF}
                            aria-hidden="true"
                          />
                          {menu.status === 'on' ? 'Tersedia' : 'Nonaktif'}
                        </span>
                      </td>
                      <td className={TD_RIGHT}>
                        <div className="flex justify-end gap-1.5">
                          <button
                            type="button"
                            className={ICON_BTN}
                            data-action="edit"
                            data-id={menu.id}
                            aria-label={'Ubah ' + menu.nama}
                            title="Ubah"
                            onClick={() => setEditor({ menu })}
                          >
                            <PencilIcon />
                          </button>
                          <button
                            type="button"
                            className={
                              ICON_BTN_DANGER +
                              ' disabled:cursor-progress disabled:opacity-60'
                            }
                            data-action="delete"
                            data-id={menu.id}
                            aria-label={'Hapus ' + menu.nama}
                            title="Hapus"
                            disabled={deletingId === menu.id}
                            onClick={() => askDelete(menu)}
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
              id="page-info"
              aria-live="polite"
            >
              {visible.length === 0
                ? 'Tidak ada menu untuk ditampilkan'
                : `Menampilkan ${(safePage - 1) * PAGE_SIZE + 1}–${
                    (safePage - 1) * PAGE_SIZE + pageItems.length
                  } dari ${visible.length} menu`}
            </p>
            <Pagination
              totalPages={totalPages}
              current={safePage}
              onChange={setPage}
            />
          </div>
        </div>
      </main>

      <MenuEditorDialog
        open={editor !== null}
        menu={editor?.menu ?? null}
        menus={menus}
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
