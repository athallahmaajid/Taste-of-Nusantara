import { useEffect, useRef, useState, type FormEvent } from 'react'
import { resolveImage } from '../../lib/format'
import type { Menu, MenuCategory, MenuStatus } from '../../types'
import { Dialog } from '../Dialog'
import { CheckIcon, PhotoIcon, CloseIcon } from '../Icons'

export interface MenuDraft {
  nama: string
  kategori: MenuCategory
  harga: number
  foto: string
  status: MenuStatus
  deskripsi: string
}

interface MenuEditorDialogProps {
  open: boolean
  menu: Menu | null
  menus: Menu[]
  busy?: boolean
  onClose: () => void
  onSave: (draft: MenuDraft, id: string | null) => void
}

const KATEGORI: MenuCategory[] = ['Makanan Utama', 'Minuman', 'Makanan Penutup']
const MAX_HARGA = 10000000

const FIELD_CLASS =
  'w-full min-h-11 rounded-lg border border-line bg-[#fffdf8] px-3 py-2.5 text-[15px] text-brown transition-colors placeholder:text-[#7a6a57] hover:border-[#d3bf9c] focus:border-rust focus:ring-3 focus:ring-rust/20 focus:outline-none aria-invalid:border-danger aria-invalid:ring-danger/15'

const LABEL_CLASS =
  'mb-[7px] block text-[12px] font-bold tracking-[.06em] uppercase text-ink'

const ERROR_CLASS = 'mt-1.5 text-[13px] font-medium text-danger'

type Errors = Partial<Record<'nama' | 'kategori' | 'harga' | 'foto' | 'deskripsi', string>>

export function MenuEditorDialog({
  open,
  menu,
  menus,
  busy = false,
  onClose,
  onSave,
}: MenuEditorDialogProps) {
  const [nama, setNama] = useState('')
  const [kategori, setKategori] = useState<MenuCategory>('Makanan Utama')
  const [harga, setHarga] = useState('')
  const [foto, setFoto] = useState('')
  const [deskripsi, setDeskripsi] = useState('')
  const [status, setStatus] = useState<MenuStatus>('on')
  const [errors, setErrors] = useState<Errors>({})
  const [previewError, setPreviewError] = useState(false)
  const namaRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!open) return
    setErrors({})
    setPreviewError(false)
    if (menu) {
      setNama(menu.nama)
      setKategori(menu.kategori)
      setHarga(String(menu.harga))
      setFoto(menu.foto)
      setDeskripsi(menu.deskripsi)
      setStatus(menu.status)
    } else {
      setNama('')
      setKategori('Makanan Utama')
      setHarga('')
      setFoto('')
      setDeskripsi('')
      setStatus('on')
    }
    const timer = window.setTimeout(() => namaRef.current?.focus(), 60)
    return () => window.clearTimeout(timer)
  }, [open, menu])

  function validate(): Errors {
    const next: Errors = {}
    const namaValue = nama.trim()

    if (!namaValue) next.nama = 'Nama menu wajib diisi.'
    else if (namaValue.length < 2) next.nama = 'Nama menu minimal 2 karakter.'
    else if (
      menus.some(
        (item) =>
          item.id !== menu?.id &&
          item.nama.toLowerCase() === namaValue.toLowerCase(),
      )
    ) {
      next.nama = 'Nama menu sudah digunakan.'
    }

    if (!KATEGORI.includes(kategori)) next.kategori = 'Pilih salah satu kategori.'

    const rawHarga = harga.trim()
    if (rawHarga === '') {
      next.harga = 'Harga wajib diisi.'
    } else {
      const value = Number(rawHarga)
      if (!Number.isFinite(value) || !Number.isInteger(value)) {
        next.harga = 'Harga harus berupa bilangan bulat.'
      } else if (value < 1) {
        next.harga = 'Harga harus lebih dari Rp 0.'
      } else if (value > MAX_HARGA) {
        next.harga = 'Harga maksimal Rp 10.000.000.'
      }
    }

    const fotoValue = foto.trim()
    if (
      fotoValue &&
      !/\.(jpe?g|png|webp|avif|gif)$/i.test(fotoValue) &&
      !/^https?:\/\//i.test(fotoValue)
    ) {
      next.foto =
        'Nama berkas harus berakhir dengan .jpg, .png, .webp, .avif, atau .gif.'
    }

    if (deskripsi.trim().length > 160) {
      next.deskripsi = 'Deskripsi maksimal 160 karakter.'
    }

    return next
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const nextErrors = validate()
    setErrors(nextErrors)

    if (Object.keys(nextErrors).length > 0) {
      const firstKey = Object.keys(nextErrors)[0]
      document.getElementById('f-' + firstKey)?.focus()
      return
    }

    onSave(
      {
        nama: nama.trim(),
        kategori,
        harga: Number(harga),
        foto: foto.trim(),
        status,
        deskripsi: deskripsi.trim(),
      },
      menu?.id ?? null,
    )
  }

  const previewSrc = foto.trim() ? resolveImage(foto.trim()) : ''

  return (
    <Dialog
      open={open}
      onClose={onClose}
      labelledBy="dlg-menu-title"
      panelClassName="w-[min(560px,calc(100vw-32px))] p-0"
    >
      <div className="flex items-start justify-between gap-3 border-b border-line bg-[#fffdf8] px-[22px] pb-3.5 pt-5 max-[560px]:px-4">
        <h2
          className="m-0 font-display text-[26px] leading-tight"
          id="dlg-menu-title"
        >
          {menu ? 'Ubah Menu' : 'Tambah Menu'}
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup dialog"
          className="-mr-1.5 -mt-1.5 grid size-11 flex-none cursor-pointer place-items-center rounded-lg border border-transparent bg-transparent text-muted transition-colors hover:bg-[#f3e8d4] hover:text-brown focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rust"
        >
          <CloseIcon />
        </button>
      </div>

      <form id="form-menu" noValidate onSubmit={handleSubmit}>
        <div className="px-[22px] pb-1.5 pt-[18px] max-[560px]:px-4">
          {menu && (
            <p className="mb-4 inline-block rounded-md bg-sky-chip px-2.5 py-1 text-xs font-bold tabular-nums tracking-[.04em] text-navy">
              ID {menu.id}
            </p>
          )}

          <div className="mb-[18px]">
            <label htmlFor="f-nama" className={LABEL_CLASS}>
              Nama menu
            </label>
            <input
              ref={namaRef}
              type="text"
              id="f-nama"
              name="nama"
              maxLength={60}
              autoComplete="off"
              placeholder="Contoh: Ayam Bakar Rujak"
              aria-describedby="f-nama-help f-nama-err"
              aria-invalid={errors.nama ? 'true' : undefined}
              value={nama}
              onChange={(event) => setNama(event.target.value)}
              onBlur={() => {
                const nextErrors = validate()
                setErrors((prev) => ({ ...prev, nama: nextErrors.nama }))
              }}
              className={FIELD_CLASS}
            />
            <p className="mt-1.5 text-[12.5px] text-muted" id="f-nama-help">
              2-60 karakter. Nama harus unik.
            </p>
            {errors.nama && (
              <p className={ERROR_CLASS} id="f-nama-err" role="alert">
                {errors.nama}
              </p>
            )}
          </div>

          <div className="mb-[18px]">
            <label htmlFor="f-kategori" className={LABEL_CLASS}>
              Kategori
            </label>
            <select
              id="f-kategori"
              name="kategori"
              aria-describedby="f-kategori-err"
              aria-invalid={errors.kategori ? 'true' : undefined}
              value={kategori}
              onChange={(event) => setKategori(event.target.value as MenuCategory)}
              className={FIELD_CLASS}
            >
              {KATEGORI.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
            {errors.kategori && (
              <p className={ERROR_CLASS} id="f-kategori-err" role="alert">
                {errors.kategori}
              </p>
            )}
          </div>

          <div className="mb-[18px]">
            <label htmlFor="f-harga" className={LABEL_CLASS}>
              Harga (Rp)
            </label>
            <input
              type="number"
              id="f-harga"
              name="harga"
              min={1}
              max={MAX_HARGA}
              step={1000}
              inputMode="numeric"
              placeholder="45000"
              aria-describedby="f-harga-help f-harga-err"
              aria-invalid={errors.harga ? 'true' : undefined}
              value={harga}
              onChange={(event) => setHarga(event.target.value)}
              className={FIELD_CLASS}
            />
            <p className="mt-1.5 text-[12.5px] text-muted" id="f-harga-help">
              Bilangan bulat, contoh 45000 menjadi Rp 45.000.
            </p>
            {errors.harga && (
              <p className={ERROR_CLASS} id="f-harga-err" role="alert">
                {errors.harga}
              </p>
            )}
          </div>

          <div className="mb-[18px]">
            <label htmlFor="f-foto" className={LABEL_CLASS}>
              Foto (opsional)
            </label>
            <div className="flex items-center gap-3 max-[560px]:flex-col max-[560px]:items-stretch">
              <span
                aria-hidden="true"
                className="grid size-[72px] flex-none place-items-center overflow-hidden rounded-[10px] border border-line bg-sand"
              >
                {previewSrc && !previewError ? (
                  <img
                    src={previewSrc}
                    alt=""
                    width={72}
                    height={72}
                    className="block size-full object-cover"
                    onError={() => setPreviewError(true)}
                  />
                ) : (
                  <PhotoIcon className="size-7 text-muted" />
                )}
              </span>
              <input
                type="text"
                id="f-foto"
                name="foto"
                autoComplete="off"
                placeholder="/img/ayam-bakar.jpg"
                aria-describedby="f-foto-help f-foto-err"
                aria-invalid={errors.foto ? 'true' : undefined}
                value={foto}
                onChange={(event) => {
                  setFoto(event.target.value)
                  setPreviewError(false)
                }}
                className={
                  FIELD_CLASS + ' min-w-0 flex-1 max-[560px]:w-full'
                }
              />
            </div>
            <p className="mt-1.5 text-[12.5px] text-muted" id="f-foto-help">
              Isi dengan nama berkas di folder img/, atau biarkan kosong.
            </p>
            {errors.foto && (
              <p className={ERROR_CLASS} id="f-foto-err" role="alert">
                {errors.foto}
              </p>
            )}
          </div>

          <div className="mb-[18px]">
            <label htmlFor="f-deskripsi" className={LABEL_CLASS}>
              Deskripsi singkat (opsional)
            </label>
            <textarea
              id="f-deskripsi"
              name="deskripsi"
              rows={3}
              maxLength={160}
              placeholder="Bumbu rempah, cara penyajian..."
              aria-describedby="f-deskripsi-help f-deskripsi-err"
              aria-invalid={errors.deskripsi ? 'true' : undefined}
              value={deskripsi}
              onChange={(event) => setDeskripsi(event.target.value)}
              className={FIELD_CLASS + ' min-h-[92px] resize-y leading-relaxed'}
            />
            <p className="mt-1.5 text-[12.5px] text-muted" id="f-deskripsi-help">
              Maksimal 160 karakter.
            </p>
            {errors.deskripsi && (
              <p className={ERROR_CLASS} id="f-deskripsi-err" role="alert">
                {errors.deskripsi}
              </p>
            )}
          </div>

          <fieldset className="m-0 mb-[18px] border-0 p-0">
            <legend className="mb-[7px] block p-0 text-[12px] font-bold uppercase tracking-[.06em] text-ink">
              Status
            </legend>
            <div className="flex flex-wrap gap-2">
              {(['on', 'off'] as const).map((value) => (
                <label key={value} className="relative inline-flex">
                  <input
                    type="radio"
                    name="status"
                    value={value}
                    checked={status === value}
                    onChange={() => setStatus(value)}
                    className="peer sr-only"
                  />
                  <span className="inline-flex min-h-11 cursor-pointer items-center rounded-full border border-line bg-white px-[18px] py-2.5 text-sm font-semibold text-muted transition-colors hover:border-[#d3bf9c] peer-checked:border-rust peer-checked:bg-rust peer-checked:text-white peer-checked:hover:border-rust-dark peer-checked:hover:bg-rust-dark peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-rust">
                    {value === 'on' ? 'Tersedia' : 'Nonaktif'}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        </div>

        <div className="flex flex-wrap justify-end gap-2.5 px-[22px] pb-[22px] pt-4 max-[560px]:px-4">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full border border-line bg-white px-[18px] py-2.5 text-[14.5px] font-semibold text-brown transition-colors hover:border-rust hover:bg-rust-tint hover:text-rust focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rust disabled:cursor-progress disabled:opacity-60 motion-reduce:transition-none max-[560px]:flex-1"
          >
            Batal
          </button>
          <button
            type="submit"
            id="btn-simpan"
            disabled={busy}
            aria-busy={busy || undefined}
            className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-lg border border-rust bg-rust px-[18px] py-2.5 text-[15px] font-semibold text-white transition-colors hover:border-rust-dark hover:bg-rust-dark focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-brown disabled:cursor-progress disabled:opacity-70 motion-reduce:transition-none max-[560px]:flex-1"
          >
            <CheckIcon />
            {busy ? 'Menyimpan…' : menu ? 'Simpan perubahan' : 'Simpan menu'}
          </button>
        </div>
      </form>
    </Dialog>
  )
}
