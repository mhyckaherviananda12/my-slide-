// Alur pengguna sungguhan untuk My Slide di Chrome headless (ponsel dan tablet).
const fs = require('fs'), path = require('path');
module.exports = async (page, catat, out) => {
  const ok = (c, m) => catat(!!c, m);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const ev = (fn, ...a) => page.evaluate(fn, ...a);
  const nSl = () => ev(() => OXE.slidePaths(App.S.pkg).length);
  const phone = (await ev(() => innerWidth)) < 600;
  const tag = phone ? 'ph' : 'tb';

  ok((await ev(() => document.querySelectorAll('#tpls .tpl').length)) === 7, 'beranda menampilkan enam templat dan tombol buka');
  await page.screenshot({ path: out + '/' + tag + '-01-beranda.png' });

  // buat dari templat
  await ev(() => document.querySelectorAll('#tpls .tpl')[1].click()); await sleep(2500);
  ok(await ev(() => !document.getElementById('editor').hidden && !!App.S.pkg), 'penyunting terbuka dari templat');
  ok((await nSl()) === 1, 'satu slide awal');
  const fit = await ev(() => { const sc = document.getElementById('stageScroll').getBoundingClientRect(), st = document.getElementById('stage').getBoundingClientRect(); return st.top >= sc.top - 1 && st.bottom <= sc.bottom + 1 && st.left >= sc.left - 1 && st.right <= sc.right + 1; });
  ok(fit, 'slide pas di layar (tidak terpotong)');

  // sunting teks judul dengan ketuk dua kali
  const c = await ev(() => { const r = document.querySelector('#stage .shp').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  await page.mouse.click(c.x, c.y); await sleep(150); await page.mouse.click(c.x, c.y); await sleep(300);
  ok(await ev(() => !!document.querySelector('#stage [contenteditable=true]')), 'ketuk dua kali masuk mode sunting');
  await page.keyboard.type('Halo My Slide'); await sleep(100);
  await page.keyboard.down('Control'); await page.keyboard.press('a'); await page.keyboard.up('Control');
  await ev(() => App.toggle('b')); await sleep(100);
  await ev(() => App.commitEdit()); await sleep(400);
  const txt = await ev(() => { const S = App.S, d = S.pkg.xml(OXE.slidePaths(S.pkg)[0]); return d.documentElement.textContent; });
  ok(/Halo My Slide/.test(txt), 'teks tersimpan di XML slide');
  ok(await ev(() => /<a:rPr[^>]*\sb="1"/.test(new XMLSerializer().serializeToString(App.S.pkg.xml(OXE.slidePaths(App.S.pkg)[0])))), 'huruf tebal tersimpan di XML');
  await page.screenshot({ path: out + '/' + tag + '-02-edit.png' });

  // slide baru, bentuk, tabel, catatan, transisi
  await ev(() => App.newSlide()); await sleep(400);
  ok((await nSl()) === 2, 'slide baru ditambahkan');
  await ev(() => { const E = OXE, S = App.S; App.mutate(() => { const sp = E.slidePaths(S.pkg)[1]; E.addShape(S.pkg, sp, 'rightArrow', 3000000, 2000000, 3000000, 1500000); E.addTable(S.pkg, sp, 3, 4, 1000000, 4200000, 8000000, 1500000); E.setNotes(S.pkg, sp, 'Catatan uji'); E.setTransition(S.pkg, sp, { type: 'fade', dur: 1, adv: false, click: true }); }); App.redrawAll(); });
  await sleep(500);
  ok(await ev(() => document.querySelectorAll('#stage table').length === 1 && document.querySelectorAll('#stage svg path').length > 0), 'bentuk dan tabel tampil');
  ok(await ev(() => OXE.getNotes(App.S.pkg, OXE.slidePaths(App.S.pkg)[1]) === 'Catatan uji'), 'catatan tersimpan');
  ok(await ev(() => OXE.getTransition(App.S.pkg, OXE.slidePaths(App.S.pkg)[1]).type === 'fade'), 'transisi tersimpan');
  await page.screenshot({ path: out + '/' + tag + '-03-slide2.png' });

  // urungkan dan ulangi
  await ev(() => App.undo()); await sleep(200);
  const afterUndo = await ev(() => { const ps = OXE.slidePaths(App.S.pkg); return ps.length < 2 ? 'sedikit:' + ps.length : (OXE.getTransition(App.S.pkg, ps[1]) || {}).type; });
  ok(afterUndo !== 'fade', 'urungkan membatalkan perubahan terakhir');
  await ev(() => App.redo()); await sleep(200);
  ok(await ev(() => OXE.getTransition(App.S.pkg, OXE.slidePaths(App.S.pkg)[1]).type === 'fade'), 'ulangi mengembalikan perubahan');

  // ekspor lalu buka ulang
  const bytes = await ev(() => OXE.exportBytes(App.S.pkg).then((b) => { window.__b = b; return b.length; }));
  ok(bytes > 10000, 'ekspor menghasilkan berkas pptx (' + bytes + ' bita)');
  const re = await ev(() => Home.openBytes(window.__b, 'balik').then(() => ({ n: OXE.slidePaths(App.S.pkg).length, t: App.S.pkg.xml(OXE.slidePaths(App.S.pkg)[0]).documentElement.textContent })));
  ok(re.n === 2 && /Halo My Slide/.test(re.t), 'berkas hasil ekspor terbuka lagi dengan isi sama');

  // tutup, berkas muncul di daftar terbaru, buka dari daftar
  await ev(() => App.closeDoc()); await sleep(800);
  ok((await ev(() => document.querySelectorAll('#fileList .frow').length)) >= 1, 'berkas muncul di daftar terbaru');
  await page.screenshot({ path: out + '/' + tag + '-04-daftar.png' });
  await ev(() => document.querySelector('#fileList .frow').click()); await sleep(1500);
  ok(await ev(() => !!App.S.pkg && OXE.slidePaths(App.S.pkg).length >= 1), 'membuka berkas dari daftar terbaru');

  // pptx dari luar (dibuat pptxgenjs)
  const b64 = fs.readFileSync(path.join(__dirname, 'data', 'contoh-luar.pptx')).toString('base64');
  await ev(() => App.closeDoc()); await sleep(500);
  await ev(async (b) => { await Home.openBytes(Uint8Array.from(atob(b), (c) => c.charCodeAt(0)), 'luar'); }, b64); await sleep(1500);
  ok((await nSl()) === 3, 'pptx dari luar terbuka dengan tiga slide');
  ok(await ev(() => /Laporan Tahunan 2026/.test(document.getElementById('stage').textContent)), 'teks pptx luar tampil');
  await ev(() => App.showSlide(1, true)); await sleep(500);
  ok(await ev(() => document.querySelectorAll('#stage svg rect').length >= 4), 'bagan pptx luar tampil sebagai batang');
  await page.screenshot({ path: out + '/' + tag + '-05-luar.png' });
  await ev(() => App.showSlide(2, true)); await sleep(500);
  ok(await ev(() => document.querySelectorAll('#stage table').length === 1 && !!document.querySelector('#stage svg image')), 'tabel dan gambar pptx luar tampil');

  // transisi, animasi, dan antarmuka berbahasa Inggris
  ok(await ev(() => { const t = [...document.querySelectorAll('#tabRow button')].map((b) => b.textContent).join(','); return /Home/.test(t) && /Transitions/.test(t) && /Animations/.test(t) && /Slide Show/.test(t) && !/Beranda|Sisipkan|Desain|Tampilan/.test(t); }), 'tab pita berbahasa Inggris termasuk Transitions dan Animations');
  const trRes = await ev(() => { const S = App.S, E = OXE, F = OXFX, path = E.slidePaths(S.pkg)[0]; let bad = [], n = 0;
    App.mutate(() => { F.T.forEach((t) => { const opts = t.opts && t.opts.length ? t.opts : [[null, {}]]; opts.forEach((o, i) => { E.setTransition(S.pkg, path, { type: t.id, opt: i, dur: 1.5, adv: false, click: true }); const g = E.getTransition(S.pkg, path); n++; if (g.type !== t.id || (g.opt || 0) !== i) bad.push(t.id + ':' + i); }); }); E.setTransition(S.pkg, path, { type: 'none' }); }); return { n, bad: bad.slice(0, 5) }; });
  ok(trRes.n > 60 && trRes.bad.length === 0, 'semua transisi tersimpan dan terbaca ulang (' + trRes.n + ' varian)');
  const anRes = await ev(() => { const S = App.S, E = OXE, path = E.slidePaths(S.pkg)[0]; const t = OX.treeOf(S.pkg.xml(path)); const ids = [...t.getElementsByTagName('*')].filter((e) => e.localName === 'cNvPr').map((e) => e.getAttribute('id')); if (ids.length < 2) return null;
    const want = [{ spid: ids[0], k: 'fade', sub: 0, node: 'click', dur: 500, delay: 0 }, { spid: ids[1], k: 'flyIn', sub: 8, node: 'with', dur: 600, delay: 100 }];
    App.mutate(() => E.setAnims(S.pkg, path, want)); const g = E.getAnims(S.pkg, path).list; const r = g.length === 2 && g[0].k === 'fade' && g[1].k === 'flyIn' && g[1].node === 'with'; App.mutate(() => E.setAnims(S.pkg, path, [])); return r; });
  ok(anRes === true, 'animasi tersimpan dan terbaca ulang');
  // fitur tambahan: efek, grup, ganti teks, header dan footer
  const more = await ev(() => { const S = App.S, E = OXE; const ps = [E.slidePaths(S.pkg)[S.cur]], r = {};
    App.mutate(() => { E.addShape(S.pkg, ps[0], 'rect', 500000, 3500000, 1800000, 1200000); E.addShape(S.pkg, ps[0], 'ellipse', 3000000, 3500000, 1800000, 1200000); E.addTextBox(S.pkg, ps[0], 6000000, 3500000, 3000000, 600000, 'alpha beta'); }); App.redrawAll();
    const L = () => App.shapes().filter((n) => !OX.phOf(n)), a = L(); App.select([a[a.length - 3]]); App.setEffect('outerShdw', App.RB.more.shadowXml(2700000, 'tl')); r.shadow = /outerShdw/.test(OXC.ser(L()[L().length - 3]));
    App.select(L().slice(-3, -1)); App.group(); r.group = App.shapes().some((n) => n.localName === 'grpSp'); App.ungroup(); r.ungroup = !App.shapes().some((n) => n.localName === 'grpSp');
    r.replace = App.RB.more.replaceAll('alpha', 'omega', false) >= 1 && App.shapes().some((n) => /omega beta/.test(n.textContent));
    App.RB.more.applyHF([ps[0]], { dt: true, dtAuto: false, dtText: 'Today', ftr: true, ftText: 'Footer X', num: true }); r.hf = ['Footer X', 'Today', 'slidenum'].every((k) => App.shapes().some((n) => OXC.ser(n).indexOf(k) >= 0)); return r; });
  ok(more.shadow && more.group && more.ungroup, 'efek bayangan, grup, dan lepas grup bekerja');
  ok(more.replace, 'ganti teks bekerja');
  ok(more.hf, 'header dan footer menambah tanggal, footer, dan nomor slide');
  // komentar, video, dan efek tambahan
  const ex = await ev(() => { const S = App.S, E = OXE, X2 = OXEX, path = E.slidePaths(S.pkg)[S.cur], r = {};
    App.mutate(() => { X2.addComment(S.pkg, path, 'Cek ini', 'Penguji', 10, 10); }); r.cm = X2.getComments(S.pkg, path).length === 1 && S.pkg.has('ppt/commentAuthors.xml');
    const L = App.shapes().filter((n) => !OX.phOf(n) && n.localName === 'sp'); if (L.length) { App.select([L[0]]); App.setEffect('reflection', '<a:reflection blurRad="6350" stA="52000" endA="300" endPos="55000" dist="0" dir="5400000" sy="-100000" algn="bl" rotWithShape="0"/>'); r.refl = /<a:reflection/.test(OXC.ser(L[0])); } else r.refl = true;
    App.mutate(() => { X2.deleteComment(S.pkg, path, X2.getComments(S.pkg, path)[0].node); }); r.cmDel = X2.getComments(S.pkg, path).length === 0; return r; });
  ok(ex.cm && ex.cmDel, 'komentar dibuat dan dihapus');
  ok(ex.refl, 'efek pantulan tersimpan');
  // tombol kembali
  await ev(() => App.select([]));   const bk = await ev(() => window.onAndroidBack()); await sleep(600);
  ok(bk === true && (await ev(() => document.getElementById('editor').hidden)), 'tombol kembali menutup penyunting ke beranda');
  ok((await ev(() => [...document.querySelectorAll('#fileList .fname b')].some((b) => /luar/.test(b.textContent)))), 'pptx dari luar tercatat di daftar terbaru');

  // berkas bukan pptx ditolak ramah
  await ev(() => Home.openBytes(new Uint8Array([1, 2, 3, 4, 5]), 'rusak.pptx')); await sleep(400);
  ok(await ev(() => !document.getElementById('modal').hidden), 'berkas rusak menampilkan pesan, bukan crash');
};
