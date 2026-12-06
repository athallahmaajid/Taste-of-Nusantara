import { useState, type FormEvent } from 'react'

// Alamat backend. Ganti lewat VITE_API_BASE saat deploy.
const API_BASE = import.meta.env.VITE_API_BASE ?? 'http://localhost:3000'

interface ReservationForm {
  nama: string
  tanggal: string
  jam: string
  jumlah_orang: string
}

type Status =
  | { kind: 'ok'; message: string }
  | { kind: 'err'; message: string }
  | null

const EMPTY_FORM: ReservationForm = {
  nama: '',
  tanggal: '',
  jam: '',
  jumlah_orang: '',
}

const INPUT_CLASS =
  'w-full bg-[#FDF8E8] border border-gray-300 rounded px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-500'

export function ReservationSection() {
  const [form, setForm] = useState<ReservationForm>(EMPTY_FORM)
  const [status, setStatus] = useState<Status>(null)
  const [submitting, setSubmitting] = useState(false)

  function update<K extends keyof ReservationForm>(key: K, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const nama = form.nama.trim()
    const tanggal = form.tanggal
    const jam = form.jam
    const jumlahOrang = Number(form.jumlah_orang)

    if (!nama || !tanggal || !jam || !form.jumlah_orang) {
      setStatus({
        kind: 'err',
        message: 'Validasi Gagal: Harap isi semua data reservasi terlebih dahulu.',
      })
      return
    }

    if (!Number.isFinite(jumlahOrang) || jumlahOrang < 1 || jumlahOrang > 20) {
      setStatus({
        kind: 'err',
        message: 'Validasi Gagal: Kapasitas reservasi adalah 1 hingga maksimal 20 orang.',
      })
      return
    }

    setSubmitting(true)
    setStatus(null)

    try {
      const response = await fetch(`${API_BASE}/api/reservations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nama,
          tanggal,
          jam,
          jumlah_orang: jumlahOrang,
        }),
      })

      const body = (await response.json().catch(() => ({}))) as {
        message?: string
      }

      if (!response.ok) {
        throw new Error(body.message || 'Reservasi ditolak server.')
      }

      setForm(EMPTY_FORM)
      setStatus({
        kind: 'ok',
        message: `Reservasi berhasil! Terima kasih, ${nama}. Reservasi untuk ${jumlahOrang} orang pada tanggal ${tanggal} jam ${jam} sudah kami terima.`,
      })
    } catch (error) {
      setStatus({
        kind: 'err',
        message:
          'Reservasi gagal: ' +
          (error instanceof Error ? error.message : 'Terjadi kesalahan.'),
      })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section
      id="reservasi"
      className="-mx-4 my-16 scroll-mt-20 bg-[#1A365D] px-8 py-16 text-white md:px-20 lg:px-40"
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-12 md:flex-row">
        <div className="flex flex-col justify-center md:w-1/2">
          <p className="mb-2 text-sm font-semibold uppercase tracking-wider text-yellow-500">
            Reservasi Meja
          </p>
          <h2 className="mb-4 font-serif text-4xl font-bold">Amankan meja Anda</h2>
          <p className="mb-8 text-sm leading-relaxed text-gray-300">
            Isi data di samping. Kami menyiapkan meja sesuai jumlah tamu dan jam
            kedatangan.
          </p>

          <div className="space-y-6">
            <div className="border-b border-gray-600 pb-4">
              <h3 className="mb-1 font-bold">Jam buka</h3>
              <p className="text-sm text-gray-300">Setiap hari, 10.00 - 21.00 WIB</p>
            </div>
            <div className="border-b border-gray-600 pb-4">
              <h3 className="mb-1 font-bold">Kapasitas</h3>
              <p className="text-sm text-gray-300">Maksimal 20 orang per reservasi</p>
            </div>
            <div>
              <h3 className="mb-1 font-bold">Konfirmasi</h3>
              <p className="text-sm text-gray-300">
                Reservasi divalidasi di halaman ini sebelum dikirim
              </p>
            </div>
          </div>
        </div>

        <div className="md:w-1/2">
          <div className="rounded-lg bg-white p-8 text-gray-800 shadow-xl">
            <form id="formReservasi" onSubmit={handleSubmit} noValidate>
              {status && (
                <p
                  role="status"
                  aria-live="polite"
                  className={
                    'mb-4 rounded-lg border px-3 py-2 text-sm leading-relaxed ' +
                    (status.kind === 'ok'
                      ? 'border-[#a6d0a1] bg-[#f2f9f1] text-[#1c5420]'
                      : 'border-[#f0b3ae] bg-[#fdf3f2] text-[#8f1f17]')
                  }
                >
                  {status.message}
                </p>
              )}

              <div className="mb-4">
                <label
                  htmlFor="nama"
                  className="mb-2 block text-xs font-bold uppercase text-gray-700"
                >
                  Nama Lengkap
                </label>
                <input
                  type="text"
                  id="nama"
                  name="nama"
                  placeholder="Nama Anda"
                  className={INPUT_CLASS}
                  value={form.nama}
                  onChange={(event) => update('nama', event.target.value)}
                />
              </div>

              <div className="mb-4 flex gap-4">
                <div className="w-1/2">
                  <label
                    htmlFor="tanggal"
                    className="mb-2 block text-xs font-bold uppercase text-gray-700"
                  >
                    Tanggal
                  </label>
                  <input
                    type="date"
                    id="tanggal"
                    name="tanggal"
                    className={INPUT_CLASS + ' text-gray-500'}
                    value={form.tanggal}
                    onChange={(event) => update('tanggal', event.target.value)}
                  />
                </div>
                <div className="w-1/2">
                  <label
                    htmlFor="jam"
                    className="mb-2 block text-xs font-bold uppercase text-gray-700"
                  >
                    Jam Kedatangan
                  </label>
                  <input
                    type="time"
                    id="jam"
                    name="jam"
                    className={INPUT_CLASS + ' text-gray-500'}
                    value={form.jam}
                    onChange={(event) => update('jam', event.target.value)}
                  />
                </div>
              </div>

              <div className="mb-6">
                <label
                  htmlFor="jumlah_orang"
                  className="mb-2 block text-xs font-bold uppercase text-gray-700"
                >
                  Jumlah Orang
                </label>
                <input
                  type="number"
                  id="jumlah_orang"
                  name="jumlah_orang"
                  placeholder="Contoh: 4"
                  min={1}
                  max={20}
                  className={INPUT_CLASS}
                  value={form.jumlah_orang}
                  onChange={(event) => update('jumlah_orang', event.target.value)}
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded bg-[#A04523] py-3 text-sm font-bold text-white transition duration-300 hover:bg-[#85371a] disabled:cursor-progress disabled:opacity-70"
              >
                {submitting ? 'Mengirim…' : 'Kirim Reservasi'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </section>
  )
}
