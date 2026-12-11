// Uji fitur lanjutan My Slide (dipanggil dari uji-lokal.js pada ukuran tablet).
// Setiap fitur diuji lewat alur sungguhan atau API aplikasi, lalu hasil XML diperiksa.
module.exports = async (page, catat, out) => {
  const ok = (c, m) => catat(!!c, m);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const ev = (fn, ...a) => page.evaluate(fn, ...a);
  const ser = () => ev(() => new XMLSerializer().serializeToString(App.S.pkg.xml(App.curPath())));

  // dek baru dengan beberapa tata letak
  await ev(async () => {
    const pkg = await OXE.newDeck(), ls = OXE.layouts(pkg), by = (n) => (ls.find((l) => l.name === n) || ls[1]).path;
    OXE.addSlide(pkg, by('Title Slide'), -1); for (let i = 0; i < 5; i++) OXE.addSlide(pkg, by('Title and Content'), i); OXE.addSlide(pkg, by('Blank'), 5);
    App.openPackage(pkg, 'Uji Fitur', null);
  });
  await sleep(500);
  ok(await ev(() => App.paths().length === 7), 'dek uji fitur berisi tujuh slide');

  // ---------- teks dalam bentuk bukan persegi (regresi sisipan teks) ----------
  const tw = await ev(() => { App.showSlide(6, true); const sp = App.addNode(() => OXE.addShape(App.S.pkg, App.curPath(), 'ellipse', 900000, 900000, 3000000, 1800000)); App.enterEdit(sp); document.execCommand('insertText', false, 'Teks oval'); App.commitEdit(); const tx = App.stageEl(sp).querySelector('.tx'); return tx.getBoundingClientRect().width / App.stageEl(sp).getBoundingClientRect().width; });
  ok(tw > 0.5, 'teks di dalam oval memakai lebar yang wajar (' + tw.toFixed(2) + ')');

  // ---------- Shape Format ----------
  const sf = await ev(() => {
    const sp = App.shapes().find((n) => n.localName === 'sp' && /ellipse/.test(new XMLSerializer().serializeToString(n))); App.select([sp]); App.RB.refresh();
    const tab = !document.querySelector('#tabRow [data-t=shapefmt]').hidden; App.RB.show('shapefmt');
    App.shapeFx.applyStyle(5, 1); App.select([sp]); App.shapeFx.wordArt(3); App.select([sp]); App.setGeom([sp], 'roundRect');
    const x = new XMLSerializer().serializeToString(sp);
    return { tab, grad: /<a:gradFill/.test(x), shadow: /outerShdw/.test(x), textLn: /<a:rPr[^>]*>(?:(?!<\/a:rPr>).)*<a:ln /.test(x), geom: /prst="roundRect"/.test(x), groups: [...document.querySelectorAll('#ribbon .gl')].map((e) => e.textContent).join(',') };
  });
  ok(sf.tab && /Shape Styles/.test(sf.groups) && /WordArt Styles/.test(sf.groups), 'tab Shape Format muncul dengan Shape Styles dan WordArt Styles');
  ok(sf.grad && sf.shadow, 'gaya cepat bentuk menulis gradasi dan bayangan');
  ok(sf.textLn, 'WordArt menulis garis tepi teks');
  ok(sf.geom, 'Change Shape mengganti bentuk menjadi rounded rectangle');
  const alt = await ev(() => { const sp = App.S.sel[0]; const c = sp.getElementsByTagNameNS('*', 'cNvPr')[0]; App.mutate(() => { c.setAttribute('descr', 'Logo tim'); }); return c.getAttribute('descr'); });
  ok(alt === 'Logo tim', 'Alt Text tersimpan pada cNvPr');

  // ---------- Picture Format dan crop ----------
  const png = 'iVBORw0KGgoAAAANSUhEUgAAAEAAAAAgCAIAAAAt/+nTAAAAM0lEQVR42u3OMQEAAAgDoK1/aI3hAfQDqWmbqwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsL+xu/9ElGoAAAAABJRU5ErkJggg==';
  const pf = await ev(async (b64) => {
    App.showSlide(6, true); const by = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    const pic = App.addNode(() => OXE.addPicture(App.S.pkg, App.curPath(), by, 'png', 3200000, 1600000, 5000000, 3000000)); App.select([pic]); App.RB.refresh();
    const tab = !document.querySelector('#tabRow [data-t=picfmt]').hidden;
    App.picFx.setBlipFx('<a:lum bright="20000" contrast="-20000"/>', ['lum']); App.select([pic]); App.picFx.setBlipFx('<a:grayscl/>', ['grayscl', 'duotone', 'biLevel']); App.select([pic]); App.picFx.setBlipFx('<a:alphaModFix amt="70000"/>', ['alphaModFix']); App.select([pic]); App.picFx.applyStyle(0);
    App.select([pic]); App.cropRatio(1, 1); await new Promise((r) => setTimeout(r, 400));
    const x = new XMLSerializer().serializeToString(pic), filt = !!App.stageEl(pic).querySelector('image[filter]');
    return { tab, lum: /<a:lum /.test(x), gray: /<a:grayscl/.test(x), alpha: /alphaModFix amt="70000"/.test(x), frame: /<a:ln [^>]*w="88900"/.test(x), src: /<a:srcRect [^>]*(l|r)="/.test(x), filt };
  }, png);
  ok(pf.tab, 'tab Picture Format muncul saat gambar dipilih');
  ok(pf.lum && pf.gray && pf.alpha, 'koreksi, grayscale dan transparansi gambar tersimpan');
  ok(pf.filt, 'efek gambar tampil sebagai filter di layar');
  ok(pf.frame, 'gaya gambar bingkai putih tersimpan');
  ok(pf.src, 'crop rasio 1:1 menulis srcRect');
  await ev(() => App.startCrop()); await sleep(600);
  const ch = await ev(() => document.querySelectorAll('#selLayer .cph').length);
  ok(ch === 8, 'mode crop menampilkan delapan pegangan');
  const hb = await page.evaluate(() => { const r = document.querySelectorAll('#selLayer .cph')[3].getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  const before = await ev(() => { const s = App.S.sel[0].getElementsByTagNameNS('*', 'srcRect')[0]; return +(s.getAttribute('r') || 0); });
  await page.mouse.move(hb.x, hb.y); await page.mouse.down(); await page.mouse.move(hb.x - 30, hb.y, { steps: 4 }); await page.mouse.up(); await sleep(300);
  const after = await ev(() => { const s = App.S.sel[0].getElementsByTagNameNS('*', 'srcRect')[0]; return +(s.getAttribute('r') || 0); });
  ok(after > before, 'menyeret pegangan kanan memotong gambar');
  await ev(() => App.endCrop());

  // ---------- Chart Design ----------
  const cd = await ev(async () => {
    App.showSlide(3, true); const out = {}; const kinds = App.chartFx.TYPES.map((t) => t[0]);
    const fr = await App.insertChart('col', { noEdit: true }); document.getElementById('modal').hidden = true; await new Promise((r) => setTimeout(r, 100));
    App.select([fr]); App.RB.refresh(); out.tab = !document.querySelector('#tabRow [data-t=chart]').hidden;
    const m = App.chartModel(); m.cats.push('Kategori 5'); m.series.forEach((s, i) => s.vals.push(i + 1)); m.series[0].name = 'Penjualan';
    await App.chartSetData(m); App.select([fr]); App.chartFx.setLabels('outEnd'); App.chartFx.setLegend('r'); App.chartFx.setTitle('Judul Uji'); App.chartFx.setColors(5);
    const m2 = App.chartModel(); out.cats = m2.cats.length; out.name = m2.series[0].name;
    App.chartChangeType('bar-stacked'); await new Promise((r) => setTimeout(r, 200)); App.select([App.shapes().find((n) => n.localName === 'graphicFrame')]); out.kind = App.chartModel().kind;
    const cp = (() => { const c = App.S.sel[0].getElementsByTagNameNS('*', 'chart')[0]; return App.S.pkg.relBy(App.curPath(), c.getAttributeNS(OXC.NSMAP.r, 'id')).target; })();
    const rel = App.S.pkg.rels(cp).find((r) => /package/.test(r.type)); out.xlsx = !!rel && !!App.S.pkg.zip.file(rel.target);
    if (out.xlsx) { const z = await JSZip.loadAsync(await App.S.pkg.zip.file(rel.target).async('uint8array')); const sh = await z.file('xl/worksheets/sheet1.xml').async('string'); out.sheetHas = /Penjualan/.test(sh) && /Kategori 5/.test(sh); }
    // semua jenis
    let made = 0; for (const k of kinds) { App.showSlide(6, true); const f = await App.insertChart(k, { noEdit: true }); document.getElementById('modal').hidden = true; if (f && App.stageEl(f) && App.stageEl(f).querySelector('svg')) made++; }
    out.made = made; out.total = kinds.length;
    return out;
  });
  ok(cd.tab, 'tab Chart Design muncul saat bagan dipilih');
  ok(cd.cats === 5 && cd.name === 'Penjualan', 'Edit Data menambah kategori dan mengganti nama seri');
  ok(cd.kind === 'bar-stacked', 'Change Chart Type menjadi batang bertumpuk');
  ok(cd.xlsx && cd.sheetHas, 'buku kerja Excel tertanam berisi data terbaru');
  ok(cd.made === cd.total, 'semua ' + cd.total + ' jenis bagan bisa disisipkan dan tergambar (' + cd.made + ')');
  await ev(() => { App.showSlide(6, true); App.select(App.shapes().filter((n) => n.localName === 'graphicFrame')); App.del(); });

  // ---------- Table ----------
  const tb = await ev(() => {
    App.showSlide(4, true); const fr = App.addNode(() => OXE.addTable(App.S.pkg, App.curPath(), 4, 4, 800000, 1800000, 8000000, 3200000)); App.select([fr]); App.S.lastTd = null;
    App.tableFx.mergeRange(0, 0, 1, 1); App.select([fr]); App.S.lastTd = null; App.tableFx.borders('all'); App.tableFx.vAlign('ctr'); App.tableFx.shadeAll('FFF2CC'); App.tableFx.distribute('cols');
    const x = new XMLSerializer().serializeToString(fr), td = App.stageEl(fr).querySelectorAll('td').length;
    App.select([fr]); App.S.lastTd = App.stageEl(fr).querySelector('td'); App.tableFx.split(); const x2 = new XMLSerializer().serializeToString(App.S.sel[0]);
    return { merged: /gridSpan="2"/.test(x) && /rowSpan="2"/.test(x) && /hMerge="1"/.test(x), lines: /<a:lnL w="12700"/.test(x), anchor: /anchor="ctr"/.test(x), fill: /FFF2CC/.test(x), td, split: !/gridSpan/.test(x2) };
  });
  ok(tb.merged && tb.td === 13, 'gabung sel 2x2 tersimpan dan tampil (13 sel)');
  ok(tb.lines && tb.anchor && tb.fill, 'garis tepi, perataan tengah dan warna sel tersimpan');
  ok(tb.split, 'Split Cells membatalkan gabungan');

  // ---------- Draw ----------
  await ev(() => { App.showSlide(5, true); App.RB.show('draw'); App.setDrawTool('p2'); });
  const bx = await ev(() => { const b = document.getElementById('stageBox').getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height }; });
  await page.mouse.move(bx.x + bx.w * 0.2, bx.y + bx.h * 0.75); await page.mouse.down();
  for (let i = 0; i < 15; i++) await page.mouse.move(bx.x + bx.w * (0.2 + i * 0.02), bx.y + bx.h * (0.75 + Math.sin(i / 3) * 0.05));
  await page.mouse.up(); await sleep(300);
  const ink1 = await ev(() => App.shapes().filter((n) => /^Ink/.test(n.getElementsByTagNameNS('*', 'cNvPr')[0].getAttribute('name'))).length);
  ok(ink1 === 1, 'pena di tab Draw membuat bentuk tinta');
  await ev(() => App.setDrawTool('eraser'));
  const ip = await ev(() => { const n = App.shapes().find((x) => /^Ink/.test(x.getElementsByTagNameNS('*', 'cNvPr')[0].getAttribute('name'))); const p = App.stageEl(n).querySelector('path').getBoundingClientRect(); return { x: p.x + p.width * 0.5, y: p.y + p.height * 0.5 }; });
  await page.mouse.move(ip.x - 30, ip.y); await page.mouse.down(); await page.mouse.move(ip.x + 30, ip.y, { steps: 12 }); for (let dy = -20; dy <= 20; dy += 4) await page.mouse.move(ip.x, ip.y + dy); await page.mouse.up(); await sleep(300);
  const ink2 = await ev(() => App.shapes().filter((n) => /^Ink/.test(n.getElementsByTagNameNS('*', 'cNvPr')[0].getAttribute('name'))).length);
  ok(ink2 === 0, 'penghapus menghapus tinta');
  await ev(() => App.setDrawTool(null));

  // ---------- Icons, SmartArt, link ----------
  const ic = await ev(async () => { App.showSlide(5, true); const made = await App.insertIcons(['graduation-cap', 'cpu'], '#4472C4'); const x = new XMLSerializer().serializeToString(made[0]); const rels = App.S.pkg.rels(App.curPath()).filter((r) => /\.svg$/.test(r.target)); return { n: made.length, svg: /svgBlip/.test(x), rel: rels.length, descr: made[0].getElementsByTagNameNS('*', 'cNvPr')[0].getAttribute('descr') }; });
  ok(ic.n === 2 && ic.svg && ic.rel === 2, 'dua ikon tersisip sebagai gambar dengan SVG asli');
  ok(ic.descr === 'graduation cap', 'ikon mendapat Alt Text otomatis');
  const sa = await ev(() => { const kinds = ['process', 'cycle', 'hierarchy', 'list', 'pyramid', 'timeline', 'venn', 'matrix'], res = []; kinds.forEach((k) => { App.showSlide(6, true); const g = App.insertDiagram(k, 'Satu\n- Dua\n- Tiga\nEmpat'); res.push(g.getElementsByTagNameNS(OXC.NSMAP.p, 'sp').length); App.select([g]); App.del(); }); return res; });
  ok(sa.length === 8 && sa.every((n) => n >= 3), 'delapan jenis diagram SmartArt tersisip (' + sa.join(',') + ')');
  const lk = await ev(() => { App.showSlide(5, true); const n = App.shapes().find((x) => x.localName === 'pic'); App.select([n]); App.applyLink({ slide: App.paths()[2] }); const h = App.S.sel[0].getElementsByTagNameNS('*', 'hlinkClick')[0]; return h && h.getAttribute('action'); });
  ok(lk === 'ppaction://hlinksldjump', 'tautan ke slide lain tersimpan');
  await ev(() => { localStorage.setItem('myslide.presenter', '0'); App.present(5); }); await sleep(800);
  const lp = await ev(() => { const e = document.querySelector('#showStage [data-hlink]'); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  if (lp) { await page.mouse.click(lp.x, lp.y); await sleep(600); }
  ok(await ev(() => App.showApi() && App.showApi().state.vis[App.showApi().state.pos] === 2), 'mengetuk tautan saat presentasi melompat ke slide tujuan');
  await page.keyboard.press('Escape'); await sleep(400);

  // ---------- Slide Show: Presenter View, tinta, navigator, layar hitam ----------
  await ev(() => { OXE.setNotes(App.S.pkg, App.paths()[1], 'Catatan presenter'); localStorage.setItem('myslide.presenter', '1'); App.present(1); }); await sleep(900);
  const pv = await ev(() => ({ on: document.getElementById('show').classList.contains('presenter'), notes: document.getElementById('presNotes').textContent, next: !!document.querySelector('#presNext .pv') }));
  ok(pv.on && pv.notes === 'Catatan presenter' && pv.next, 'Presenter View menampilkan catatan dan slide berikut');
  await page.screenshot({ path: out + '/tb-20-presenter.png' });
  await ev(() => App.showApi().setTool('pen'));
  const sr = await ev(() => { const b = document.getElementById('showStage').getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height }; });
  await page.mouse.move(sr.x + sr.w * 0.3, sr.y + sr.h * 0.5); await page.mouse.down(); await page.mouse.move(sr.x + sr.w * 0.6, sr.y + sr.h * 0.55, { steps: 10 }); await page.mouse.up(); await sleep(200);
  ok(await ev(() => (App.showApi().state.ink[1] || []).length === 1), 'pena saat presentasi merekam goresan');
  await ev(() => { App.showApi().setTool(null); App.showApi().navOpen(); }); await sleep(400);
  ok(await ev(() => document.querySelectorAll('#showNav .navth').length === 7), 'navigator menampilkan semua slide');
  await ev(() => document.querySelectorAll('#showNav .navth')[3].click()); await sleep(400);
  ok(await ev(() => App.showApi().state.pos === 3), 'memilih slide di navigator melompat ke slide itu');
  await page.keyboard.press('b'); await sleep(100); ok(await ev(() => document.getElementById('show').classList.contains('blank-b')), 'tombol B membuat layar hitam'); await page.keyboard.press('b');
  await page.keyboard.press('Escape'); await sleep(400);
  ok(await ev(() => /Keep ink/.test((document.querySelector('#modalBox h3') || {}).textContent || '')), 'akhir presentasi menanyakan simpan tinta');
  await ev(() => document.querySelector('#modalBox .btn.pri').click()); await sleep(400);
  ok(await ev(() => { const d = App.S.pkg.xml(App.paths()[1]); return [...d.getElementsByTagNameNS('*', 'cNvPr')].some((c) => /^Ink/.test(c.getAttribute('name'))); }), 'tinta presentasi disimpan sebagai bentuk di slide');
  await ev(() => { localStorage.setItem('myslide.presenter', '0'); App.mutate(() => App.writeShowSetup({ loop: true, useTimings: true, from: 0, to: 0 })); });
  ok(await ev(() => App.showSetup().loop === true && /loop="1"/.test(new XMLSerializer().serializeToString(App.S.pkg.xml('ppt/presProps.xml')))), 'Set Up Slide Show menyimpan loop di presProps');
  await ev(() => { App.present(6); }); await sleep(500); await ev(() => App.showApi().go(1)); await sleep(500);
  ok(await ev(() => App.showApi().state.pos === 0), 'loop kembali ke slide pertama setelah slide terakhir');
  await page.keyboard.press('Escape'); await sleep(300);
  await ev(() => App.mutate(() => App.writeShowSetup({ loop: false, useTimings: true, from: 0, to: 0 })));

  // ---------- Outline, Section, Selection Pane, bullet, autofit ----------
  const ol = await ev(async () => {
    App.setView('outline'); await new Promise((r) => setTimeout(r, 150));
    const t = document.querySelectorAll('.oltitle'), b = document.querySelectorAll('.olbody');
    t[1].value = 'Judul dari Outline'; t[1].dispatchEvent(new Event('change')); b[0] && 0;
    const bodyIdx = [...document.querySelectorAll('.olitem')].findIndex((it) => it.querySelector('.olbody'));
    const bb = document.querySelectorAll('.olitem')[1].querySelector('.olbody'); bb.value = 'Poin satu\n\tSub poin\nPoin dua'; bb.dispatchEvent(new Event('change'));
    const lines = App.outlineText.get(App.paths()[1], 'body'), title = App.outlineText.get(App.paths()[1], 'title');
    App.setView('normal'); return { lines: lines.join('|'), title: title.join(''), items: t.length };
  });
  ok(ol.items === 7 && ol.title === 'Judul dari Outline' && ol.lines === 'Poin satu|\tSub poin|Poin dua', 'Outline View mengubah judul dan poin bertingkat');
  const sc = await ev(() => { App.showSlide(0, true); App.sectionFx.add('Pembuka'); App.showSlide(3, true); App.sectionFx.add('Isi'); App.showSlide(1, true); App.newSlide(); const a = App.sections(); App.showSlide(4, true); App.delSlide(); const b = App.sections(); return { a: a.map((s) => s.name + ':' + s.slides.join('.')).join(' '), b: b.map((s) => s.name + ':' + s.slides.join('.')).join(' '), heads: document.querySelectorAll('#thumbs .sechd').length }; });
  ok(sc.a === 'Pembuka:0.1.2.3 Isi:4.5.6.7', 'section baru mengikuti slide yang ditambahkan (' + sc.a + ')');
  ok(sc.b === 'Pembuka:0.1.2.3 Isi:4.5.6' && sc.heads === 2, 'section tetap rapi setelah slide dihapus dan judul section tampil');
  const sp = await ev(() => { App.showSlide(1, true); App.selectionPane(); const rows = document.querySelectorAll('#selPane .sprow').length; document.querySelectorAll('#selPane .speye')[0].click(); const hid = App.shapes().filter((n) => n.getElementsByTagNameNS('*', 'cNvPr')[0].getAttribute('hidden') === '1').length; document.querySelector('#selPane [data-a=show]').click(); const hid2 = App.shapes().filter((n) => n.getElementsByTagNameNS('*', 'cNvPr')[0].getAttribute('hidden') === '1').length; App.selectionPane(); return { rows, hid, hid2 }; });
  ok(sp.rows >= 2 && sp.hid === 1 && sp.hid2 === 0, 'Selection Pane menyembunyikan dan menampilkan objek');
  const bu = await ev(async () => {
    App.showSlide(1, true); const body = App.shapes().find((n) => { const ph = n.getElementsByTagNameNS('*', 'ph')[0]; return ph && !ph.getAttribute('type'); });
    App.select([body]); App.applyBullet('arabicParenR', true); App.select([body]);
    const x1 = new XMLSerializer().serializeToString(body);
    App.mutate(() => App.outlineText.set(App.paths()[1], 'body', Array.from({ length: 18 }, (_, i) => 'Baris uji autofit nomor ' + (i + 1) + ' yang cukup panjang')));
    const bp = body.getElementsByTagNameNS('*', 'bodyPr')[0]; App.mutate(() => { [...bp.children].forEach((c) => bp.removeChild(c)); bp.appendChild(OXC.fromXml(bp.ownerDocument, '<a:normAutofit/>')); App.S.pkg.touch(bp); });
    App.renderStage(); App.select([body]); App.enterEdit(body); App.commitEdit(); await new Promise((r) => setTimeout(r, 300));
    const tx = App.stageEl(body).querySelector('.tx'), ps = tx.children, last = ps[ps.length - 1].getBoundingClientRect(), box = tx.getBoundingClientRect();
    return { num: /buAutoNum type="arabicParenR"/.test(x1), fs: body.getElementsByTagNameNS('*', 'normAutofit')[0].getAttribute('fontScale'), inside: last.bottom <= box.bottom + 2 };
  });
  ok(bu.num, 'penomoran 1) 2) 3) tersimpan');
  ok(bu.inside && bu.fs && +bu.fs < 100000, 'autofit mengecilkan teks agar muat dan menyimpan fontScale (' + bu.fs + ')');

  // ---------- simpan, ekspor, bagikan ----------
  const ex = await ev(async () => {
    const b = await OXE.exportBytes(App.S.pkg), z = await JSZip.loadAsync(b), names = Object.keys(z.files);
    const png = await App.slidePng(1, 640), pdf = await App.exportPdfBytes(false), pdfHead = String.fromCharCode.apply(null, pdf.subarray(0, 8)), pages = (new TextDecoder('latin1').decode(pdf).match(/\/Type \/Page\b/g) || []).length;
    const cv = await App.slideCanvas(1, 320), d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let dark = 0; for (let i = 0; i < d.length; i += 4) if (d[i] < 128) dark++;
    return { dirs: names.filter((n) => n.endsWith('/')).length, first: names[0], png: png[0] === 0x89 && png[1] === 0x50, pdfHead, pages, n: App.paths().length, dark };
  });
  ok(ex.dirs === 0 && ex.first === '[Content_Types].xml', 'berkas pptx tanpa entri folder dan Content_Types di depan');
  ok(ex.png && ex.dark > 50, 'slide bisa diekspor sebagai gambar PNG berisi teks');
  ok(/^%PDF-1\./.test(ex.pdfHead) && ex.pages === ex.n, 'ekspor PDF berisi ' + ex.pages + ' halaman sesuai jumlah slide');
  const sv = await ev(async () => { App.S.uri = null; let r = await App.save(); return { r, uri: App.S.uri, dirty: App.fileDirty() }; });
  ok(sv.r === true, 'Save tanpa berkas asal beralih ke Save As');
  ok(await ev(() => { App.S.uri = 'content://uji/1'; App.markFileSaved(); const a = App.fileDirty(); App.mutate(() => { }); const b = App.fileDirty(); App.S.uri = null; return a === false && b === true; }), 'penanda perubahan berkas asal bekerja');
  ok(await ev(() => { const w = App.wavBytes([new Float32Array(4410).fill(0.25)], 44100, 22050); const h = String.fromCharCode.apply(null, w.subarray(0, 4)) + String.fromCharCode.apply(null, w.subarray(8, 12)); return h === 'RIFFWAVE' && w.length === 44 + 2205 * 2; }), 'rekaman suara dikodekan sebagai WAV yang benar');

  // ---------- buka ulang hasil ekspor ----------
  const rt = await ev(async () => {
    const b = await OXE.exportBytes(App.S.pkg); window.__fitur = b; const n0 = App.paths().length, sec0 = JSON.stringify(App.sections());
    await Home.openBytes(b, 'Uji Fitur Ulang'); await new Promise((r) => setTimeout(r, 600));
    return { n: App.paths().length === n0, sec: JSON.stringify(App.sections()) === sec0, charts: App.paths().some((p) => App.S.pkg.rels(p).some((r) => r.type === 'chart')) };
  });
  ok(rt.n && rt.sec, 'berkas hasil ekspor terbuka lagi dengan slide dan section yang sama');
  await page.screenshot({ path: out + '/tb-21-fitur.png' });
};
