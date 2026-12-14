// Jalankan: node tests/engine.test.js
const assert = require("assert");
const Engine = require("../js/engine.js");
const kb = require("../data/pengetahuan.json");
let lulus = 0;
const t = (nama, fn) => { fn(); lulus++; console.log("  ok  " + nama); };

t("gabung dua CF positif", () => assert.ok(Math.abs(Engine.gabung(0.6, 0.6) - 0.84) < 1e-9));
t("bukti: 0,8 -> 0,6 dan 0,4 -> -0,2", () => { assert.ok(Math.abs(Engine.bukti(0.8) - 0.6) < 1e-9); assert.ok(Math.abs(Engine.bukti(0.4) + 0.2) < 1e-9); });
t("batas kategori ketinggian", () => {
  const k = kb.kriteria[0];
  assert.strictEqual(Engine.kategoriDariAngka(k, 399).id, "rendah");
  assert.strictEqual(Engine.kategoriDariAngka(k, 400).id, "menengah");
  assert.strictEqual(Engine.kategoriDariAngka(k, 700).id, "tinggi");
});
t("batas kategori suhu", () => {
  const k = kb.kriteria[1];
  assert.strictEqual(Engine.kategoriDariAngka(k, 21.9).id, "sejuk");
  assert.strictEqual(Engine.kategoriDariAngka(k, 25).id, "sedang");
  assert.strictEqual(Engine.kategoriDariAngka(k, 30).id, "panas");
});
t("wortel gugur di dataran rendah panas", () => {
  const h = Engine.hitung(kb, { tinggi: "rendah", suhu: "panas", tanah: "lempung_berpasir", musim: "kemarau" });
  assert.ok(h.gugur.some((g) => g.sayur.id === "wortel"));
  assert.ok(!h.rekomendasi.some((r) => r.sayur.id === "wortel"));
});
t("cabai masuk 5 teratas untuk dataran rendah panas lempung berpasir kemarau", () => {
  const h = Engine.hitung(kb, { tinggi: "rendah", suhu: "panas", tanah: "lempung_berpasir", musim: "kemarau" });
  assert.ok(h.rekomendasi.slice(0, 5).some((r) => r.sayur.id === "cabai-merah"));
});
t("semua CF dalam rentang 0..1 dan data lengkap", () => {
  for (const s of kb.sayuran) for (const k of kb.kriteria) for (const kat of k.kategori) {
    const v = s.cf[k.id][kat.id]; assert.ok(v >= 0 && v <= 1, `${s.id}/${k.id}/${kat.id}`);
  }
});
t("bawang merah gugur di suhu sejuk (tidak berumbi)", () => {
  const h = Engine.hitung(kb, { tinggi: "tinggi", suhu: "sejuk", tanah: "lempung", musim: "kemarau" });
  assert.ok(h.gugur.some((g) => g.sayur.id === "bawang-merah"));
});
t("jumlah sayuran dan kelengkapan CF", () => assert.ok(kb.sayuran.length >= 16));
console.log("\nPengujian black-box terhadap penilaian pakar (presisi@k):");
const hasil = Engine.uji(kb);
hasil.forEach((r, i) => console.log(`  kasus ${i + 1}: ${r.cocok}/${r.dari}  sistem: ${r.sistem.map((x) => x.sayur.id).join(", ")}`));
const rata = hasil.reduce((a, r) => a + r.skor, 0) / hasil.length;
console.log(`\nRata-rata kecocokan: ${(rata * 100).toFixed(1)}%  |  ${lulus} tes unit lulus`);
