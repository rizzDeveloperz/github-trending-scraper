# GitHub Trending

Starter scraper untuk daftar repositori trending GitHub.

Sumber: **GitHub Trending (github.com/trending)**. Proyek ini independen dan tidak berafiliasi dengan pihak ketiga.

## Isi

- [Fitur](#fitur)
- [Syarat](#syarat)
- [Cara cepat](#cara-cepat)
- [Output](#output)
- [Batasan dan legal](#batasan-dan-legal)
- [Pengembangan](#pengembangan)
- [Kredit](#kredit)

## Fitur

- Membuat permintaan HTTP dengan timeout dan retry ringan.
- Output CLI default **JSON** untuk dipakai script/log; `--text` untuk tampilan manusiawi.
- Bisa dipakai sebagai module ESM.
- Membaca item dari blok `article` atau JSON-LD bila tersedia.\n- Halaman GitHub bisa berubah atau memerlukan pengaturan browser; kode ini bukan pengganti API resmi.

## Syarat

- Node.js 18 atau lebih baru (memakai `fetch` bawaan).
- Koneksi internet ke sumber.

## Cara cepat

```bash
node github-trending.js --help
node github-trending.js
```

Jika perlu parameter, lihat `node github-trending.js --help`. Untuk module:

```js
import { scrape } from './github-trending.js';

const data = await scrape({ limit: 10 });
console.log(data);
```

Output CLI default JSON. Gunakan `--text` untuk output lebih mudah dibaca.

## Output

Format umumnya array objek. Setiap item memuat metadata yang tersedia dari sumber, mis. `title`, `url`/`link`, `date`, dan `description`. Nama field bisa berbeda per sumber; lihat kode dan contoh output dari CLI.

## Batasan dan legal

- Sumber pihak ketiga bisa mengubah struktur halaman/API kapan saja.
- Banyak situs memakai anti-bot, login, paywall, atau ToS yang melarang pengambilan data otomatis. Cek dulu; jangan melewati login/CAPTCHA/paywall atau memblokir proteksi.
- Untuk marketplace/lowongan/travel, gunakan API/affiliate/resmi atau izin bila tersedia.
- Batasi frekuensi pemanggilan, hormati `429`/`Retry-After`, dan jangan scrape data pribadi tanpa dasar hukum.
- Kode ini adalah starter/pelacak, bukan jaminan hasil permanen.

## Pengembangan

Cek sintaks:

```bash
node --check github-trending.js
```

Jalankan dari clone bersih untuk memastikan tidak ada file lokal yang dibutuhkan.

## Kredit

- **rizzDeveloperz** — https://github.com/rizzDeveloperz
- Sumber data adalah layanan pihak ketiga; proyek ini tidak berafiliasi.

Kalau dipakai ulang, beri kredit pada **rizzDeveloperz**.
