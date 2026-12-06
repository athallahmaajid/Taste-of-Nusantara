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
| `/katalog`     | Katalog 15 menu, filter kategori, detail menu, tambah ke pesanan    |
| `/pesanan`     | Ringkasan pesanan, ubah jumlah, checkout QRIS / Cash                |
| `/auth`        | Masuk & daftar akun (validasi form, kekuatan kata sandi, sesi)      |
| `/kelola-menu` | CRUD menu admin, pencarian, filter, urutan, pagination, reset data |

## Data & penyimpanan

Aplikasi tetap berjalan tanpa server, sama seperti versi statis:

- `resto_menus_v1` — data menu yang dikelola di halaman admin.
- `resto_session` — sesi akun yang sedang masuk.
- `cart` dan `cart_prices` — isi keranjang dan harga tersimpan.

Form reservasi mengirim `POST` ke `http://localhost:3000/api/reservations`.
Ubah alamat backend dengan variabel lingkungan:

```bash
VITE_API_BASE=https://api.contoh.com npm run dev
```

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
- Katalog menampilkan seluruh 15 menu seed, termasuk satu menu berstatus
  nonaktif, sama seperti versi sebelumnya.
