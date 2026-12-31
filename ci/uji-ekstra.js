// Uji fitur tambahan: Reuse Slides, Photo Album, Replace Fonts, Compress Pictures, kolom teks, Animation Painter,
// lalu gelombang berikutnya (tema desain, Merge Shapes, panduan, aksesibilitas, master, video) bila tersedia.
const fs = require('fs'), path = require('path');
module.exports = async (page, catat, out) => {
  const ok = (c, m) => catat(!!c, m);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const ev = (fn, ...a) => page.evaluate(fn, ...a);
  const b64 = (f) => fs.readFileSync(path.join(__dirname, 'data', f)).toString('base64');

  // dek baru tiga slide
  await ev(async () => {
    const pkg = await OXE.newDeck(), ls = OXE.layouts(pkg), by = (n) => (ls.find((l) => l.name === n) || ls[1]).path;
    OXE.addSlide(pkg, by('Title Slide'), -1); OXE.addSlide(pkg, by('Title and Content'), 0); OXE.addSlide(pkg, by('Blank'), 1);
    App.openPackage(pkg, 'Uji Ekstra', null);
  });
  await sleep(400);

  // ---------- Reuse Slides ----------
  const ru = await ev(async (b) => {
    App.showSlide(0, true);
    const src = await App.reuseFromBytes(Uint8Array.from(atob(b), (c) => c.charCodeAt(0)), 'charts');
    await new Promise((r) => setTimeout(r, 400));
    const cells = document.querySelectorAll('#modalBox .reuse-cell').length;
    document.querySelectorAll('#modalBox .reuse-cell')[1].click(); // lewati slide kedua
    [...document.querySelectorAll('#modalBox button')].find((x) => x.textContent === 'Insert Selected').click();
    await new Promise((r) => setTimeout(r, 400));
    const n = App.paths().length, ps = App.paths(), p1 = ps[1], d = App.S.pkg.xml(p1);
    const hasChart = /graphicFrame/.test(new XMLSerializer().serializeToString(d));
    const rel = App.S.pkg.rels(p1).map((r) => r.type.split('/').pop());
    const u = await App.S.pkg.toBytes(); const z = await JSZip.loadAsync(u);
    // semua target relasi internal ada
    let missing = 0; for (const k of Object.keys(z.files)) { if (!/\.rels$/.test(k)) continue; const x = await z.file(k).async('string'); const base = k.replace(/(^|\/)_rels\/[^/]*\.rels$/, ''); x.replace(/<Relationship [^>]*>/g, (m) => { if (/TargetMode="External"/.test(m)) return; const t = /Target="([^"]+)"/.exec(m)[1]; const p = OXC.resolve(base ? base + '/x' : 'x', t); if (!z.file(p)) missing++; }); }
    return { cells, n, hasChart, rel: rel.join(','), missing, chartSvg: !!document.querySelector('#stage svg[font-family]') };
  }, b64('charts.pptx'));
  ok(ru.cells === 10, 'Reuse Slides menampilkan sepuluh slide sumber');
  ok(ru.n === 12, 'sembilan slide terpilih tersisip (' + ru.n + ' slide)');
  ok(ru.hasChart && /chart/.test(ru.rel) && /slideLayout/.test(ru.rel), 'slide hasil pakai ulang membawa bagan dan tata letak (' + ru.rel + ')');
  ok(ru.missing === 0, 'tidak ada relasi yang putus setelah pakai ulang (' + ru.missing + ')');
  ok(ru.chartSvg, 'bagan hasil pakai ulang tergambar di kanvas');
  // pertahankan format sumber membawa master baru
  const ks = await ev(async (b) => {
    const before = OXE.layouts(App.S.pkg).length;
    await App.reuseFromBytes(Uint8Array.from(atob(b), (c) => c.charCodeAt(0)), 'bg'); await new Promise((r) => setTimeout(r, 300));
    document.getElementById('reuseKeep').checked = true;
    [...document.querySelectorAll('#modalBox button')].find((x) => x.textContent === 'Insert All').click(); await new Promise((r) => setTimeout(r, 400));
    const after = OXE.layouts(App.S.pkg).length, pr = new XMLSerializer().serializeToString(App.S.pkg.xml('ppt/presentation.xml'));
    const ids = (pr.match(/sldMasterId id="(\d+)"/g) || []).length;
    const u = await App.S.pkg.toBytes(); const z = await JSZip.loadAsync(u);
    return { before, after, ids, n: App.paths().length, size: u.length, ok: !!z.file('ppt/presentation.xml') };
  }, b64('charts2.pptx'));
  ok(ks.after > ks.before && ks.ids >= 2, 'Keep source formatting menyalin master dan tata letak sumber (' + ks.before + ' ke ' + ks.after + ')');
  const idu = await ev(() => { const ids = [], pr = App.S.pkg.xml('ppt/presentation.xml'); for (const m of pr.getElementsByTagNameNS('*', 'sldMasterId')) { ids.push(m.getAttribute('id')); const r = App.S.pkg.relBy('ppt/presentation.xml', m.getAttributeNS(OXC.NSMAP.r, 'id')); for (const l of App.S.pkg.xml(r.target).getElementsByTagNameNS('*', 'sldLayoutId')) ids.push(l.getAttribute('id')); } return [ids.length, new Set(ids).size]; });
  ok(idu[0] === idu[1], 'ID master dan tata letak tetap unik setelah Reuse Slides (' + idu.join(' dari ') + ')');
  fs.writeFileSync(path.join(out, 'reuse.pptx'), Buffer.from(await ev(async () => { const u = await App.S.pkg.toBytes(); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); }), 'base64'));

  // ---------- Photo Album ----------
  const al = await ev(async () => {
    function img(c, w, h) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const x = cv.getContext('2d'); x.fillStyle = c; x.fillRect(0, 0, w, h); return new Promise((r) => cv.toBlob((b) => b.arrayBuffer().then((a) => r(new Uint8Array(a))), 'image/png')); }
    const files = [{ name: 'satu.png', mime: 'image/png', bytes: await img('#d33', 800, 600) }, { name: 'dua.png', mime: 'image/png', bytes: await img('#3a3', 600, 900) }, { name: 'tiga.png', mime: 'image/png', bytes: await img('#33d', 1200, 500) }];
    App.showSlide(0, true); const before = App.paths().length;
    const made = await App.makeAlbum(files, 2, true, true);
    const ps = App.paths(), t = new XMLSerializer().serializeToString(App.S.pkg.xml(ps[1])), s2 = new XMLSerializer().serializeToString(App.S.pkg.xml(ps[2]));
    return { made, added: App.paths().length - before, title: /Photo Album/.test(t), pics: (s2.match(/<p:pic>/g) || []).length, cap: /satu/.test(s2), frame: /outerShdw/.test(s2) };
  });
  ok(al.added === 3 && al.title, 'Photo Album membuat slide judul dan dua slide foto (' + al.added + ')');
  ok(al.pics === 2 && al.cap && al.frame, 'dua foto per slide dengan keterangan dan bingkai');

  // ---------- Replace Fonts ----------
  const rf = await ev(() => {
    App.showSlide(1, true); const used = App.fontsUsed(); const n = App.replaceFont('Calibri', 'Georgia');
    const th = App.S.pkg.xml(App.S.pkg.relOfType(OXE.layouts(App.S.pkg)[0].master, 'theme')[0].target);
    return { used: used.join(','), n, minor: th.getElementsByTagNameNS('*', 'minorFont')[0].getElementsByTagNameNS('*', 'latin')[0].getAttribute('typeface'), after: App.fontsUsed().join(',') };
  });
  ok(/Calibri/.test(rf.used) && rf.n > 0 && rf.minor === 'Georgia', 'Replace Fonts mengganti Calibri menjadi Georgia termasuk font tema (' + rf.n + ')');
  ok(!/(^|,)Calibri(,|$)/.test(rf.after), 'Calibri tidak lagi tersisa setelah diganti');

  // ---------- Compress Pictures ----------
  const cp = await ev(async () => {
    const cv = document.createElement('canvas'); cv.width = 3000; cv.height = 2000; const x = cv.getContext('2d');
    for (let i = 0; i < 400; i++) { x.fillStyle = 'hsl(' + (i * 37 % 360) + ',70%,50%)'; x.fillRect((i * 97) % 3000, (i * 53) % 2000, 300, 200); }
    const by = await new Promise((r) => cv.toBlob((b) => b.arrayBuffer().then((a) => r(new Uint8Array(a))), 'image/jpeg', 0.95));
    App.showSlide(0, true); const pic = App.addNode(() => OXE.addPicture(App.S.pkg, App.curPath(), by, 'jpg', 2743200, 1828800, 1000000, 1000000));
    App.select([pic]); const rid = pic.getElementsByTagNameNS('*', 'blip')[0].getAttributeNS(OXC.NSMAP.r, 'embed'), tgt = App.S.pkg.relBy(App.curPath(), rid).target;
    const b0 = (await App.S.pkg.zip.file(tgt).async('uint8array')).length;
    const saved = await App.compressPictures(96, true);
    const b1 = (await App.S.pkg.zip.file(tgt).async('uint8array')).length;
    const dim = await new Promise((r) => { App.S.pkg.zip.file(tgt).async('uint8array').then((u) => { const im = new Image(); im.onload = () => r(im.naturalWidth); im.src = URL.createObjectURL(new Blob([u], { type: 'image/jpeg' })); }); });
    return { b0, b1, saved, dim };
  });
  ok(cp.b1 < cp.b0 && cp.dim <= 300, 'Compress Pictures 96 ppi mengecilkan gambar 3 inci menjadi lebar ' + cp.dim + ' px (' + Math.round(cp.b0 / 1024) + ' KB ke ' + Math.round(cp.b1 / 1024) + ' KB)');

  // ---------- kolom teks ----------
  const co = await ev(() => {
    App.showSlide(1, true); const sp = App.shapes().find((n) => n.getElementsByTagNameNS('*', 'txBody')[0] && /type="body"|idx="1"/.test(new XMLSerializer().serializeToString(n))) || App.shapes()[1];
    App.select([sp]); App.setColumns(2);
    const x = new XMLSerializer().serializeToString(sp);
    return { attr: /numCol="2"/.test(x), css: !!App.stageEl(sp).querySelector('.tx-cols') };
  });
  ok(co.attr && co.css, 'kolom teks menulis numCol dan tampil dua kolom');

  // ---------- Animation Painter ----------
  const ap = await ev(() => {
    App.showSlide(2, true);
    const a = App.addNode(() => OXE.addShape(App.S.pkg, App.curPath(), 'rect', 500000, 500000, 1500000, 1000000));
    const b = App.addNode(() => OXE.addShape(App.S.pkg, App.curPath(), 'ellipse', 3000000, 500000, 1500000, 1000000));
    const ida = a.getElementsByTagNameNS('*', 'cNvPr')[0].getAttribute('id'), idb = b.getElementsByTagNameNS('*', 'cNvPr')[0].getAttribute('id');
    App.mutate(() => { OXE.setAnims(App.S.pkg, App.curPath(), [{ spid: ida, k: 'flyIn', sub: 4, node: 'click', dur: 750, delay: 250 }]); });
    App.select([App.shapes().find((n) => n.getElementsByTagNameNS('*', 'cNvPr')[0].getAttribute('id') === ida)]); App.animPainter();
    App.select([App.shapes().find((n) => n.getElementsByTagNameNS('*', 'cNvPr')[0].getAttribute('id') === idb)]);
    const l = OXE.getAnims(App.S.pkg, App.curPath()).list;
    return { n: l.length, b: l.filter((e) => e.spid === idb).map((e) => e.k + ':' + e.dur + ':' + e.delay).join() };
  });
  ok(ap.n === 2 && ap.b === 'flyIn:750:250', 'Animation Painter menyalin animasi ke objek lain (' + ap.b + ')');

  // gelombang berikutnya
  try { await require('./uji-ekstra2.js')(page, catat, out); } catch (e) { if (e.code !== 'MODULE_NOT_FOUND') { ok(false, 'uji-ekstra2 galat ' + e.message); } }
};
