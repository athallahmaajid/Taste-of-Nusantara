# Taste of Nusantara

Aplikasi web restoran masakan tradisional Indonesia. Versi ini adalah hasil
migrasi dari HTML/CSS/JS statis ke **React 19 + TypeScript + Vite 7 + Tailwind CSS v4**.

## Menjalankan

```bash
npm install
npm run dev      # http://localhost:5173
```

Perintah lain:

```bash
npm run typecheck  # cek TypeScript (strict)
npm run build      # typecheck + build produksi ke dist/
npm run preview    # pratinjau hasil build
```

## Halaman

| Route          | Isi                                                                 |
| -------------- | ------------------------------------------------------------------- |
| `/`            | Beranda: hero, reservasi meja, galeri dengan lightbox               |
| `/katalog`     | Katalog menu dari server, filter kategori, detail, tambah ke pesanan |
| `/pesanan`     | Ringkasan pesanan, ubah jumlah, checkout QRIS / Cash                |
| `/auth`        | Masuk & daftar akun (validasi form, kekuatan kata sandi, sesi)      |
| `/kelola-menu` | CRUD menu admin di server — **hanya bila sudah login**, pencarian, filter, urutan, pagination |
| `/kelola-pelanggan` | CRUD pelanggan admin di server — **hanya bila sudah login**, pencarian, filter member, pagination |
| `/kelola-reservasi` | Daftar reservasi khusus admin — **hanya bila sudah login**, pencarian, filter status/tanggal, detail |

## Backend

Menu dan reservasi terhubung ke backend di
<https://resto-backend-navy.vercel.app> (Express + Supabase). Kode backend
berada di repo terpisah [backend](https://github.com/athallahmaajid/resto-backend).

| Kebutuhan frontend | Endpoint backend                                  |
| ------------------ | ------------------------------------------------- |
| Daftar menu        | `GET /menu` (Bearer token)                    |
| Tambah menu        | `POST /menu` (Bearer token)                   |
| Ubah menu          | `PUT /menu/:id` (Bearer token)                |
| Hapus menu         | `DELETE /menu/:id` (Bearer token)             |
| Reservasi          | `POST /api/reservations` (publik, tanpa token)    |
| Daftar reservasi   | `GET /api/reservations` (Bearer token, admin)     |
| Daftar pelanggan   | `GET /api/pelanggan` (Bearer token)               |
| Tambah pelanggan   | `POST /api/pelanggan` (Bearer token)              |
| Ubah pelanggan     | `PUT /api/pelanggan/:id` (Bearer token)           |
| Hapus pelanggan    | `DELETE /api/pelanggan/:id` (Bearer token)        |
| Minta token        | `POST /api/auth/token` (clientId + clientSecret)  |

Token access berlaku 15 menit. Frontend menyimpan pasangan token di
`localStorage` (`resto_api_tokens_v1`), memperbaruinya lewat
`POST /api/auth/refresh`, dan memakai header `X-Access-Token` dari respons
backend saat middleware memperbarui token secara otomatis.

Salin `.env.example` menjadi `.env.local` lalu isi nilainya:

```bash
cp .env.example .env.local
# VITE_API_BASE=https://resto-backend-navy.vercel.app
# VITE_API_CLIENT_ID=...        # sama dengan API_CLIENT_ID di backend
# VITE_API_CLIENT_SECRET=...    # sama dengan API_CLIENT_SECRET di backend
```

> Kredensial client ikut ter-bundle ke browser, jadi ini hanya layak untuk
> aplikasi internal/demo — jangan dipakai untuk kredensial produksi sungguhan.
> Di server backend (Vercel), variabel `API_CLIENT_ID`, `API_CLIENT_SECRET`,
> dan `JWT_SECRET` juga harus diatur agar `POST /api/auth/token` berhasil.

Untuk pengembangan dengan backend lokal, arahkan `VITE_API_BASE` ke
`http://localhost:3000`.

## Data & penyimpanan

- Menu & reservasi: disimpan di server (Supabase melalui backend).
- `resto_session` — sesi akun yang sedang masuk. Halaman `/kelola-menu`
  dilindungi penjaga rute: belum login diarahkan ke `/auth` dan kembali ke
  halaman admin setelah berhasil masuk. Backend belum menyediakan endpoint
  akun pengguna, jadi sesi masih disimpan di peramban.
- `cart` dan `cart_prices` — isi keranjang dan harga tersimpan di peramban.
- `resto_api_tokens_v1` — pasangan token API untuk backend.

## Struktur

```
src/
  components/   komponen UI (navbar, galeri, dialog, kartu menu, dll.)
  context/      CartContext dan ToastContext
  data/         seed 15 menu
  lib/          format, storage, menu store, focus trap
  pages/        Home, Catalog, Cart, Auth, Admin
  index.css     token desain + gaya khusus Tailwind v4
public/img/     aset gambar yang disajikan aplikasi
legacy/         arsip versi HTML/CSS/JS sebelum migrasi
```

## Catatan migrasi

- Desain, token warna, dan perilaku interaksi dipertahankan.
- Legacy static version disimpan di `legacy/` untuk referensi dan tidak
  dipakai oleh build React.
- Data menu seed (`src/data/menuSeed.ts`) hanya dipakai sebagai referensi
  kategori dan cadangan historis; katalog sekarang menampilkan menu dari
  server, termasuk menu berstatus nonaktif, sama seperti versi sebelumnya.
