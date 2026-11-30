# BETA — Bersih, Tertata dan Aman

Aplikasi web untuk mengelola operasional petugas kebersihan (OB) dan keamanan (satpam) di **Badan Pusat Statistik (BPS) Kota Sukabumi**. Admin mengatur data master dan jadwal penugasan, pengawas memantau pekerjaan dan memberi penilaian, dan semua hasilnya bisa dilihat sebagai laporan.

## Fitur

**Admin**
- Dashboard statistik (jumlah area, user, dan penugasan)
- Kelola Pengguna — nama, NIP, email, No. WhatsApp, username, role, status
- Kelola Area/Ruangan, Shift, Tugas, Petugas OB, dan Satpam
- Laporan kebersihan dengan filter tanggal, grafik, ekspor Excel dan cetak PDF
- Pengaturan akun dan riwayat login

**User / Pengawas**
- Dashboard tugas hari ini per shift
- Penugasan OB ke ruangan dan tugas tertentu dalam periode tertentu
- Pengawasan dan penilaian (hijau / kuning / merah), status kehadiran, foto bukti
- Profil, foto profil, dan ganti password

**Umum**
- Login dengan JWT, akses dibatasi berdasarkan role (`admin` / `user`)
- Tampilan responsif: di HP, menu admin berubah menjadi drawer

## Teknologi

| Bagian | Teknologi |
| --- | --- |
| Frontend | React 19, Vite 6, React Router 7, Axios, Recharts, ExcelJS, React Icons |
| Backend | Node.js, Express 5, JWT, bcrypt, Multer |
| Database | MySQL 8 / MariaDB 10.4+ |
| Deploy | PM2, Nginx (CloudPanel), Cloudflare Tunnel |

## Struktur Folder

```text
.
├── backend/
│   ├── server.js              # Start server + migrasi kolom otomatis
│   ├── sql/DB.db              # Skema database (teks SQL)
│   ├── .env.example           # Contoh konfigurasi environment
│   └── src/
│       ├── app.js             # Express app, CORS, route API, serve frontend/dist
│       ├── config/            # Koneksi database & konfigurasi upload
│       ├── controller/        # Logika tiap endpoint
│       ├── models/            # Query database
│       ├── middleware/        # Cek token JWT & hak akses admin
│       ├── routes/            # Definisi URL API
│       ├── upload/            # Foto yang diunggah (tidak di-commit)
│       └── utils/addUser.js   # Membuat akun lewat terminal
├── frontend/
│   └── src/
│       ├── components/        # Sidebar, topbar, FormModal, route guard
│       ├── context/           # AuthContext (login/session)
│       ├── pages/             # Halaman user & admin
│       ├── service/api.js     # Client Axios + fungsi API
│       └── utils/
├── docs/                      # Penjelasan program
└── postman/                   # Koleksi Postman untuk uji API
```

## Menjalankan di Lokal

### Prasyarat
- Node.js 18 atau lebih baru
- MySQL / MariaDB (misalnya lewat XAMPP)

### 1. Database
1. Buat database kosong, misalnya `bps`.
2. Impor skema `backend/sql/DB.db` lewat phpMyAdmin (tab **Impor**) atau:
   ```bash
   mysql -u root -p bps < backend/sql/DB.db
   ```

### 2. Backend
```bash
cd backend
cp .env.example .env      # lalu isi DB_*, JWT_SECRET, PORT, FRONTEND_ORIGIN
npm install
node src/utils/addUser.js # buat akun admin pertama (pilih role: admin)
npm run dev               # server di http://localhost:5001
```

Saat start, server otomatis menambahkan kolom yang belum ada (misalnya `users.status`, `users.nip`, `users.no_whatsapp`), jadi database lama tetap bisa dipakai.

### 3. Frontend
```bash
cd frontend
npm install
```

Buat file `frontend/.env.local` yang mengarah ke backend:
```env
VITE_API_URL=http://localhost:5001/api
```

Lalu jalankan:
```bash
npm run dev               # buka http://localhost:5173
```

## Konfigurasi Environment (backend/.env)

| Variabel | Keterangan |
| --- | --- |
| `PORT` | Port backend (default `5001`) |
| `HOST` | Alamat yang didengarkan. `::` menerima IPv4 dan IPv6 |
| `NODE_ENV` | `development` / `production` |
| `FRONTEND_ORIGIN` | Domain frontend untuk CORS (pisahkan dengan koma) |
| `JWT_SECRET` | Kunci rahasia token login — gunakan string acak yang panjang |
| `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` | Koneksi database |

File `.env` berisi password, jadi **jangan di-commit** (sudah ada di `.gitignore`).

## Build & Deploy

Di produksi, backend juga menyajikan hasil build frontend (`frontend/dist`), sehingga cukup **satu proses Node** dan frontend memanggil API lewat `/api` di domain yang sama.

```bash
# di komputer lokal
cd frontend
npm run build             # menghasilkan frontend/dist (memakai .env.production: VITE_API_URL=/api)
```

Di server:
1. Upload folder `backend` (tanpa `node_modules` dan `.env`) dan `frontend/dist`.
2. Buat `backend/.env` sesuai server.
3. Pasang dependency dan jalankan dengan PM2:
   ```bash
   cd backend
   PUPPETEER_SKIP_DOWNLOAD=true npm ci --omit=dev
   pm2 start server.js --name server
   pm2 save
   ```
4. Pastikan port aplikasi di Nginx/CloudPanel atau tujuan Cloudflare Tunnel sama dengan `PORT` di `.env`.
5. Cek: `curl -I http://127.0.0.1:5001/` harus mengembalikan `200 OK`.

Untuk memperbarui tampilan saja, cukup ganti isi `frontend/dist` — backend tidak perlu di-restart.

## API Singkat

Semua endpoint diawali `/api`. Endpoint selain login membutuhkan header `Authorization: Bearer <token>`.

| Prefix | Isi |
| --- | --- |
| `/api/auth` | Login, data user aktif (`/me`), upload foto profil, ganti password |
| `/api/admin` | Dashboard dan kelola pengguna (khusus admin) |
| `/api/area` | Kelola area/ruangan |
| `/api/shift` | Kelola shift |
| `/api/penugasan` | Penugasan, OB, satpam, tugas, laporan, aktivitas |

Koleksi lengkap ada di folder `postman/`, dan penjelasan rinci di [`docs/PENJELASAN_PROGRAM.md`](docs/PENJELASAN_PROGRAM.md).

## Lisensi

Proyek internal BPS Kota Sukabumi.
