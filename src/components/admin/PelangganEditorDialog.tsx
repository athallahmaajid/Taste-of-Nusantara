import { useEffect, useRef, useState, type FormEvent } from 'react'
import { TIPE_MEMBERS, type Pelanggan, type TipeMember } from '../../types'
import { Dialog } from '../Dialog'
import { CheckIcon, CloseIcon } from '../Icons'

export interface PelangganDraft {
  nama: string
  email: string
  no_hp: string
  tipe_member: TipeMember
}

interface PelangganEditorDialogProps {
  open: boolean
  pelanggan: Pelanggan | null
  pelanggans: Pelanggan[]
  busy?: boolean
  onClose: () => void
  onSave: (draft: PelangganDraft, id: string | null) => void
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const TELEPON_RE = /^\+?[0-9\s\-()]+$/

const FIELD_CLASS =
  'w-full min-h-11 rounded-lg border border-line bg-[#fffdf8] px-3 py-2.5 text-[15px] text-brown transition-colors placeholder:text-[#7a6a57] hover:border-[#d3bf9c] focus:border-rust focus:ring-3 focus:ring-rust/20 focus:outline-none aria-invalid:border-danger aria-invalid:ring-danger/15'

const LABEL_CLASS =
  'mb-[7px] block text-[12px] font-bold tracking-[.06em] uppercase text-ink'

const ERROR_CLASS = 'mt-1.5 text-[13px] font-medium text-danger'

type Errors = Partial<Record<'nama' | 'email' | 'no_hp' | 'tipe_member', string>>

export function PelangganEditorDialog({
  open,
  pelanggan,
  pelanggans,
  busy = false,
  onClose,
  onSave,
}: PelangganEditorDialogProps) {
  const [nama, setNama] = useState('')
  const [email, setEmail] = useState('')
  const [noHp, setNoHp] = useState('')
  const [tipeMember, setTipeMember] = useState<TipeMember>('Reguler')
  const [errors, setErrors] = useState<Errors>({})
  const namaRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!open) return
    setErrors({})
    if (pelanggan) {
      setNama(pelanggan.nama)
      setEmail(pelanggan.email)
      setNoHp(pelanggan.no_hp)
      setTipeMember(pelanggan.tipe_member)
    } else {
      setNama('')
      setEmail('')
      setNoHp('')
      setTipeMember('Reguler')
    }
    const timer = window.setTimeout(() => namaRef.current?.focus(), 60)
    return () => window.clearTimeout(timer)
  }, [open, pelanggan])

  function validate(): Errors {
    const next: Errors = {}
    const namaValue = nama.trim()

    if (!namaValue) next.nama = 'Nama pelanggan wajib diisi.'
    else if (namaValue.length < 2) next.nama = 'Nama minimal 2 karakter.'
    else if (namaValue.length > 100) next.nama = 'Nama maksimal 100 karakter.'

    const emailValue = email.trim()
    if (!emailValue) next.email = 'Email wajib diisi.'
    else if (!EMAIL_RE.test(emailValue))
      next.email = 'Format email belum benar, contoh: nama@email.com.'
    else if (emailValue.length > 254) next.email = 'Email maksimal 254 karakter.'
    else if (
      pelanggans.some(
        (item) =>
          item.id !== pelanggan?.id &&
          item.email.toLowerCase() === emailValue.toLowerCase(),
      )
    )
      next.email = 'Email pelanggan sudah terdaftar.'

    const noHpValue = noHp.trim()
    const jumlahDigit = noHpValue.replace(/\D/g, '').length
    if (!noHpValue) next.no_hp = 'No HP wajib diisi.'
    else if (!TELEPON_RE.test(noHpValue) || jumlahDigit < 9 || jumlahDigit > 15)
      next.no_hp = 'No HP harus 9–15 digit (boleh diawali +).'

    if (!TIPE_MEMBERS.includes(tipeMember))
      next.tipe_member = 'Pilih salah satu tipe member.'

    return next
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const nextErrors = validate()
    setErrors(nextErrors)

    if (Object.keys(nextErrors).length > 0) {
      const firstKey = Object.keys(nextErrors)[0]
      document.getElementById('fp-' + firstKey)?.focus()
      return
    }

    onSave(
      {
        nama: nama.trim(),
        email: email.trim().toLowerCase(),
        no_hp: noHp.trim(),
        tipe_member: tipeMember,
      },
      pelanggan?.id ?? null,
    )
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      labelledBy="dlg-pelanggan-title"
      panelClassName="w-[min(560px,calc(100vw-32px))] p-0"
    >
      <div className="flex items-start justify-between gap-3 border-b border-line bg-[#fffdf8] px-[22px] pb-3.5 pt-5 max-[560px]:px-4">
        <h2
          className="m-0 font-display text-[26px] leading-tight"
          id="dlg-pelanggan-title"
        >
          {pelanggan ? 'Ubah Pelanggan' : 'Tambah Pelanggan'}
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup dialog"
          disabled={busy}
          className="-mr-1.5 -mt-1.5 grid size-11 flex-none cursor-pointer place-items-center rounded-lg border border-transparent bg-transparent text-muted transition-colors hover:bg-[#f3e8d4] hover:text-brown focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rust disabled:cursor-progress disabled:opacity-60 motion-reduce:transition-none"
        >
          <CloseIcon />
        </button>
      </div>

      <form id="form-pelanggan" noValidate onSubmit={handleSubmit}>
        <div className="px-[22px] pb-1.5 pt-[18px] max-[560px]:px-4">
          {pelanggan && (
            <p className="mb-4 inline-block rounded-md bg-sky-chip px-2.5 py-1 text-xs font-bold tabular-nums tracking-[.04em] text-navy">
              ID pelanggan terdaftar
            </p>
          )}

          <div className="mb-[18px]">
            <label htmlFor="fp-nama" className={LABEL_CLASS}>
              Nama pelanggan
            </label>
            <input
              ref={namaRef}
              type="text"
              id="fp-nama"
              name="nama"
              autoComplete="name"
              placeholder="Contoh: Budi Santoso"
              maxLength={100}
              aria-describedby="fp-nama-help fp-nama-err"
              aria-invalid={errors.nama ? 'true' : undefined}
              value={nama}
              onChange={(event) => setNama(event.target.value)}
              onBlur={() => {
                const nextErrors = validate()
                setErrors((prev) => ({ ...prev, nama: nextErrors.nama }))
              }}
              className={FIELD_CLASS}
            />
            <p className="mt-1.5 text-[12.5px] text-muted" id="fp-nama-help">
              2–100 karakter.
            </p>
            {errors.nama && (
              <p className={ERROR_CLASS} id="fp-nama-err" role="alert">
                {errors.nama}
              </p>
            )}
          </div>

          <div className="mb-[18px]">
            <label htmlFor="fp-email" className={LABEL_CLASS}>
              Email
            </label>
            <input
              type="email"
              id="fp-email"
              name="email"
              autoComplete="email"
              placeholder="nama@email.com"
              aria-describedby="fp-email-help fp-email-err"
              aria-invalid={errors.email ? 'true' : undefined}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              onBlur={() => {
                const nextErrors = validate()
                setErrors((prev) => ({ ...prev, email: nextErrors.email }))
              }}
              className={FIELD_CLASS}
            />
            <p className="mt-1.5 text-[12.5px] text-muted" id="fp-email-help">
              Harus unik — satu email untuk satu pelanggan.
            </p>
            {errors.email && (
              <p className={ERROR_CLASS} id="fp-email-err" role="alert">
                {errors.email}
              </p>
            )}
          </div>

          <div className="mb-[18px]">
            <label htmlFor="fp-no_hp" className={LABEL_CLASS}>
              No HP
            </label>
            <input
              type="tel"
              id="fp-no_hp"
              name="no_hp"
              autoComplete="tel"
              inputMode="tel"
              placeholder="Contoh: 081234567890"
              aria-describedby="fp-no_hp-help fp-no_hp-err"
              aria-invalid={errors.no_hp ? 'true' : undefined}
              value={noHp}
              onChange={(event) => setNoHp(event.target.value)}
              onBlur={() => {
                const nextErrors = validate()
                setErrors((prev) => ({ ...prev, no_hp: nextErrors.no_hp }))
              }}
              className={FIELD_CLASS}
            />
            <p className="mt-1.5 text-[12.5px] text-muted" id="fp-no_hp-help">
              9–15 digit, boleh diawali + (contoh: +62 812-3456-7890).
            </p>
            {errors.no_hp && (
              <p className={ERROR_CLASS} id="fp-no_hp-err" role="alert">
                {errors.no_hp}
              </p>
            )}
          </div>

          <div className="mb-[18px]">
            <label htmlFor="fp-tipe_member" className={LABEL_CLASS}>
              Tipe member
            </label>
            <select
              id="fp-tipe_member"
              name="tipe_member"
              aria-describedby="fp-tipe_member-err"
              aria-invalid={errors.tipe_member ? 'true' : undefined}
              value={tipeMember}
              onChange={(event) =>
                setTipeMember(event.target.value as TipeMember)
              }
              className={FIELD_CLASS}
            >
              {TIPE_MEMBERS.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
            {errors.tipe_member && (
              <p className={ERROR_CLASS} id="fp-tipe_member-err" role="alert">
                {errors.tipe_member}
              </p>
            )}
          </div>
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
            id="btn-simpan-pelanggan"
            disabled={busy}
            aria-busy={busy || undefined}
            className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-lg border border-rust bg-rust px-[18px] py-2.5 text-[15px] font-semibold text-white transition-colors hover:border-rust-dark hover:bg-rust-dark focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-brown disabled:cursor-progress disabled:opacity-70 motion-reduce:transition-none max-[560px]:flex-1"
          >
            <CheckIcon />
            {busy
              ? 'Menyimpan…'
              : pelanggan
                ? 'Simpan perubahan'
                : 'Simpan pelanggan'}
          </button>
        </div>
      </form>
    </Dialog>
  )
}
