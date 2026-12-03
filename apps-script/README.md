# eSST — pembetulan enjin surat (v2.1)

Kod Apps Script sebenar (`Code.gs` + `Index.html`) tidak disimpan dalam repo ini; repo ini hanya membungkus
aplikasi dalam iframe. Folder ini mengandungi **pembetulan** untuk `Index.html`.

## Apa yang dibetulkan
1. **Tajuk lampiran di atas No. Lantikan Terus** — `LAMPIRAN B` (dan A/C bagi SH) kini baris sendiri di atas
   `No. Lantikan Terus (Kerja) : MARA/MRSMSAS/LT : 400-5/7/1/2027(002)` / `No. Sebut Harga : …`.
2. **Bilangan helaian kekal 7 (LT) / 13 (SH)** walaupun tajuk kerja panjang (> 4 baris). Sebelum ini
   tajuk ~3 baris sahaja sudah menjadi 8–9 helai (Lampiran B melimpah ke helaian ke-3, Lampiran C ke helaian ke-2).
   Kini enjin mengira bilangan helaian asas setiap bahagian (surat / Lampiran A / B / C) dan, jika melebihi,
   memampatkan baris kosong secara berperingkat (`mpt1`–`mpt3`) sehingga muat. Helaian terakhir tidak lari.

## Cara pasang dalam `Index.html` (Apps Script)
1. Ganti **keseluruhan isi blok `<script>` pertama** (yang bermula `/* eSST MRSM SAS — Enjin surat SST v2 …`
   dan berakhir `window.SURAT = { render };`) dengan kandungan `surat-engine.js`.
   Jangan sentuh `<script>` kedua (aplikasi) dan jangan alih `<img id="img-…">` tersembunyi.
2. Tampal kandungan `surat-tambahan.css` di **hujung** blok `<style>` (selepas peraturan sedia ada).
3. Deploy versi baharu Web App.

## Ujian (Playwright)
```bash
node apps-script/ujian/ujian.js apps-script/surat-engine.js apps-script/surat-tambahan.css
```
Keputusan dijangka: semua kes LT = 7 helai, SH = 13 helai, `limpah` = 0.

## Cara paling mudah (satu tampalan)
Salin **seluruh** `TAMPAL-sebelum-body.html` dan tampal **tepat sebelum `</body>`** dalam `Index.html`.
Tiada apa perlu dipadam — enjin v2.1 dimuat selepas enjin lama dan mengambil alih `window.SURAT` / `window.U`.
