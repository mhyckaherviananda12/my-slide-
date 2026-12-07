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
        var bg = null, fg = null, bold = false, border = null;
        if (acc) {
          var ac = accentCol(ctx, acc);
          if (isHead) { bg = '#' + ac; fg = '#fff'; bold = true; }
          else if (isLast) { bg = '#' + ac; fg = '#fff'; bold = true; }
          else if (isFC) { bg = '#' + ac; fg = '#fff'; bold = true; }
          else if (bandRow) bg = (ri - (firstRow ? 1 : 0)) % 2 === 0 ? mix(ac, 0.6) : mix(ac, 0.8);
          else bg = mix(ac, 0.8);
          border = '1px solid #fff';
        } else if (sty) {
          var whole = kid(sty, 'wholeTbl'), tcs = whole && kid(whole, 'tcStyle');
          if (tcs) { var fl = kid(tcs, 'fill'); bg = cellColor(fl, ctx) || bg; }
          var tx = whole && kid(whole, 'tcTxStyle'); if (tx) { var fc = C.colorChild(tx, ctx); if (fc) fg = C.css(fc); }
          function part(nm) { var p = kid(sty, nm); if (!p) return; var ts = kid(p, 'tcStyle'), f = ts && kid(ts, 'fill'); var c = cellColor(f, ctx); if (c) bg = c; var tt = kid(p, 'tcTxStyle'); if (tt) { var cc = C.colorChild(tt, ctx); if (cc) fg = C.css(cc); if (at(tt, 'b') === 'on') bold = true; } }
          if (bandRow && (ri - (firstRow ? 1 : 0)) % 2 === 0 && !isHead) part('band1H');
          if (isFC) part('firstCol'); if (isHead) part('firstRow'); if (isLast) part('lastRow');
        }
        var own = tcPr && kid(tcPr, 'solidFill'); if (own) bg = cellColor(tcPr, ctx);
        if (tcPr && kid(tcPr, 'noFill')) bg = 'transparent';
        if (bg) st.background = bg;
        if (border) st.border = border;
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
        td.appendChild(tmp); r.appendChild(td); ci += gs;
      });
      t.appendChild(r);
    });
    host.appendChild(t);
    return t;
  }

  // ---------- bagan ----------
  var PAL = ['accent1', 'accent2', 'accent3', 'accent4', 'accent5', 'accent6'];
  function serCol(ser, i, ctx) {
    var sp = kid(ser, 'spPr'), f = sp && kid(sp, 'solidFill');
    if (f) { var c = C.colorChild(f, ctx); if (c) return C.css(c); }
    var ln = sp && kid(sp, 'ln'), lf = ln && kid(ln, 'solidFill');
    if (lf) { var c2 = C.colorChild(lf, ctx); if (c2) return C.css(c2); }
    return '#' + (ctx.theme.colors[PAL[i % 6]] || '4472C4');
  }
  function cacheVals(el) { // c:cat atau c:val
    if (!el) return [];
    var cache = pth(el, 'numRef/numCache') || pth(el, 'strRef/strCache') || kid(el, 'numLit') || kid(el, 'strLit') || pth(el, 'multiLvlStrRef/multiLvlStrCache');
    if (!cache) return [];
    var out = [], src = kid(cache, 'lvl') || cache;
    kids(src, 'pt').forEach(function (p) { out[atn(p, 'idx', 0)] = kid(p, 'v') ? kid(p, 'v').textContent : ''; });
    var n = atn(kid(cache, 'ptCount'), 'val', out.length); for (var i = 0; i < n; i++) if (out[i] == null) out[i] = '';
    return out;
  }
  function renderChart(path, ctx, host, W, H) {
    var doc = path && ctx.pkg.xml(path);
    if (!doc) { host.innerHTML = '<div class="ph-box">Chart</div>'; return; }
    var plot = pth(doc.documentElement, 'chart/plotArea'); if (!plot) { host.innerHTML = '<div class="ph-box">Chart</div>'; return; }
    var kinds = ['barChart', 'bar3DChart', 'lineChart', 'line3DChart', 'pieChart', 'pie3DChart', 'doughnutChart', 'areaChart', 'area3DChart', 'scatterChart'], ch = null;
    kinds.forEach(function (k) { if (!ch) ch = kid(plot, k); });
    if (!ch) { host.innerHTML = '<div class="ph-box">Chart type not supported yet</div>'; return; }
    var kind = ch.localName.replace('3D', ''), sers = kids(ch, 'ser');
    var data = sers.map(function (s, i) { return { name: (cacheVals(kid(s, 'tx'))[0] || ''), cat: cacheVals(kid(s, 'cat') || kid(s, 'xVal')), val: cacheVals(kid(s, 'val') || kid(s, 'yVal')).map(parseFloat), col: serCol(s, i, ctx), ser: s }; });
    var title = pth(doc.documentElement, 'chart/title'), ttxt = title ? title.textContent.replace(/\s+/g, ' ').trim() : '';
    var showLegend = !!pth(doc.documentElement, 'chart/legend');
    var pad = 10, top = ttxt ? 30 : pad, bot = (showLegend ? 28 : pad) + ((kind === 'pieChart' || kind === 'doughnutChart') ? 0 : 18), left = 44, right = pad;
    var svg = ['<svg width="' + f2(W) + '" height="' + f2(H) + '" viewBox="0 0 ' + f2(W) + ' ' + f2(H) + '" font-family="Carlito,Arimo,sans-serif" font-size="12" fill="#595959">'];
    if (ttxt) svg.push('<text x="' + W / 2 + '" y="20" text-anchor="middle" font-size="16" fill="#595959">' + esc(ttxt) + '</text>');
    var cats = (data[0] && data[0].cat) || [];
    if (kind === 'pieChart' || kind === 'doughnutChart') {
      var d0 = data[0] || { val: [], cat: [] }, tot = d0.val.reduce(function (a, b) { return a + (b || 0); }, 0) || 1, cx = W / 2, cy = (top + H - bot) / 2, r = Math.min(W - 2 * pad, H - top - bot) / 2, a0 = -Math.PI / 2;
      d0.val.forEach(function (v, i) {
        var a1 = a0 + (v || 0) / tot * Math.PI * 2, big = a1 - a0 > Math.PI ? 1 : 0, dp = kids(kid(d0.ser, 'dPt') ? d0.ser : d0.ser, 'dPt').filter(function (p) { return atn(p, 'idx', -1) === i; })[0];
        var col = dp && cellColor(kid(dp, 'spPr'), ctx) || '#' + (ctx.theme.colors[PAL[i % 6]] || '4472C4');
        svg.push('<path d="M' + f2(cx) + ' ' + f2(cy) + 'L' + f2(cx + r * Math.cos(a0)) + ' ' + f2(cy + r * Math.sin(a0)) + 'A' + f2(r) + ' ' + f2(r) + ' 0 ' + big + ' 1 ' + f2(cx + r * Math.cos(a1)) + ' ' + f2(cy + r * Math.sin(a1)) + 'Z" fill="' + col + '" stroke="#fff" stroke-width="1"/>');
        a0 = a1;
      });
      if (kind === 'doughnutChart') svg.push('<circle cx="' + f2(cx) + '" cy="' + f2(cy) + '" r="' + f2(r * 0.5) + '" fill="#fff"/>');
    } else {
      var all = []; data.forEach(function (d) { d.val.forEach(function (v) { if (!isNaN(v)) all.push(v); }); });
      var mx = Math.max.apply(null, all.concat([0])), mn = Math.min.apply(null, all.concat([0]));
      var step = niceStep((mx - mn) || 1), hi = Math.ceil(mx / step) * step, lo = Math.floor(mn / step) * step; if (hi === lo) hi = lo + step;
      var pw = W - left - right, ph = H - top - bot, n = Math.max(cats.length, 1);
      function Y(v) { return top + ph - (v - lo) / (hi - lo) * ph; }
      for (var v = lo; v <= hi + 1e-9; v += step) { svg.push('<line x1="' + left + '" x2="' + (W - right) + '" y1="' + f2(Y(v)) + '" y2="' + f2(Y(v)) + '" stroke="#d9d9d9"/><text x="' + (left - 6) + '" y="' + f2(Y(v) + 4) + '" text-anchor="end">' + (Math.abs(v) < 1e-9 ? 0 : +v.toFixed(2)) + '</text>'); }
      svg.push('<line x1="' + left + '" x2="' + (W - right) + '" y1="' + f2(Y(0)) + '" y2="' + f2(Y(0)) + '" stroke="#bfbfbf"/>');
      var horiz = at(ch, 'barDir') === 'bar' || (kid(ch, 'barDir') && at(kid(ch, 'barDir'), 'val') === 'bar');
      cats.forEach(function (c, i) { svg.push('<text x="' + f2(left + (i + 0.5) * pw / n) + '" y="' + f2(H - bot + 16) + '" text-anchor="middle">' + esc(c) + '</text>'); });
      if (kind === 'barChart') {
        var ns = data.length, gw = pw / n, bw = gw * 0.8 / ns, stacked = kid(ch, 'grouping') && /stacked|percent/i.test(at(kid(ch, 'grouping'), 'val', ''));
        data.forEach(function (d, si) { d.val.forEach(function (v, i) { if (isNaN(v)) return; var x = left + i * gw + gw * 0.1 + (stacked ? 0 : si * bw), w = stacked ? gw * 0.8 : bw, y0 = Y(0), y1 = Y(v); svg.push('<rect x="' + f2(x) + '" y="' + f2(Math.min(y0, y1)) + '" width="' + f2(w) + '" height="' + f2(Math.abs(y0 - y1)) + '" fill="' + d.col + '"/>'); }); });
      } else if (kind === 'lineChart' || kind === 'areaChart' || kind === 'scatterChart') {
        data.forEach(function (d) {
          var pts = d.val.map(function (v, i) { return [left + (i + 0.5) * pw / n, Y(v)]; }).filter(function (p) { return !isNaN(p[1]); });
          if (!pts.length) return;
          var dstr = pts.map(function (p, i) { return (i ? 'L' : 'M') + f2(p[0]) + ' ' + f2(p[1]); }).join('');
          if (kind === 'areaChart') svg.push('<path d="' + dstr + 'L' + f2(pts[pts.length - 1][0]) + ' ' + f2(Y(0)) + 'L' + f2(pts[0][0]) + ' ' + f2(Y(0)) + 'Z" fill="' + d.col + '" fill-opacity=".6"/>');
          else { svg.push('<path d="' + dstr + '" fill="none" stroke="' + d.col + '" stroke-width="2.25"/>'); pts.forEach(function (p) { svg.push('<circle cx="' + f2(p[0]) + '" cy="' + f2(p[1]) + '" r="3.5" fill="' + d.col + '"/>'); }); }
        });
      }
    }
    if (showLegend) {
      var lx = W / 2 - data.reduce(function (a, d, i) { return a + (d.name.length * 6 + 28); }, 0) / 2, items = (kind === 'pieChart' || kind === 'doughnutChart') ? cats.map(function (c, i) { return { name: c, col: '#' + (ctx.theme.colors[PAL[i % 6]] || '4472C4') }; }) : data;
      if (items === data) items = data; var xx = lx;
      items.forEach(function (d) { svg.push('<rect x="' + f2(xx) + '" y="' + (H - 20) + '" width="9" height="9" fill="' + d.col + '"/><text x="' + f2(xx + 14) + '" y="' + (H - 11) + '">' + esc(d.name) + '</text>'); xx += d.name.length * 6 + 28; });
    }
    svg.push('</svg>');
    host.innerHTML = svg.join('');
  }
  function niceStep(range) { var raw = range / 5, p = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / p; return (f < 1.5 ? 1 : f < 3.5 ? 2 : f < 7.5 ? 5 : 10) * p; }
  g.OXT = { renderTable: renderTable, renderChart: renderChart };
})(window);
