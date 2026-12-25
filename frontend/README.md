# AHMAD FATHONI
# 202410370110444

# FlipPlay

Frontend web katalog Anime, Manga, Drama, dan Novel. Dibuat dengan HTML, JavaScript, dan Tailwind CSS v4, serta terhubung ke backend REST API (Laravel).

## Fitur

- Katalog publik dengan pencarian dan detail judul
- Register, login, dan logout
- Dashboard **creator**: tambah, ubah, dan hapus konten beserta thumbnail
- Dashboard **member** (`user`): koleksi Anime dan Manga

## Persiapan

Butuh Node.js dan backend FlipPlay yang berjalan (tidak termasuk di repo ini).

```bash
npm install
cp .env.example .env     # Windows: copy .env.example .env
# isi .env
npm run env              # membuat src/config.js
npm run build:css        # opsional, hanya jika class Tailwind diubah
```

Lalu buka `src/index.html` lewat web server lokal, misalnya:

```bash
npx serve src
```

Backend harus mengizinkan origin halaman ini (CORS). Ulangi `npm run env` setiap kali `.env` berubah.

## Environment

| Variabel | Keterangan |
| --- | --- |
| `API_BASE_URL` | Base URL backend. Default: `http://127.0.0.1:8000/api` |
| `TMDB_BASE_URL` | Base URL TMDB |
| `TMDB_IMAGE_BASE_URL` | Base URL poster TMDB |
| `TMDB_API_KEY` | API key TMDB |
| `BIGBOOK_BASE_URL` | URL pencarian Big Book API |
| `BIGBOOK_API_KEY` | API key Big Book API |

> Nilai-nilai ini terlihat di browser lewat `src/config.js`. Jangan simpan rahasia server di sini.

## Endpoint backend

**Base URL:** `http://127.0.0.1:8000/api`

Daftar ini disusun dari request yang dikirim frontend, bukan dari kode backend.

- Semua request mengirim `Accept: application/json`.
- Endpoint yang butuh login mengirim `Authorization: Bearer <access_token>`.

### Autentikasi

| Method | Path | Login | Body (JSON) |
| --- | --- | --- | --- |
| POST | `/auth/register` | Tidak | `name`, `email`, `password` |
| POST | `/auth/login` | Tidak | `email`, `password` |
| GET | `/auth/me` | Ya | - |
| POST | `/auth/logout` | Ya | - |

Register dan login diharapkan membalas:

```json
{ "access_token": "...", "user": { "id": 1, "name": "...", "email": "...", "role": "user" } }
```

Role yang dikenali: `user` dan `creator`. Jika `role` tidak ada di response, frontend mencarinya lewat `/auth/me`, klaim JWT, lalu endpoint koleksi.

### Konten

`{resource}` = `animes`, `mangas`, `dramas`, atau `novels`.

| Method | Path | Login | Keterangan |
| --- | --- | --- | --- |
| GET | `/{resource}?search=` | Tidak | Daftar, `search` opsional |
| GET | `/{resource}/{id}` | Tidak | Detail |
| POST | `/{resource}` | Creator | Tambah (`multipart/form-data`) |
| POST | `/{resource}/{id}` | Creator | Ubah, dengan field `_method=PUT` |
| DELETE | `/{resource}/{id}` | Creator | Hapus |

Field form:

| Field | Wajib saat tambah | Aturan di frontend |
| --- | --- | --- |
| `title` | Ya | Maks. 255 karakter |
| `genre` | Ya | Maks. 100 karakter |
| `total_episode` (anime, drama) | Ya | Bilangan bulat, minimal 0 |
| `total_chapter` (manga, novel) | Ya | Bilangan bulat, minimal 0 |
| `release_year` | Tidak | 1900-2100 |
| `synopsis` | Tidak | - |
| `file_path` | Tidak | JPG, JPEG, PNG, atau WEBP, maks. 10 MB |

Saat mengubah data, hanya field yang berubah yang dikirim.

Gambar dibaca dari `file_url`, `thumbnail_url`, atau `file_path` (menjadi `<origin backend>/storage/<file_path>`).

### Koleksi member

`{resource}` = `animes` atau `mangas`. `{userId}` = id user yang login.

| Method | Path | Keterangan |
| --- | --- | --- |
| GET | `/members/{userId}/collections` | Berisi `animes` dan `mangas` |
| POST | `/members/{userId}/{resource}/{id}` | Tambah ke koleksi |
| DELETE | `/members/{userId}/{resource}/{id}` | Hapus dari koleksi |

### Format response

Daftar boleh berupa array, `{ "data": [] }`, atau `{ "data": { "data": [] } }`. Detail boleh berupa objek atau `{ "data": {} }`.

Error:

```json
{ "message": "...", "errors": { "title": ["..."] } }
```

| Status | Arti |
| --- | --- |
| 401 | Sesi berakhir, diarahkan ke halaman login |
| 403 | Tidak punya akses |
| 404 | Data atau endpoint tidak ditemukan |
| 409 | Data sudah ada |
| 422 | Validasi gagal |
| 5xx | Kesalahan server |

## API eksternal

Dipakai `src/drama.js` dan `src/novel.js`. Kedua file ini **belum dimuat halaman mana pun**; halaman Drama dan Novel saat ini memakai backend.

| Method | URL | Parameter |
| --- | --- | --- |
| GET | `{TMDB_BASE_URL}/discover/tv` | `api_key`, `language`, `page`, `with_genres` |
| GET | `{TMDB_BASE_URL}/search/tv` | `api_key`, `language`, `page`, `query` |
| GET | `{BIGBOOK_BASE_URL}` | `api-key`, `query`, `genre` |

## Struktur

```
.
├── assets/          gambar
├── src/             halaman HTML, script, dan CSS
│   ├── app.js       API client, sesi, dan komponen UI
│   ├── auth.js      login dan register
│   ├── catalog.js   halaman katalog
│   ├── dashboard.js dashboard creator dan member
│   └── config.js    dibuat otomatis dari .env
├── build-env.js     generator config.js
└── .env.example
```