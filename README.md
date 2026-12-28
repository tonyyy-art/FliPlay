## AHMAD FATHONI
## 202410370110444

# FlipPlay

Website frontend untuk katalog **Anime, Manga, Drama, dan Light Novel**. Data dan autentikasi berasal dari backend Laravel **FliRest**.

Dibuat dengan HTML, JavaScript (ES Modules), Tailwind CSS v4, dan server statis Node.js.

## Cara Menjalankan

### Prasyarat

- [Node.js](https://nodejs.org) versi **20.12 atau lebih baru**
- Backend **FliRest** sudah berjalan (bawaan: `http://127.0.0.1:8000`)

### Langkah

1. Buka terminal di folder proyek (folder yang berisi `server.js`).
2. Salin file konfigurasi:

   ```bash
   # Linux / macOS
   cp .env.example .env

   # Windows (Command Prompt)
   copy .env.example .env
   ```

3. Sesuaikan isi `.env`:

   | Variabel | Wajib | Contoh | Keterangan |
   |---|---|---|---|
   | `API_BASE_URL` | Ya | `http://127.0.0.1:8000/api` | URL API Laravel, termasuk port dan `/api` |
   | `PORT` | Tidak | `5500` | Port website FlipPlay (bawaan `5500`) |

4. Jalankan server (tidak perlu `npm install`):

   ```bash
   node server.js
   ```

5. Buka `http://localhost:5500` di browser.

Jalankan lewat `server.js`, bukan dengan membuka file HTML langsung atau memakai Live Server, karena `js/config.js` dibuat oleh server dari isi `.env`. Setelah mengubah `.env`, hentikan server (`Ctrl+C`) lalu jalankan lagi.

### Membangun Ulang CSS (opsional)

File `src/css/output.css` sudah tersedia. Bangun ulang hanya jika mengubah `main.css` atau class Tailwind di HTML/JS:

```bash
npm install --no-save tailwindcss@4.3.3 @tailwindcss/cli@4.3.3
npx @tailwindcss/cli -i ./src/css/main.css -o ./src/css/output.css --minify
```

Tambahkan `--watch` pada perintah kedua agar CSS dibangun otomatis saat ada perubahan.

### Kendala Umum

| Pesan / gejala | Solusi |
|---|---|
| `API_BASE_URL belum diisi` | Buat file `.env` dari `.env.example` |
| `Port 5500 sedang dipakai` | Ganti `PORT` di `.env` |
| `Tidak dapat terhubung ke server` | Pastikan backend berjalan, `API_BASE_URL` benar, dan CORS Laravel mengizinkan `http://localhost:5500` |
| Gambar thumbnail tidak muncul | Jalankan `php artisan storage:link` di backend |
| `npm start` / `npm install` gagal | Proyek belum memiliki `package.json`; gunakan `node server.js` |

## Fitur

### Pengunjung (tanpa login)

- Landing page dengan bagian Hero, Fitur, Konten, dan Kontak
- Katalog Anime, Manga, Drama, dan Novel
- Pencarian judul dan filter genre
- Detail konten (genre, jumlah episode/chapter, tahun rilis, sinopsis)
- Registrasi dan login, dengan validasi form dan tombol lihat password

### Member (role `user`)

- Dashboard ringkasan jumlah koleksi
- Tambah dan hapus konten dari koleksi pribadi
- Halaman **Koleksi Saya** per jenis konten
- Halaman **Jelajahi** dengan pencarian

### Creator (role `creator`)

- Creator Studio: jumlah konten per kategori dan konten terakhir ditambahkan
- Tambah, edit, dan hapus Anime, Manga, Drama, dan Novel
- Pencarian berdasarkan judul atau genre
- Unggah thumbnail (JPG, JPEG, PNG, WEBP; maks. 10 MB) dengan pratinjau

### Umum

- Tampilan responsif untuk desktop dan mobile
- Notifikasi (toast), dialog konfirmasi, serta status memuat, kosong, dan gagal
- Sesi login memakai token Bearer; otomatis kembali ke halaman login jika sesi berakhir

### Belum Berfungsi

- Formulir **Kontak** belum mengirim pesan ke mana pun.
- Pemutar video dan pembaca manga/novel belum tersedia.
- Angka statistik di landing page (1K+, 5K+, 50K+) adalah teks statis.

## Struktur Folder

```text
FlipPlay/
├── assets/                 # Gambar untuk landing page dan halaman login
│   ├── anime.jpeg
│   ├── anime.svg
│   ├── drama.jpeg
│   ├── hero.jpg
│   ├── manga.jpeg
│   └── novel.jpeg
├── src/
│   ├── css/
│   │   ├── main.css        # Sumber Tailwind: tema warna, font, animasi
│   │   └── output.css      # Hasil build yang dipakai halaman
│   ├── js/
│   │   ├── api.js          # Komunikasi API, sesi login, penentuan role
│   │   ├── app.js          # Komponen bersama: ikon, toast, modal, kartu
│   │   ├── auth.js         # Logika login dan registrasi
│   │   ├── catalog.js      # Halaman katalog publik
│   │   ├── dashboard.js    # Dashboard member dan creator
│   │   └── home.js         # Menu samping landing page
│   ├── index.html          # Landing page
│   ├── anime.html          # Katalog Anime
│   ├── manga.html          # Katalog Manga
│   ├── drama.html          # Katalog Drama
│   ├── novel.html          # Katalog Novel
│   ├── login.html
│   ├── register.html
│   └── dashboard.html
├── .env.example            # Contoh konfigurasi
├── package-lock.json
└── server.js               # Server statis Node.js
```

`js/config.js` tidak ada di folder karena dibuat otomatis oleh `server.js`. Server hanya menyajikan isi `src/` dan `assets/`, sehingga `.env` tidak bisa diakses dari browser.

## Catatan Implementasi

Endpoint backend yang dipakai, relatif terhadap `API_BASE_URL`. `{resource}` adalah `animes`, `mangas`, `dramas`, atau `novels`.

| Method | Endpoint | Fungsi |
|---|---|---|
| POST | `/auth/register` | Daftar (`name`, `email`, `password`) |
| POST | `/auth/login` | Login (`email`, `password`) |
| GET | `/auth/me` | Data akun aktif |
| POST | `/auth/logout` | Keluar |
| GET | `/{resource}?search=` | Daftar dan pencarian |
| GET | `/{resource}/{id}` | Detail |
| POST | `/{resource}` | Tambah (`multipart/form-data`) |
| POST | `/{resource}/{id}` dengan `_method=PUT` | Edit |
| DELETE | `/{resource}/{id}` | Hapus |
| GET | `/members/{userId}/collections` | Lihat koleksi |
| POST | `/members/{userId}/{resource}/{id}` | Tambah ke koleksi |
| DELETE | `/members/{userId}/{resource}/{id}` | Hapus dari koleksi |

**Field konten:** `title`, `genre`, `synopsis`, `release_year`, `file_path` (thumbnail), serta `total_episode` (Anime, Drama) atau `total_chapter` (Manga, Novel).

Respons login dan registrasi diharapkan berisi `access_token` dan `user`.

# FliRest API Documentation

Dokumentasi endpoint REST API untuk backend **FliRest** berbasis Laravel. Dokumentasi ini mengikuti implementasi pada `routes/api.php`, controller, Form Request, dan API Resource yang tersedia pada arsip project.

> **Catatan versi:** Dokumentasi ini menggabungkan API awal pada arsip project dengan modifikasi fitur Drama, Novel, serta penambahan dan penghapusan Drama/Novel pada koleksi member yang dibahas setelahnya. Pastikan route, model, migration, resource, dan controller hasil modifikasi sudah diterapkan pada source code sebelum endpoint diuji.

---

## 1. Informasi Umum

| Item | Keterangan |
|---|---|
| Framework | Laravel |
| Base URL lokal | `http://127.0.0.1:8000/api` |
| Format request | JSON atau multipart/form-data untuk upload gambar |
| Format response | JSON |
| Autentikasi | Bearer Token (guard `auth:api`) |
| Role Creator | Mengelola Anime dan Manga |
| Role User | Mengelola koleksi Anime dan Manga |

Jalankan server lokal:

```bash
php artisan serve
```

Base URL yang digunakan pada contoh:

```text
http://127.0.0.1:8000/api
```

## 2. Header Request

### Endpoint publik

```http
Accept: application/json
Content-Type: application/json
```

### Endpoint yang membutuhkan autentikasi

```http
Accept: application/json
Authorization: Bearer YOUR_ACCESS_TOKEN
Content-Type: application/json
```

Untuk request yang mengunggah gambar, gunakan `multipart/form-data`. Postman akan mengatur `Content-Type` beserta boundary secara otomatis.

---

## 3. Ringkasan Endpoint

### Authentication

| Method | Endpoint | Akses | Keterangan |
|---|---|---|---|
| POST | `/auth/register` | Publik | Registrasi akun |
| POST | `/auth/login` | Publik | Login dan memperoleh token |
| GET | `/auth/me` | Login | Melihat akun yang sedang login |
| POST | `/auth/logout` | Login | Logout dan menginvalidasi token |

### Anime

| Method | Endpoint | Akses | Keterangan |
|---|---|---|---|
| GET | `/animes` | Publik | Daftar Anime |
| GET | `/animes/{anime}` | Publik | Detail Anime |
| POST | `/animes` | Creator | Menambahkan Anime |
| PUT | `/animes/{anime}` | Creator | Memperbarui Anime |
| PATCH | `/animes/{anime}` | Creator | Memperbarui sebagian data Anime |
| DELETE | `/animes/{anime}` | Creator | Menghapus Anime |

### Manga

| Method | Endpoint | Akses | Keterangan |
|---|---|---|---|
| GET | `/mangas` | Publik | Daftar Manga |
| GET | `/mangas/{manga}` | Publik | Detail Manga |
| POST | `/mangas` | Creator | Menambahkan Manga |
| PUT | `/mangas/{manga}` | Creator | Memperbarui Manga |
| PATCH | `/mangas/{manga}` | Creator | Memperbarui sebagian data Manga |
| DELETE | `/mangas/{manga}` | Creator | Menghapus Manga |

### Drama

| Method | Endpoint | Akses | Keterangan |
|---|---|---|---|
| GET | `/dramas` | Publik | Daftar Drama |
| GET | `/dramas/{drama}` | Publik | Detail Drama |
| POST | `/dramas` | Creator | Menambahkan Drama |
| PUT/PATCH | `/dramas/{drama}` | Creator | Memperbarui Drama |
| DELETE | `/dramas/{drama}` | Creator | Menghapus Drama |

### Novel

| Method | Endpoint | Akses | Keterangan |
|---|---|---|---|
| GET | `/novels` | Publik | Daftar Novel |
| GET | `/novels/{novel}` | Publik | Detail Novel |
| POST | `/novels` | Creator | Menambahkan Novel |
| PUT/PATCH | `/novels/{novel}` | Creator | Memperbarui Novel |
| DELETE | `/novels/{novel}` | Creator | Menghapus Novel |

### Collection

Semua endpoint Collection membutuhkan autentikasi dengan role `user`.

| Method | Endpoint | Keterangan |
|---|---|---|
| GET | `/members/{user}/collections` | Melihat koleksi seorang member |
| POST | `/members/{user}/animes/{anime}` | Menambahkan Anime ke koleksi |
| DELETE | `/members/{user}/animes/{anime}` | Menghapus Anime dari koleksi |
| POST | `/members/{user}/mangas/{manga}` | Menambahkan Manga ke koleksi |
| DELETE | `/members/{user}/mangas/{manga}` | Menghapus Manga dari koleksi |
| POST | `/members/{user}/dramas/{drama}` | Menambahkan Drama ke koleksi |
| DELETE | `/members/{user}/dramas/{drama}` | Menghapus Drama dari koleksi |
| POST | `/members/{user}/novels/{novel}` | Menambahkan Novel ke koleksi |
| DELETE | `/members/{user}/novels/{novel}` | Menghapus Novel dari koleksi |

---

## 4. Authentication

### 4.1 Register

Mendaftarkan akun baru. Role akun mengikuti nilai default yang ditetapkan pada model/database, karena endpoint register tidak menerima field `role`.

**Request**

```http
POST /auth/register
```

Body JSON:

```json
{
  "name": "Nama Pengguna",
  "email": "user@example.com",
  "password": "password123"
}
```

Validasi:
- `name`: wajib, string, maksimal 255 karakter.
- `email`: wajib, format email, harus unik pada tabel `users`.
- `password`: wajib, string, minimal 8 karakter.

**Response berhasil — HTTP 201**

```json
{
  "message": "Register berhasil",
  "user": {
    "id": 1,
    "name": "Nama Pengguna",
    "email": "user@example.com"
  },
  "access_token": "ACCESS_TOKEN",
  "token_type": "bearer",
  "expires_in": 3600
}
```

Nilai user dan masa berlaku token pada contoh hanya ilustrasi; nilai aktual mengikuti database dan konfigurasi JWT.

### 4.2 Login

Memverifikasi email dan password pengguna.

**Request**

```http
POST /auth/login
```

Body JSON:

```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

**Response berhasil — HTTP 200**

```json
{
  "message": "Login berhasil",
  "user": {
    "id": 1,
    "name": "Nama Pengguna",
    "email": "user@example.com"
  },
  "access_token": "ACCESS_TOKEN",
  "token_type": "bearer",
  "expires_in": 3600
}
```

**Response gagal — HTTP 401**

```json
{
  "message": "Email atau password salah"
}
```

Simpan `access_token` dan sertakan sebagai Bearer Token pada endpoint yang membutuhkan autentikasi.

### 4.3 Me

Mengambil informasi pengguna yang sedang login.

**Request**

```http
GET /auth/me
Authorization: Bearer ACCESS_TOKEN
```

**Response**

```json
{
  "user": {
    "id": 1,
    "name": "Nama Pengguna",
    "email": "user@example.com"
  }
}
```

### 4.4 Logout

Mengakhiri sesi token yang sedang digunakan.

**Request**

```http
POST /auth/logout
Authorization: Bearer ACCESS_TOKEN
```

**Response**

```json
{
  "message": "Logout berhasil"
}
```

---

## 5. Anime API

### 5.1 Menampilkan daftar Anime

Endpoint publik untuk mengambil semua data Anime. Data diurutkan dari yang terbaru. Pencarian berdasarkan judul dapat dilakukan melalui query parameter `search`.

**Request**

```http
GET /animes
GET /animes?search=naruto
```

**Response — HTTP 200**

```json
{
  "data": [
    {
      "id": 1,
      "title": "Naruto",
      "genre": "Action",
      "synopsis": "Kisah seorang ninja muda.",
      "total_episode": 220,
      "release_year": 2002,
      "file_path": "thumbnails/animes/naruto.jpg",
      "file_url": "http://127.0.0.1:8000/storage/thumbnails/animes/naruto.jpg",
      "created_at": "2026-01-01T10:00:00.000000Z",
      "updated_at": "2026-01-01T10:00:00.000000Z"
    }
  ]
}
```

Contoh data hanya ilustrasi. Field `users` juga disertakan oleh resource ketika relasi `users` dimuat.

### 5.2 Detail Anime

**Request**

```http
GET /animes/{anime}
```

Contoh:

```http
GET /animes/1
```

Response berisi satu objek Anime dengan struktur field seperti daftar Anime. Endpoint ini juga memuat relasi pengguna pada field `users`.

### 5.3 Menambahkan Anime

Hanya dapat dilakukan oleh pengguna dengan role `creator`.

**Request**

```http
POST /animes
Authorization: Bearer CREATOR_ACCESS_TOKEN
```

Gunakan `multipart/form-data` jika menyertakan thumbnail.

| Key | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `title` | string | Ya | Judul Anime, unik |
| `genre` | string | Ya | Genre, maksimal 100 karakter |
| `synopsis` | string | Tidak | Sinopsis |
| `total_episode` | integer | Ya | Jumlah episode, minimal 0 |
| `release_year` | integer | Tidak | Tahun 1900–2100 |
| `file_path` | file | Tidak | Gambar JPG, JPEG, PNG, atau WEBP; maksimal 10 MB |

Contoh form-data:

```text
title          = Naruto
genre          = Action
synopsis       = Kisah seorang ninja muda.
total_episode  = 220
release_year   = 2002
file_path      = [pilih file gambar]
```

**Response berhasil — HTTP 201**

Response menggunakan struktur `AnimeResource`, yang memuat data Anime termasuk `file_path` dan `file_url`.

### 5.4 Memperbarui Anime

**Request**

```http
PUT /animes/{anime}
```

atau:

```http
PATCH /animes/{anime}
```

Contoh:

```http
PATCH /animes/1
Authorization: Bearer CREATOR_ACCESS_TOKEN
```

Field yang dikirim mengikuti aturan validasi saat menambahkan Anime, tetapi seluruh field bersifat opsional pada update. Jika mengirim field, nilainya harus memenuhi aturan validasi. `title` harus tetap unik.

Jika mengunggah `file_path` baru, gambar lama akan dihapus dari public storage dan diganti dengan gambar baru. Untuk upload file pada Postman, gunakan `multipart/form-data`; pada beberapa konfigurasi, gunakan `POST` dengan method override `_method=PUT` jika pengiriman multipart PUT tidak terbaca.

### 5.5 Menghapus Anime

**Request**

```http
DELETE /animes/{anime}
Authorization: Bearer CREATOR_ACCESS_TOKEN
```

Contoh:

```http
DELETE /animes/1
```

Endpoint menghapus data Anime dan file thumbnail yang tersimpan jika ada.

**Response**

```json
{
  "message": "Anime berhasil dihapus."
}
```

---

## 6. Manga API

### 6.1 Menampilkan daftar Manga

**Request**

```http
GET /mangas
GET /mangas?search=one piece
```

Endpoint publik, data diurutkan dari yang terbaru dan dapat difilter berdasarkan judul melalui `search`.

**Response — HTTP 200**

```json
{
  "data": [
    {
      "id": 1,
      "title": "One Piece",
      "genre": "Adventure",
      "synopsis": "Petualangan mencari harta karun legendaris.",
      "total_chapter": 1100,
      "release_year": 1997,
      "file_path": "thumbnails/mangas/one-piece.jpg",
      "file_url": "http://127.0.0.1:8000/storage/thumbnails/mangas/one-piece.jpg",
      "created_at": "2026-01-01T10:00:00.000000Z",
      "updated_at": "2026-01-01T10:00:00.000000Z"
    }
  ]
}
```

Contoh data hanya ilustrasi. Field `users` disertakan ketika relasi pengguna dimuat.

### 6.2 Detail Manga

**Request**

```http
GET /mangas/{manga}
```

Contoh:

```http
GET /mangas/1
```

Response menggunakan struktur `MangaResource` dan menyertakan relasi `users`.

### 6.3 Menambahkan Manga

Hanya untuk role `creator`.

**Request**

```http
POST /mangas
Authorization: Bearer CREATOR_ACCESS_TOKEN
```

Gunakan `multipart/form-data` jika menyertakan thumbnail.

| Key | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `title` | string | Ya | Judul Manga, unik |
| `genre` | string | Ya | Genre, maksimal 100 karakter |
| `synopsis` | string | Tidak | Sinopsis |
| `total_chapter` | integer | Ya | Jumlah chapter, minimal 0 |
| `release_year` | integer | Tidak | Tahun 1900–2100 |
| `file_path` | file | Tidak | JPG, JPEG, PNG, WEBP; maksimal 10 MB |

Contoh form-data:

```text
title          = One Piece
genre          = Adventure
synopsis       = Petualangan mencari harta karun legendaris.
total_chapter  = 1100
release_year   = 1997
file_path      = [pilih file gambar]
```

Response berhasil menggunakan struktur `MangaResource` dengan status HTTP 201.

### 6.4 Memperbarui Manga

**Request**

```http
PUT /mangas/{manga}
PATCH /mangas/{manga}
```

Contoh:

```http
PATCH /mangas/1
Authorization: Bearer CREATOR_ACCESS_TOKEN
```

Field update bersifat opsional. Validasi field yang dikirim tetap mengikuti aturan penambahan Manga. Jika thumbnail baru diunggah, thumbnail lama akan dihapus dan diganti.

### 6.5 Menghapus Manga

**Request**

```http
DELETE /mangas/{manga}
Authorization: Bearer CREATOR_ACCESS_TOKEN
```

Contoh:

```http
DELETE /mangas/1
```

Data Manga dan thumbnail terkait akan dihapus.

**Response**

```json
{
  "message": "Manga berhasil dihapus."
}
```

---


---

## 7. Drama API

Endpoint Drama mengikuti pola CRUD Anime dan Manga. Endpoint baca bersifat publik, sedangkan penambahan, perubahan, dan penghapusan hanya untuk role `creator`.

### 7.1 Menampilkan daftar dan detail Drama

```http
GET /dramas
GET /dramas?search=judul
GET /dramas/{drama}
```

Query `search` digunakan untuk pencarian judul apabila fitur pencarian telah diterapkan pada `DramaController`.

### 7.2 Menambahkan Drama

```http
POST /dramas
Authorization: Bearer CREATOR_ACCESS_TOKEN
```

Gunakan `multipart/form-data` jika mengirim thumbnail.

| Key | Tipe | Keterangan |
|---|---|---|
| `title` | string | Judul Drama |
| `genre` | string | Genre |
| `synopsis` | string | Sinopsis (opsional) |
| `total_episode` | integer | Jumlah episode |
| `country` | string | Negara asal (opsional) |
| `release_year` | integer | Tahun rilis (opsional) |
| `file_path` | file | Thumbnail (opsional) |

Contoh form-data:

```text
title         = Contoh Drama
genre         = Romance
synopsis      = Sinopsis drama.
total_episode = 16
country       = Korea Selatan
release_year  = 2025
file_path     = [pilih file gambar]
```

### 7.3 Memperbarui dan menghapus Drama

```http
PUT /dramas/{drama}
PATCH /dramas/{drama}
DELETE /dramas/{drama}
```

Request update menggunakan field yang sama seperti proses tambah. Penghapusan endpoint CRUD menghapus record Drama; perilaku penghapusan thumbnail mengikuti implementasi `DramaController`.

---

## 8. Novel API

### 8.1 Menampilkan daftar dan detail Novel

```http
GET /novels
GET /novels?search=judul
GET /novels/{novel}
```

### 8.2 Menambahkan Novel

```http
POST /novels
Authorization: Bearer CREATOR_ACCESS_TOKEN
```

Gunakan `multipart/form-data` jika mengirim thumbnail.

| Key | Tipe | Keterangan |
|---|---|---|
| `title` | string | Judul Novel |
| `genre` | string | Genre |
| `synopsis` | string | Sinopsis (opsional) |
| `total_chapter` | integer | Jumlah chapter |
| `author` | string | Nama penulis (opsional) |
| `release_year` | integer | Tahun terbit (opsional) |
| `file_path` | file | Thumbnail (opsional) |

Contoh form-data:

```text
title         = Contoh Novel
genre         = Fantasy
synopsis      = Sinopsis novel.
total_chapter = 30
author        = Nama Penulis
release_year  = 2025
file_path     = [pilih file gambar]
```

### 8.3 Memperbarui dan menghapus Novel

```http
PUT /novels/{novel}
PATCH /novels/{novel}
DELETE /novels/{novel}
```

Request update menggunakan field yang sama seperti proses tambah. Perilaku penghapusan thumbnail mengikuti implementasi `NovelController`.

---

## 9. Collection API (Anime, Manga, Drama, Novel)

Endpoint Collection menggunakan middleware `auth:api` dan `role:user`. Operasi remove hanya melepas hubungan pada tabel pivot; data utama Drama atau Novel tidak dihapus dari tabel konten.

### 9.1 Melihat koleksi member

```http
GET /members/{user}/collections
Authorization: Bearer USER_ACCESS_TOKEN
```

Response koleksi setelah penambahan fitur:

```json
{
  "data": {
    "id": 1,
    "name": "Nama Pengguna",
    "animes": [],
    "mangas": [],
    "dramas": [],
    "novels": []
  }
}
```

Array akan berisi konten yang sudah ditambahkan oleh member.

### 9.2 Menambahkan Drama ke koleksi

```http
POST /members/{user}/dramas/{drama}
Authorization: Bearer USER_ACCESS_TOKEN
```

Contoh:

```http
POST /members/1/dramas/2
```

Tidak membutuhkan body.

Response berhasil (HTTP 201):

```json
{
  "message": "Drama berhasil ditambahkan ke koleksi.",
  "member_id": 1,
  "drama_id": 2
}
```

Jika Drama sudah ada di koleksi, API mengembalikan HTTP 409:

```json
{
  "message": "Drama sudah ada di koleksi member."
}
```

### 9.3 Menghapus Drama dari koleksi

```http
DELETE /members/{user}/dramas/{drama}
Authorization: Bearer USER_ACCESS_TOKEN
```

Contoh:

```http
DELETE /members/1/dramas/2
```

Response berhasil:

```json
{
  "message": "Drama berhasil dihapus dari koleksi.",
  "member_id": 1,
  "drama_id": 2
}
```

Jika Drama tidak terdaftar di koleksi member, API mengembalikan HTTP 404:

```json
{
  "message": "Drama tidak ditemukan dalam koleksi member."
}
```

### 9.4 Menambahkan Novel ke koleksi

```http
POST /members/{user}/novels/{novel}
Authorization: Bearer USER_ACCESS_TOKEN
```

Contoh:

```http
POST /members/1/novels/3
```

Response berhasil (HTTP 201):

```json
{
  "message": "Novel berhasil ditambahkan ke koleksi.",
  "member_id": 1,
  "novel_id": 3
}
```

Jika Novel sudah ada di koleksi, API mengembalikan HTTP 409:

```json
{
  "message": "Novel sudah ada di koleksi member."
}
```

### 9.5 Menghapus Novel dari koleksi

```http
DELETE /members/{user}/novels/{novel}
Authorization: Bearer USER_ACCESS_TOKEN
```

Contoh:

```http
DELETE /members/1/novels/3
```

Response berhasil:

```json
{
  "message": "Novel berhasil dihapus dari koleksi.",
  "member_id": 1,
  "novel_id": 3
}
```

Jika Novel tidak terdaftar di koleksi member, API mengembalikan HTTP 404:

```json
{
  "message": "Novel tidak ditemukan dalam koleksi member."
}
```

### 9.6 Ringkasan route Collection

| Method | Endpoint | Fungsi |
|---|---|---|
| GET | `/members/{user}/collections` | Melihat seluruh koleksi |
| POST | `/members/{user}/animes/{anime}` | Tambah Anime |
| DELETE | `/members/{user}/animes/{anime}` | Hapus Anime dari koleksi |
| POST | `/members/{user}/mangas/{manga}` | Tambah Manga |
| DELETE | `/members/{user}/mangas/{manga}` | Hapus Manga dari koleksi |
| POST | `/members/{user}/dramas/{drama}` | Tambah Drama |
| DELETE | `/members/{user}/dramas/{drama}` | Hapus Drama dari koleksi |
| POST | `/members/{user}/novels/{novel}` | Tambah Novel |
| DELETE | `/members/{user}/novels/{novel}` | Hapus Novel dari koleksi |

## 10. Collection API (Anime dan Manga awal)

> Bagian ini merupakan dokumentasi detail endpoint Anime dan Manga yang sudah ada pada versi awal. Endpoint Drama dan Novel dijelaskan pada bagian 7–9 di atas.

## 10. Collection API

Endpoint Collection menggunakan middleware `auth:api` dan `role:user`.

### 7.1 Melihat koleksi member

Mengambil koleksi Anime dan Manga milik member berdasarkan ID user.

**Request**

```http
GET /members/{user}/collections
Authorization: Bearer USER_ACCESS_TOKEN
```

Contoh:

```http
GET /members/1/collections
```

**Response**

```json
{
  "data": {
    "id": 1,
    "name": "Nama Pengguna",
    "animes": [],
    "mangas": []
  }
}
```

Isi array mengikuti data koleksi yang tersimpan. Bentuk resource mengikuti `UserResource`.

### 7.2 Menambahkan Anime ke koleksi

**Request**

```http
POST /members/{user}/animes/{anime}
Authorization: Bearer USER_ACCESS_TOKEN
```

Contoh:

```http
POST /members/1/animes/2
```

Tidak membutuhkan body.

**Response berhasil — HTTP 201**

```json
{
  "message": "Anime berhasil ditambahkan ke koleksi.",
  "member_id": 1,
  "anime_id": 2
}
```

Jika Anime sudah ada:

**Response — HTTP 409**

```json
{
  "message": "Anime sudah ada di koleksi member."
}
```

### 7.3 Menghapus Anime dari koleksi

**Request**

```http
DELETE /members/{user}/animes/{anime}
Authorization: Bearer USER_ACCESS_TOKEN
```

Contoh:

```http
DELETE /members/1/animes/2
```

**Response berhasil**

```json
{
  "message": "Anime berhasil dihapus dari koleksi."
}
```

Jika Anime tidak ditemukan dalam koleksi:

**Response — HTTP 404**

```json
{
  "message": "Anime tidak ditemukan dalam koleksi member."
}
```

### 7.4 Menambahkan Manga ke koleksi

**Request**

```http
POST /members/{user}/mangas/{manga}
Authorization: Bearer USER_ACCESS_TOKEN
```

Contoh:

```http
POST /members/1/mangas/2
```

Tidak membutuhkan body.

**Response berhasil — HTTP 201**

```json
{
  "message": "Manga berhasil ditambahkan ke koleksi.",
  "member_id": 1,
  "manga_id": 2
}
```

Jika Manga sudah ada:

**Response — HTTP 409**

```json
{
  "message": "Manga sudah ada di koleksi member."
}
```

### 7.5 Menghapus Manga dari koleksi

**Request**

```http
DELETE /members/{user}/mangas/{manga}
Authorization: Bearer USER_ACCESS_TOKEN
```

Contoh:

```http
DELETE /members/1/mangas/2
```

**Response berhasil**

```json
{
  "message": "Manga berhasil dihapus dari koleksi."
}
```

Jika Manga tidak ditemukan dalam koleksi:

**Response — HTTP 404**

```json
{
  "message": "Manga tidak ditemukan dalam koleksi member."
}
```

---

## 11. Validasi dan HTTP Status Code

| Status | Arti | Kondisi umum |
|---|---|---|
| 200 | OK | Request berhasil |
| 201 | Created | Data berhasil dibuat atau ditambahkan |
| 401 | Unauthorized | Token tidak valid, tidak ada, atau kredensial login salah |
| 403 | Forbidden | Pengguna tidak memiliki role yang dibutuhkan |
| 404 | Not Found | Data atau resource tidak ditemukan |
| 409 | Conflict | Anime/Manga sudah ada di koleksi |
| 422 | Unprocessable Entity | Data request tidak lolos validasi |

Contoh response validasi gagal:

```json
{
  "message": "Validation error",
  "errors": {
    "email": [
      "The email has already been taken."
    ]
  }
}
```

Pesan validasi aktual dapat mengikuti bahasa dan konfigurasi Laravel.

---

## 12. Upload dan Penyimpanan Thumbnail

Anime dan Manga menyimpan thumbnail pada public disk Laravel:

```text
storage/app/public/thumbnails/animes/
storage/app/public/thumbnails/mangas/
```

Jalankan perintah berikut agar file dapat diakses melalui URL publik:

```bash
php artisan storage:link
```

URL gambar dibentuk melalui field `file_url` pada API Resource:

```text
http://127.0.0.1:8000/storage/thumbnails/...
```

Ketentuan gambar:
- Format: JPG, JPEG, PNG, atau WEBP.
- Ukuran maksimum: 10 MB.
- Thumbnail lama dihapus ketika thumbnail baru berhasil diunggah pada proses update.
- Thumbnail terkait dihapus ketika data Anime atau Manga dihapus melalui endpoint DELETE.

---

## 13. Pengujian Menggunakan Postman

1. Jalankan Laravel dengan `php artisan serve`.
2. Buat akun melalui `POST /auth/register`.
3. Login melalui `POST /auth/login`.
4. Salin `access_token` dari response.
5. Tambahkan header `Authorization: Bearer ACCESS_TOKEN` untuk endpoint terlindungi.
6. Uji endpoint publik Anime dan Manga.
7. Gunakan akun dengan role `creator` untuk menguji CRUD Anime dan Manga.
8. Gunakan akun dengan role `user` untuk menguji Collection.

Pastikan akun yang digunakan memiliki role yang sesuai. Endpoint register tidak menyediakan pilihan role dalam validasinya; role mengikuti default database/model atau pengaturan aplikasi.

---

## 14. Catatan Implementasi

- Parameter `{anime}`, `{manga}`, dan `{user}` menggunakan implicit route model binding Laravel.
- Endpoint daftar Anime dan Manga mendukung pencarian judul menggunakan query `search`.
- Endpoint daftar saat ini mengambil seluruh hasil dan mengurutkan berdasarkan data terbaru; pagination belum diterapkan pada controller.
- Collection mendukung relasi Anime, Manga, Drama, dan Novel jika seluruh relasi model serta tabel pivot sudah diterapkan.
- Pastikan user hanya dapat mengelola koleksinya sendiri. Pada `CollectionController`, bandingkan ID `{user}` dengan ID pengguna terautentikasi sebelum menjalankan attach/detach.
- Pastikan konfigurasi autentikasi `auth:api`, middleware `role:creator` dan `role:user`, serta konfigurasi JWT sesuai dengan instalasi project.

---

## 15. Perintah Artisan yang Berguna

```bash
# Menjalankan server
php artisan serve

# Menjalankan migration
php artisan migrate

# Membuat symbolic link storage
php artisan storage:link

# Melihat seluruh route API
php artisan route:list --path=api

# Membersihkan cache konfigurasi
php artisan config:clear

# Membersihkan cache route
php artisan route:clear
```

---

**FliRest API** — Dokumentasi Authentication, Anime, Manga, Drama, Novel, dan Collection.
