# Penjelasan Program BPS

## 1. Gambaran Umum

Program ini adalah aplikasi web untuk membantu pengelolaan operasional petugas kebersihan dan keamanan. Aplikasi menyediakan fasilitas untuk:

- autentikasi pengguna dan pengelolaan profil;
- dashboard pengguna dan dashboard admin;
- pengelolaan area, shift, ruangan, tugas, OB, dan satpam;
- pembuatan serta pengelolaan penugasan;
- pencatatan laporan pekerjaan, kehadiran, penilaian, dan foto;
- pemantauan aktivitas serta statistik operasional.

Nama proyek pada API adalah **API BETA**. Aplikasi terdiri dari dua bagian utama:

1. **Frontend**, yaitu antarmuka pengguna berbasis React dan Vite.
2. **Backend**, yaitu REST API berbasis Node.js dan Express yang terhubung ke database MySQL.

## 2. Arsitektur Aplikasi

```text
Pengguna/Admin
      |
      v
Frontend React + Vite
      |
      | HTTP/JSON, multipart/form-data
      v
Backend Node.js + Express
      |
      +-- Middleware CORS, autentikasi JWT, dan upload file
      +-- Routes dan controller
      +-- Model/query database
      |
      v
Database MySQL
```

Frontend berkomunikasi dengan backend menggunakan Axios. Token hasil login disimpan di `localStorage` dan otomatis dikirim melalui header `Authorization: Bearer <token>` pada setiap request API.

## 3. Struktur Folder Penting

### Backend

| Folder/File | Fungsi |
| --- | --- |
| `backend/server.js` | Menjalankan server HTTP, melakukan persiapan kolom database, dan menangani graceful shutdown. |
| `backend/src/app.js` | Membuat aplikasi Express, memasang CORS, parser request, static upload, dan seluruh route API. |
| `backend/src/config/db.js` | Membuat connection pool MySQL dan menyediakan wrapper query. |
| `backend/src/config/multerConfig.js` | Mengatur upload file menggunakan Multer. |
| `backend/src/routes/` | Mendefinisikan URL API dan menghubungkannya ke controller. |
| `backend/src/controller/` | Menangani request, validasi dasar, proses bisnis, dan response API. |
| `backend/src/models/` | Menjalankan query serta mengakses data aplikasi. |
| `backend/src/middleware/` | Memeriksa token JWT dan hak akses admin. |
| `backend/src/upload/` | Lokasi file yang diunggah, seperti foto profil dan foto laporan. |

### Frontend

| Folder/File | Fungsi |
| --- | --- |
| `frontend/src/main.jsx` | Entry point React, memasang router dan `AuthProvider`. |
| `frontend/src/App.jsx` | Mendefinisikan routing halaman user dan admin. |
| `frontend/src/context/AuthContext.jsx` | Mengelola login, logout, session, token, dan data user. |
| `frontend/src/service/api.js` | Menyediakan client Axios dan fungsi pemanggilan API. |
| `frontend/src/components/` | Komponen layout, sidebar, topbar, route protection, modal, dan editor foto. |
| `frontend/src/pages/` | Halaman dashboard, penugasan, pengawasan, laporan, pengaturan, dan manajemen data. |

## 4. Modul Fungsional

### 4.1 Autentikasi dan Profil

Pengguna dapat login menggunakan username dan password. Backend membuat token JWT setelah kredensial valid. Frontend menyimpan token dan data user, kemudian memulihkan session saat aplikasi dibuka kembali melalui endpoint `/api/auth/me`.

Fitur yang tersedia:

- login;
- melihat dan mengubah profil;
- upload foto profil;
- mengganti password;
- logout dengan menghapus token dan data user dari `localStorage`.

### 4.2 Hak Akses

Frontend menyediakan dua kelompok akses:

- **User**: dashboard, penugasan, pengawasan, profil, dan pengaturan.
- **Admin**: dashboard admin, area, shift, OB, satpam, tugas, user, laporan, dan pengaturan admin.

`ProtectedRoute` memastikan halaman yang membutuhkan login hanya dapat dibuka oleh user terautentikasi. `AdminRoute` membatasi halaman admin berdasarkan role `admin`.

Di backend, `authMiddleware` memvalidasi JWT. `adminMiddleware` memvalidasi JWT sekaligus memastikan `decoded.role === "admin"`.

### 4.3 Data Master

Admin dapat mengelola data yang menjadi dasar operasional:

- area;
- shift dan jam kerja;
- ruangan;
- daftar tugas;
- OB;
- satpam;
- akun pengguna.

Sebagian besar modul memiliki operasi CRUD berupa tambah, lihat, ubah, dan hapus.

### 4.4 Penugasan

Modul penugasan menyimpan pekerjaan yang harus dilakukan petugas dalam periode tertentu. Data penugasan dapat memuat tanggal awal, tanggal akhir, tugas, shift, ruangan, petugas OB, dan deskripsi.

Pada halaman `PenugasanOB`, data diubah ke format tampilan yang lebih mudah dibaca. Penugasan dengan tanggal akhir sebelum hari ini tidak ditampilkan sebagai penugasan aktif. Status tampilan menjadi:

- **Lengkap** jika detail pekerjaan, shift, dan nama OB telah terisi;
- **Belum** jika salah satu informasi tersebut belum terisi.

### 4.5 Laporan dan Penilaian

Petugas atau pengguna yang berwenang dapat membuat laporan berdasarkan penugasan. Laporan dapat menyimpan tanggal, status kehadiran, nilai, dan foto. Endpoint laporan menerima JSON biasa atau `multipart/form-data` jika menyertakan foto.

### 4.6 Dashboard dan Aktivitas

Dashboard admin mengambil statistik melalui endpoint `/api/admin/dashboard`. Sistem juga menyediakan pencatatan aktivitas, misalnya aktivitas login, yang dapat diambil dengan batas jumlah data tertentu.

## 5. Routing Frontend

| URL | Halaman | Akses |
| --- | --- | --- |
| `/login` | Login | Publik |
| `/dashboard` | Dashboard user | User login |
| `/penugasan` | Penugasan OB | User login |
| `/pengawasan` | Pengawasan | User login |
| `/profile` | Profil | User login |
| `/setting` | Pengaturan user | User login |
| `/admin` | Dashboard admin | Admin |
| `/admin/area` | Kelola area | Admin |
| `/admin/shift` | Kelola shift | Admin |
| `/admin/ob` | Kelola OB | Admin |
| `/admin/satpam` | Kelola satpam | Admin |
| `/admin/tugas` | Kelola tugas | Admin |
| `/admin/users` | Kelola user | Admin |
| `/admin/laporan` | Kelola laporan | Admin |
| `/admin/setting` | Pengaturan admin | Admin |

## 6. API Backend

Base URL lokal:

```text
http://localhost:5000/api
```

### Endpoint utama

| Modul | Endpoint |
| --- | --- |
| Auth | `/auth/login`, `/auth/me`, `/auth/upload-photo`, `/auth/password` |
| Admin | `/admin/dashboard`, `/admin/users` |
| Area | `/area` |
| Shift | `/shift` |
| Penugasan | `/penugasan` |
| OB | `/penugasan/ob/all` |
| Satpam | `/penugasan/satpam/all` |
| Ruangan | `/penugasan/ruangan/all` |
| Tugas | `/penugasan/tugas/all` |
| Laporan | `/penugasan/laporan/all` |
| Aktivitas | `/penugasan/aktivitas/all` |

Operasi detail setiap endpoint, contoh body, dan penggunaan Postman tersedia di [API_POSTMAN.md](API_POSTMAN.md).

Endpoint pemeriksaan kesehatan API:

```http
GET /api
```

Endpoint ini mengembalikan status API dan daftar route utama. Endpoint sederhana lainnya adalah:

```http
GET /test
```

## 7. Alur Login

```text
User membuka aplikasi
        |
        v
Mengisi username dan password
        |
        v
Frontend -> POST /api/auth/login
        |
        +-- Gagal: tampilkan pesan error
        |
        +-- Berhasil: simpan JWT dan data user
                         |
                         v
             Redirect berdasarkan role
                  admin -> /admin
                  user  -> /dashboard
```

Jika server mengembalikan status `401`, Axios client menghapus session lokal dan mengarahkan pengguna kembali ke `/login`.

## 8. Konfigurasi Environment

Backend membutuhkan variabel environment berikut:

| Variabel | Kegunaan |
| --- | --- |
| `PORT` | Port server backend, default `5000`. |
| `HOST` | Host server, default `0.0.0.0`. |
| `FRONTEND_ORIGIN` | Origin frontend yang diizinkan oleh CORS. |
| `JWT_SECRET` | Secret untuk menandatangani dan memvalidasi JWT. |
| `DB_USER` | Username MySQL. |
| `DB_HOST` | Host database MySQL. |
| `DB_NAME` | Nama database. |
| `DB_PASSWORD` | Password database. Nilai kosong tetap diperbolehkan oleh konfigurasi. |
| `DB_PORT` | Port MySQL. |

Frontend dapat menggunakan:

| Variabel | Kegunaan |
| --- | --- |
| `VITE_API_URL` | Base URL API. Jika tidak diisi, frontend menggunakan host browser pada port `5000` dengan suffix `/api`. |

Jangan menyimpan secret produksi ke dalam source control. Gunakan file `.env` lokal atau environment variable pada server deployment.

## 9. Cara Menjalankan di Lokal

### Menjalankan backend

Pastikan MySQL aktif dan database sudah tersedia, kemudian siapkan environment variable backend.

```powershell
cd backend
npm install
npm run dev
```

Untuk menjalankan tanpa mode development:

```powershell
cd backend
npm start
```

Backend secara default berjalan di `http://localhost:5000`.

### Menjalankan frontend

Buka terminal kedua:

```powershell
cd frontend
npm install
npm run dev
```

Frontend Vite biasanya tersedia di `http://localhost:5173`.

### Build frontend

```powershell
cd frontend
npm run build
```

Pemeriksaan lint:

```powershell
cd frontend
npm run lint
```

## 10. Upload File

File yang diunggah disimpan di folder `backend/src/upload/` dan disajikan secara statis melalui path:

```text
/uploads/<nama-file>
```

Upload foto profil menggunakan field form `foto` pada endpoint `/api/auth/upload-photo`. Upload foto laporan menggunakan field form `foto` pada endpoint `/api/penugasan/laporan` atau endpoint update laporan.

## 11. Catatan Teknis

- Backend menggunakan ES Modules karena `package.json` menetapkan `"type": "module"`.
- Database diakses memakai `mysql2/promise` dengan connection pool maksimal 10 koneksi.
- Wrapper query database membantu mengonversi placeholder `$1`, `$2`, dan seterusnya ke placeholder MySQL `?`.
- Backend menyiapkan kolom status tertentu saat startup melalui fungsi `ensureUserStatusColumn()` dan `ensureOBStatusColumn()`.
- CORS mengizinkan origin frontend yang dikonfigurasi serta beberapa host jaringan lokal/private.
- Request JSON dibatasi hingga `10mb`, sedangkan request form URL-encoded juga diproses oleh Express.
- Belum terdapat test otomatis yang dijalankan oleh script backend; script `test` saat ini hanya mengembalikan pesan bahwa test belum tersedia.
- Endpoint CRUD area, shift, dan sebagian endpoint penugasan saat ini didefinisikan tanpa middleware autentikasi di route. Jika aplikasi digunakan di lingkungan produksi, aturan autentikasi dan otorisasi endpoint tersebut perlu ditinjau kembali.

## 12. Pengujian API dengan Postman

Urutan pemeriksaan yang disarankan:

1. Jalankan backend.
2. Panggil `GET http://localhost:5000/api` untuk memastikan API aktif.
3. Panggil `POST /api/auth/login` untuk mendapatkan token.
4. Simpan token sebagai Bearer Token pada request yang membutuhkan autentikasi.
5. Uji endpoint admin setelah login sebagai user dengan role `admin`.
6. Uji endpoint data master, penugasan, dan laporan.

Koleksi Postman tersedia di folder `postman/`, sedangkan panduan manual tersedia di [API_POSTMAN.md](API_POSTMAN.md).
