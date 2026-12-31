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

  // ---------- Equation ----------
  await dek(); await sleep(300);
  const e1 = await ev(async () => {
    const res = [], bad = [];
    for (const [n, src] of App.EQREADY) { try { const x = OXMATH.ommlXml(src), d = new DOMParser().parseFromString(x, 'text/xml'); if (d.getElementsByTagName('parsererror').length) bad.push(n + ' xml'); const back = OXMATH.toLatex(d.documentElement), x2 = OXMATH.ommlXml(back); if (x2 !== x) bad.push(n + ' bolak balik ' + back); res.push(n); } catch (e) { bad.push(n + ' ' + e.message); } }
    const err = ['\\frac{1}', '\\sqrt{x', '\\foo', '\\left( x'].map((s) => { try { OXMATH.toOmml(s); return 'lolos'; } catch (e) { return e.message; } });
    App.showSlide(2, true); App.insertEquation(App.EQREADY[0][1], 40);
    const m = document.querySelector('#stage .mth math'), r = m.getBoundingClientRect(), fr = m.querySelector('mfrac').getBoundingClientRect(), sh = document.querySelector('#stage .shp').getBoundingClientRect();
    await document.fonts.load("20px 'STIX Two Math'");
    return { n: res.length, bad, err, w: r.width, h: r.height, fh: fr.height, inside: r.left >= sh.left - 2 && r.right <= sh.right + 2 && r.top >= sh.top - 4 && r.bottom <= sh.bottom + 4, font: document.fonts.check("20px 'STIX Two Math'", 'x') };
  });
  ok(e1.n === 14 && !e1.bad.length, 'empat belas rumus siap pakai utuh bolak balik LaTeX dan OMML ' + e1.bad.join(' ; '));
  ok(!e1.err.includes('lolos'), 'rumus salah ketik diberi pesan jelas (' + e1.err.join(' ; ') + ')');
  ok(e1.fh > 20 && e1.w > 60 && e1.inside && e1.font, 'rumus tergambar sebagai pecahan sungguhan di dalam kotaknya ' + JSON.stringify([e1.w, e1.h, e1.fh, e1.inside]));
  const e2 = await ev(async () => {
    const u = await OXE.exportBytes(App.S.pkg), z = await JSZip.loadAsync(u), n = App.curPath(), x = await z.file(n).async('string');
    await Home.openBytes(u, 'rumus'); await new Promise((r) => setTimeout(r, 500)); App.showSlide(2, true);
    const node = App.shapes()[0], again = !!document.querySelector('#stage .mth mfrac');
    App.enterEdit(node); await new Promise((r) => setTimeout(r, 200)); const src = document.getElementById('eqSrc') && document.getElementById('eqSrc').value;
    const ta = document.getElementById('eqSrc'); ta.value = 'E = mc^2'; ta.oninput(); [...document.querySelectorAll('#modalBox button')].find((b) => b.textContent === 'Update').click(); await new Promise((r) => setTimeout(r, 200));
    const now = document.querySelector('#stage .mth').textContent;
    // rumus di tengah kalimat bertahan setelah teks disunting
    App.showSlide(1, true); isi(1, 'Luas lingkaran adalah besar'); const sp = App.shapes()[0]; App.insertInlineEquation(sp, { b: { pi: 0, off: 22 } }, '\\pi r^2');
    const mid = document.querySelector('#stage .shp .tx').textContent; App.enterEdit(App.shapes()[0]); const box = App.S.editing.box; box.querySelectorAll('span[data-ri]')[0].firstChild.nodeValue = 'Nilai luas lingkaran '; App.commitEdit();
    const after = document.querySelector('#stage .shp .tx').textContent, still = !!document.querySelector('#stage .shp .tx .mth msup');
    return { wrap: /<mc:AlternateContent[^>]*><mc:Choice[^>]*Requires="a14"/.test(x) && /<mc:Fallback>/.test(x) && /<m:oMathPara/.test(x), again, src, now, mid, after, still };
  });
  ok(e2.wrap && e2.again, 'rumus disimpan dalam format rumus PowerPoint dan terbuka lagi');
  ok(/\\frac/.test(e2.src || '') && /E/.test(e2.now) && !/a/.test(e2.now), 'rumus bisa disunting ulang (' + e2.src + ')');
  ok(e2.still && /^Nilai luas/.test(e2.after), 'rumus di tengah kalimat tetap utuh setelah teks disunting (' + e2.after + ')');
  await ev(() => { App.showSlide(2, true); App.newSlide(OXE.layouts(App.S.pkg).find((l) => l.name === 'Blank').path); App.insertEquation(App.EQREADY[5][1], 28); }); await simpan('rumus.pptx');
  fs.writeFileSync(path.join(out, 'rumus.png'), Buffer.from(await ev(async () => { const b = await App.slidePng(3, 1280); let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(s); }), 'base64'));

  // ---------- cetak ----------
  const pr = await ev(async () => {
    App.mutate(() => { OXE.setNotes(App.S.pkg, App.paths()[1], 'Catatan pembicara yang panjang. '.repeat(260)); });
    const idx = [0, 1, 2, 3], r = {}; const b64 = (u) => { let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
    for (const l of ['full', 'notes', 'outline', 'h1', 'h2', 'h3', 'h4', 'h6', 'h9']) { const p = await App.makePages({ layout: l, idx, paper: 'a4' }); r[l] = p.pages.length + (p.land ? 'L' : 'P'); }
    const pdf = await App.pagesPdf({ layout: 'h3', idx, paper: 'a4' }), pn = await App.pagesPdf({ layout: 'notes', idx, paper: 'a4' });
    return { r, h3: b64(pdf), notes: b64(pn), range: App.parseRange('1-3, 5, 9', 6).join() };
  });
  fs.writeFileSync(path.join(out, 'handout3.pdf'), Buffer.from(pr.h3, 'base64')); fs.writeFileSync(path.join(out, 'notes.pdf'), Buffer.from(pr.notes, 'base64'));
  ok(pr.r.full === '4L' && pr.r.h1 === '4P' && pr.r.h2 === '2P' && pr.r.h3 === '2P' && pr.r.h4 === '1P' && pr.r.h9 === '1P' && pr.r.outline === '1P', 'sembilan tata letak cetak menghasilkan jumlah halaman yang benar ' + JSON.stringify(pr.r));
  ok(parseInt(pr.r.notes) > 4, 'catatan panjang berlanjut ke halaman berikutnya (' + pr.r.notes + ')');
  ok(pr.range === '0,1,2,4', 'rentang slide khusus dibaca benar');

  // ---------- export video ----------
  const vd = await ev(async () => {
    App.mutate(() => { const p = App.paths(); OXE.setTransition(App.S.pkg, p[1], { type: 'push', dir: 'l', dur: 1 }); OXE.setTransition(App.S.pkg, p[2], { type: 'fade', dur: 0.5, adv: true, advTm: 2 }); });
    App.showSlide(2, true); const id = App.shapes()[0].getElementsByTagNameNS('*', 'cNvPr')[0].getAttribute('id'); App.mutate(() => OXE.setAnims(App.S.pkg, App.curPath(), [{ spid: id, k: 'fadeIn', node: 'click', dur: 500, delay: 0 }]));
    const plan = App.videoPlan({ sec: 1 }).map((p) => [p.hold, p.trans && p.trans.id, p.steps]);
    if (typeof VideoEncoder === 'undefined') return { plan, none: true };
    const v = await App.exportVideo({ h: 360, sec: 1 }); let s = ''; for (let i = 0; i < v.bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, v.bytes.subarray(i, i + 0x8000));
    const vv = window.__vv = document.createElement('video'); vv.preload = 'metadata'; vv.muted = true; vv.src = 'data:video/mp4;base64,' + btoa(s); const dur = await new Promise((r) => { vv.onloadedmetadata = () => r([vv.duration, vv.videoWidth, vv.videoHeight]); vv.onerror = () => r([0, 0, 0]); setTimeout(() => r([-1, 0, 0]), 8000); }); await new Promise((r) => setTimeout(r, 600));
    return { plan, w: v.w, h: v.h, sec: v.sec, codec: v.codec, dur, b: btoa(s) };
  });
  const vr = await ev(async () => { const v = await App.exportVideo({ h: 240, sec: 0.5, recorder: true }); return { n: v.bytes.length, ext: v.ext, sig: [...v.bytes.slice(0, 4)].map((x) => x.toString(16)).join('') }; });
  ok(vr.ext === 'webm' && vr.sig === '1a45dfa3' && vr.n > 1000, 'cadangan rekam WebM berjalan bila encoder MP4 tidak ada ' + JSON.stringify(vr));
  if (vd.b) fs.writeFileSync(path.join(out, 'video.mp4'), Buffer.from(vd.b, 'base64')); delete vd.b;
  ok(vd.none || (vd.w === 640 && Math.abs(vd.dur[0] - vd.sec) < 0.3 && vd.dur[1] === 640), 'export video menghasilkan MP4 yang bisa diputar ' + JSON.stringify(vd));

  // ---------- komentar modern ----------
  await dek(); await sleep(300);
  const cm = await ev(async () => {
    App.showSlide(1, true); App.mutate(() => { OXEX.addComment(App.S.pkg, App.curPath(), 'Komentar lama satu', 'Mhycka H', 10, 10); });
    App.setModernComments(true); const l1 = OXEX.getComments(App.S.pkg, App.curPath());
    App.mutate(() => OXEX.replyModern(App.S.pkg, l1[0].node, 'Balasan dari dosen', 'Dosen')); App.mutate(() => OXEX.addModern(App.S.pkg, App.curPath(), 'Kedua\nbaris dua', 'Mhycka H')); App.mutate(() => OXEX.resolveModern(App.S.pkg, OXEX.getComments(App.S.pkg, App.curPath())[1].node, true));
    const u = await OXE.exportBytes(App.S.pkg), z = await JSZip.loadAsync(u), f = Object.keys(z.files), ct = await z.file('[Content_Types].xml').async('string'), mf = f.find((x) => /modernComment/.test(x)), x = mf ? await z.file(mf).async('string') : '', au = z.file('ppt/authors.xml') ? await z.file('ppt/authors.xml').async('string') : '';
    await Home.openBytes(u, 'komentar'); await new Promise((r) => setTimeout(r, 400)); App.showSlide(1, true); await new Promise((r) => setTimeout(r, 100));
    const l = OXEX.getComments(App.S.pkg, App.curPath()), badge = document.querySelectorAll('.cmbadge').length; document.querySelector('.cmbadge').click(); await new Promise((r) => setTimeout(r, 100)); const items = document.querySelectorAll('#modalBox .cmitem').length; document.getElementById('modal').hidden = true;
    const sid = OXE.slideEntries(App.S.pkg)[1].node.getAttribute('id'), cid = App.S.pkg.xml(App.curPath()).getElementsByTagNameNS('*', 'creationId')[0].getAttribute('val');
    App.mutate(() => l.slice().forEach((c) => OXEX.deleteModern(App.S.pkg, App.curPath(), c.node))); const left = OXEX.getComments(App.S.pkg, App.curPath()).length; App.undo(); const back = OXEX.getComments(App.S.pkg, App.curPath()).length; localStorage.removeItem('ms_modern');
    return { old: f.filter((x) => /comments\/comment\d|commentAuthors/.test(x)).length, ct: /ms-powerpoint\.comments\+xml/.test(ct) && /ms-powerpoint\.authors\+xml/.test(ct), anchor: x.includes('cId="' + cid + '" sldId="' + sid + '"'), authors: (au.match(/<p188:author /g) || []).length, n: l.length, rep: l[0].replies.length, res: l[1].resolved, badge, items, left, back };
  });
  ok(cm.old === 0 && cm.ct && cm.anchor && cm.authors === 2, 'komentar lama diubah menjadi komentar modern dan terikat ke slide ' + JSON.stringify(cm));
  ok(cm.n === 2 && cm.rep === 1 && cm.res && cm.badge === 2 && cm.items === 2 && cm.left === 0 && cm.back === 2, 'komentar modern bisa dibalas, diselesaikan, dihapus, dan diurungkan');
  await simpan('komentar.pptx');
  // ---------- catatan tidak boleh hilang atau pindah slide ----------
  await dek(); await sleep(300);
  const ct = await ev(async () => {
    const t = document.getElementById('notesText'), ketik = (x) => { t.value = x; t.dispatchEvent(new Event('input')); };
    App.showSlide(0, true); ketik('Catatan A'); App.showSlide(1); ketik('Catatan B'); App.showSlide(2); await new Promise((r) => setTimeout(r, 900));
    const l = App.paths().map((p) => OXE.getNotes(App.S.pkg, p)); ketik('Catatan C'); const pkg = App.S.pkg, last = App.paths()[2]; await App.closeDoc(); await new Promise((r) => setTimeout(r, 900));
    return l.concat(OXE.getNotes(pkg, last)).join('|');
  });
  ok(ct === 'Catatan A|Catatan B||Catatan C', 'catatan tersimpan di slide yang benar walau langsung pindah slide atau menutup (' + ct + ')');
};
