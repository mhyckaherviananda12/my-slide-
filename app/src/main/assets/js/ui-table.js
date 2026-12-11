// Tab Table tambahan: gabung dan pisah sel, warna sel, garis tepi, perataan vertikal, samakan baris dan kolom.
(function (g) {
  'use strict';
  var U = g.UI, App = g.App, S = App.S, C = g.OXC, RB = App.RB, kid = C.kid, kids = C.kids, at = C.at, atn = C.atn;
  var btn = RB.btn, grp = RB.grp, row = RB.row, col = RB.col;
  var TCPR_ORD = ['lnL', 'lnR', 'lnT', 'lnB', 'lnTlToBr', 'lnBlToTr', 'cell3D', 'noFill', 'solidFill', 'gradFill', 'blipFill', 'pattFill', 'grpFill', 'headers', 'extLst'];

  function frame() { var n = S.sel[0]; return n && n.localName === 'graphicFrame' && n.getElementsByTagNameNS(C.NSMAP.a, 'tbl')[0] ? n : null; }
  function tblOf(fr) { return fr && fr.getElementsByTagNameNS(C.NSMAP.a, 'tbl')[0]; }
  function grid(tbl) { return kids(tbl, 'tr').map(function (tr) { return kids(tr, 'tc'); }); }
  function curCell() { // {r, c} sel aktif pada tabel terpilih, atau null
    var tbl = tblOf(frame()); if (!tbl) return null; var td = (S.editing && S.editing.cell) || S.lastTd, tc = td && td.__node; if (!tc || tc.parentNode.parentNode !== tbl) return null;
    var trs = kids(tbl, 'tr'), r = trs.indexOf(tc.parentNode), c = kids(tc.parentNode, 'tc').indexOf(tc); return r >= 0 && c >= 0 ? { r: r, c: c, tc: tc } : null;
  }
  function tcPr(tc) { var p = kid(tc, 'tcPr'); if (!p) { p = C.fromXml(tc.ownerDocument, '<a:tcPr/>'); tc.appendChild(p); } return p; }
  function putTc(tc, el, removeNames) { var p = tcPr(tc); kids(p).forEach(function (k) { if ((removeNames || [el.localName]).indexOf(k.localName) >= 0) p.removeChild(k); }); var idx = TCPR_ORD.indexOf(el.localName), ref = null; kids(p).forEach(function (k) { if (!ref && TCPR_ORD.indexOf(k.localName) > idx) ref = k; }); p.insertBefore(el, ref); }
  function done(fr) { App.renderStage(); App.refreshThumb(); App.select([fr]); }
  function target() { var fr = frame(), tbl = tblOf(fr); if (!tbl) { U.toast('Select a table first'); return null; } var cc = curCell(); return { fr: fr, tbl: tbl, cells: cc ? [cc] : allCells(tbl), cur: cc }; }
  function allCells(tbl) { var out = []; grid(tbl).forEach(function (rw, r) { rw.forEach(function (tc, c) { out.push({ r: r, c: c, tc: tc }); }); }); return out; }

  // ---------- gabung dan pisah ----------
  function textEmpty(tc) { return !Array.prototype.some.call(tc.getElementsByTagNameNS(C.NSMAP.a, 't'), function (t) { return t.textContent.trim(); }); }
  function unmergeAt(gr, r, c) {
    var tc = gr[r][c], gs = atn(tc, 'gridSpan', 1), rs = atn(tc, 'rowSpan', 1);
    tc.removeAttribute('gridSpan'); tc.removeAttribute('rowSpan');
    for (var i = r; i < r + rs && i < gr.length; i++) for (var j = c; j < c + gs && j < gr[i].length; j++) { gr[i][j].removeAttribute('hMerge'); gr[i][j].removeAttribute('vMerge'); }
  }
  function originOf(gr, r, c) { // cari sel asal dari sel yang tertutup gabungan
    for (var i = r; i >= 0; i--) for (var j = c; j >= 0; j--) { var t = gr[i][j]; if (!t.getAttribute('hMerge') && !t.getAttribute('vMerge') && i + atn(t, 'rowSpan', 1) > r && j + atn(t, 'gridSpan', 1) > c) return { r: i, c: j }; }
    return { r: r, c: c };
  }
  function mergeRange(tbl, r0, c0, r1, c1) {
    var gr = grid(tbl), a = Math.min(r0, r1), b = Math.max(r0, r1), l = Math.min(c0, c1), rr = Math.max(c0, c1);
    for (var i = a; i <= b; i++) for (var j = l; j <= rr; j++) { var o = originOf(gr, i, j); unmergeAt(gr, o.r, o.c); }
    var top = gr[a][l], body = kid(top, 'txBody');
    for (i = a; i <= b; i++) for (j = l; j <= rr; j++) {
      if (i === a && j === l) continue; var tc = gr[i][j];
      if (i === a) tc.setAttribute('hMerge', '1'); else if (j === l) tc.setAttribute('vMerge', '1'); else { tc.setAttribute('hMerge', '1'); tc.setAttribute('vMerge', '1'); }
      if (!textEmpty(tc)) { var tb = kid(tc, 'txBody'); kids(tb, 'p').forEach(function (p) { body.appendChild(p); }); tb.appendChild(C.fromXml(tc.ownerDocument, '<a:p><a:endParaRPr lang="en-US"/></a:p>')); }
    }
    if (rr > l) top.setAttribute('gridSpan', rr - l + 1); if (b > a) top.setAttribute('rowSpan', b - a + 1);
    // buang paragraf kosong pertama bila teks lain sudah masuk
    var ps = kids(body, 'p'); if (ps.length > 1 && !ps[0].getElementsByTagNameNS(C.NSMAP.a, 't').length) body.removeChild(ps[0]);
  }
  var mergeWait = null;
  function startMerge() {
    var t = target(); if (!t) return; if (!t.cur) { U.toast('Tap the first cell of the range, then tap Merge Cells'); return; }
    mergeWait = { fr: t.fr, tbl: t.tbl, r: t.cur.r, c: t.cur.c };
    U.toast('Now tap the last cell of the range to merge');
  }
  document.addEventListener('pointerdown', function (e) {
    if (!mergeWait) return; var td = e.target.closest && e.target.closest('.stage td'), w = mergeWait; mergeWait = null;
    if (!td || !td.__node || td.__node.parentNode.parentNode !== w.tbl) { U.toast('Merge cancelled'); return; }
    e.preventDefault(); e.stopPropagation();
    var tc = td.__node, r = kids(w.tbl, 'tr').indexOf(tc.parentNode), c = kids(tc.parentNode, 'tc').indexOf(tc);
    if (r === w.r && c === w.c) { U.toast('Pick a different cell to merge with'); return; }
    App.mutate(function () { mergeRange(w.tbl, w.r, w.c, r, c); S.pkg.touch(w.tbl); }); done(w.fr); U.toast('Cells merged');
  }, true);
  function split() {
    var t = target(); if (!t) return; var cc = t.cur; if (!cc) { U.toast('Tap a merged cell first'); return; }
    var gr = grid(t.tbl), o = originOf(gr, cc.r, cc.c), tc = gr[o.r][o.c];
    if (atn(tc, 'gridSpan', 1) === 1 && atn(tc, 'rowSpan', 1) === 1) { U.toast('This cell is not merged'); return; }
    App.mutate(function () { unmergeAt(gr, o.r, o.c); S.pkg.touch(t.tbl); }); done(t.fr); U.toast('Cells split');
  }

  // ---------- warna sel dan garis tepi ----------
  function shading(anchor) {
    var t = target(); if (!t) return;
    U.colorMenu(anchor, { none: 'No Fill' }, function (h) {
      App.mutate(function () { t.cells.forEach(function (x) { putTc(x.tc, C.fromXml(x.tc.ownerDocument, h ? '<a:solidFill><a:srgbClr val="' + h + '"/></a:solidFill>' : '<a:noFill/>'), ['noFill', 'solidFill', 'gradFill', 'blipFill', 'pattFill', 'grpFill']); }); S.pkg.touch(t.tbl); });
      done(t.fr);
    });
  }
  var bColor = '000000', bWeight = 1;
  function lnXml(side, on) { return on ? '<a:ln' + side + ' w="' + Math.round(bWeight * 12700) + '" cap="flat" cmpd="sng" algn="ctr"><a:solidFill><a:srgbClr val="' + bColor + '"/></a:solidFill><a:prstDash val="solid"/><a:round/><a:headEnd type="none" w="med" len="med"/><a:tailEnd type="none" w="med" len="med"/></a:ln' + side + '>' : '<a:ln' + side + ' w="12700" cmpd="sng"><a:noFill/></a:ln' + side + '>'; }
  function borders(kind) {
    var t = target(); if (!t) return; var gr = grid(t.tbl), R = gr.length - 1, Cn = (gr[0] || []).length - 1;
    var range = t.cur ? { r0: t.cur.r, r1: t.cur.r, c0: t.cur.c, c1: t.cur.c } : { r0: 0, r1: R, c0: 0, c1: Cn };
    App.mutate(function () {
      t.cells.forEach(function (x) {
        var r = x.r, c = x.c, d = x.tc.ownerDocument, e = { L: c === range.c0, R: c === range.c1, T: r === range.r0, B: r === range.r1 };
        var want = {};
        if (kind === 'all') want = { L: 1, R: 1, T: 1, B: 1 };
        else if (kind === 'none') want = { L: 0, R: 0, T: 0, B: 0 };
        else if (kind === 'outside') want = { L: e.L ? 1 : null, R: e.R ? 1 : null, T: e.T ? 1 : null, B: e.B ? 1 : null };
        else if (kind === 'inside') want = { L: e.L ? null : 1, R: e.R ? null : 1, T: e.T ? null : 1, B: e.B ? null : 1 };
        else { var k = { top: 'T', bottom: 'B', left: 'L', right: 'R' }[kind]; want[k] = e[k] ? 1 : null; }
        ['L', 'R', 'T', 'B'].forEach(function (sd) { if (want[sd] == null) return; putTc(x.tc, C.fromXml(d, lnXml(sd, !!want[sd]))); });
      });
      S.pkg.touch(t.tbl);
    });
    done(t.fr);
  }
  function bordersMenu(anchor) {
    U.openPop(anchor, function (p, close) {
      function mi(label, fn) { var b = U.el('button', 'mi', '<span>' + label + '</span>'); b.onclick = function () { close(); fn(); }; p.appendChild(b); }
      p.appendChild(U.el('h4', null, curCell() ? 'Borders for this cell' : 'Borders for the whole table'));
      [['All Borders', 'all'], ['Outside Borders', 'outside'], ['Inside Borders', 'inside'], ['Top Border', 'top'], ['Bottom Border', 'bottom'], ['Left Border', 'left'], ['Right Border', 'right'], ['No Border', 'none']].forEach(function (x) { mi(x[0], function () { borders(x[1]); }); });
      p.appendChild(U.el('h4', null, 'Pen'));
      mi('Pen Color…', function () { setTimeout(function () { U.colorMenu(anchor, {}, function (h) { if (h) bColor = h; U.toast('Pen color set'); }); }, 0); });
      var wr = U.el('div'); wr.style.cssText = 'display:flex;gap:4px;padding:2px 8px;flex-wrap:wrap';
      [0.5, 1, 1.5, 2.25, 3, 4.5].forEach(function (w) { var b = U.el('button', 'chip' + (w === bWeight ? ' on' : ''), w + ' pt'); b.onclick = function () { bWeight = w; Array.prototype.forEach.call(wr.children, function (x) { x.classList.toggle('on', x === b); }); }; wr.appendChild(b); });
      p.appendChild(wr);
    });
  }
  function vAlign(v) { var t = target(); if (!t) return; App.mutate(function () { t.cells.forEach(function (x) { var p = tcPr(x.tc); if (v === 't') p.removeAttribute('anchor'); else p.setAttribute('anchor', v); }); S.pkg.touch(t.tbl); }); done(t.fr); }
  function distribute(which) {
    var t = target(); if (!t) return;
    App.mutate(function () {
      if (which === 'rows') { var trs = kids(t.tbl, 'tr'), tot = trs.reduce(function (a, r) { return a + atn(r, 'h', 0); }, 0); trs.forEach(function (r) { r.setAttribute('h', Math.round(tot / trs.length)); }); }
      else { var gc = kids(kid(t.tbl, 'tblGrid'), 'gridCol'), tw = gc.reduce(function (a, c) { return a + atn(c, 'w', 0); }, 0); gc.forEach(function (c) { c.setAttribute('w', Math.round(tw / gc.length)); }); }
      S.pkg.touch(t.tbl);
    });
    done(t.fr);
  }
  App.tableFx = { mergeRange: function (r0, c0, r1, c1) { var t = target(); if (!t) return; App.mutate(function () { mergeRange(t.tbl, r0, c0, r1, c1); S.pkg.touch(t.tbl); }); done(t.fr); }, split: split, borders: borders, vAlign: vAlign, distribute: distribute, shadeAll: function (h) { var t = target(); if (!t) return; App.mutate(function () { t.cells.forEach(function (x) { putTc(x.tc, C.fromXml(x.tc.ownerDocument, '<a:solidFill><a:srgbClr val="' + h + '"/></a:solidFill>'), ['noFill', 'solidFill', 'gradFill', 'blipFill', 'pattFill', 'grpFill']); }); S.pkg.touch(t.tbl); }); done(t.fr); } };

  var oTable = RB.tabs.table;
  RB.tabs.table = function () {
    var gs = oTable(), del = gs.pop();
    gs.push(grp('Merge', [btn('Merge Cells', null, startMerge, { big: true, glyph: '⊟' }), btn('Split Cells', null, split, { big: true, glyph: '⊞' })]));
    gs.push(grp('Borders and Shading', [btn('Shading', 'fill', shading, { big: true, car: true }), btn('Borders', null, bordersMenu, { big: true, car: true, glyph: '▦' })]));
    gs.push(grp('Alignment', [col([btn('', null, function () { vAlign('t'); }, { sm: true, glyph: '⤒', title: 'Align Top' }), btn('', null, function () { vAlign('ctr'); }, { sm: true, glyph: '↕', title: 'Center Vertically' }), btn('', null, function () { vAlign('b'); }, { sm: true, glyph: '⤓', title: 'Align Bottom' })])]));
    gs.push(grp('Cell Size', [btn('Distribute Rows', null, function () { distribute('rows'); }, { big: true, glyph: '☰' }), btn('Distribute Columns', null, function () { distribute('cols'); }, { big: true, glyph: '⫼' })]));
    gs.push(del);
    return gs;
  };
})(window);
