// Uji gelombang 2: tema desain, Merge Shapes, panduan pintar, aksesibilitas, ejaan, eyedropper.
const fs = require('fs'), path = require('path');
module.exports = async (page, catat, out) => {
  const ok = (c, m) => catat(!!c, m);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const ev = (fn, ...a) => page.evaluate(fn, ...a);

  await ev(async () => {
    const pkg = await OXE.newDeck(), ls = OXE.layouts(pkg), by = (n) => (ls.find((l) => l.name === n) || ls[1]).path;
    OXE.addSlide(pkg, by('Title Slide'), -1); OXE.addSlide(pkg, by('Title and Content'), 0); OXE.addSlide(pkg, by('Blank'), 1);
    App.openPackage(pkg, 'Uji Ekstra 2', null);
  });
  await sleep(400);

  // ---------- tema desain ----------
  const th = await ev(() => {
    App.RB.show('design'); const hasBtn = [...document.querySelectorAll('#ribbon button')].some((b) => /Themes/.test(b.textContent));
    const ok1 = App.applyDesign('Band'), m = App.S.pkg.relOfType('ppt/presentation.xml', 'slideMaster')[0].target, md = new XMLSerializer().serializeToString(App.S.pkg.xml(m));
    const th = App.S.pkg.xml(App.S.pkg.relOfType(m, 'theme')[0].target), a1 = th.getElementsByTagNameNS('*', 'accent1')[0].firstElementChild.getAttribute('val'), mj = th.getElementsByTagNameNS('*', 'majorFont')[0].getElementsByTagNameNS('*', 'latin')[0].getAttribute('typeface');
    const deco = (md.match(/name="msDesign /g) || []).length;
    App.applyDesign('Midnight'); const md2 = new XMLSerializer().serializeToString(App.S.pkg.xml(m)), deco2 = (md2.match(/name="msDesign Band/g) || []).length, dark = /bg1="dk1"/.test(md2);
    App.showSlide(0, true); const bg = getComputedStyle(document.querySelector('#stage .slide') || document.querySelector('#stage > div')).backgroundColor;
    return { hasBtn, ok1, a1, mj, deco, deco2, dark, bg, n: App.DESIGNS.length };
  });
  ok(th.hasBtn && th.n >= 8, 'galeri Themes ada di tab Design dengan ' + th.n + ' tema');
  ok(th.ok1 && th.a1 === '138D90' && th.mj === 'Georgia' && th.deco === 2, 'tema Band menulis warna, font, dan dua bentuk hiasan di master');
  ok(th.deco2 === 0 && th.dark, 'ganti ke tema Midnight membuang hiasan lama dan memakai latar gelap');
  await page.screenshot({ path: path.join(out, 'tema-midnight.png') });

  // ---------- Merge Shapes ----------
  const mg = await ev(() => {
    App.showSlide(2, true); App.applyDesign('Office');
    const add = (p, x, y) => App.addNode(() => OXE.addShape(App.S.pkg, App.curPath(), p, x, y, 2000000, 2000000));
    const res = {};
    for (const op of ['union', 'combine', 'intersect', 'subtract', 'fragment']) {
      const a = add('rect', 1000000, 1000000), b = add('ellipse', 2000000, 1500000); App.select([a, b]);
      const n = App.mergeShapes(op), sel = App.S.sel, x = sel.map((s) => new XMLSerializer().serializeToString(s)).join('');
      const xf = sel[0].getElementsByTagNameNS('*', 'ext')[0];
      res[op] = { n, cust: (x.match(/<a:custGeom>/g) || []).length, pts: (x.match(/<a:lnTo>/g) || []).length, w: +xf.getAttribute('cx'), h: +xf.getAttribute('cy') };
      App.mutate(() => sel.forEach((s) => s.parentNode.removeChild(s)));
    }
    return res;
  });
  ok(mg.union.n === 1 && mg.union.cust === 1 && Math.abs(mg.union.w - 3000000) < 30000 && Math.abs(mg.union.h - 2500000) < 30000, 'Union menghasilkan satu bentuk seluas gabungan (' + mg.union.w + ' x ' + mg.union.h + ')');
  ok(mg.intersect.n === 1 && Math.abs(mg.intersect.w - 1000000) < 30000, 'Intersect menyisakan irisan (' + mg.intersect.w + ' x ' + mg.intersect.h + ')');
  ok(mg.subtract.n === 1 && mg.combine.n === 1, 'Subtract dan Combine masing masing satu bentuk');
  ok(mg.fragment.n === 3, 'Fragment memecah menjadi tiga bagian (' + mg.fragment.n + ')');

  // ---------- panduan pintar ----------
  const gd = await ev(() => {
    App.showSlide(2, true);
    const a = App.addNode(() => OXE.addShape(App.S.pkg, App.curPath(), 'rect', 914400, 914400, 1828800, 914400));
    const b = App.addNode(() => OXE.addShape(App.S.pkg, App.curPath(), 'rect', 5029200, 3200400, 1828800, 914400));
    const d = { starts: [{ n: b, x: 5029200, y: 3200400 }] };
    // geser b sehingga tepi kirinya hampir sejajar tepi kiri a (selisih 3 px)
    const r = App.guideSnap(d, (914400 - 5029200) / 9525 + 3, 0);
    return { dx: r.dx, want: (914400 - 5029200) / 9525, lines: r.lines.length };
  });
  ok(Math.abs(gd.dx - gd.want) < 0.01 && gd.lines >= 1, 'panduan pintar menjepret tepi kiri ke bentuk lain dan menampilkan garis');

  // ---------- aksesibilitas ----------
  const ac = await ev(async () => {
    const png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
    App.showSlide(2, true); const by = Uint8Array.from(atob(png), (c) => c.charCodeAt(0));
    const pic = App.addNode(() => OXE.addPicture(App.S.pkg, App.curPath(), by, 'png', 914400, 914400, 457200, 457200));
    const list = App.checkAccessibility(), kinds = list.map((i) => i.kind);
    App.accessibilityDialog(); await new Promise((r) => setTimeout(r, 200));
    const rows = document.querySelectorAll('#modalBox .acc-row').length;
    const altRow = [...document.querySelectorAll('#modalBox .acc-row')].find((r) => r.querySelector('input'));
    altRow.querySelector('input').value = 'Logo sekolah'; [...altRow.querySelectorAll('button')].find((b) => b.textContent === 'Save').click();
    document.getElementById('modal').hidden = true;
    const descr = pic.getElementsByTagNameNS('*', 'cNvPr')[0].getAttribute('descr');
    const after = App.checkAccessibility().filter((i) => i.kind === 'alt').length;
    return { kinds: kinds.join(','), rows, descr, after };
  });
  ok(/alt/.test(ac.kinds) && /title/.test(ac.kinds), 'pemeriksa aksesibilitas menemukan gambar tanpa teks alternatif dan slide tanpa judul (' + ac.kinds + ')');
  ok(ac.rows > 0 && ac.descr === 'Logo sekolah' && ac.after === 0, 'teks alternatif bisa diisi langsung dari daftar masalah');

  // ---------- ejaan ----------
  const sp = await ev(() => { const was = App.spellOn; App.toggleSpell(); const on = App.spellOn, nt = document.getElementById('notesText').spellcheck; if (on !== was) App.toggleSpell(); App.RB.show('review'); const btn = [...document.querySelectorAll('#ribbon button')].some((b) => /Spelling/.test(b.textContent)) && [...document.querySelectorAll('#ribbon button')].some((b) => /Check Accessibility/.test(b.textContent)); return { on, nt, btn }; });
  ok(sp.on && sp.nt && sp.btn, 'tombol Spelling menyalakan pemeriksa ejaan dan Check Accessibility ada di tab Review');

  // ---------- eyedropper ----------
  const ey = await ev(async () => {
    App.showSlide(2, true);
    const sp = App.addNode(() => OXE.addShape(App.S.pkg, App.curPath(), 'rect', 0, 0, 1828800, 1828800));
    App.mutate(() => { OXE.setFill(App.S.pkg, sp, '1E90FF'); }); App.redrawAll();
    let got = null; App.eyedropper((h) => { got = h; });
    for (let i = 0; i < 40 && !document.getElementById('eyeLayer'); i++) await new Promise((r) => setTimeout(r, 100));
    const ov = document.getElementById('eyeLayer'); if (!ov) return { got: 'tanpa lapisan' };
    const r = document.getElementById('stageBox').getBoundingClientRect(), x = r.left + 40 * App.S.zoom, y = r.top + 40 * App.S.zoom;
    ov.dispatchEvent(new PointerEvent('pointerdown', { clientX: x, clientY: y, bubbles: true, pointerId: 1 })); ov.dispatchEvent(new PointerEvent('pointerup', { clientX: x, clientY: y, bubbles: true, pointerId: 1 }));
    return { got };
  });
  ok(ey.got === '1E90FF', 'eyedropper mengambil warna dari slide (' + ey.got + ')');

  await require('./uji-ekstra3.js')(page, catat, out);
};
