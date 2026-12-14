# PakarTani Jabar: Sistem Pakar Rekomendasi Sayuran Jawa Barat

Sistem pakar berbasis **Certainty Factor (CF)** untuk merekomendasikan sayuran dari kondisi lahan
(ketinggian, suhu, jenis tanah, musim) untuk 16 sayuran. HTML + CSS + JavaScript murni, tanpa framework dan tanpa server.

## Fitur
- Konsultasi: isian angka + slider, pilihan kartu, contoh daerah, indikator kemajuan, tombol **Kosongkan** dan **Konsultasi baru**
- Hasil: rekomendasi utama, peringkat (5 teratas, bisa dibuka semua), tips, panen, hama, rincian CF, daftar sayuran yang gugur, cetak/simpan PDF
- **Riwayat** konsultasi (tersimpan di browser): buka lagi atau hapus
- **Basis pengetahuan** dengan pencarian, dan **Pengujian** 10 kasus (presisi@k)

## Foto jenis tanah
Taruh `lempung_berpasir.jpg`, `lempung.jpg`, dan `liat.jpg` di folder `tanah/` (boleh juga `.jpeg`, `.png`, `.webp`).

## Menjalankan
- Buka `index.html` langsung di browser (pengetahuan dibaca dari `data/pengetahuan.js`), atau
- jalankan server lokal (misal ekstensi Live Server) agar membaca `data/pengetahuan.json`.
- Pengujian otomatis: `node tests/engine.test.js`

## Struktur
```
index.html              kerangka halaman
tanah/                  foto jenis tanah
css/style.css           tampilan (mendukung mode gelap)
data/pengetahuan.json   SEMUA pengetahuan pakar: kriteria, kategori, sayuran + CF, kasus uji
data/pengetahuan.js     salinan JSON agar jalan tanpa server (salin ulang jika JSON diubah)
js/engine.js            mesin inferensi CF (murni logika, bisa diuji di Node)
js/app.js               antarmuka: konsultasi, basis pengetahuan, pengujian
tests/engine.test.js    tes unit + pengujian 10 kasus terhadap penilaian pakar
```

## Alur sistem
`Data pakar (JSON)` → user mengisi angka/klik → angka diubah ke kategori → mesin menghitung CF tiap sayuran
→ syarat wajib menggugurkan sayuran → peringkat + persentase + rincian perhitungan.

## Rumus
1. Bukti dari CF pakar: `bukti = 2 × CF − 1` (0,8 menjadi +0,6; 0,4 menjadi −0,2).
2. Gabungan berurutan (MYCIN): positif `a + b(1−a)`, negatif `a + b(1+a)`, campuran `(a+b) / (1 − min(|a|,|b|))`.
3. CF pakar bernilai **0** = syarat wajib: sayuran gugur. Hasil di bawah 10% tidak ditampilkan.

## Mengganti data dengan hasil wawancara asli
Ubah `data/pengetahuan.json` (nilai `cf`, batas `dari`, daftar `sayuran`, `kasusUji`), lalu salin isinya ke
`data/pengetahuan.js` setelah `window.PENGETAHUAN =`. Kode tidak perlu diubah. Menambah sayuran cukup menambah
satu objek di `sayuran` dengan `cf` untuk semua kategori.

## Catatan
Sumber data: sayuran lama (8) dan Cabai, Wortel, Kentang, Kubis, Tomat, Bawang merah, Brokoli punya rujukan literatur langsung. Sayuran tambahan seperti sawi hijau, selada, kacang panjang, terong, mentimun, dan daun bawang memakai daftar sayuran dataran rendah Kementan serta pengetahuan umum, jadi perlu divalidasi pakar.

Data awal adalah pakar simulasi yang disusun dengan bantuan AI dari literatur (Kementan, jurnal), belum
divalidasi pakar lapangan. Batas kategori memakai batas bawah inklusif (700 mdpl masuk "tinggi", 28 °C masuk "panas").
