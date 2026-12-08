// Table dan bagan sederhana untuk penggambar OOXML.
(function (g) {
  'use strict';
  var C = g.OXC, kid = C.kid, kids = C.kids, pth = C.pth, at = C.at, atn = C.atn, PX = 9525;
  function e2p(v) { return v / PX; }
  function f2(n) { return +n.toFixed(2); }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

  // gaya tabel bawaan (Medium Style 2) per aksen
  var BUILTIN = {
    '{5C22544A-7EE6-4342-B048-85BDC9FD1C3A}': 'accent1', '{21E4AEA4-8DFA-4A89-87EB-49C32662AFE0}': 'accent2', '{F5AB1C69-6EDB-4FF4-983F-18BD219EF322}': 'accent3',
    '{00A15C55-8517-42AA-B614-E9B94910E393}': 'accent4', '{7DF18680-E054-41AD-8BC1-D1AEF772440D}': 'accent5', '{93296810-A885-4BE3-A3E7-6D5BEEA58F35}': 'accent6'
  };
  function accentCol(ctx, a) { return ctx.theme.colors[a] || '4472C4'; }
  function lin(c) { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
  function srgb(l) { var v = l <= 0.0031308 ? l * 12.92 : 1.055 * Math.pow(l, 1 / 2.4) - 0.055; return Math.max(0, Math.min(255, Math.round(v * 255))); }
  function tintHex(hex, x) { var c = C.hex2rgb(hex).map(function (v) { return srgb(lin(v) * x + (1 - x)); }); return 'rgb(' + c.join(',') + ')'; } // tint seperti PowerPoint (ruang linear)
  function mix(hex, k) { // k>0 campur putih, k<0 campur hitam
    var c = C.hex2rgb(hex).map(function (v) { return k >= 0 ? Math.round(v + (255 - v) * k) : Math.round(v * (1 + k)); });
    return 'rgb(' + c.join(',') + ')';
  }
  function cellColor(el, ctx) { // el berisi solidFill
    var f = el && kid(el, 'solidFill'); if (!f) return null;
    var c = C.colorChild(f, ctx); return c ? C.css(c) : null;
  }
  function renderTable(tbl, ctx, host, W, H, o) {
    var grid = kids(kid(tbl, 'tblGrid'), 'gridCol').map(function (c) { return atn(c, 'w', 0); });
    var pr = kid(tbl, 'tblPr') || { getAttribute: function () { return null; }, hasAttribute: function () { return false; } };
    var sid = kid(pr, 'tableStyleId'); sid = sid ? sid.textContent.trim() : '';
    var firstRow = at(pr, 'firstRow') === '1', bandRow = at(pr, 'bandRow') === '1', firstCol = at(pr, 'firstCol') === '1', lastRow = at(pr, 'lastRow') === '1', bandCol = at(pr, 'bandCol') === '1';
    var acc = BUILTIN[sid], sty = null;
    var tsd = ctx.pkg.xml('ppt/tableStyles.xml');
    if (tsd) kids(tsd.documentElement, 'tblStyle').forEach(function (s) { if (at(s, 'styleId') === sid) sty = s; });
    var rows = kids(tbl, 'tr'), totalW = grid.reduce(function (a, b) { return a + b; }, 0) || 1;
    var t = document.createElement('table'); t.className = 'otbl';
    t.style.cssText = 'border-collapse:collapse;table-layout:fixed;position:absolute;left:0;top:0;width:' + f2(e2p(totalW)) + 'px';
    var cg = document.createElement('colgroup'); grid.forEach(function (w) { var c = document.createElement('col'); c.style.width = f2(e2p(w)) + 'px'; cg.appendChild(c); }); t.appendChild(cg);
    var defCol = '#000';
    rows.forEach(function (tr, ri) {
      var r = document.createElement('tr'); r.style.height = f2(e2p(atn(tr, 'h', 370840))) + 'px'; r.__node = tr;
      var ci = 0;
      kids(tr, 'tc').forEach(function (tc) {
        if (at(tc, 'hMerge') === '1' || at(tc, 'vMerge') === '1') { ci++; return; }
        var td = document.createElement('td'); td.__node = tc;
        var gs = atn(tc, 'gridSpan', 1), rs = atn(tc, 'rowSpan', 1);
        if (gs > 1) td.colSpan = gs; if (rs > 1) td.rowSpan = rs;
        var tcPr = kid(tc, 'tcPr'), st = td.style;
        st.verticalAlign = at(tcPr, 'anchor', 't') === 'ctr' ? 'middle' : at(tcPr, 'anchor') === 'b' ? 'bottom' : 'top';
        st.padding = f2(e2p(atn(tcPr, 'marT', 45720))) + 'px ' + f2(e2p(atn(tcPr, 'marR', 91440))) + 'px ' + f2(e2p(atn(tcPr, 'marB', 45720))) + 'px ' + f2(e2p(atn(tcPr, 'marL', 91440))) + 'px';
        st.overflow = 'hidden'; st.position = 'relative';
        // gaya bawaan
        var isHead = firstRow && ri === 0, isLast = lastRow && ri === rows.length - 1, isFC = firstCol && ci === 0;
        var bg = null, fg = null, bold = false, border = null, cellBdr = {};
        if (acc) {
          var ac = accentCol(ctx, acc);
          if (isHead) { bg = '#' + ac; fg = '#fff'; bold = true; }
          else if (isLast) { bg = '#' + ac; fg = '#fff'; bold = true; }
          else if (isFC) { bg = '#' + ac; fg = '#fff'; bold = true; }
          else if (bandRow) bg = (ri - (firstRow ? 1 : 0)) % 2 === 0 ? tintHex(ac, 0.4) : tintHex(ac, 0.2);
          else bg = tintHex(ac, 0.2);
          border = '1px solid #fff';
        } else if (sty) {
          var whole = kid(sty, 'wholeTbl'), tcs = whole && kid(whole, 'tcStyle');
          if (tcs) { var fl = kid(tcs, 'fill'); bg = cellColor(fl, ctx) || bg; }
          var tx = whole && kid(whole, 'tcTxStyle'); if (tx) { var fc = C.colorChild(tx, ctx); if (fc) fg = C.css(fc); }
          function part(nm) { var p = kid(sty, nm); if (!p) return; var ts = kid(p, 'tcStyle'), f = ts && kid(ts, 'fill'); var c = cellColor(f, ctx); if (c) bg = c; var tt = kid(p, 'tcTxStyle'); if (tt) { var cc = C.colorChild(tt, ctx); if (cc) fg = C.css(cc); if (at(tt, 'b') === 'on') bold = true; } }
          if (bandRow && (ri - (firstRow ? 1 : 0)) % 2 === 0 && !isHead) part('band1H');
          if (isFC) part('firstCol'); if (isHead) part('firstRow'); if (isLast) part('lastRow');
          var lastC = ci + gs - 1 === grid.length - 1, bs = { L: ci === 0 ? 'left' : 'insideV', R: lastC ? 'right' : 'insideV', T: ri === 0 ? 'top' : 'insideH', B: ri === rows.length - 1 ? 'bottom' : 'insideH' };
          function partBorders(nm, edges) { var p = kid(sty, nm); var b = p && pth(p, 'tcStyle/tcBdr'); if (!b) return; ['L', 'R', 'T', 'B'].forEach(function (sd) { var side = edges ? edges[sd] : bs[sd]; if (!side) return; var e = kid(b, side); if (!e) return; var ln = kid(e, 'ln'); if (!ln) { var rf = kid(e, 'lnRef'); if (rf) { var cc = C.colorChild(rf, ctx); if (cc) { cellBdr[sd] = { c: C.css(cc), w: 1 }; } } return; } if (kid(ln, 'noFill')) { cellBdr[sd] = null; return; } var c = cellColor(ln, ctx); if (c) cellBdr[sd] = { c: c, w: Math.max(1, e2p(atn(ln, 'w', 12700))) }; }); }
          partBorders('wholeTbl'); if (bandRow && (ri - (firstRow ? 1 : 0)) % 2 === 0 && !isHead) partBorders('band1H', { B: 'bottom', T: 'top' });
          if (isFC) partBorders('firstCol', { L: 'left', R: 'right' }); if (isHead) partBorders('firstRow', { B: 'bottom', T: 'top' }); if (isLast) partBorders('lastRow', { T: 'top', B: 'bottom' });
        }
        var own = tcPr && kid(tcPr, 'solidFill'); if (own) bg = cellColor(tcPr, ctx);
        if (tcPr && kid(tcPr, 'noFill')) bg = 'transparent';
        if (bg) st.background = bg;
        if (border) st.border = border;
        ['L', 'R', 'T', 'B'].forEach(function (sd) { var b = cellBdr[sd], nm = { L: 'Left', R: 'Right', T: 'Top', B: 'Bottom' }[sd]; if (b) st['border' + nm] = f2(b.w) + 'px solid ' + b.c; else if (sty && !acc) st['border' + nm] = 'none'; });
        ['L', 'R', 'T', 'B'].forEach(function (s) {
          var ln = tcPr && kid(tcPr, 'ln' + s); if (!ln) return;
          if (kid(ln, 'noFill')) { st['border' + ({ L: 'Left', R: 'Right', T: 'Top', B: 'Bottom' })[s]] = 'none'; return; }
          var c = cellColor(ln, ctx), w = Math.max(1, e2p(atn(ln, 'w', 12700)));
          if (c) st['border' + ({ L: 'Left', R: 'Right', T: 'Top', B: 'Bottom' })[s]] = f2(w) + 'px solid ' + c;
        });
        // teks
        var holder = document.createElement('div'); holder.style.cssText = 'position:relative;width:100%';
        var fake = tc; // tc punya txBody sehingga renderText bisa dipakai dengan pembungkus
        var cw = e2p(grid.slice(ci, ci + gs).reduce(function (a, b) { return a + b; }, 0));
        var tmp = document.createElement('div'); tmp.style.cssText = 'position:relative;';
        var wrapSp = { localName: 'sp', firstElementChild: null };
        var box = g.OXR_text(tc, ctx, tmp, { box: { w: cw, h: 10 }, defColor: fg || defCol, tbl: true, bold: bold, styleColor: !!fg });
        if (box) { var s2 = box.style; s2.position = 'static'; s2.width = 'auto'; s2.height = 'auto'; s2.margin = '0'; }
        var vt = at(tcPr, 'vert', 'horz');
        if (vt !== 'horz') { var rh = 0; for (var q = ri; q < Math.min(rows.length, ri + rs); q++) rh += e2p(atn(rows[q], 'h', 370840)); tmp.style.writingMode = 'vertical-rl'; tmp.style.height = f2(Math.max(rh - 8, Math.min(220, (tc.textContent || '').length * 9))) + 'px'; if (vt === 'vert270') { tmp.style.transform = 'rotate(180deg)'; } if (box) { box.style.width = 'auto'; box.style.height = '100%'; } }
        td.appendChild(tmp); r.appendChild(td); ci += gs;
      });
      t.appendChild(r);
    });
    host.appendChild(t);
    return t;
  }

  // ---------- bagan ----------
  var PAL = ['accent1', 'accent2', 'accent3', 'accent4', 'accent5', 'accent6'];
  function palCol(ctx, i) { return '#' + (ctx.theme.colors[PAL[i % 6]] || '4472C4'); }
  function lumShift(col, k) { // k>0 lebih terang, k<0 lebih gelap
    var m = /(\d+),(\d+),(\d+)/.exec(col); if (!m) return col;
    var r = [+m[1], +m[2], +m[3]].map(function (v) { return Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)); });
    return 'rgb(' + r.join(',') + ')';
  }
  function serCol(ser, i, ctx) {
    var sp = kid(ser, 'spPr'), f = sp && kid(sp, 'solidFill');
    if (f) { var c = C.colorChild(f, ctx); if (c) return C.css(c); }
    var ln = sp && kid(sp, 'ln'), lf = ln && kid(ln, 'solidFill');
    if (lf) { var c2 = C.colorChild(lf, ctx); if (c2) return C.css(c2); }
    var gf = sp && kid(sp, 'gradFill'), gl = gf && kid(gf, 'gsLst');
    if (gl && kids(gl, 'gs')[0]) { var c3 = C.colorChild(kids(gl, 'gs')[0], ctx); if (c3) return C.css(c3); }
    return palCol(ctx, i);
  }
  function lineOf(sp, ctx, dcol, dw) { // garis dari spPr/ln
    var ln = sp && kid(sp, 'ln'), r = { col: dcol, w: dw, none: false, dash: '' };
    if (!ln) return r;
    if (kid(ln, 'noFill')) r.none = true;
    var lf = kid(ln, 'solidFill'); if (lf) { var c = C.colorChild(lf, ctx); if (c) r.col = C.css(c); }
    if (ln.getAttribute('w')) r.w = Math.max(0.5, atn(ln, 'w', 12700) / PX);
    var pd = kid(ln, 'prstDash'); if (pd) { var v = at(pd, 'val', 'solid'); r.dash = v === 'dash' || v === 'lgDash' || v === 'sysDash' ? '6 4' : (v === 'sysDot' || v === 'dot' ? '1.5 3' : ''); }
    return r;
  }
  function fillOf(sp, ctx) { return cellColor(sp, ctx); }
  function cacheVals(el) { // c:cat atau c:val
    if (!el) return [];
    var cache = pth(el, 'numRef/numCache') || pth(el, 'strRef/strCache') || kid(el, 'numLit') || kid(el, 'strLit') || pth(el, 'multiLvlStrRef/multiLvlStrCache');
    if (!cache) return [];
    var out = [], src = kid(cache, 'lvl') || cache;
    kids(src, 'pt').forEach(function (p) { out[atn(p, 'idx', 0)] = kid(p, 'v') ? kid(p, 'v').textContent : ''; });
    var n = atn(kid(cache, 'ptCount'), 'val', out.length); for (var i = 0; i < n; i++) if (out[i] == null) out[i] = '';
    return out;
  }
  function cacheFmt(el) { var c = el && (pth(el, 'numRef/numCache') || kid(el, 'numLit')), f = c && kid(c, 'formatCode'); return f ? f.textContent : ''; }
  function chartFont(el, dsz, dcol, ctx) { // ukuran px, warna, tebal
    var r = { sz: dsz * 4 / 3, col: dcol, b: false };
    if (!el) return r;
    var xs = [pth(el, 'txPr/p/pPr/defRPr'), pth(el, 'tx/rich/p/pPr/defRPr'), pth(el, 'tx/rich/p/r/rPr')];
    xs.forEach(function (x) {
      if (!x) return;
      if (x.getAttribute('sz')) r.sz = +x.getAttribute('sz') / 100 * 4 / 3;
      if (x.getAttribute('b')) r.b = x.getAttribute('b') === '1';
      var sf = kid(x, 'solidFill'); if (sf) { var c = C.colorChild(sf, ctx); if (c) r.col = C.css(c); }
    });
    return r;
  }
  function fmtNum(v, code, pct) {
    if (v == null || isNaN(v)) return '';
    code = (code || 'General').split(';')[0];
    if (pct) return Math.round(v * 100) + '%';
    var lit = '', mq = /"([^"]*)"/.exec(code); if (mq) { lit = mq[1]; code = code.replace(/"[^"]*"/g, ''); }
    if (lit) return fmtNum(v, code) + lit;
    if (/%/.test(code)) { var dp0 = (/\.(0+)/.exec(code) || [0, ''])[1].length; return (v * 100).toFixed(dp0) + '%'; }
    var dp = (/\.(0+)/.exec(code) || [0, ''])[1].length, pre = /^\s*(\[[^\]]*\])?\s*("?[$€£Rp]+"?)/.exec(code), s;
    if (code === 'General' || !/0|#/.test(code)) { s = +v.toFixed(6) + ''; }
    else { s = Math.abs(v).toFixed(dp); if (/#,##/.test(code)) { var pp = s.split('.'); pp[0] = pp[0].replace(/\B(?=(\d{3})+(?!\d))/g, ','); s = pp.join('.'); } if (v < 0) s = '-' + s; }
    if (pre && /[$€£]/.test(pre[2])) s = pre[2].replace(/"/g, '') + s;
    return s;
  }
  function chartText(el) { return el ? kids(pth(el, 'tx/rich') || { children: [] }, 'p').map(function (p) { return Array.prototype.map.call(p.getElementsByTagNameNS('*', 't'), function (t) { return t.textContent; }).join(''); }).join(' ').replace(/\s+/g, ' ').trim() : ''; }
  var KINDS = ['barChart', 'bar3DChart', 'lineChart', 'line3DChart', 'pieChart', 'pie3DChart', 'ofPieChart', 'doughnutChart', 'areaChart', 'area3DChart', 'scatterChart', 'bubbleChart', 'radarChart', 'stockChart'];
  function dlblsOf(ser, grp) { // pengaturan label data seri atau grup
    var d = kid(ser, 'dLbls') || kid(grp, 'dLbls'); if (!d || kid(d, 'delete')) return null;
    function on(n) { var k = kid(d, n); return !!k && at(k, 'val', '1') !== '0' && at(k, 'val', '1') !== 'false'; }
    var o = { val: on('showVal'), cat: on('showCatName'), pct: on('showPercent'), ser: on('showSerName'), pos: at(kid(d, 'dLblPos'), 'val', ''), fmt: kid(d, 'numFmt') ? at(kid(d, 'numFmt'), 'formatCode', '') : '', d: d };
    return (o.val || o.cat || o.pct || o.ser) ? o : null;
  }
  function renderChart(path, ctx, host, W, H) {
    var doc = path && ctx.pkg.xml(path);
    if (!doc) { host.innerHTML = '<div class="ph-box">Chart</div>'; return; }
    var root = doc.documentElement, chartEl = kid(root, 'chart'), plot = chartEl && kid(chartEl, 'plotArea'); if (!plot) { host.innerHTML = '<div class="ph-box">Chart</div>'; return; }
    var groups = []; kids(plot).forEach(function (k) { if (KINDS.indexOf(k.localName) >= 0) groups.push(k); });
    if (!groups.length) { host.innerHTML = '<div class="ph-box">Chart type not supported yet</div>'; return; }
    var rootFont = chartFont(root, 10, '#000000', ctx); // ukuran dasar bagan
    var baseSz = rootFont.sz; // px
    // data semua kelompok
    var series = [], gi = 0;
    groups.forEach(function (ch, gIdx) {
      var kind = ch.localName.replace('3D', ''), gb = kid(ch, 'grouping') ? at(kid(ch, 'grouping'), 'val', 'standard') : (kind === 'barChart' || kind === 'areaChart' ? 'clustered' : 'standard');
      kids(ch, 'ser').forEach(function (s, i) {
        var xv = kid(s, 'xVal'), cv = kid(s, 'cat') || xv, vv = kid(s, 'val') || kid(s, 'yVal'), mk = kid(s, 'marker'), ms = mk && kid(mk, 'symbol');
        var d = { d3: ch.localName.indexOf('3D') > 0, bsz: kid(s, 'bubbleSize') ? cacheVals(kid(s, 'bubbleSize')).map(parseFloat) : null, name: (cacheVals(kid(s, 'tx'))[0] || ''), cat: cacheVals(cv), val: cacheVals(vv).map(parseFloat), xs: xv ? cacheVals(xv).map(parseFloat) : null, fmt: cacheFmt(vv), col: serCol(s, series.length, ctx), ser: s, kind: kind, grp: ch, gIdx: gIdx, grouping: gb, idx: series.length, spPr: kid(s, 'spPr'),
          marker: ms ? at(ms, 'val', 'circle') : (kid(ch, 'marker') && at(kid(ch, 'marker'), 'val') === '0' ? 'none' : 'circle'), msize: mk && kid(mk, 'size') ? atn(kid(mk, 'size'), 'val', 5) : 5, mk: mk, smooth: kid(s, 'smooth') ? at(kid(s, 'smooth'), 'val', '1') !== '0' : (kind === 'scatterChart' ? kid(ch, 'scatterStyle') && /smooth/i.test(at(kid(ch, 'scatterStyle'), 'val', '')) : false) };
        d.dl = dlblsOf(s, ch); if (d.dl && !d.dl.pos) d.dl.pos = kind === 'barChart' ? (/stacked|percent/i.test(gb) ? 'ctr' : 'outEnd') : (kind === 'lineChart' || kind === 'scatterChart' ? 't' : ''); series.push(d);
      });
    });
    if (!series.length) { host.innerHTML = '<div class="ph-box">Chart</div>'; return; }
    var first = groups[0], fkind = first.localName.replace('3D', ''), isPie = fkind === 'pieChart' || fkind === 'doughnutChart' || fkind === 'ofPieChart';
    // judul
    var titleEl = kid(chartEl, 'title'), ttxt = chartText(titleEl), atd = kid(chartEl, 'autoTitleDeleted'), atdOn = !!atd && at(atd, 'val', '1') !== '0' && at(atd, 'val', '1') !== 'false';
    if (titleEl && !ttxt && !kid(titleEl, 'tx') && series.length === 1) ttxt = series[0].name;
    else if (!titleEl && !atdOn && series.length === 1) ttxt = series[0].name;
    var tf = chartFont(titleEl, baseSz * 0.75 * 1.2, rootFont.col, ctx); if (!(titleEl && pth(titleEl, 'tx/rich'))) tf.b = true;
    var legEl = kid(chartEl, 'legend'), legPos = legEl ? at(kid(legEl, 'legendPos'), 'val', 'r') : null, lf = chartFont(legEl, baseSz * 3 / 4, rootFont.col, ctx);
    var legSz = legEl && pth(legEl, 'txPr/p/pPr/defRPr') && pth(legEl, 'txPr/p/pPr/defRPr').getAttribute('sz') ? lf.sz : baseSz;
    // sumbu
    var axes = {}; ['catAx', 'valAx', 'dateAx', 'serAx'].forEach(function (n) { kids(plot, n).forEach(function (a) { axes[at(kid(a, 'axId'), 'val')] = a; }); });
    function axOf(grp) { var ids = kids(grp, 'axId').map(function (x) { return at(x, 'val'); }), r = { cat: null, val: null }; ids.forEach(function (id) { var a = axes[id]; if (!a) return; if (a.localName === 'valAx' && (!r.val || (r.cat === null && r.val && grp.localName === 'scatterChart'))) { if (r.val && grp.localName === 'scatterChart') r.cat = r.val; r.val = a; } else if (!r.cat) r.cat = a; }); return r; }
    var svg = ['<svg width="' + f2(W) + '" height="' + f2(H) + '" viewBox="0 0 ' + f2(W) + ' ' + f2(H) + '" font-family="Carlito,Arimo,sans-serif" font-size="' + f2(baseSz) + '" fill="' + rootFont.col + '">'];
    var cs = kid(root, 'spPr'), bgc = fillOf(cs, ctx); if (bgc) svg.push('<rect width="' + f2(W) + '" height="' + f2(H) + '" fill="' + bgc + '"/>');
    var pad = 8, L = pad, R = W - pad, T = pad, B = H - pad;
    if (ttxt) { svg.push('<text x="' + f2(W / 2) + '" y="' + f2(T + tf.sz) + '" text-anchor="middle" font-size="' + f2(tf.sz) + '" fill="' + tf.col + '"' + (tf.b ? ' font-weight="bold"' : '') + '>' + esc(ttxt) + '</text>'); T += tf.sz * 1.6 + 4; }
    // legenda
    var legItems = isPie ? (series[0].cat.length ? series[0].cat : series[0].val).map(function (c, i) { var dp = kids(series[0].ser, 'dPt').filter(function (p) { return atn(p, 'idx', -1) === i; })[0]; return { name: c, col: dp && cellColor(kid(dp, 'spPr'), ctx) || palCol(ctx, i) }; }) : series.map(function (s) { return { name: s.name, col: s.col, line: s.kind === 'lineChart' || s.kind === 'scatterChart' }; });
    var lw = 0; legItems.forEach(function (it) { it.w = it.name.length * legSz * 0.52 + legSz * 1.9; lw = Math.max(lw, it.w); });
    var fHoriz = fkind === 'barChart' && kid(first, 'barDir') && at(kid(first, 'barDir'), 'val') === 'bar';
    if ((legPos === 'r' || legPos === 'l' || legPos === 'tr') && !isPie && (fHoriz || series.some(function (s) { return /stacked|percent/i.test(s.grouping) && (s.kind === 'barChart' || s.kind === 'areaChart'); }))) legItems.reverse();
    var legBox = null, lh = legSz * 1.5;
    {
      if (legEl) {
        if (legPos === 'b' || legPos === 't') { var tw = legItems.reduce(function (a, it) { return a + it.w; }, 0); legBox = { x: (W - tw) / 2, y: legPos === 'b' ? B - lh : T, h: lh, horiz: true }; if (legPos === 'b') B -= lh + 4; else T += lh + 4; }
        else { var bw = lw + 6, bh = legItems.length * lh; legBox = { x: legPos === 'l' ? L : R - bw, y: (T + B) / 2 - bh / 2, h: bh, horiz: false }; if (legPos === 'l') L += bw + 8; else R -= bw + 8; }
      }
    }
    function drawLegend() {
      if (!legBox) return; var xx = legBox.x, yy = legBox.y;
      legItems.forEach(function (it) {
        if (it.line) svg.push('<line x1="' + f2(xx) + '" x2="' + f2(xx + legSz * 0.9) + '" y1="' + f2(yy + lh / 2) + '" y2="' + f2(yy + lh / 2) + '" stroke="' + it.col + '" stroke-width="2.25"/>');
        else svg.push('<rect x="' + f2(xx + 1) + '" y="' + f2(yy + lh / 2 - legSz * 0.35) + '" width="' + f2(legSz * 0.7) + '" height="' + f2(legSz * 0.7) + '" fill="' + it.col + '"/>');
        svg.push('<text x="' + f2(xx + legSz * 1.2) + '" y="' + f2(yy + lh / 2 + legSz * 0.35) + '" font-size="' + f2(legSz) + '" fill="' + lf.col + '">' + esc(it.name) + '</text>');
        if (legBox.horiz) xx += it.w; else yy += lh;
      });
    }
    function dlabelText(s, i, v, tot, o) {
      var parts = []; if (o.ser) parts.push(s.name); if (o.cat) parts.push(s.cat[i] || ''); if (o.val) parts.push(fmtNum(v, o.fmt || s.fmt)); if (o.pct) parts.push(fmtNum(v / (tot || 1), '', true));
      return parts.join(o.sep || '; ');
    }
    if (isPie) {
      var d0 = series[0], tot = d0.val.reduce(function (a, b) { return a + (b || 0); }, 0) || 1, isD = fkind === 'doughnutChart';
      var fa = kid(first, 'firstSliceAng'), a0 = (atn(fa, 'val', 0) - 90) * Math.PI / 180, hs = kid(first, 'holeSize') ? atn(kid(first, 'holeSize'), 'val', 50) / 100 : 0.5;
      var cx = (L + R) / 2, cy = (T + B) / 2, r = Math.min(R - L, B - T) / 2 - (d0.dl && !isD ? baseSz * 1.2 : 2);
      if (r < 5) r = 5;
      var is3dp = d0.d3, ky = is3dp ? 0.6 : 1, pieStart = svg.length, pieLbl = [];
      d0.val.forEach(function (v, i) {
        var a1 = a0 + (v || 0) / tot * Math.PI * 2, big = a1 - a0 > Math.PI ? 1 : 0, dp = kids(d0.ser, 'dPt').filter(function (p) { return atn(p, 'idx', -1) === i; })[0];
        var col = legItems[i] ? legItems[i].col : palCol(ctx, i), ln = dp ? lineOf(kid(dp, 'spPr'), ctx, '#ffffff', 0.75) : { col: '#ffffff', w: 0.75, none: false }, ex = dp && kid(dp, 'explosion') ? atn(kid(dp, 'explosion'), 'val', 0) / 100 * r : 0, am = (a0 + a1) / 2, ox = ex * Math.cos(am), oy = ex * Math.sin(am);
        var P0 = [cx + ox + r * Math.cos(a0), cy + oy + r * Math.sin(a0)], P1 = [cx + ox + r * Math.cos(a1), cy + oy + r * Math.sin(a1)], d;
        if (isD) { var ri = r * hs, Q0 = [cx + ox + ri * Math.cos(a1), cy + oy + ri * Math.sin(a1)], Q1 = [cx + ox + ri * Math.cos(a0), cy + oy + ri * Math.sin(a0)]; d = 'M' + f2(P0[0]) + ' ' + f2(P0[1]) + 'A' + f2(r) + ' ' + f2(r) + ' 0 ' + big + ' 1 ' + f2(P1[0]) + ' ' + f2(P1[1]) + 'L' + f2(Q0[0]) + ' ' + f2(Q0[1]) + 'A' + f2(ri) + ' ' + f2(ri) + ' 0 ' + big + ' 0 ' + f2(Q1[0]) + ' ' + f2(Q1[1]) + 'Z'; }
        else d = 'M' + f2(cx + ox) + ' ' + f2(cy + oy) + 'L' + f2(P0[0]) + ' ' + f2(P0[1]) + 'A' + f2(r) + ' ' + f2(r) + ' 0 ' + big + ' 1 ' + f2(P1[0]) + ' ' + f2(P1[1]) + 'Z';
        if ((v || 0) / tot > 0.9999) d = isD ? 'M' + f2(cx + r) + ' ' + f2(cy) + 'A' + f2(r) + ' ' + f2(r) + ' 0 1 1 ' + f2(cx - r) + ' ' + f2(cy) + 'A' + f2(r) + ' ' + f2(r) + ' 0 1 1 ' + f2(cx + r) + ' ' + f2(cy) + 'Z' : 'M' + f2(cx) + ' ' + f2(cy - r) + 'A' + f2(r) + ' ' + f2(r) + ' 0 1 1 ' + f2(cx) + ' ' + f2(cy + r) + 'A' + f2(r) + ' ' + f2(r) + ' 0 1 1 ' + f2(cx) + ' ' + f2(cy - r) + 'Z';
        svg.push('<path d="' + d + '" fill="' + col + '"' + (ln.none ? '' : ' stroke="' + ln.col + '" stroke-width="' + f2(ln.w) + '"') + '/>');
        if (d0.dl && (v || 0) > 0) {
          var lr = isD ? r * (1 + hs) / 2 : (d0.dl.pos === 'outEnd' ? r + baseSz * 0.9 : d0.dl.pos === 'inEnd' ? r * 0.8 : d0.dl.pos === 'ctr' ? r * 0.5 : r * 0.65), lt = dlabelText(d0, i, v, tot, d0.dl);
          var lfn = chartFont(d0.dl.d, baseSz * 0.75, rootFont.col, ctx), lc = lfn.col;
          svg.push('<text x="' + f2(cx + ox + lr * Math.cos(am)) + '" y="' + f2(cy + ky * (oy + lr * Math.sin(am)) + lfn.sz * 0.35) + '" text-anchor="middle" font-size="' + f2(lfn.sz) + '" fill="' + lc + '">' + esc(lt) + '</text>');
        }
        a0 = a1;
      });
      if (is3dp) { var sl = svg.splice(pieStart), pp = sl.filter(function (x) { return x.indexOf('<path') === 0; }), tt = sl.filter(function (x) { return x.indexOf('<text') === 0; }), tr = 'translate(0 ' + f2(cy) + ') scale(1 0.6) translate(0 ' + f2(-cy) + ')'; svg.push('<g style="filter:brightness(.65)" transform="translate(0 ' + f2(r * 0.18) + ') ' + tr.replace('translate(0 ' + f2(cy) + ') ', 'translate(0 ' + f2(cy) + ') ') + '">' + pp.join('') + '</g><g transform="' + tr + '">' + pp.join('') + '</g>' + tt.join('')); }
      drawLegend(); svg.push('</svg>'); host.innerHTML = svg.join(''); return;
    }
    if (fkind === 'radarChart') {
      var rcats = series[0].cat, nr = Math.max(rcats.length, 3), rall = []; series.forEach(function (sx) { sx.val.forEach(function (v) { if (!isNaN(v)) rall.push(v); }); });
      var rmx = Math.max.apply(null, rall.concat([1])), rstep = niceStep(rmx, 5), rhi = Math.ceil(rmx / rstep - 1e-9) * rstep, rcx = (L + R) / 2, rcy = (T + B) / 2, rr0 = Math.min(R - L, B - T) / 2 - baseSz * 1.6, style = kid(first, 'radarStyle') ? at(kid(first, 'radarStyle'), 'val', 'standard') : 'standard';
      var rax = axOf(first), rvf = chartFont(rax.val, baseSz * 0.75, rootFont.col, ctx), rcf = chartFont(rax.cat, baseSz * 0.75, rootFont.col, ctx);
      function rp(i, v) { var a = -Math.PI / 2 + i * 2 * Math.PI / nr, k = v / rhi * rr0; return [rcx + k * Math.cos(a), rcy + k * Math.sin(a)]; }
      for (var rv = rstep; rv <= rhi + 1e-9; rv += rstep) { var ring = []; for (var ri2 = 0; ri2 < nr; ri2++) ring.push(rp(ri2, rv)); svg.push('<polygon points="' + ring.map(function (q) { return f2(q[0]) + ',' + f2(q[1]); }).join(' ') + '" fill="none" stroke="#868686" stroke-width="0.75"/>'); svg.push('<text x="' + f2(rcx - 4) + '" y="' + f2(rcy - rv / rhi * rr0 + rvf.sz * 0.35) + '" text-anchor="end" font-size="' + f2(rvf.sz * 0.85) + '" fill="' + rvf.col + '">' + esc(fmtNum(+rv.toFixed(6), '', false)) + '</text>'); }
      for (var ri3 = 0; ri3 < nr; ri3++) { var e1 = rp(ri3, rhi), e2 = rp(ri3, rhi * 1.0), lp = rp(ri3, rhi * 1.0), ang = -Math.PI / 2 + ri3 * 2 * Math.PI / nr, lx2 = rcx + (rr0 + baseSz * 0.5) * Math.cos(ang), ly2 = rcy + (rr0 + baseSz * 0.5) * Math.sin(ang); svg.push('<line x1="' + f2(rcx) + '" y1="' + f2(rcy) + '" x2="' + f2(e1[0]) + '" y2="' + f2(e1[1]) + '" stroke="#868686" stroke-width="0.75"/><text x="' + f2(lx2) + '" y="' + f2(ly2 + rcf.sz * 0.35 - (Math.sin(ang) < -0.9 ? baseSz * 0.45 : 0)) + '" text-anchor="' + (Math.abs(Math.cos(ang)) < 0.2 ? 'middle' : Math.cos(ang) > 0 ? 'start' : 'end') + '" font-size="' + f2(rcf.sz) + '" fill="' + rcf.col + '">' + esc(rcats[ri3] || '') + '</text>'); }
      series.forEach(function (sx) { var pts = []; for (var k = 0; k < nr; k++) pts.push(rp(k, isNaN(sx.val[k]) ? 0 : sx.val[k])); var ps = pts.map(function (q) { return f2(q[0]) + ',' + f2(q[1]); }).join(' '), ln = lineOf(sx.spPr, ctx, sx.col, 2.25);
        if (style === 'filled') svg.push('<polygon points="' + ps + '" fill="' + sx.col + '" fill-opacity="0.5" stroke="' + sx.col + '" stroke-width="1.5"/>'); else { svg.push('<polygon points="' + ps + '" fill="none" stroke="' + ln.col + '" stroke-width="' + f2(ln.w) + '" stroke-linejoin="round"/>'); if (style === 'marker' && sx.marker !== 'none') pts.forEach(function (q) { svg.push(markerSvg(q[0], q[1], sx.marker, sx.msize, sx.col, null)); }); } });
      drawLegend(); svg.push('</svg>'); host.innerHTML = svg.join(''); return;
    }
    // ---- bagan bersumbu ----
    var ax0 = axOf(groups[0]), horiz = fkind === 'barChart' && kid(first, 'barDir') && at(kid(first, 'barDir'), 'val') === 'bar';
    var scatter = fkind === 'scatterChart' || fkind === 'bubbleChart';
    function axInfo(a) { return a ? { del: !!kid(a, 'delete') && at(kid(a, 'delete'), 'val', '1') !== '0', font: chartFont(a, baseSz * 3 / 4, rootFont.col, ctx), fmt: kid(a, 'numFmt') && at(kid(a, 'numFmt'), 'sourceLinked', '0') !== '1' ? at(kid(a, 'numFmt'), 'formatCode', '') : '', grid: !!kid(a, 'majorGridlines'), pos: at(kid(a, 'axPos'), 'val', ''), min: kid(a, 'scaling') && kid(kid(a, 'scaling'), 'min') ? atn(kid(kid(a, 'scaling'), 'min'), 'val', 0) : null, max: kid(a, 'scaling') && kid(kid(a, 'scaling'), 'max') ? atn(kid(kid(a, 'scaling'), 'max'), 'val', 0) : null, rev: kid(a, 'scaling') && kid(kid(a, 'scaling'), 'orientation') && at(kid(kid(a, 'scaling'), 'orientation'), 'val') === 'maxMin', ttl: chartText(kid(a, 'title')), tick: !(kid(a, 'majorTickMark') && at(kid(a, 'majorTickMark'), 'val') === 'none'), line: lineOf(kid(a, 'spPr'), ctx, '#868686', 0.75), gl: kid(a, 'majorGridlines') ? lineOf(kid(kid(a, 'majorGridlines'), 'spPr'), ctx, '#868686', 0.75) : null, majorUnit: kid(a, 'majorUnit') ? atn(kid(a, 'majorUnit'), 'val', 0) : 0 } : null; }
    var catI = axInfo(ax0.cat), valI = axInfo(ax0.val);
    if (catI && !catI.ttl) catI.ttl = ''; 
    // sumbu nilai kedua (sekunder)
    var ax1 = null; groups.forEach(function (gr) { var a = axOf(gr); if (a.val && ax0.val && a.val !== ax0.val && !ax1) ax1 = a; });
    var val2I = ax1 ? axInfo(ax1.val) : null;
    // rentang nilai per skala
    function range(inGroups, info, stackedPct) {
      var tgt = Math.max(3, Math.min(10, Math.round(((horiz ? (R - L) * 0.7 : (B - T) * 0.75)) / (baseSz * 0.75 * (horiz ? 4 : 2.6)))));
      var mx = -Infinity, mn = Infinity, st = {};
      series.forEach(function (s) {
        if (inGroups.indexOf(s.grp) < 0) return;
        var stk = /stacked|percent/i.test(s.grouping) && (s.kind === 'barChart' || s.kind === 'areaChart');
        s.val.forEach(function (v, i) { if (isNaN(v)) return; var key = s.gIdx + '_' + i; if (stk) { st[key] = st[key] || { p: 0, n: 0 }; if (v >= 0) st[key].p += v; else st[key].n += v; mx = Math.max(mx, st[key].p); mn = Math.min(mn, st[key].n); } else { mx = Math.max(mx, v); mn = Math.min(mn, v); } });
        if (scatter && s.xs) { /* x ditangani terpisah */ }
      });
      if (!isFinite(mx)) { mx = 1; mn = 0; }
      if (/percent/i.test(series[0].grouping) && stackedPct) { mx = 1; mn = 0; }
      if (mn > 0 && (!scatter || mn < mx * 0.4)) mn = 0; if (mx < 0) mx = 0;
      var lo = mn, hi = mx; if (info && info.min != null) lo = info.min; if (info && info.max != null) hi = info.max;
      var stp = info && info.majorUnit ? info.majorUnit : niceStep((hi - lo) || 1, tgt);
      if (!(info && info.max != null)) hi = Math.ceil((hi + (hi - lo) * 0.05) / stp - 1e-9) * stp; if (!(info && info.min != null)) lo = Math.floor(lo / stp + 1e-9) * stp; if (hi === lo) hi = lo + stp;
      return { lo: lo, hi: hi, step: stp };
    }
    var g0 = groups.filter(function (gr) { return !ax1 || axOf(gr).val === ax0.val; }), g1 = groups.filter(function (gr) { return ax1 && axOf(gr).val === ax1.val; });
    var pct = /percent/i.test(series[0].grouping);
    var sc0 = range(g0, valI, true), sc1 = ax1 ? range(g1, val2I, false) : null;
    var xr = null;
    if (scatter) { var xa = [], ya = []; series.forEach(function (s) { (s.xs || s.val.map(function (_, i) { return i + 1; })).forEach(function (x) { if (!isNaN(x)) xa.push(x); }); }); var xmx = Math.max.apply(null, xa), xmn = Math.min.apply(null, xa), cI = catI; var xs0 = niceStep((xmx - xmn) || 1); xr = { lo: cI && cI.min != null ? cI.min : Math.min(0, Math.floor(xmn / xs0) * xs0), hi: cI && cI.max != null ? cI.max : Math.ceil(xmx / xs0) * xs0, step: cI && cI.majorUnit ? cI.majorUnit : xs0 }; if (xr.hi === xr.lo) xr.hi = xr.lo + xs0; }
    var cats = series[0].cat, n = Math.max(cats.length, ...series.map(function (s) { return s.val.length; }), 1);
    var vf = valI ? valI.font : chartFont(null, baseSz * 3 / 4, rootFont.col, ctx), cf = catI ? catI.font : vf;
    var showVal = !(valI && valI.del), showCat = !(catI && catI.del);
    // ukuran label sumbu
    var vFmt = function (v) { return fmtNum(pct && !valI.fmt ? v : v, valI && valI.fmt ? valI.fmt : (pct ? '0%' : series[0].fmt), false); };
    var vlabs = []; for (var vv = sc0.lo; vv <= sc0.hi + sc0.step * 1e-6; vv += sc0.step) vlabs.push(vv);
    var maxVw = 0; vlabs.forEach(function (v) { maxVw = Math.max(maxVw, vFmt(+v.toFixed(6)).length); });
    var catLabsW = 0; if (horiz) cats.forEach(function (c) { catLabsW = Math.max(catLabsW, (c + '').length); });
    // area plot
    var ttlAx = 0; if (valI && valI.ttl) ttlAx = vf.sz * 1.6;
    var pL = L + (showVal ? (horiz ? Math.min(catLabsW * cf.sz * 0.5 + 8, (R - L) * 0.3) : maxVw * vf.sz * 0.5 + 8) : 4) + (horiz ? 0 : ttlAx), pR = R - (horiz ? Math.max(4, maxVw * vf.sz * 0.25 + 2) : 4), pT = T + 4, pB = B - (showCat || scatter ? cf.sz * 1.6 + 4 : 4) - (catI && catI.ttl ? cf.sz * 1.6 : 0);
    if (sc1) { var m2 = 0; for (var q = sc1.lo; q <= sc1.hi + 1e-9; q += sc1.step) m2 = Math.max(m2, fmtNum(+q.toFixed(6), val2I && val2I.fmt || '', false).length); pR = R - m2 * vf.sz * 0.5 - 12; }
    var pw = pR - pL, ph = pB - pT, ngroups = n;
    if (ttlAx && !horiz) svg.push('<text transform="translate(' + f2(L + vf.sz) + ' ' + f2((pT + pB) / 2) + ') rotate(-90)" text-anchor="middle" font-size="' + f2(vf.sz) + '" fill="' + vf.col + '">' + esc(valI.ttl) + '</text>');
    function Yv(v, sc) { sc = sc || sc0; return pT + ph - (v - sc.lo) / (sc.hi - sc.lo) * ph; }
    function Xv(v, sc) { return pL + (v - sc.lo) / (sc.hi - sc.lo) * pw; }
    var midCat = !scatter && ax0.val && kid(ax0.val, 'crossBetween') && at(kid(ax0.val, 'crossBetween'), 'val') === 'midCat' && !/barChart/.test(first.localName) && ngroups > 1;
    var catPos = function (i) { return midCat ? pL + i * pw / (ngroups - 1) : pL + (i + 0.5) * pw / ngroups; }, catPosY = function (i) { var k = (catI && catI.rev) ? i : (ngroups - 1 - i); return pT + (k + 0.5) * ph / ngroups; };
    if (horiz) { catPos = null; }
    // garis kisi dan label sumbu nilai
    var glc = (valI && valI.gl) || null;
    vlabs.forEach(function (v) {
      var vr = +v.toFixed(6), lab = vFmt(vr);
      if (!horiz) {
        var y = Yv(v); if (glc) svg.push('<line x1="' + f2(pL) + '" x2="' + f2(pR) + '" y1="' + f2(y) + '" y2="' + f2(y) + '" stroke="' + glc.col + '" stroke-width="' + f2(glc.w) + '"/>');
        if (showVal) svg.push('<text x="' + f2(pL - 6) + '" y="' + f2(y + vf.sz * 0.35) + '" text-anchor="end" font-size="' + f2(vf.sz) + '" fill="' + vf.col + '">' + esc(lab) + '</text>');
      } else {
        var x = pL + (v - sc0.lo) / (sc0.hi - sc0.lo) * pw; if (glc) svg.push('<line y1="' + f2(pT) + '" y2="' + f2(pB) + '" x1="' + f2(x) + '" x2="' + f2(x) + '" stroke="' + glc.col + '" stroke-width="' + f2(glc.w) + '"/>');
        if (showVal) svg.push('<text y="' + f2(pB + vf.sz * 1.2) + '" x="' + f2(x) + '" text-anchor="middle" font-size="' + f2(vf.sz) + '" fill="' + vf.col + '">' + esc(lab) + '</text>');
      }
    });
    if (scatter) { for (var xv0 = xr.lo; xv0 <= xr.hi + xr.step * 1e-6; xv0 += xr.step) { var xx0 = Xv(xv0, xr); if (catI && catI.grid) svg.push('<line y1="' + f2(pT) + '" y2="' + f2(pB) + '" x1="' + f2(xx0) + '" x2="' + f2(xx0) + '" stroke="#868686"/>'); svg.push('<text y="' + f2(pB + cf.sz * 1.2) + '" x="' + f2(xx0) + '" text-anchor="middle" font-size="' + f2(cf.sz) + '" fill="' + cf.col + '">' + fmtNum(+xv0.toFixed(6), catI && catI.fmt || '', false) + '</text>'); } }
    if (sc1) { for (var yv2 = sc1.lo; yv2 <= sc1.hi + sc1.step * 1e-6; yv2 += sc1.step) svg.push('<text x="' + f2(pR + 6) + '" y="' + f2(Yv(yv2, sc1) + vf.sz * 0.35) + '" font-size="' + f2(vf.sz) + '" fill="' + vf.col + '">' + esc(fmtNum(+yv2.toFixed(6), val2I && val2I.fmt || series.filter(function (s) { return g1.indexOf(s.grp) >= 0; })[0].fmt, false)) + '</text>'); }
    // label kategori
    if (!scatter && showCat) {
      var maxl = 0; cats.forEach(function (c) { maxl = Math.max(maxl, (c + '').length); });
      var rot = !horiz && maxl * cf.sz * 0.5 > pw / ngroups * 0.95 && ngroups > 1, tickEvery = rot ? 1 : Math.max(1, Math.ceil((maxl * cf.sz * 0.5 + 6) / (pw / ngroups)));
      cats.forEach(function (c, i) {
        if (!horiz) { if (i % tickEvery) return; var cx2 = catPos(i), cy2 = pB + cf.sz * 1.2; svg.push(rot ? '<text transform="translate(' + f2(cx2) + ' ' + f2(pB + 8) + ') rotate(-45)" text-anchor="end" font-size="' + f2(cf.sz) + '" fill="' + cf.col + '">' + esc(c) + '</text>' : '<text x="' + f2(cx2) + '" y="' + f2(cy2) + '" text-anchor="middle" font-size="' + f2(cf.sz) + '" fill="' + cf.col + '">' + esc(c) + '</text>'); }
        else svg.push('<text x="' + f2(pL - 6) + '" y="' + f2(catPosY(i) + cf.sz * 0.35) + '" text-anchor="end" font-size="' + f2(cf.sz) + '" fill="' + cf.col + '">' + esc(c) + '</text>');
      });
    }
    if (catI && catI.ttl) svg.push('<text x="' + f2((pL + pR) / 2) + '" y="' + f2(B - cf.sz * 0.3) + '" text-anchor="middle" font-size="' + f2(cf.sz) + '" fill="' + cf.col + '">' + esc(catI.ttl) + '</text>');
    // garis sumbu kategori (di nilai nol)
    var zeroY = Yv(Math.max(sc0.lo, Math.min(0, sc0.hi))), zeroX = pL + (Math.max(sc0.lo, Math.min(0, sc0.hi)) - sc0.lo) / (sc0.hi - sc0.lo) * pw;
    if (!catI || !catI.del) {
      var al = catI ? catI.line : { col: '#868686', w: 0.75, none: false };
      if (!al.none) svg.push(horiz ? '<line x1="' + f2(zeroX) + '" x2="' + f2(zeroX) + '" y1="' + f2(pT) + '" y2="' + f2(pB) + '" stroke="' + al.col + '" stroke-width="' + f2(al.w) + '"/>' : '<line x1="' + f2(pL) + '" x2="' + f2(pR) + '" y1="' + f2(zeroY) + '" y2="' + f2(zeroY) + '" stroke="' + al.col + '" stroke-width="' + f2(al.w) + '"/>');
      if (!(catI && !catI.tick) && !scatter && !horiz) for (var ti = 0; ti <= ngroups; ti++) svg.push('<line x1="' + f2(pL + ti * pw / ngroups) + '" x2="' + f2(pL + ti * pw / ngroups) + '" y1="' + f2(zeroY) + '" y2="' + f2(zeroY + 4) + '" stroke="' + al.col + '" stroke-width="0.75"/>');
    }
    // gambar kelompok
    var labels = [], barGroups = groups.filter(function (gr) { return /barChart/.test(gr.localName); });
    series.forEach(function (s) { s._bi = -1; });
    groups.forEach(function (gr, gIdx) {
      var kind = gr.localName.replace('3D', ''), ss = series.filter(function (s) { return s.grp === gr; }), sc = (ax1 && g1.indexOf(gr) >= 0) ? sc1 : sc0, gb = ss[0] ? ss[0].grouping : 'standard';
      var stk = /stacked|percent/i.test(gb), pcts = /percent/i.test(gb);
      if (kind === 'barChart') {
        var gap = kid(gr, 'gapWidth') ? atn(kid(gr, 'gapWidth'), 'val', 150) / 100 : 1.5, ov = kid(gr, 'overlap') ? atn(kid(gr, 'overlap'), 'val', 0) / 100 : (stk ? 1 : 0), ns = stk ? 1 : ss.length;
        var unit = (horiz ? ph : pw) / ngroups, bwid = unit / (ns - (ns - 1) * ov + gap), off0 = (unit - bwid * (ns - (ns - 1) * ov)) / 2;
        var sums = []; if (pcts) for (var i0 = 0; i0 < n; i0++) sums[i0] = ss.reduce(function (a, s) { return a + Math.abs(s.val[i0] || 0); }, 0) || 1;
        var accP = [], accN = [];
        ss.forEach(function (s, si) {
          var inv = s.ser && kid(s.ser, 'invertIfNegative'); s.val.forEach(function (v0, i) {
            if (isNaN(v0)) return; var v = pcts ? v0 / sums[i] : v0, b0, b1;
            if (stk) { if (v >= 0) { b0 = accP[i] || 0; accP[i] = b1 = b0 + v; } else { b0 = accN[i] || 0; accN[i] = b1 = b0 + v; } } else { b0 = 0; b1 = v; }
            var dp = kids(s.ser, 'dPt').filter(function (p) { return atn(p, 'idx', -1) === i; })[0], col = dp && cellColor(kid(dp, 'spPr'), ctx) || s.col, off = off0 + (stk ? 0 : (horiz && !(catI && catI.rev) ? ss.length - 1 - si : si) * bwid * (1 - ov)), ln = lineOf(s.spPr, ctx, null, 0.75), x, y, w, h;
            if (!horiz) { x = pL + i * unit + off; w = bwid; var ya = Yv(b0, sc), yb = Yv(b1, sc); y = Math.min(ya, yb); h = Math.abs(ya - yb); }
            else { var k = (catI && catI.rev) ? i : (ngroups - 1 - i); y = pT + k * unit + off; h = bwid; var xa2 = pL + (b0 - sc.lo) / (sc.hi - sc.lo) * pw, xb2 = pL + (b1 - sc.lo) / (sc.hi - sc.lo) * pw; x = Math.min(xa2, xb2); w = Math.abs(xa2 - xb2); }
            if (s.d3 && w > 0 && h > 0) { var dd = Math.min(12, (horiz ? h : w) * 0.35); svg.push('<path d="M' + f2(x) + ' ' + f2(y) + 'L' + f2(x + dd) + ' ' + f2(y - dd) + 'L' + f2(x + w + dd) + ' ' + f2(y - dd) + 'L' + f2(x + w) + ' ' + f2(y) + 'Z" fill="' + lumShift(col, 0.25) + '"/><path d="M' + f2(x + w) + ' ' + f2(y) + 'L' + f2(x + w + dd) + ' ' + f2(y - dd) + 'L' + f2(x + w + dd) + ' ' + f2(y + h - dd) + 'L' + f2(x + w) + ' ' + f2(y + h) + 'Z" fill="' + lumShift(col, -0.3) + '"/>'); }
            svg.push('<rect x="' + f2(x) + '" y="' + f2(y) + '" width="' + f2(w) + '" height="' + f2(h) + '" fill="' + col + '"' + (ln.col && !ln.none ? ' stroke="' + ln.col + '" stroke-width="' + f2(ln.w) + '"' : '') + '/>');
            if (s.dl && s.dl.val) labels.push({ x: horiz ? (s.dl.pos === 'outEnd' ? x + w + 4 : x + w / 2) : x + w / 2, y: horiz ? y + h / 2 + 4 : (s.dl.pos === 'outEnd' ? (v >= 0 ? y - 4 : y + h + baseSz) : y + h / 2 + 4), txt: fmtNum(v0, s.dl.fmt || s.fmt, false), s: s, anchor: horiz && s.dl.pos === 'outEnd' ? 'start' : 'middle', inside: s.dl.pos !== 'outEnd' });
          });
        });
      } else if (kind === 'bubbleChart') {
        var bmax = 0; ss.forEach(function (s) { (s.bsz || []).forEach(function (b) { if (b > bmax) bmax = b; }); }); var maxR = Math.min(pw, ph) * 0.125;
        ss.forEach(function (s) { s.val.forEach(function (v, i) { if (isNaN(v)) return; var b = s.bsz ? s.bsz[i] : 1, rr = Math.max(3, maxR * Math.sqrt((b || 0) / (bmax || 1))), bx = Xv(s.xs ? s.xs[i] : i + 1, xr), by = Yv(v, sc); svg.push('<circle cx="' + f2(bx) + '" cy="' + f2(by) + '" r="' + f2(rr) + '" fill="' + s.col + '" fill-opacity="0.75" stroke="' + lumShift(s.col, -0.2) + '" stroke-width="0.75"/>'); if (s.dl && s.dl.val) labels.push({ x: bx, y: by + baseSz * 0.3, txt: fmtNum(b, s.dl.fmt || '', false), s: s, anchor: 'middle', inside: true }); }); });
      } else if (kind === 'lineChart' || kind === 'areaChart' || kind === 'scatterChart') {
        var acc = []; ss.forEach(function (s) {
          var base = [], tops = s.val.map(function (v, i) { if (isNaN(v)) return NaN; var vv2 = pcts ? v / (ss.reduce(function (a, t) { return a + Math.abs(t.val[i] || 0); }, 0) || 1) : v; base[i] = stk ? (acc[i] || 0) : 0; if (stk) acc[i] = (acc[i] || 0) + vv2; return stk ? acc[i] : vv2; });
          var pts = tops.map(function (v, i) { return [scatter ? Xv(s.xs ? s.xs[i] : i + 1, xr) : catPos(i), Yv(v, sc), v, i]; }).filter(function (p) { return !isNaN(p[2]); });
          if (!pts.length) return;
          var dstr = pathOf(pts, s.smooth), ln = lineOf(s.spPr, ctx, s.col, 2.25);
          if (kind === 'areaChart') {
            var bpts = pts.map(function (p) { return [p[0], Yv(base[p[3]] || 0, sc)]; }).reverse(), fc = fillOf(s.spPr, ctx) || s.col;
            svg.push('<path d="' + dstr + 'L' + bpts.map(function (p) { return f2(p[0]) + ' ' + f2(p[1]); }).join('L') + 'Z" fill="' + fc + '"/>');
          } else {
            if (!ln.none && !(kind === 'scatterChart' && kid(first, 'scatterStyle') && at(kid(first, 'scatterStyle'), 'val') === 'lineMarker' && s.spPr && kid(kid(s.spPr, 'ln') || s.spPr, 'noFill') && kid(s.spPr, 'ln'))) svg.push('<path d="' + dstr + '" fill="none" stroke="' + ln.col + '" stroke-width="' + f2(ln.w) + '" stroke-linecap="round" stroke-linejoin="round"' + (ln.dash ? ' stroke-dasharray="' + ln.dash + '"' : '') + '/>');
            if (s.marker !== 'none') pts.forEach(function (p) { svg.push(markerSvg(p[0], p[1], s.marker, s.msize, s.mk && fillOf(kid(s.mk, 'spPr'), ctx) || s.col, s.mk && lineOf(kid(s.mk, 'spPr'), ctx, null, 0.75))); });
          }
          if (s.dl && s.dl.val) pts.forEach(function (p) { labels.push({ x: p[0], y: p[1] - 6, txt: fmtNum(s.val[p[3]], s.dl.fmt || s.fmt, false), s: s, anchor: 'middle', inside: false }); });
        });
      }
    });
    labels.forEach(function (l) { var f = chartFont(l.s.dl.d, baseSz * 0.75, rootFont.col, ctx); svg.push('<text x="' + f2(l.x) + '" y="' + f2(l.y) + '" text-anchor="' + l.anchor + '" font-size="' + f2(f.sz) + '" fill="' + f.col + '">' + esc(l.txt) + '</text>'); });
    drawLegend();
    svg.push('</svg>');
    host.innerHTML = svg.join('');
  }
  function markerSvg(x, y, sym, size, fill, ln) {
    var r = Math.max(2, size * 4 / 3 / 2), st = ln && ln.col ? ' stroke="' + ln.col + '" stroke-width="' + f2(ln.w) + '"' : '';
    if (sym === 'square') return '<rect x="' + f2(x - r) + '" y="' + f2(y - r) + '" width="' + f2(2 * r) + '" height="' + f2(2 * r) + '" fill="' + fill + '"' + st + '/>';
    if (sym === 'diamond') return '<path d="M' + f2(x) + ' ' + f2(y - r * 1.3) + 'L' + f2(x + r * 1.3) + ' ' + f2(y) + 'L' + f2(x) + ' ' + f2(y + r * 1.3) + 'L' + f2(x - r * 1.3) + ' ' + f2(y) + 'Z" fill="' + fill + '"' + st + '/>';
    if (sym === 'triangle') return '<path d="M' + f2(x) + ' ' + f2(y - r * 1.2) + 'L' + f2(x + r * 1.2) + ' ' + f2(y + r) + 'L' + f2(x - r * 1.2) + ' ' + f2(y + r) + 'Z" fill="' + fill + '"' + st + '/>';
    if (sym === 'x' || sym === 'plus' || sym === 'star' || sym === 'dash' || sym === 'dot') return '<path d="' + (sym === 'plus' ? 'M' + f2(x - r) + ' ' + f2(y) + 'H' + f2(x + r) + 'M' + f2(x) + ' ' + f2(y - r) + 'V' + f2(y + r) : sym === 'dash' ? 'M' + f2(x - r) + ' ' + f2(y) + 'H' + f2(x + r) : 'M' + f2(x - r) + ' ' + f2(y - r) + 'L' + f2(x + r) + ' ' + f2(y + r) + 'M' + f2(x + r) + ' ' + f2(y - r) + 'L' + f2(x - r) + ' ' + f2(y + r)) + '" stroke="' + fill + '" stroke-width="1.5" fill="none"/>';
    return '<circle cx="' + f2(x) + '" cy="' + f2(y) + '" r="' + f2(r) + '" fill="' + fill + '"' + st + '/>';
  }
  function pathOf(pts, smooth) {
    if (!smooth || pts.length < 3) return pts.map(function (p, i) { return (i ? 'L' : 'M') + f2(p[0]) + ' ' + f2(p[1]); }).join('');
    var d = 'M' + f2(pts[0][0]) + ' ' + f2(pts[0][1]);
    for (var i = 0; i < pts.length - 1; i++) { var p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2; d += 'C' + f2(p1[0] + (p2[0] - p0[0]) / 6) + ' ' + f2(p1[1] + (p2[1] - p0[1]) / 6) + ' ' + f2(p2[0] - (p3[0] - p1[0]) / 6) + ' ' + f2(p2[1] - (p3[1] - p1[1]) / 6) + ' ' + f2(p2[0]) + ' ' + f2(p2[1]); }
    return d;
  }
  function niceStep(range, target) { var raw = range / (target || 5), p = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / p; return (f < 1.5 ? 1 : f < 3.5 ? 2 : f < 7.5 ? 5 : 10) * p; }
  g.OXT = { renderTable: renderTable, renderChart: renderChart };
})(window);
