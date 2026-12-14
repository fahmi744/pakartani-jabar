/* Mesin inferensi Certainty Factor. Murni logika (tanpa DOM), jalan di browser dan Node. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.Engine = factory();
})(this, function () {
  // Angka -> kategori: kategori terakhir yang batas "dari"-nya <= nilai.
  function kategoriDariAngka(kriteria, nilai) {
    let pilih = kriteria.kategori[0];
    for (const k of kriteria.kategori) if (k.dari !== null && nilai >= k.dari) pilih = k;
    return pilih;
  }
  // CF pakar (0..1) diubah ke bukti -1..1. 0,8 -> +0,6 ; 0,4 -> -0,2.
  const bukti = (v) => 2 * v - 1;
  // Penggabungan CF (MYCIN): positif-positif, negatif-negatif, dan campuran.
  function gabung(a, b) {
    if (a >= 0 && b >= 0) return a + b * (1 - a);
    if (a < 0 && b < 0) return a + b * (1 + a);
    return (a + b) / (1 - Math.min(Math.abs(a), Math.abs(b)));
  }
  // kondisi = { tinggi:"rendah", suhu:"panas", tanah:"liat", musim:"hujan" }
  function hitung(kb, kondisi) {
    const batas = kb.meta.batasMinimum ?? 0.1;
    const rekomendasi = [], gugur = [];
    for (const s of kb.sayuran) {
      let cf = null, alasan = null;
      const langkah = [];
      for (const k of kb.kriteria) {
        const kat = kondisi[k.id];
        const nama = k.kategori.find((x) => x.id === kat).nama;
        const v = s.cf[k.id][kat];
        if (v === 0 && !alasan) alasan = `${k.nama} ${nama.toLowerCase()}`;  // syarat wajib
        const e = bukti(v);
        cf = cf === null ? e : gabung(cf, e);
        langkah.push({ kriteria: k.nama, kategori: nama, cfPakar: v, bukti: e, cfGabungan: cf });
      }
      if (alasan) gugur.push({ sayur: s, alasan });
      else if (cf >= batas) rekomendasi.push({ sayur: s, cf, langkah });
    }
    rekomendasi.sort((a, b) => b.cf - a.cf);
    return { rekomendasi, gugur };
  }
  // Presisi@k: k = jumlah sayuran pilihan pakar pada kasus itu.
  function uji(kb) {
    return kb.kasusUji.map((k) => {
      const hasil = hitung(kb, k.kondisi).rekomendasi.slice(0, k.pakar.length);
      const ids = hasil.map((r) => r.sayur.id);
      const cocok = k.pakar.filter((p) => ids.includes(p)).length;
      return { kondisi: k.kondisi, pakar: k.pakar, sistem: hasil, cocok, dari: k.pakar.length, skor: cocok / k.pakar.length };
    });
  }
  return { kategoriDariAngka, bukti, gabung, hitung, uji };
});
