// Pita menu: tab, tombol, galeri, dan dialog.
(function (g) {
  'use strict';
  var U = g.UI, $ = U.$, App = g.App, S = App.S, E = g.OXE, X = g.OX, C = g.OXC, G = g.OXG, kid = C.kid, kids = C.kids, at = C.at, atn = C.atn, esc = U.esc;
  var stateFns = [], tabs = {}, curTab = 'home';

  // ---------- pembuat tombol ----------
  function noFocus(b) { b.addEventListener('pointerdown', function (e) { e.preventDefault(); }); return b; }
  function btn(label, icon, fn, o) {
    o = o || {}; var b = U.el('button', 'rb' + (o.big ? ' big' : '') + (o.sm ? ' sm' : ''), (icon ? U.ic(icon) : '') + (o.glyph ? '<b style="font-size:16px;line-height:1">' + o.glyph + '</b>' : '') + (label && !o.sm ? '<span>' + esc(label) + '</span>' : '') + (o.car ? '<span class="car">▾</span>' : ''), { title: o.title || label || '' });
    noFocus(b); b.onclick = function (e) { fn(b, e); };
    if (o.on) stateFns.push(function () { b.classList.toggle('on', !!o.on()); });
    if (o.en) stateFns.push(function () { b.disabled = !o.en(); });
    return b;
  }
  function grp(label, items) { var g2 = U.el('div', 'grp'), it = U.el('div', 'items'); items.forEach(function (x) { if (x) it.appendChild(x); }); g2.appendChild(it); g2.appendChild(U.el('div', 'gl', esc(label))); return g2; }
  function row(items) { var r = U.el('div', 'rbrow'); items.forEach(function (x) { r.appendChild(x); }); return r; }
  function col(items) { var r = U.el('div'); r.style.cssText = 'display:flex;flex-direction:column;gap:2px;align-items:center'; items.forEach(function (x) { r.appendChild(x); }); return r; }
  function sel(opts, val, fn, cls) {
    var s = U.el('select', 'sel2 ' + (cls || '')); opts.forEach(function (o) { var op = U.el('option', null, esc(o[1] != null ? o[1] : o[0])); op.value = o[0]; s.appendChild(op); }); s.value = val; s.onchange = function () { fn(s.value); }; return s;
  }
  var hasSel = function () { return S.sel.length > 0 || !!S.editing; };
  var hasShape = function () { return S.sel.length > 0 && !S.editing; };

  // ---------- galeri bentuk ----------
  var SHAPES = [['rect', 'Persegi'], ['roundRect', 'Persegi bulat'], ['ellipse', 'Elips'], ['triangle', 'Segitiga'], ['rtTriangle', 'Segitiga siku'], ['diamond', 'Belah ketupat'], ['parallelogram', 'Jajar genjang'], ['trapezoid', 'Trapesium'], ['pentagon', 'Segi lima'], ['hexagon', 'Segi enam'], ['octagon', 'Segi delapan'], ['plus', 'Tambah'], ['rightArrow', 'Panah kanan'], ['leftArrow', 'Panah kiri'], ['upArrow', 'Panah atas'], ['downArrow', 'Panah bawah'], ['leftRightArrow', 'Panah dua arah'], ['chevron', 'Chevron'], ['homePlate', 'Pentagon panah'], ['star4', 'Bintang 4'], ['star5', 'Bintang 5'], ['star6', 'Bintang 6'], ['heart', 'Hati'], ['lightningBolt', 'Petir'], ['moon', 'Bulan'], ['sun', 'Matahari'], ['cloud', 'Awan'], ['wedgeRectCallout', 'Balon kata'], ['wedgeEllipseCallout', 'Balon pikir'], ['can', 'Silinder'], ['cube', 'Kubus'], ['donut', 'Donat'], ['frame', 'Bingkai'], ['leftBracket', 'Kurung siku'], ['rightBrace', 'Kurawal'], ['flowChartProcess', 'Proses'], ['flowChartDecision', 'Keputusan'], ['line', 'Garis'], ['arrowLine', 'Garis panah'], ['bentConnector3', 'Konektor siku'], ['curvedConnector3', 'Konektor lengkung']];
  function shapeThumb(prst) {
    var pr = prst === 'arrowLine' ? 'line' : prst, geo = G.preset(pr, 36, 26, {}) || G.preset('rect', 36, 26, {}); if (/Connector/.test(pr) && pr !== 'line') { }
    var open = geo.open || /^line$|Connector/.test(pr);
    return '<svg width="40" height="30" viewBox="-2 -2 40 30"><path d="' + geo.d + '" fill="' + (open ? 'none' : '#4472C4') + '" stroke="' + (open ? '#444' : '#2F528F') + '" stroke-width="1.5"/></svg>';
  }
  function insertShape(prst) {
    var W = App.slideSize(), w = 1828800, h = 1188720, line = /^(line|arrowLine|bentConnector3|curvedConnector3)$/.test(prst);
    App.addNode(function () {
      var n = E.addShape(S.pkg, App.curPath(), prst === 'arrowLine' ? 'straightConnector1' : prst, (W.cx - w) / 2, (W.cy - h) / 2, w, line ? 0 : h);
      if (prst === 'arrowLine') E.setLine(S.pkg, n, { tail: 'triangle' });
      return n;
    });
  }
  function shapeGallery(anchor) {
    U.openPop(anchor, function (p, close) { var gal = U.el('div', 'gal'); gal.style.gridTemplateColumns = 'repeat(' + (innerWidth < 500 ? 4 : 6) + ',58px)'; SHAPES.forEach(function (s) { var b = U.el('button', null, shapeThumb(s[0]) + '<span style="font-size:10px">' + esc(s[1]) + '</span>'); b.title = s[1]; b.onclick = function () { close(); insertShape(s[0]); }; gal.appendChild(b); }); p.appendChild(gal); });
  }

  // ---------- dialog ----------
  function tablePicker(anchor) {
    U.openPop(anchor, function (p, close) {
      var cols = 8, rows = 6, grid = U.el('div', 'tbpick'), info = U.el('div', null, 'Sisipkan tabel'); info.style.cssText = 'padding:2px 8px;font-size:12px;color:#aaa;text-align:center'; grid.style.gridTemplateColumns = 'repeat(' + cols + ',22px)';
      var cells = []; for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++) { var i = U.el('i'); i.dataset.r = r + 1; i.dataset.c = c + 1; grid.appendChild(i); cells.push(i); }
      function hl(r, c) { cells.forEach(function (x) { x.classList.toggle('on', +x.dataset.r <= r && +x.dataset.c <= c); }); info.textContent = c + ' × ' + r; }
      grid.onpointermove = function (e) { var t = e.target; if (t.tagName === 'I') hl(+t.dataset.r, +t.dataset.c); };
      grid.onclick = function (e) { var t = e.target; if (t.tagName === 'I') { close(); insertTable(+t.dataset.r, +t.dataset.c); } };
      p.appendChild(info); p.appendChild(grid);
      var more = U.el('button', 'mi', '<span>Tabel lain…</span>'); more.onclick = function () { close(); tableDialog(); }; p.appendChild(more);
    });
  }
  function tableDialog() {
    U.modal(function (b, close) {
      b.appendChild(U.el('h3', null, 'Sisipkan tabel')); b.appendChild(U.el('div', 'row', '<label>Jumlah kolom<input type="number" id="tdC" min="1" max="20" value="4"></label><label>Jumlah baris<input type="number" id="tdR" min="1" max="50" value="4"></label>'));
      var bt = U.el('div', 'btns'), c = U.el('button', 'btn', 'Batal'), o = U.el('button', 'btn pri', 'OK'); c.onclick = close; o.onclick = function () { var cc = Math.max(1, Math.min(20, +$('tdC').value || 1)), rr = Math.max(1, Math.min(50, +$('tdR').value || 1)); close(); insertTable(rr, cc); }; bt.appendChild(c); bt.appendChild(o); b.appendChild(bt);
    });
  }
  function insertTable(r, c) {
    var W = App.slideSize(), w = Math.min(W.cx * 0.8, c * 1600000), h = Math.min(W.cy * 0.6, r * 420000);
    App.addNode(function () { return E.addTable(S.pkg, App.curPath(), r, c, (W.cx - w) / 2, (W.cy - h) / 2, w, h); });
  }
  function insertTextBox() {
    var W = App.slideSize(), w = 3200400, h = 461665;
    var n = App.addNode(function () { return E.addTextBox(S.pkg, App.curPath(), (W.cx - w) / 2, (W.cy - h) / 2, w, h); });
    if (n) setTimeout(function () { App.enterEdit(n); }, 30);
  }
  function insertTextBoxWith(text, size, bold) {
    var W = App.slideSize(), w = 3200400, h = 461665;
    App.addNode(function () { var n = E.addTextBox(S.pkg, App.curPath(), (W.cx - w) / 2, (W.cy - h) / 2, w, h, text); if (size || bold) E.formatShape(S.pkg, n, { sz: size, b: bold }); return n; });
  }
  function insertSymbol(ch) {
    if (S.editing) { S.editing.box.focus(); document.execCommand('insertText', false, ch); } else insertTextBoxWith(ch, 32);
  }
  function symbolMenu(anchor) {
    var list = '©®™°±×÷≠≈≤≥∞√∑π∆Ω€£¥¢§¶•…–—«»‹›←→↑↓↔⇒⇔✓✗★☆♥♦♣♠☀☁☂☎✉✂✈♪☺'.split('');
    U.openPop(anchor, function (p, close) { var gr = U.el('div', 'cgrid'); gr.style.gridTemplateColumns = 'repeat(10,30px)'; list.forEach(function (ch) { var b = noFocus(U.el('button', null, ch)); b.style.cssText = 'width:30px;height:30px;font-size:16px;border:1px solid #444'; b.onclick = function () { close(); insertSymbol(ch); }; gr.appendChild(b); }); p.appendChild(gr); });
  }
  function linkDialog() {
    var saved = S.editing ? S.savedSel : null;
    U.modal(function (b, close) {
      b.appendChild(U.el('h3', null, 'Sisipkan tautan')); b.appendChild(U.el('p', null, S.editing ? 'Teks yang dipilih akan menjadi tautan.' : 'Seluruh teks pada objek terpilih akan menjadi tautan.'));
      b.appendChild(U.el('div', 'row', '<label>Alamat web<input type="text" id="lkU" placeholder="https://" value="https://"></label>'));
      var bt = U.el('div', 'btns'), c = U.el('button', 'btn', 'Batal'), o = U.el('button', 'btn pri', 'OK'); c.onclick = close;
      o.onclick = function () { var url = $('lkU').value.trim(); close(); if (!url) return; var rid = S.pkg.addRel(App.curPath(), 'hyperlink', url, true); if (saved) S.savedSel = saved; App.format({ link: rid, u: true }); };
      bt.appendChild(c); bt.appendChild(o); b.appendChild(bt); setTimeout(function () { $('lkU').focus(); }, 50);
    });
  }

  // ---------- bagan sederhana ----------
  function chartXml(type, cats, series) {
    var NSC = 'xmlns:c="' + C.NSMAP.c + '" xmlns:a="' + C.NSMAP.a + '" xmlns:r="' + C.NSMAP.r + '"';
    function strCache(arr) { return '<c:strLit><c:ptCount val="' + arr.length + '"/>' + arr.map(function (v, i) { return '<c:pt idx="' + i + '"><c:v>' + esc(v) + '</c:v></c:pt>'; }).join('') + '</c:strLit>'; }
    function numCache(arr) { return '<c:numLit><c:formatCode>General</c:formatCode><c:ptCount val="' + arr.length + '"/>' + arr.map(function (v, i) { return '<c:pt idx="' + i + '"><c:v>' + v + '</c:v></c:pt>'; }).join('') + '</c:numLit>'; }
    var acc = ['accent1', 'accent2', 'accent3', 'accent4', 'accent5', 'accent6'];
    var ser = series.map(function (s, i) { return '<c:ser><c:idx val="' + i + '"/><c:order val="' + i + '"/><c:tx><c:v>' + esc(s.name) + '</c:v></c:tx><c:spPr>' + (type === 'line' ? '<a:ln w="28575"><a:solidFill><a:schemeClr val="' + acc[i % 6] + '"/></a:solidFill></a:ln>' : '<a:solidFill><a:schemeClr val="' + acc[i % 6] + '"/></a:solidFill>') + '</c:spPr>' + (type === 'bar' ? '<c:invertIfNegative val="0"/>' : '') + '<c:cat>' + strCache(cats) + '</c:cat><c:val>' + numCache(s.vals) + '</c:val>' + (type === 'line' ? '<c:smooth val="0"/>' : '') + '</c:ser>'; }).join('');
    var body;
    if (type === 'pie') body = '<c:pieChart><c:varyColors val="1"/>' + ser + '</c:pieChart>';
    else if (type === 'line') body = '<c:lineChart><c:grouping val="standard"/><c:varyColors val="0"/>' + ser + '<c:marker val="1"/><c:axId val="111"/><c:axId val="222"/></c:lineChart>';
    else body = '<c:barChart><c:barDir val="col"/><c:grouping val="clustered"/><c:varyColors val="0"/>' + ser + '<c:gapWidth val="150"/><c:axId val="111"/><c:axId val="222"/></c:barChart>';
    var axes = type === 'pie' ? '' : '<c:catAx><c:axId val="111"/><c:scaling><c:orientation val="minMax"/></c:scaling><c:delete val="0"/><c:axPos val="b"/><c:crossAx val="222"/></c:catAx><c:valAx><c:axId val="222"/><c:scaling><c:orientation val="minMax"/></c:scaling><c:delete val="0"/><c:axPos val="l"/><c:majorGridlines/><c:crossAx val="111"/></c:valAx>';
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<c:chartSpace ' + NSC + '><c:roundedCorners val="0"/><c:chart><c:autoTitleDeleted val="1"/><c:plotArea><c:layout/>' + body + axes + '</c:plotArea><c:legend><c:legendPos val="b"/><c:overlay val="0"/></c:legend><c:plotVisOnly val="1"/></c:chart></c:chartSpace>';
  }
  function insertChart(type) {
    var cats = ['Kategori 1', 'Kategori 2', 'Kategori 3', 'Kategori 4'], series = type === 'pie' ? [{ name: 'Seri 1', vals: [4.3, 2.5, 3.5, 4.5] }] : [{ name: 'Seri 1', vals: [4.3, 2.5, 3.5, 4.5] }, { name: 'Seri 2', vals: [2.4, 4.4, 1.8, 2.8] }];
    var W = App.slideSize(), w = W.cx * 0.7, h = W.cy * 0.65;
    App.addNode(function () {
      var path = 'ppt/charts/chart' + (function () { var i = 1; while (S.pkg.has('ppt/charts/chart' + i + '.xml')) i++; return i; })() + '.xml';
      S.pkg.addPart(path, chartXml(type, cats, series), 'application/vnd.openxmlformats-officedocument.drawingml.chart+xml');
      var rid = S.pkg.addRel(App.curPath(), 'chart', path), d = S.pkg.xml(App.curPath()), id = E.nextShapeId(d);
      var el = C.fromXml(d, '<p:graphicFrame><p:nvGraphicFramePr><p:cNvPr id="' + id + '" name="Bagan ' + id + '"/><p:cNvGraphicFramePr/><p:nvPr/></p:nvGraphicFramePr><p:xfrm><a:off x="' + Math.round((W.cx - w) / 2) + '" y="' + Math.round((W.cy - h) / 2) + '"/><a:ext cx="' + Math.round(w) + '" cy="' + Math.round(h) + '"/></p:xfrm><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/chart"><c:chart xmlns:c="' + C.NSMAP.c + '" r:id="' + rid + '"/></a:graphicData></a:graphic></p:graphicFrame>');
      E.tree(d).appendChild(el); S.pkg.touch(d); return el;
    });
  }

  // ---------- tema dan latar ----------
  var FONTSETS = [['Calibri Light', 'Calibri', 'Office'], ['Arial', 'Arial', 'Arial'], ['Times New Roman', 'Times New Roman', 'Times New Roman'], ['Georgia', 'Verdana', 'Georgia dan Verdana'], ['Courier New', 'Arial', 'Courier dan Arial']];
  function masters() { return S.pkg.relOfType('ppt/presentation.xml', 'slideMaster').map(function (m) { return m.target; }); }
  function setBgStyle(style) { App.mutate(function () { E.setBackgroundStyle(S.pkg, style); }); App.redrawAll(); }
  function bgDialog() {
    U.modal(function (b, close) {
      b.appendChild(U.el('h3', null, 'Format latar belakang'));
      var cur = null, row1 = U.el('div', 'row', '<label>Warna latar<br><button class="btn" id="bgPick" style="margin-top:6px;width:100%;text-align:left"><span class="swatch" style="vertical-align:middle;margin-right:8px;background:#fff"></span>Pilih warna…</button></label>'); b.appendChild(row1);
      $('bgPick').onclick = function () { U.colorMenu($('bgPick'), {}, function (h) { cur = h; $('bgPick').querySelector('.swatch').style.background = '#' + h; }); };
      var bt = U.el('div', 'btns'), rs = U.el('button', 'btn', 'Setel ulang'), a = U.el('button', 'btn', 'Terapkan ke semua'), o = U.el('button', 'btn pri', 'Terapkan');
      rs.onclick = function () { close(); App.mutate(function () { E.setBackground(S.pkg, App.curPath(), null); }); App.redrawAll(); };
      a.onclick = function () { if (!cur) return; close(); App.mutate(function () { E.slidePaths(S.pkg).forEach(function (p) { E.setBackground(S.pkg, p, cur); }); }); App.redrawAll(); };
      o.onclick = function () { if (!cur) return; close(); App.mutate(function () { E.setBackground(S.pkg, App.curPath(), cur); }); App.redrawAll(); };
      bt.appendChild(rs); bt.appendChild(a); bt.appendChild(o); b.appendChild(bt);
    });
  }
  function sizeMenu(anchor) {
    var cur = App.slideSize(), r = Math.round(cur.cx / cur.cy * 100) / 100;
    function setSz(cx, cy) { App.mutate(function () { E.setSlideSize(S.pkg, cx, cy); }); App.redrawAll(); App.fitStage(); }
    U.menu(anchor, [{ t: 'Layar lebar (16:9)', on: r === 1.78, fn: function () { setSz(12192000, 6858000); } }, { t: 'Standar (4:3)', on: r === 1.33, fn: function () { setSz(9144000, 6858000); } }, { t: 'A4 mendatar', fn: function () { setSz(10692000, 7560000); } }, { t: 'Persegi (1:1)', fn: function () { setSz(6858000, 6858000); } }, { t: 'Potret (9:16)', fn: function () { setSz(6858000, 12192000); } }]);
  }

  // ---------- transisi ----------
  var TRS = [['none', 'Tidak ada'], ['morph', 'Morf'], ['fade', 'Pudar'], ['push', 'Dorong'], ['wipe', 'Hapus'], ['split', 'Pisah'], ['reveal', 'Ungkap'], ['cut', 'Potong'], ['randomBars', 'Bilah acak'], ['shape', 'Bentuk'], ['uncover', 'Buka'], ['cover', 'Tutup']];
  var TDIR = { push: [['u', 'Dari bawah'], ['d', 'Dari atas'], ['r', 'Dari kiri'], ['l', 'Dari kanan']], wipe: [['d', 'Dari bawah'], ['u', 'Dari atas'], ['r', 'Dari kiri'], ['l', 'Dari kanan']], cover: [['u', 'Dari bawah'], ['d', 'Dari atas'], ['r', 'Dari kiri'], ['l', 'Dari kanan']], uncover: [['u', 'Dari bawah'], ['d', 'Dari atas'], ['r', 'Dari kiri'], ['l', 'Dari kanan']] };
  var TICON = { none: 'close', morph: 'morph', fade: 'trans', push: 'trans', wipe: 'trans', split: 'trans', reveal: 'trans', cut: 'trans', randomBars: 'gridl', shape: 'star', uncover: 'trans', cover: 'trans' };
  function curTrans() { return E.getTransition(S.pkg, App.curPath()); }
  function setTrans(patch, all) {
    var t = Object.assign(curTrans(), patch); if (t.type !== 'none' && !t.dir && TDIR[t.type]) t.dir = TDIR[t.type][0][0]; if (patch.type && TDIR[patch.type] && !patch.dir) t.dir = TDIR[patch.type][0][0];
    var paths = all ? E.slidePaths(S.pkg) : [App.curPath()];
    App.mutate(function () { paths.forEach(function (p) { E.setTransition(S.pkg, p, t); }); });
    emit2(); if (patch.type && patch.type !== 'none') App.previewTransition && App.previewTransition();
  }
  function emit2() { App.emit('trans'); }
  function transGallery(anchor) {
    U.openPop(anchor, function (p, close) { var gal = U.el('div', 'gal'); gal.style.gridTemplateColumns = 'repeat(' + (innerWidth < 500 ? 3 : 4) + ',74px)'; TRS.forEach(function (t) { var b = U.el('button', null, '<div class="pvb" style="width:62px;height:38px;display:grid;place-items:center;color:#444">' + U.ic(TICON[t[0]]) + '</div><span>' + t[1] + '</span>'); if (curTrans().type === t[0]) b.style.outline = '2px solid var(--ac)'; b.onclick = function () { close(); setTrans({ type: t[0] }); }; gal.appendChild(b); }); p.appendChild(gal); });
  }

  // ---------- definisi tab ----------
  var FSIZES = [8, 9, 10, 11, 12, 14, 16, 18, 20, 24, 28, 32, 36, 40, 44, 48, 54, 60, 72, 80, 96];
  var FONTS = ['Calibri Light', 'Calibri', 'Arial', 'Times New Roman', 'Courier New', 'Georgia', 'Verdana', 'Tahoma', 'Cambria', 'Consolas', 'Trebuchet MS', 'Segoe UI'];
  var fontSel, sizeSel, fillBar, hlBar, lastTextColor = 'C00000', lastHl = 'FFFF00', lastFill = '4472C4';
  function layoutMenu(anchor, onPick, title) {
    var ls = E.layouts(S.pkg); U.menu(anchor, [{ h: title }].concat(ls.map(function (l) { return { t: E.layoutName(l.name), ic: 'layout', fn: function () { onPick(l.path); } }; })));
  }
  function applyLayout(path) { App.mutate(function () { E.setLayout(S.pkg, App.curPath(), path); }); App.redrawAll(); }
  tabs.home = function () {
    fontSel = sel(FONTS.map(function (f) { return [f]; }), 'Calibri', function (v) { App.format({ font: v }); }); fontSel.style.maxWidth = '130px'; fontSel.title = 'Font';
    sizeSel = sel(FSIZES.map(function (n) { return [String(n)]; }), '18', function (v) { App.format({ sz: +v }); }, 'num'); sizeSel.title = 'Ukuran font';
    var fc = U.el('span', 'cbar'); fc.style.background = '#' + lastTextColor; fillBar = fc;
    var tcol = btn('', null, function () { App.format({ color: lastTextColor }); }, { sm: true, glyph: 'A', title: 'Warna font' }); tcol.appendChild(fc); tcol.style.flexDirection = 'column'; tcol.style.gap = '0';
    var tcar = btn('', null, function (b) { U.colorMenu(b, {}, function (h) { lastTextColor = h; fc.style.background = '#' + h; App.format({ color: h }); }); }, { sm: true, car: true, title: 'Pilih warna font' });
    var hl = U.el('span', 'cbar'); hl.style.background = '#' + lastHl;
    var hlb = btn('', 'wand', function () { App.format({ hl: lastHl }); }, { sm: true, title: 'Sorot teks' }); hlb.appendChild(hl); hlb.style.flexDirection = 'column'; hlb.style.gap = '0';
    var hlc = btn('', null, function (b) { U.colorMenu(b, { none: 'Tanpa sorotan' }, function (h) { if (h) { lastHl = h; hl.style.background = '#' + h; } App.format({ hl: h || '' }); }); }, { sm: true, car: true });
    function fmtBtn(g2, label, fn, key) { var b = btn('', null, fn, { sm: true, glyph: g2, title: label, on: function () { var f = App.curFormat(); return f && f[key]; } }); return b; }
    var bold = fmtBtn('<b>B</b>', 'Tebal (Ctrl+B)', function () { App.toggle('b'); }, 'b'), ital = fmtBtn('<i style="font-family:serif">I</i>', 'Miring (Ctrl+I)', function () { App.toggle('i'); }, 'i'), und = fmtBtn('<u>U</u>', 'Garis bawah (Ctrl+U)', function () { App.toggle('u'); }, 'u'), stk = fmtBtn('<s>S</s>', 'Coret', function () { App.toggle('s'); }, 's');
    function al(ic2, v, label) { return btn('', ic2, function () { App.format(null, { algn: v }); }, { sm: true, title: label, on: function () { var f = App.curFormat(); return f && f.align === v; } }); }
    function inc(d) { return function () { var f = App.curFormat(); var cur = f ? f.sz : 18, i = FSIZES.indexOf(cur), n; if (d > 0) n = FSIZES.filter(function (x) { return x > cur; })[0] || cur + 4; else n = FSIZES.filter(function (x) { return x < cur; }).pop() || Math.max(6, cur - 2); App.format({ sz: n }); }; }
    var shapeFillBar = U.el('span', 'cbar'); shapeFillBar.style.background = '#' + lastFill;
    var fillB = btn('Isi bentuk', 'fill', function () { App.fill && 0; if (!hasShape()) { U.toast('Pilih bentuk terlebih dahulu'); return; } applyFill(lastFill); }, { title: 'Isi bentuk' }); fillB.appendChild(shapeFillBar);
    function applyFill(h) { App.mutate(function () { S.sel.forEach(function (n) { if (n.localName === 'sp') E.setFill(S.pkg, n, h); }); }); App.renderStage(); App.refreshThumb(); }
    var fillC = btn('', null, function (b) { U.colorMenu(b, { none: 'Tanpa isi' }, function (h) { if (!hasShape()) { U.toast('Pilih bentuk terlebih dahulu'); return; } if (h) { lastFill = h; shapeFillBar.style.background = '#' + h; } applyFill(h); }); }, { sm: true, car: true });
    function lineMenu(b) {
      if (!hasShape()) { U.toast('Pilih bentuk terlebih dahulu'); return; }
      function ap(o) { App.mutate(function () { S.sel.forEach(function (n) { if (n.localName === 'sp' || n.localName === 'cxnSp') E.setLine(S.pkg, n, o); }); }); App.renderStage(); App.refreshThumb(); }
      U.openPop(b, function (p, close) {
        var h = U.el('button', 'mi', '<span>Warna garis…</span>'); h.onclick = function () { close(); setTimeout(function () { U.colorMenu(b, { none: 'Tanpa garis' }, function (c) { ap({ color: c, w: c ? undefined : undefined }); }); }, 0); }; p.appendChild(h);
        p.appendChild(U.el('h4', null, 'Ketebalan')); [0.5, 1, 2, 3, 4.5, 6].forEach(function (w) { var x = U.el('button', 'mi', '<span style="display:inline-block;width:60px;border-top:' + w + 'px solid #fff"></span><span>' + w + ' pt</span>'); x.onclick = function () { close(); ap({ w: w }); }; p.appendChild(x); });
        p.appendChild(U.el('h4', null, 'Garis putus-putus')); [['solid', 'Padat'], ['dash', 'Putus-putus'], ['sysDot', 'Titik'], ['dashDot', 'Garis titik']].forEach(function (d) { var x = U.el('button', 'mi', '<span>' + d[1] + '</span>'); x.onclick = function () { close(); ap({ dash: d[0] }); }; p.appendChild(x); });
        p.appendChild(U.el('h4', null, 'Panah')); [[null, 'Tanpa panah'], ['triangle', 'Panah di ujung'], ['oval', 'Titik di ujung']].forEach(function (d) { var x = U.el('button', 'mi', '<span>' + d[1] + '</span>'); x.onclick = function () { close(); ap({ tail: d[0] }); }; p.appendChild(x); });
      });
    }
    var spcMenu = function (b) { U.menu(b, [1, 1.15, 1.5, 2, 2.5, 3].map(function (v) { return { t: String(v), fn: function () { App.format(null, { lnSpc: v }); } }; })); };
    var arrMenu = function (b) { U.menu(b, [{ h: 'Urutan' }, { t: 'Bawa ke depan', fn: function () { App.reorder('front'); } }, { t: 'Kirim ke belakang', fn: function () { App.reorder('back'); } }, { t: 'Maju satu lapis', fn: function () { App.reorder('up'); } }, { t: 'Mundur satu lapis', fn: function () { App.reorder('down'); } }, '-', { h: 'Rata' }, { t: 'Rata kiri', fn: function () { App.align('l'); } }, { t: 'Rata tengah', fn: function () { App.align('c'); } }, { t: 'Rata kanan', fn: function () { App.align('r'); } }, { t: 'Rata atas', fn: function () { App.align('t'); } }, { t: 'Rata tengah vertikal', fn: function () { App.align('m'); } }, { t: 'Rata bawah', fn: function () { App.align('b'); } }, '-', { h: 'Putar' }, { t: 'Putar 90° kanan', fn: function () { rot90(90); } }, { t: 'Putar 90° kiri', fn: function () { rot90(-90); } }, { t: 'Balik horizontal', fn: function () { flip('h'); } }, { t: 'Balik vertikal', fn: function () { flip('v'); } }]); };
    function rot90(d) { if (!hasShape()) return; App.mutate(function () { S.sel.forEach(function (n) { var f = X.effXfrm(n, S.r.ctx); E.setXfrm(S.pkg, n, { rot: (((f.rot || 0) + d) % 360 + 360) % 360, x: f.x, y: f.y, cx: f.cx, cy: f.cy }); }); }); App.renderStage(); App.refreshThumb(); }
    function flip(w) { if (!hasShape()) return; App.mutate(function () { S.sel.forEach(function (n) { var f = X.effXfrm(n, S.r.ctx); E.setXfrm(S.pkg, n, w === 'h' ? { fh: !f.fh } : { fv: !f.fv }); }); }); App.renderStage(); App.refreshThumb(); }
    return [
      grp('Papan klip', [btn('Tempel', 'paste', App.paste, { big: true, en: function () { return !!S.clip; } }), col([btn('Potong', 'cut', App.cut, { sm: true, en: hasShape, title: 'Potong' }), btn('Salin', 'copy', App.copy, { sm: true, en: hasShape, title: 'Salin' })])]),
      grp('Slide', [btn('Slide baru', 'slidenew', function (b) { layoutMenu(b, function (p) { App.newSlide(p); }, 'Slide baru dengan tata letak'); }, { big: true, car: true }), col([btn('Tata letak', 'layout', function (b) { layoutMenu(b, applyLayout, 'Ubah tata letak slide ini'); }, { sm: true, title: 'Tata letak' }), btn('Duplikat', 'dup', App.dupSlide, { sm: true, title: 'Duplikat slide' }), btn('Hapus', 'trash', App.delSlide, { sm: true, title: 'Hapus slide' })])]),
      grp('Font', [col([row([fontSel, sizeSel, btn('', null, inc(1), { sm: true, glyph: 'A<sup style="font-size:9px">▲</sup>', title: 'Perbesar font' }), btn('', null, inc(-1), { sm: true, glyph: 'A<sup style="font-size:9px">▼</sup>', title: 'Perkecil font' })]), row([bold, ital, und, stk, tcol, tcar, hlb, hlc, btn('', 'eraser', function () { App.format({ b: false, i: false, u: false, strike: false, baseline: 0 }); }, { sm: true, title: 'Hapus pemformatan' })])])]),
      grp('Paragraf', [col([row([btn('', 'bullets', function () { var f = App.curFormat(); App.format(null, { bu: f && f.bu === 'char' ? 'none' : 'char' }); }, { sm: true, title: 'Butir', on: function () { var f = App.curFormat(); return f && f.bu === 'char'; } }), btn('', 'numbers', function () { var f = App.curFormat(); App.format(null, { bu: f && f.bu === 'num' ? 'none' : 'num' }); }, { sm: true, title: 'Penomoran', on: function () { var f = App.curFormat(); return f && f.bu === 'num'; } }), btn('', 'outdent', function () { indent(-1); }, { sm: true, title: 'Kurangi indentasi' }), btn('', 'indent', function () { indent(1); }, { sm: true, title: 'Tambah indentasi' }), btn('', 'lnspc', spcMenu, { sm: true, title: 'Spasi baris' })]), row([al('alL', 'l', 'Rata kiri'), al('alC', 'ctr', 'Rata tengah'), al('alR', 'r', 'Rata kanan'), al('alJ', 'just', 'Rata kiri-kanan')])])]),
      grp('Menggambar', [btn('Bentuk', 'shapes', shapeGallery, { big: true, car: true }), btn('Susun', 'arrange', arrMenu, { big: true, car: true, en: hasShape }), col([row([fillB, fillC]), btn('Garis bentuk', 'outline', lineMenu, { en: hasShape })])]),
      grp('Pengeditan', [btn('Cari', 'search', function () { $('findBox').style.display = ''; $('findBox').focus(); }, { big: true }), btn('Pilih semua', 'sel', function () { App.select(App.shapes()); }, { big: true })])
    ];
  };
  function indent(d) {
    if (!hasSel()) return; var f = App.curFormat();
    var lvlNow = 0; var el = S.editing ? S.editing.box : (S.sel[0] && App.stageEl(S.sel[0])); 
    App.format(null, { lvlDelta: d });
  }
  tabs.insert = function () {
    return [
      grp('Slide', [btn('Slide baru', 'slidenew', function (b) { layoutMenu(b, function (p) { App.newSlide(p); }, 'Slide baru dengan tata letak'); }, { big: true, car: true })]),
      grp('Tabel', [btn('Tabel', 'table', tablePicker, { big: true, car: true })]),
      grp('Gambar', [btn('Gambar', 'image', App.insertImage, { big: true })]),
      grp('Ilustrasi', [btn('Bentuk', 'shapes', shapeGallery, { big: true, car: true }), btn('Bagan', 'chart', function (b) { U.menu(b, [{ t: 'Kolom', ic: 'chart', fn: function () { insertChart('bar'); } }, { t: 'Garis', ic: 'chart', fn: function () { insertChart('line'); } }, { t: 'Lingkaran', ic: 'chart', fn: function () { insertChart('pie'); } }]); }, { big: true, car: true })]),
      grp('Tautan', [btn('Tautan', 'link', linkDialog, { big: true, en: hasSel })]),
      grp('Teks', [btn('Kotak teks', 'textbox', insertTextBox, { big: true }), btn('Tanggal dan waktu', 'calendar', function () { insertTextBoxWith(new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }), 18); }, { big: true }), btn('Nomor slide', 'hash', function () { var W = App.slideSize(), n = App.addNode(function () { var nd = E.addTextBox(S.pkg, App.curPath(), W.cx - 1500000, W.cy - 600000, 1200000, 400000); var p = E.paragraphsOf(nd)[0], d = nd.ownerDocument; kids(p).forEach(function (c) { p.removeChild(c); }); p.appendChild(C.fromXml(d, '<a:fld id="{B6F15528-21DE-4FAA-801E-634DDDAF4B2B}" type="slidenum"><a:rPr lang="id-ID" sz="1200"/><a:t>‹#›</a:t></a:fld>')); E.fmtPara(p, { algn: 'r' }); return nd; }); }, { big: true }), btn('WordArt', 'font', function () { insertTextBoxWith('Teks Hias', 54, true); }, { big: true }), btn('Simbol', 'sym', symbolMenu, { big: true, car: true })])
    ];
  };
  tabs.design = function () {
    var schemes = Object.keys(E.SCHEMES);
    return [
      grp('Tema', [btn('Warna', 'theme', function (b) { U.openPop(b, function (p, close) { schemes.forEach(function (n) { var s = E.SCHEMES[n], x = U.el('button', 'mi', '<span style="display:flex;gap:2px">' + s.slice(2, 8).map(function (c) { return '<i class="swatch" style="background:#' + c + '"></i>'; }).join('') + '</span><span>' + n + '</span>'); x.onclick = function () { close(); App.mutate(function () { E.setThemeColors(S.pkg, n); }); App.redrawAll(); }; p.appendChild(x); }); }); }, { big: true, car: true }), btn('Font', 'font', function (b) { U.menu(b, FONTSETS.map(function (f) { return { t: f[2], fn: function () { App.mutate(function () { E.setThemeFonts(S.pkg, f[0], f[1]); }); App.redrawAll(); } }; })); }, { big: true, car: true })]),
      grp('Varian', [btn('Terang', 'bg', function () { setBgStyle('light1'); }, { big: true }), btn('Abu-abu', 'bg', function () { setBgStyle('light2'); }, { big: true }), btn('Gelap', 'bg', function () { setBgStyle('dark1'); }, { big: true }), btn('Gelap 2', 'bg', function () { setBgStyle('dark2'); }, { big: true })]),
      grp('Sesuaikan', [btn('Ukuran slide', 'size', sizeMenu, { big: true, car: true }), btn('Format latar', 'fill', bgDialog, { big: true })])
    ];
  };
  tabs.trans = function () {
    var cur = function () { return curTrans(); };
    var gal = btn('Transisi', 'trans', transGallery, { big: true, car: true }); var lab = U.el('span', null, ''); stateFns.push(function () { var t = cur(), n = TRS.filter(function (x) { return x[0] === t.type; })[0]; gal.querySelector('span').textContent = n ? n[1] : 'Transisi'; });
    var dsel = sel([['u', 'Dari bawah']], 'u', function (v) { setTrans({ dir: v }); }); stateFns.push(function () { var t = cur(), o = TDIR[t.type]; dsel.disabled = !o; dsel.innerHTML = ''; (o || [['', 'Tidak ada']]).forEach(function (x) { var op = U.el('option', null, x[1]); op.value = x[0]; dsel.appendChild(op); }); if (o) dsel.value = t.dir || o[0][0]; });
    var dur = U.el('input', 'sel2 num'); dur.type = 'number'; dur.min = 0.1; dur.max = 10; dur.step = 0.25; dur.style.width = '70px'; dur.onchange = function () { setTrans({ dur: Math.max(0.1, +dur.value || 0.7) }); }; stateFns.push(function () { dur.value = cur().dur; });
    var clk = U.el('input'); clk.type = 'checkbox'; clk.onchange = function () { setTrans({ click: clk.checked }); }; stateFns.push(function () { clk.checked = cur().click !== false; });
    var adv = U.el('input'); adv.type = 'checkbox'; adv.onchange = function () { setTrans({ adv: adv.checked }); }; stateFns.push(function () { adv.checked = !!cur().adv; });
    var tm = U.el('input', 'sel2 num'); tm.type = 'number'; tm.min = 0; tm.step = 1; tm.style.width = '70px'; tm.onchange = function () { setTrans({ advTm: Math.max(0, +tm.value || 0), adv: true }); }; stateFns.push(function () { tm.value = cur().advTm; });
    return [
      grp('Pratinjau', [btn('Pratinjau', 'play', function () { App.previewTransition(); }, { big: true })]),
      grp('Transisi ke slide ini', [gal, col([row([U.el('span', null, 'Opsi efek:'), dsel])])]),
      grp('Pewaktuan', [col([row([U.el('span', null, 'Durasi:'), dur]), row([U.el('label', null, '<span style="margin-right:6px">Saat klik</span>'), clk]), row([U.el('label', null, '<span style="margin-right:6px">Setelah (dtk)</span>'), adv, tm])]), btn('Terapkan ke semua', 'dup', function () { setTrans({}, true); U.toast('Transisi diterapkan ke semua slide'); }, { big: true })])
    ];
  };
  tabs.show = function () {
    return [
      grp('Mulai tayangan slide', [btn('Dari awal', 'present', function () { App.present(0); }, { big: true }), btn('Dari slide ini', 'play', function () { App.present(S.cur); }, { big: true })]),
      grp('Siapkan', [btn('Sembunyikan slide', 'close', function () { var p = App.curPath(), d = S.pkg.xml(p), hid = d.documentElement.getAttribute('show') === '0'; App.mutate(function () { if (hid) d.documentElement.removeAttribute('show'); else d.documentElement.setAttribute('show', '0'); S.pkg.touch(d); }); U.toast(hid ? 'Slide akan ditampilkan' : 'Slide akan dilewati saat tayangan'); App.refreshThumb(); }, { big: true, on: function () { var p = App.curPath(); return p && S.pkg.xml(p).documentElement.getAttribute('show') === '0'; } })])
    ];
  };
  tabs.view = function () {
    return [
      grp('Tampilan presentasi', [btn('Normal', 'normal', function () { App.setView('normal'); }, { big: true, on: function () { return S.view === 'normal'; } }), btn('Pengurut slide', 'grid', function () { App.setView('sorter'); }, { big: true, on: function () { return S.view === 'sorter'; } })]),
      grp('Tampilkan', [btn('Catatan', 'notes', function () { $('stNotes').click(); }, { big: true, on: function () { return S.notesOn; } }), btn('Panel slide', 'panel', function () { $('stThumbs').click(); }, { big: true }), btn('Garis bantu', 'gridl', function (b) { App.toggleGrid(); b.classList.toggle('on'); }, { big: true })]),
      grp('Zoom', [btn('Perbesar', 'plus', function () { App.setZoom(S.zoom * 1.2); }, { big: true }), btn('Sesuaikan', 'fit', App.fitStage, { big: true }), btn('100%', 'normal', function () { App.setZoom(1); }, { big: true })])
    ];
  };
  var TSTYLES = [['{5C22544A-7EE6-4342-B048-85BDC9FD1C3A}', '4472C4'], ['{21E4AEA4-8DFA-4A89-87EB-49C32662AFE0}', 'ED7D31'], ['{F5AB1C69-6EDB-4FF4-983F-18BD219EF322}', 'A5A5A5'], ['{00A15C55-8517-42AA-B614-E9B94910E393}', 'FFC000'], ['{7DF18680-E054-41AD-8BC1-D1AEF772440D}', '5B9BD5'], ['{93296810-A885-4BE3-A3E7-6D5BEEA58F35}', '70AD47']];
  function curTbl() { var n = S.sel[0]; return n && n.localName === 'graphicFrame' ? n.getElementsByTagNameNS(C.NSMAP.a, 'tbl')[0] : null; }
  function cellPos() {
    var tbl = curTbl(), td = (S.editing && S.editing.cell) || S.lastTd; if (!tbl) return null;
    var trs = kids(tbl, 'tr'), r = trs.length - 1, c = kids(kid(tbl, 'tblGrid'), 'gridCol').length - 1;
    if (td && td.__node) { var tr = td.__node.parentNode; r = trs.indexOf(tr); c = kids(tr, 'tc').indexOf(td.__node); if (r < 0) r = trs.length - 1; if (c < 0) c = 0; }
    return { r: r, c: c };
  }
  function tblOp(op) { var t = curTbl(), p = cellPos(); if (!t) return; var keep = S.sel[0]; App.mutate(function () { E.tableOp(S.pkg, t, op, p.r, p.c); var fr = t.parentNode.parentNode.parentNode, sz = E.tableSize(t), xf = E.xfOf(fr, true); var e = kid(xf, 'ext'); e.setAttribute('cx', sz.w); e.setAttribute('cy', sz.h); }); App.renderStage(); App.select([keep]); App.refreshThumb(); }
  function tblFlag(k) { var t = curTbl(); if (!t) return; var pr = kid(t, 'tblPr'); App.mutate(function () { if (pr.getAttribute(k) === '1') pr.removeAttribute(k); else pr.setAttribute(k, '1'); S.pkg.touch(pr); }); App.renderStage(); App.refreshThumb(); }
  tabs.table = function () {
    return [
      grp('Baris dan kolom', [btn('Tambah baris', 'plus', function () { tblOp('addRow'); }, { big: true }), btn('Hapus baris', 'trash', function () { tblOp('delRow'); }, { big: true }), btn('Tambah kolom', 'plus', function () { tblOp('addCol'); }, { big: true }), btn('Hapus kolom', 'trash', function () { tblOp('delCol'); }, { big: true })]),
      grp('Opsi gaya tabel', [btn('Baris judul', 'table', function () { tblFlag('firstRow'); }, { big: true, on: function () { var t = curTbl(); return t && kid(t, 'tblPr').getAttribute('firstRow') === '1'; } }), btn('Baris berpita', 'table', function () { tblFlag('bandRow'); }, { big: true, on: function () { var t = curTbl(); return t && kid(t, 'tblPr').getAttribute('bandRow') === '1'; } }), btn('Kolom pertama', 'table', function () { tblFlag('firstCol'); }, { big: true, on: function () { var t = curTbl(); return t && kid(t, 'tblPr').getAttribute('firstCol') === '1'; } })]),
      grp('Gaya tabel', [btn('Gaya', 'theme', function (b) { U.openPop(b, function (p, close) { var gr = U.el('div', 'cgrid'); gr.style.gridTemplateColumns = 'repeat(6,34px)'; TSTYLES.forEach(function (s) { var x = U.el('button'); x.style.cssText = 'width:34px;height:34px;background:#' + s[1]; x.onclick = function () { close(); var t = curTbl(); if (!t) return; App.mutate(function () { var id = kid(kid(t, 'tblPr'), 'tableStyleId'); id.textContent = s[0]; S.pkg.touch(id); }); App.renderStage(); App.refreshThumb(); }; gr.appendChild(x); }); p.appendChild(gr); }); }, { big: true, car: true })]),
      grp('Objek', [btn('Hapus tabel', 'trash', App.del, { big: true })])
    ];
  };

  // ---------- menu File ----------
  function fileMenu(anchor) {
    var n = App.paths().length, sz = App.slideSize();
    U.menu(anchor, [
      { t: 'Baru', ic: 'plus', fn: function () { App.closeDoc().then(function () { g.Home && g.Home.go('new'); }); } },
      { t: 'Buka…', ic: 'folder', fn: function () { g.Home && g.Home.openFile(); } },
      '-', { t: 'Simpan sebagai berkas .pptx', ic: 'save', fn: App.exportFile }, { t: 'Cetak atau simpan PDF', ic: 'present', fn: function () { App.printAll(); } },
      '-', { t: 'Info: ' + n + ' slide, ' + (sz.cx / 914400).toFixed(1) + ' × ' + (sz.cy / 914400).toFixed(1) + ' inci', ic: 'info', fn: function () { } },
      { t: 'Tutup', ic: 'close', fn: function () { App.closeDoc(); } }]);
  }

  // ---------- perakitan ----------
  var ORDER = [['file', 'File'], ['home', 'Beranda'], ['insert', 'Sisipkan'], ['design', 'Desain'], ['trans', 'Transisi'], ['show', 'Tayangan Slide'], ['view', 'Tampilan'], ['table', 'Tabel']];
  var built = {};
  function buildTabs() {
    var row2 = $('tabRow'); row2.innerHTML = '';
    ORDER.forEach(function (t) {
      var b = U.el('button', t[0] === 'file' ? 'file' : '', esc(t[1])); b.dataset.t = t[0]; if (t[0] === 'table') b.hidden = true;
      b.onclick = function () { if (t[0] === 'file') fileMenu(b); else show(t[0]); }; row2.appendChild(b);
    });
  }
  function show(t) {
    curTab = t; stateFns = []; var rb = $('ribbon'); rb.innerHTML = ''; (tabs[t]() || []).forEach(function (x) { rb.appendChild(x); }); U.paintIcons(rb);
    Array.prototype.forEach.call($('tabRow').children, function (b) { b.classList.toggle('on', b.dataset.t === t); }); refresh();
  }
  function refresh() {
    stateFns.forEach(function (f) { try { f(); } catch (e) { } });
    var tbl = curTbl(), tb = $('tabRow').querySelector('[data-t=table]'); if (tb) { tb.hidden = !tbl; if (!tbl && curTab === 'table') { show('home'); return; } if (tbl && curTab !== 'table' && !S.__tblShown) { } }
    if (curTab === 'home' && fontSel) { var f = App.curFormat(); if (f) { var o = Array.prototype.some.call(fontSel.options, function (x) { return x.value === f.font; }); if (!o) { var op = U.el('option', null, esc(f.font)); op.value = f.font; fontSel.appendChild(op); } fontSel.value = f.font; var so = Array.prototype.some.call(sizeSel.options, function (x) { return +x.value === f.sz; }); if (!so) { var op2 = U.el('option', null, String(f.sz)); op2.value = f.sz; sizeSel.appendChild(op2); } sizeSel.value = String(f.sz); } }
  }
  ['sel', 'edit', 'selchange', 'fmt', 'slide', 'trans', 'doc'].forEach(function (ev) { App.on(ev, function () { if (!S.pkg) return; if (ev === 'sel' && curTbl() && curTab !== 'table' && !S.sel._seen) { } refresh(); }); });
  App.on('doc', function () { if (!built.tabs) { buildTabs(); built.tabs = 1; } show('home'); });
  document.addEventListener('pointerdown', function (e) { var td = e.target.closest && e.target.closest('.stage td'); if (td) S.lastTd = td; }, true);
  // ketukan pada tabel membuka tab Tabel secara otomatis
  App.on('sel', function () { if (curTbl() && curTab !== 'table') { var tb = $('tabRow').querySelector('[data-t=table]'); if (tb) tb.hidden = false; show('table'); } });
  $('findBox').style.display = '';
})(window);
