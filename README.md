# GitHub Trending

Starter scraper untuk daftar repositori trending GitHub.

## Jalankan CLI

```bash
node github-trending.js --limit 5
node github-trending.js --limit 5 --text
```

CLI default output JSON. Tambah `--text` kalau mau tampilan lebih mudah dibaca. Lihat `node github-trending.js --help` untuk opsi lain.

## Pakai di bot Node.js (ESM)

```js
import { scrape } from './github-trending.js';

const items = await scrape({ limit: 5 });
console.log(items);
```

Output: array objek dengan `title`, `url`, dan `description`.

## Catatan

- Membaca halaman GitHub Trending; struktur halaman bisa berubah.
- URL repositori sudah dibersihkan dari redirect `return_to`.
- Jangan memanggil berulang-ulang; gunakan interval/sensor yang wajar.

Node.js 18+ dan `fetch` bawaan; tidak ada dependensi npm. Sumber: GitHub Trending (github.com/trending). Proyek ini independen dan tidak berafiliasi dengan pihak ketiga.

Credit: [rizzDeveloperz](https://github.com/rizzDeveloperz).
