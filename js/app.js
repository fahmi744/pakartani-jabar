/* Antarmuka PakarTani Jabar. Pengetahuan dibaca dari data/pengetahuan.json; jika gagal
   (index.html dibuka langsung tanpa server) dipakai salinan di data/pengetahuan.js. */
(function () {
  const $ = (id) => document.getElementById(id);
  const f = (n) => n.toFixed(3).replace(".", ",");
  const pct = (n) => (n * 100).toFixed(1).replace(".", ",") + "%";
  const KUNCI = "pakartani-riwayat-v2", MAKS = 30, TAMPIL = 5;
  let KB, hasilTerakhir = null;

  // ---------- penyimpanan riwayat ----------
  const baca = () => { try { return JSON.parse(localStorage.getItem(KUNCI)) || []; } catch (e) { return []; } };
  const tulis = (a) => { try { localStorage.setItem(KUNCI, JSON.stringify(a.slice(0, MAKS))); return true; } catch (e) { return false; } };
  function toast(t) { const el = $("toast"); el.textContent = t; el.classList.add("show"); clearTimeout(toast.h); toast.h = setTimeout(() => el.classList.remove("show"), 2200); }

  // ---------- memuat pengetahuan ----------
  async function muat() {
    try { const r = await fetch("data/pengetahuan.json"); if (!r.ok) throw 0; return await r.json(); }
    catch (e) { return window.PENGETAHUAN; }
  }
  const krit = (id) => KB.kriteria.find((k) => k.id === id);
  const namaKat = (kid, cid) => krit(kid).kategori.find((c) => c.id === cid).nama;

  // ---------- formulir ----------
  const EKSTENSI = ["jpg", "jpeg", "png", "webp"];
  const IKON = {
    kemarau: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/></svg>',
    hujan: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 15a4 4 0 0 1 0-8 5.5 5.5 0 0 1 10.5 1.5A3.3 3.3 0 0 1 17 15z"/><path d="M8 18l-1 3M13 18l-1 3M18 18l-1 3"/></svg>'
  };
  const opsi = (k, c) => `<input type="radio" name="${k.id}" value="${c.id}">`;
  const teks = (c) => `<b>${c.nama}</b><small>${c.ciri}</small>`;
  // Foto tanah: tanah/<id>.jpg (atau jpeg/png/webp). Jika belum ada, tampil petunjuk nama file.
  function pasangFoto() {
    document.querySelectorAll("img[data-tanah]").forEach((img) => {
      let i = 0;
      const coba = () => { img.src = `tanah/${img.dataset.tanah}.${EKSTENSI[i]}`; };
      img.onload = () => img.parentElement.classList.add("ada");
      img.onerror = () => { if (++i < EKSTENSI.length) coba(); else img.remove(); };
      coba();
    });
  }
  function stepHtml(no, k) {
    let isi;
    if (k.tipe === "angka") {
      const st = k.id === "suhu" ? 0.5 : 10;
      isi = `<div class="angka">
        <input type="number" id="n-${k.id}" min="${k.min}" max="${k.max}" step="${st}" placeholder="${k.satuan}" aria-label="${k.nama} (${k.satuan})" inputmode="decimal">
        <input type="range" id="r-${k.id}" min="${k.min}" max="${k.max}" step="${st}" value="${Math.round((k.min + k.max) / 2)}" aria-label="Geser ${k.nama}">
        <p class="kat" id="k-${k.id}"></p></div>`;
    } else if (k.id === "tanah") {
      isi = `<div class="pilih tanah">` + k.kategori.map((c) =>
        `<label>${opsi(k, c)}<span class="kartu"><span class="teks">${teks(c)}</span>
          <span class="foto" data-jenis="${c.id}"><em>Foto belum ada<code>tanah/${c.id}.jpg</code></em><img data-tanah="${c.id}" alt="Contoh tanah ${c.nama.toLowerCase()}"></span></span></label>`).join("") + `</div>`;
    } else {
      isi = `<div class="pilih">` + k.kategori.map((c) =>
        `<label>${opsi(k, c)}<span class="kartu">${IKON[c.id] || ""}<span class="teks">${teks(c)}</span></span></label>`).join("") + `</div>`;
    }
    return `<div class="step" id="s-${k.id}"><div class="step-h"><div class="no">${no}</div><div><h2>${k.nama}</h2><p>${k.tipe === "angka" ? "Ketik angka atau geser slider (" + k.satuan + ")" : "Pilih salah satu"}</p></div></div>${isi}</div>`;
  }
  function nilaiAngka(k) { const v = $("n-" + k.id).value; return v === "" || isNaN(+v) ? null : +v; }
  function bacaKondisi() {
    const kond = {};
    for (const k of KB.kriteria) {
      if (k.tipe === "angka") { const v = nilaiAngka(k); if (v === null) return null; kond[k.id] = Engine.kategoriDariAngka(k, v).id; }
      else { const c = document.querySelector(`input[name=${k.id}]:checked`); if (!c) return null; kond[k.id] = c.value; }
    }
    return kond;
  }
  function segarkan() {
    let terisi = 0;
    for (const k of KB.kriteria) {
      let ok;
      if (k.tipe === "angka") {
        const v = nilaiAngka(k); ok = v !== null;
        $("k-" + k.id).innerHTML = ok ? `<b>${Engine.kategoriDariAngka(k, v).nama}</b> ${Engine.kategoriDariAngka(k, v).ciri}` : "Belum diisi";
      } else ok = !!document.querySelector(`input[name=${k.id}]:checked`);
      $("s-" + k.id).classList.toggle("done", ok); if (ok) terisi++;
    }
    $("kirim").disabled = terisi < KB.kriteria.length;
    $("prog").innerHTML = terisi < KB.kriteria.length
      ? `${terisi} dari ${KB.kriteria.length} isian terisi<i><s style="width:${(terisi / KB.kriteria.length) * 100}%"></s></i>`
      : `Semua isian lengkap. Siap dihitung.<i><s style="width:100%"></s></i>`;
  }
  function isiForm(v) {
    for (const k of KB.kriteria) {
      if (k.tipe === "angka") { $("n-" + k.id).value = v[k.id]; $("r-" + k.id).value = v[k.id]; }
      else { const r = document.querySelector(`input[name=${k.id}][value="${v[k.id]}"]`); if (r) r.checked = true; }
    }
    segarkan();
  }
  function kosongkan(tampilToast) {
    $("form").reset();
    for (const k of KB.kriteria) if (k.tipe === "angka") { $("n-" + k.id).value = ""; $("r-" + k.id).value = Math.round((k.min + k.max) / 2); }
    $("hasil").innerHTML = ""; hasilTerakhir = null; segarkan();
    window.scrollTo({ top: 0, behavior: "smooth" });
    if (tampilToast) toast("Formulir dikosongkan");
  }
  function renderForm() {
    $("form").innerHTML = KB.kriteria.map((k, i) => stepHtml(i + 1, k)).join("") +
      `<div class="actions"><div class="prog" id="prog"></div><button class="btn" id="kirim" type="submit" disabled>Lihat rekomendasi</button><button class="btn2" id="kosongkan" type="button">Kosongkan</button></div>`;
    pasangFoto();
    for (const k of KB.kriteria) if (k.tipe === "angka") {
      $("r-" + k.id).addEventListener("input", (e) => { $("n-" + k.id).value = e.target.value; segarkan(); });
      $("n-" + k.id).addEventListener("input", (e) => { if (e.target.value !== "") $("r-" + k.id).value = e.target.value; segarkan(); });
    }
    $("form").addEventListener("change", segarkan);
    $("form").addEventListener("submit", (e) => { e.preventDefault(); proses(true); });
    $("kosongkan").addEventListener("click", () => kosongkan(true));
    $("presets").innerHTML = KB.contohDaerah.map((d, i) => `<button type="button" data-i="${i}" title="±${d.tinggi} mdpl, ${d.suhu} °C">${d.nama}</button>`).join("");
    $("presets").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; const d = KB.contohDaerah[+b.dataset.i]; isiForm({ ...bacaMentah(), tinggi: d.tinggi, suhu: d.suhu }); toast(`Terisi: ${d.nama}, lengkapi tanah dan musim`); });
    segarkan();
  }
  function bacaMentah() {
    const o = {};
    for (const k of KB.kriteria) {
      if (k.tipe === "angka") o[k.id] = nilaiAngka(k);
      else { const c = document.querySelector(`input[name=${k.id}]:checked`); o[k.id] = c ? c.value : null; }
    }
    return o;
  }

  // ---------- hasil ----------
  const tingkat = (cf) => cf >= 0.8 ? "Sangat cocok" : cf >= 0.6 ? "Cocok" : cf >= 0.3 ? "Cukup cocok" : "Kurang cocok";
  const kartu = (r, i) => `
    <article class="rank ${i === 0 ? "top" : ""}">
      <div class="pos">${i + 1}</div>
      <div class="baris"><span class="nama">${r.sayur.nama}</span><span class="pct">${pct(r.cf)}</span></div>
      <div class="bar"><i style="width:${r.cf * 100}%"></i></div>
      <div><span class="tag">${tingkat(r.cf)}</span></div>
      <p class="info"><b>Tips:</b> ${r.sayur.tips}<br><b>Panen:</b> ${r.sayur.panen}<br><b>Waspadai:</b> ${r.sayur.hama}</p>
      <details class="det"><summary>Lihat perhitungan CF</summary><div class="tbl"><table>
        <tr><th>Kriteria</th><th>Kategori</th><th>CF pakar</th><th>Bukti</th><th>CF gabungan</th></tr>
        ${r.langkah.map((l) => `<tr><td>${l.kriteria}</td><td>${l.kategori}</td><td class="n">${f(l.cfPakar)}</td><td class="n">${f(l.bukti)}</td><td class="n">${f(l.cfGabungan)}</td></tr>`).join("")}
      </table></div></details>
    </article>`;

  function proses(simpan) {
    const kond = bacaKondisi(); if (!kond) return;
    const { rekomendasi, gugur } = Engine.hitung(KB, kond);
    hasilTerakhir = { kond, rekomendasi, gugur };
    const ringkas = KB.kriteria.map((k) => namaKat(k.id, kond[k.id]).toLowerCase()).join(", ");
    const mentah = bacaMentah();
    let h = rekomendasi.length
      ? `<div class="ringkas"><small>Rekomendasi utama</small><h2>${rekomendasi[0].sayur.nama}</h2><p>Keyakinan ${pct(rekomendasi[0].cf)} · ${rekomendasi.length} sayuran cocok, ${gugur.length} gugur dari ${KB.sayuran.length} sayuran.</p></div>`
      : `<div class="ringkas"><small>Hasil</small><h2>Belum ada yang cocok</h2><p>Tidak ada sayuran yang memenuhi syarat untuk kondisi ini.</p></div>`;
    h += `<div class="bar-act"><button class="btn2 sm" id="baru" type="button">Konsultasi baru</button><button class="btn2 sm" id="cetak" type="button">Cetak / simpan PDF</button></div>
      <p class="ket">Kondisi lahan: ${mentah.tinggi} mdpl, ${mentah.suhu} °C (${ringkas}).</p>
      <div id="daftar">${rekomendasi.slice(0, TAMPIL).map(kartu).join("")}</div>`;
    if (rekomendasi.length > TAMPIL) h += `<button class="btn2 more" id="lagi" type="button">Tampilkan semua (${rekomendasi.length})</button>`;
    if (gugur.length) h += `<h2 class="h3">Tidak disarankan (${gugur.length})</h2>` + gugur.map((g) => `<div class="gugur"><b>${g.sayur.nama}</b> gugur karena ${g.alasan} (syarat wajib dari pakar tidak terpenuhi).</div>`).join("");
    $("hasil").innerHTML = h;
    $("baru").onclick = () => kosongkan(true);
    $("cetak").onclick = () => window.print();
    if ($("lagi")) $("lagi").onclick = () => { $("daftar").innerHTML = rekomendasi.map(kartu).join(""); $("lagi").remove(); };
    $("hasil").scrollIntoView({ behavior: "smooth", block: "start" });
    if (simpan) {
      const r = baca(); r.unshift({ t: Date.now(), v: mentah, top: rekomendasi.slice(0, 3).map((x) => ({ n: x.sayur.nama, cf: x.cf })) });
      toast(tulis(r) ? "Hasil tersimpan di Riwayat" : "Hasil tampil, tetapi riwayat tidak dapat disimpan di browser ini");
      renderRiwayat();
    }
  }

  // ---------- riwayat ----------
  function renderRiwayat() {
    const r = baca(), c = $("cnt"); c.hidden = !r.length; c.textContent = r.length;
    const tgl = (t) => new Date(t).toLocaleString("id-ID", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
    $("riwayat").innerHTML = `<h2 class="jud">Riwayat konsultasi</h2><p class="ket">Tersimpan di browser ini (maksimal ${MAKS} terakhir).</p>` +
      (r.length ? `<button class="btn2 sm danger" id="hapusSemua">Hapus semua riwayat</button>` + r.map((x, i) => `
        <div class="hist"><div class="hist-h"><span>${tgl(x.t)}</span><span>${x.v.tinggi} mdpl · ${x.v.suhu} °C · ${namaKat("tanah", x.v.tanah)} · ${namaKat("musim", x.v.musim)}</span></div>
        <p class="top3">${x.top.length ? x.top.map((t, j) => `${j + 1}. ${t.n} (${pct(t.cf)})`).join("<br>") : "Tidak ada sayuran yang cocok"}</p>
        <div class="hist-a"><button class="btn2 sm" data-buka="${i}">Buka lagi</button><button class="btn2 sm danger" data-hapus="${i}">Hapus</button></div></div>`).join("")
      : `<div class="empty">Belum ada riwayat.<br>Hasil konsultasi akan tersimpan otomatis di sini.</div>`);
    const semua = $("hapusSemua"); if (semua) semua.onclick = () => { if (confirm("Hapus semua riwayat?")) { tulis([]); renderRiwayat(); toast("Riwayat dihapus"); } };
    $("riwayat").querySelectorAll("[data-buka]").forEach((b) => b.onclick = () => { const x = baca()[+b.dataset.buka]; bukaTab("konsultasi"); isiForm(x.v); proses(false); });
    $("riwayat").querySelectorAll("[data-hapus]").forEach((b) => b.onclick = () => { const a = baca(); a.splice(+b.dataset.hapus, 1); tulis(a); renderRiwayat(); toast("Satu riwayat dihapus"); });
  }

  // ---------- basis pengetahuan ----------
  function tabelBasis(q) {
    const s = KB.sayuran.filter((x) => x.nama.toLowerCase().includes(q.toLowerCase()));
    if (!s.length) return `<div class="empty">Tidak ada sayuran bernama "${q}".</div>`;
    return KB.kriteria.map((k) => `<h3 class="h3">${k.nama}</h3><div class="tbl"><table><tr><th>Sayuran</th>${k.kategori.map((c) => `<th>${c.nama}</th>`).join("")}</tr>` +
      s.map((v) => `<tr><td>${v.nama}</td>${k.kategori.map((c) => { const x = v.cf[k.id][c.id]; return `<td class="n ${x === 0 ? "no0" : x >= 0.8 ? "ok" : ""}">${x === 0 ? "0 (gugur)" : f(x).slice(0, 3)}</td>`; }).join("")}</tr>`).join("") + `</table></div>`).join("");
  }
  function renderBasis() {
    const m = KB.meta;
    $("basis").innerHTML = `<h2 class="jud">Basis pengetahuan</h2><p class="note">${m.sumber}</p>
      <p>Nilai CF pakar berkisar 0 sampai 1. Nilai <b>0</b> adalah syarat wajib: sayuran langsung gugur jika kondisi itu dipilih.</p>
      <div class="note"><b>Cara menghitung.</b><br>1. CF pakar diubah jadi bukti: <code>bukti = 2 × CF − 1</code>.<br>
      2. Bukti digabung berurutan (rumus MYCIN): positif <code>a + b(1−a)</code>, negatif <code>a + b(1+a)</code>, campuran <code>(a+b) / (1 − min(|a|,|b|))</code>.<br>
      3. Hasil di bawah ${m.batasMinimum * 100}% tidak ditampilkan.</div>
      <input class="search" id="cari" type="search" placeholder="Cari sayuran..." aria-label="Cari sayuran"><div id="tb">${tabelBasis("")}</div>`;
    $("cari").addEventListener("input", (e) => { $("tb").innerHTML = tabelBasis(e.target.value.trim()); });
  }

  // ---------- pengujian ----------
  function renderUji() {
    const hasil = Engine.uji(KB); let tot = 0;
    const nm = (id) => KB.sayuran.find((s) => s.id === id).nama;
    const rows = hasil.map((r, i) => {
      tot += r.skor; const kls = r.skor === 1 ? "ok" : r.skor >= 0.5 ? "mid" : "no0";
      return `<tr><td>${i + 1}</td><td>${KB.kriteria.map((k) => namaKat(k.id, r.kondisi[k.id])).join(", ")}</td><td>${r.pakar.map(nm).join(", ")}</td>
        <td>${r.sistem.map((x) => x.sayur.nama + " " + pct(x.cf)).join(", ") || "-"}</td><td class="${kls}">${r.cocok}/${r.dari}</td></tr>`;
    }).join("");
    $("uji").innerHTML = `<h2 class="jud">Pengujian terhadap penilaian pakar</h2>
      <p>Sepuluh skenario lahan dijalankan ke mesin. Untuk tiap skenario, diambil sebanyak k sayuran teratas sistem (k = jumlah pilihan pakar), lalu dihitung berapa yang sama dengan pilihan pakar.</p>
      <p class="skor">${pct(tot / hasil.length)}</p><p class="label">rata-rata kecocokan (presisi@k)</p>
      <div class="tbl"><table><tr><th>No</th><th>Kondisi</th><th>Pilihan pakar</th><th>Sistem (k teratas)</th><th>Cocok</th></tr>${rows}</table></div>
      <p class="note">Sayuran bernilai sama ditampilkan menurut urutan data. Pilihan pakar di sini juga bagian dari data simulasi; validasi sesungguhnya memakai kasus uji dari pakar lapangan.</p>`;
  }

  // ---------- tab ----------
  function bukaTab(id) {
    document.querySelectorAll(".tabs button").forEach((x) => x.setAttribute("aria-selected", x.dataset.tab === id));
    document.querySelectorAll(".panel").forEach((p) => (p.hidden = p.id !== id));
    window.scrollTo({ top: 0 });
  }
  document.querySelectorAll(".tabs button").forEach((b) => b.addEventListener("click", () => bukaTab(b.dataset.tab)));

  muat().then((kb) => {
    KB = kb;
    const aturan = KB.sayuran.length * KB.kriteria.reduce((a, k) => a + k.kategori.length, 0);
    $("stats").innerHTML = `<li><b>${KB.sayuran.length}</b>sayuran</li><li><b>${KB.kriteria.length}</b>kriteria</li><li><b>${aturan}</b>nilai CF pakar</li>`;
    renderForm(); renderRiwayat(); renderBasis(); renderUji();
    $("foot").textContent = `${KB.meta.judul} · metode ${KB.meta.metode} · v${KB.meta.versi}`;
  });
})();