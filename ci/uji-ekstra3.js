// Uji gelombang 3: Slide Master, cetak handout dan catatan, komentar modern, Equation, export video.
const fs = require('fs'), path = require('path');
module.exports = async (page, catat, out) => {
  const ok = (c, m) => catat(!!c, m);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const ev = (fn, ...a) => page.evaluate(fn, ...a);
  const simpan = async (n) => fs.writeFileSync(path.join(out, n), Buffer.from(await ev(async () => { const u = await OXE.exportBytes(App.S.pkg); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); }), 'base64'));
  const dek = () => ev(async () => {
    const pkg = await OXE.newDeck(), ls = OXE.layouts(pkg), by = (n) => (ls.find((l) => l.name === n) || ls[1]).path;
    OXE.addSlide(pkg, by('Title Slide'), -1); OXE.addSlide(pkg, by('Title and Content'), 0); OXE.addSlide(pkg, by('Blank'), 1);
    App.openPackage(pkg, 'Uji Ekstra 3', null);
    window.ser = (n) => new XMLSerializer().serializeToString(n);
    window.isi = (i, t) => { App.showSlide(i, true); const sp = App.shapes()[0]; App.mutate(() => { const tb = [...sp.children].find((c) => c.localName === 'txBody'); [...tb.children].filter((c) => c.localName === 'p').forEach((p) => p.remove()); tb.appendChild(OXC.fromXml(sp.ownerDocument, '<a:p xmlns:a="' + OXC.NSMAP.a + '"><a:r><a:rPr lang="en-US"/><a:t>' + t + '</a:t></a:r></a:p>')); App.S.pkg.touch(sp.ownerDocument); }); };
  });
  await dek(); await sleep(400);

  // ---------- Slide Master ----------
  const m1 = await ev(async () => {
    isi(1, 'Judul Uji'); const fs0 = getComputedStyle(document.querySelector('#stage .shp .tx span')).fontSize;
    App.RB.show('view'); const b = [...document.querySelectorAll('#ribbon button')].find((x) => x.textContent.trim() === 'Slide Master'); b.click(); await new Promise((r) => setTimeout(r, 200));
    const n = document.querySelectorAll('#thumbs .th').length, want = App.masterPaths().length, tab = App.RB.curTab(), lay = /slideLayouts/.test(App.curPath());
    App.showSlide(0, true); const onM = /slideMasters/.test(App.curPath());
    const t = App.shapes().find((s) => { const p = OX.phOf(s); return p && p.getAttribute('type') === 'title'; });
    App.select([t]); App.format ? App.format({ sz: 60, color: 'C00000', b: true }) : 0;
    return { btn: !!b, n, want, tab, lay, onM, fs0, api: Object.keys(App).filter((k) => /^(fmt|format|apply)/i.test(k)).join() };
  });
  ok(m1.btn && m1.n === m1.want && m1.tab === 'smaster' && m1.lay && m1.onM, 'Slide Master menampilkan master dan ' + (m1.want - 1) + ' tata letak' + (m1.n === m1.want ? '' : ' ' + JSON.stringify(m1)));

  const gaya = () => ev(async () => { const e = document.querySelector('#stage .shp .tx span'), c = getComputedStyle(e); return { fs: Math.round(parseFloat(c.fontSize)), col: c.color, w: c.fontWeight }; });
  const m2 = await ev(() => { const md = App.S.pkg.xml(App.curPath()), ts = ser(md.getElementsByTagNameNS('*', 'titleStyle')[0]); const sp = App.shapes()[0]; return { sz: /sz="6000"/.test(ts), col: /C00000/.test(ts), run: /sz="6000"/.test(ser(sp)) }; });
  ok(m2.sz && m2.col && !m2.run, 'format judul di master masuk ke titleStyle, bukan ke teks contoh ' + JSON.stringify(m2));
  await ev(() => { App.closeMaster(); App.showSlide(1, true); });
  const g1 = await gaya();
  ok(g1.fs === 80 && g1.col === 'rgb(192, 0, 0)' && +g1.w >= 700, 'judul semua slide ikut berubah dari master ' + JSON.stringify(g1));
  await ev(() => { App.undo(); App.showSlide(1, true); });
  const g2 = await gaya();
  ok(g2.fs !== 80 && g2.col !== 'rgb(192, 0, 0)', 'Undo mengembalikan gaya master ' + JSON.stringify(g2));
  const m3 = await ev(async () => {
    App.redo(); App.openMaster(); const n0 = App.masterPaths().length; App.showSlide(0, true);
    const np = App.masterOp('new'); const n1 = App.masterPaths().length, title = !!OXM.hasPh(App.S.pkg, np, 'title');
    const pic = App.insertPlaceholder('pic'), con = App.insertPlaceholder('obj');
    App.mutate(() => OXM.rename(App.S.pkg, np, 'Tata Letak Saya'));
    const dp = App.masterOp('dup'), dn = OXM.nameOf(App.S.pkg, dp); App.masterOp('del'); const n2 = App.masterPaths().length;
    App.closeMaster(); App.showSlide(1, true); App.newSlide(np); const shp = App.shapes().map((s) => { const p = OX.phOf(s); return p ? p.getAttribute('type') || 'obj' : '-'; });
    App.openMaster(); App.showSlide(App.masterPaths().indexOf(np), true); const del = App.masterOp('del'); const n3 = App.masterPaths().length;
    const ids = []; for (const m of App.masterPaths().filter((p) => OXM.isMaster(p))) for (const l of App.S.pkg.xml(m).getElementsByTagNameNS('*', 'sldLayoutId')) ids.push(l.getAttribute('id'));
    App.closeMaster();
    return { n0, n1, n2, n3, title, dn, shp: shp.join(), del, uniq: new Set(ids).size === ids.length, slides: App.paths().length };
  });
  ok(m3.n1 === m3.n0 + 1 && m3.title && m3.shp === 'title,pic,obj', 'tata letak baru dengan placeholder gambar dan konten bisa dipakai slide ' + JSON.stringify(m3));
  ok(m3.dn === '1_Tata Letak Saya' && m3.n2 === m3.n1 && m3.del === false && m3.n3 === m3.n1 && m3.uniq, 'ganda, hapus, dan perlindungan tata letak yang sedang dipakai');
  const m4 = await ev(async () => {
    App.openMaster(); const lay = App.masterPaths().find((p) => !OXM.isMaster(p) && OXM.nameOf(App.S.pkg, p) === 'Title and Content'); App.showSlide(App.masterPaths().indexOf(lay), true);
    // sunting teks langsung di panggung lalu kembali ke slide
    const sp = App.shapes()[0]; App.mutate(() => OXE.setXfrm(App.S.pkg, sp, { x: 914400, y: 228600, cx: 6000000, cy: 900000 }, null)); App.redrawAll();
    const back = window.onAndroidBack(), mv = App.S.masterView; App.showSlide(1, true); const e = document.querySelector('#stage .shp');
    return { back, mv: !!mv, open: !document.getElementById('editor').hidden, left: Math.round(parseFloat(e.style.left)), top: Math.round(parseFloat(e.style.top)) };
  });
  ok(m4.back && !m4.mv && m4.open && m4.left === 96 && m4.top === 24, 'memindah placeholder tata letak ikut memindah slide, tombol kembali keluar dari Slide Master ' + JSON.stringify(m4));
  await simpan('master.pptx');
};
