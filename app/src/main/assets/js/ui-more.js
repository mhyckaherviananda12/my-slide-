// Extra PowerPoint features: Format Painter, Shape Effects, Group, Distribute, Size and Position,
// Replace, Header and Footer, text tools (font effects, case, spacing, vertical alignment).
(function (g) {
  'use strict';
  var U = g.UI, $ = U.$, App = g.App, S = App.S, E = g.OXE, X = g.OX, C = g.OXC, RB = App.RB, kid = C.kid, kids = C.kids, at = C.at, atn = C.atn, esc = U.esc;
  var btn = RB.btn, grp = RB.grp, row = RB.row, col = RB.col;
  var EMU = 914400;

  function isShape(n) { return n && /^(sp|pic|cxnSp|grpSp|graphicFrame)$/.test(n.localName); }
  function selNodes() { return S.sel.filter(isShape); }
  function reselect(list) { App.redrawAll(); App.select(list.filter(function (n) { return n && n.parentNode; })); }
  function xfr(n) { var x = E.xfOf(n); if (!x) return null; var o = kid(x, 'off'), e = kid(x, 'ext'); return { x: atn(o, 'x', 0), y: atn(o, 'y', 0), cx: atn(e, 'cx', 0), cy: atn(e, 'cy', 0), rot: atn(x, 'rot', 0) / 60000 }; }
  function hasObj() { return selNodes().length > 0 && !S.editing; }
  function findGrp(arr, label) { for (var i = 0; i < arr.length; i++) { var l = arr[i].querySelector && arr[i].querySelector('.gl'); if (l && l.textContent === label) return arr[i]; } return null; }
  function addTo(gr, items) { if (!gr) return; var it = gr.querySelector('.items'); items.forEach(function (x) { it.appendChild(x); }); }
  function importNode(doc, node) { return C.fromXml(doc, C.ser(node)); }

  // ---------- Format Painter ----------
  var painter = null;
  var RATTR = ['b', 'i', 'u', 'strike', 'sz', 'cap', 'baseline', 'spc'];
  function firstRun(n) { var ps = E.paragraphsOf(n), i, r; for (i = 0; i < ps.length; i++) { r = kids(ps[i]).filter(function (x) { return x.localName === 'r' || x.localName === 'fld'; })[0]; if (r) return kid(r, 'rPr'); } return null; }
  function capture() {
    var n = selNodes()[0]; if (!n) { U.toast('Select an object first'); return false; }
    var rp = (n.localName === 'sp' || n.localName === 'cxnSp') ? firstRun(n) : null, pr = kid(n, 'spPr'), ps = E.paragraphsOf(n)[0], pp = ps && kid(ps, 'pPr');
    painter = { src: n, rp: rp ? C.ser(rp) : null, algn: pp && pp.getAttribute('algn'), sp: {} };
    if (pr) ['noFill', 'solidFill', 'gradFill', 'pattFill', 'ln', 'effectLst'].forEach(function (k) { var e = kid(pr, k); if (e) painter.sp[k] = C.ser(e); });
    return true;
  }
  function applyPainter(nodes) {
    var P = painter; painter = null; RB.refresh();
    App.mutate(function () {
      nodes.forEach(function (n) {
        var d = n.ownerDocument;
        if (n.localName === 'sp' || n.localName === 'cxnSp') {
          var pr = kid(n, 'spPr');
          if (pr) {
            var fills = ['noFill', 'solidFill', 'gradFill', 'pattFill'].filter(function (k) { return P.sp[k]; });
            if (fills.length) E.putOrdered(pr, C.fromXml(d, P.sp[fills[0]]), E.ORD_SP, E.FILLN);
            if (P.sp.ln) E.putOrdered(pr, C.fromXml(d, P.sp.ln), E.ORD_SP);
            if (P.sp.effectLst) E.putOrdered(pr, C.fromXml(d, P.sp.effectLst), E.ORD_SP);
          }
        }
        if (n.localName === 'sp' && kid(n, 'txBody')) {
          var src = P.rp ? C.fromXml(d, P.rp) : null;
          E.paragraphsOf(n).forEach(function (p) {
            if (P.algn) E.fmtPara(p, { algn: P.algn });
            kids(p).forEach(function (r) {
              if (!/^(r|fld|endParaRPr)$/.test(r.localName) || !src) return;
              var rp = r.localName === 'endParaRPr' ? r : kid(r, 'rPr');
              if (!rp) { rp = C.fromXml(d, '<a:rPr lang="en-US"/>'); r.insertBefore(rp, r.firstChild); }
              RATTR.forEach(function (a) { if (src.hasAttribute(a)) rp.setAttribute(a, src.getAttribute(a)); else rp.removeAttribute(a); });
              ['solidFill', 'gradFill', 'latin', 'highlight'].forEach(function (k) { var e = kid(src, k); if (e) E.putOrdered(rp, e.cloneNode(true), E.ORD_R); });
            });
          });
        }
        S.pkg.touch(d);
      });
    });
    reselect(nodes); U.toast('Format applied');
  }
  App.fmtPainter = function () { if (painter) { painter = null; RB.refresh(); return; } if (capture()) { RB.refresh(); U.toast('Format Painter on. Click the object to format.'); } };
  App.on('sel', function () { if (!painter || !S.sel.length) return; var t = selNodes().filter(function (n) { return n !== painter.src; }); if (t.length && !S.editing) applyPainter(t); });

  // ---------- Shape Effects ----------
  function effState(ef) { var m = {}; if (ef) kids(ef).forEach(function (c) { m[c.localName] = C.ser(c); }); return m; }
  var EFF_ORDER = ['blur', 'fillOverlay', 'glow', 'innerShdw', 'outerShdw', 'prstShdw', 'reflection', 'softEdge'];
  function setEffect(key, xml) {
    var nodes = selNodes().filter(function (n) { return kid(n, 'spPr'); }); if (!nodes.length) { U.toast('Select a shape first'); return; }
    App.mutate(function () {
      nodes.forEach(function (n) {
        var pr = kid(n, 'spPr'), d = n.ownerDocument, st = effState(kid(pr, 'effectLst'));
        if (xml) st[key] = xml; else delete st[key];
        var out = '<a:effectLst>' + EFF_ORDER.map(function (k) { return st[k] || ''; }).join('') + '</a:effectLst>';
        if (/^<a:effectLst><\/a:effectLst>$/.test(out) && !kid(pr, 'effectLst')) return;
        E.putOrdered(pr, C.fromXml(d, out), E.ORD_SP); S.pkg.touch(d);
      });
    }); reselect(S.sel.slice());
  }
  var SHADOWS = [
    ['Offset Bottom Right', 2700000, 'tl'], ['Offset Bottom', 5400000, 't'], ['Offset Bottom Left', 8100000, 'tr'], ['Offset Right', 0, 'l'],
    ['Offset Left', 10800000, 'r'], ['Offset Top Right', 18900000, 'bl'], ['Offset Top', 16200000, 'b'], ['Offset Top Left', 13500000, 'br']
  ];
  function shadowXml(dir, algn) { return '<a:outerShdw blurRad="50800" dist="38100" dir="' + dir + '" algn="' + algn + '" rotWithShape="0"><a:prstClr val="black"><a:alpha val="40000"/></a:prstClr></a:outerShdw>'; }
  function glowXml(rad, acc) { return '<a:glow rad="' + rad + '"><a:schemeClr val="accent' + acc + '"><a:alpha val="40000"/></a:schemeClr></a:glow>'; }
  var ACC = ['4472C4', 'ED7D31', 'A5A5A5', 'FFC000', '5B9BD5', '70AD47'];
  function setSp(name, xml) {
    var nodes = selNodes().filter(function (n) { return kid(n, 'spPr'); }); if (!nodes.length) { U.toast('Select a shape first'); return; }
    App.mutate(function () { nodes.forEach(function (n) { g.OXEX.setSpEl(S.pkg, n, name, xml); }); }); reselect(S.sel.slice());
  }
  var SCENE_OFF = '<a:scene3d><a:camera prst="orthographicFront"/><a:lightRig rig="threePt" dir="t"/></a:scene3d>';
  function rotXml(lat, lon) { var f = function (v) { return Math.round(((v % 360) + 360) % 360 * 60000); }; return '<a:scene3d><a:camera prst="orthographicFront"><a:rot lat="' + f(lat) + '" lon="' + f(lon) + '" rev="0"/></a:camera><a:lightRig rig="threePt" dir="t"/></a:scene3d>'; }
  function bevelXml(prst, w, h) { return '<a:sp3d><a:bevelT w="' + w + '" h="' + h + '" prst="' + prst + '"/></a:sp3d>'; }
  function ensureScene() { selNodes().forEach(function (n) { var pr = kid(n, 'spPr'); if (pr && !kid(pr, 'scene3d')) g.OXEX.setSpEl(S.pkg, n, 'scene3d', SCENE_OFF); }); }
  function effectsMenu(anchor) {
    U.openPop(anchor, function (p, close) {
      var pick = function (fn) { return function () { close(); fn(); }; };
      function item(label, fn, wide) { var b = U.el('button', 'mi', '<span>' + esc(label) + '</span>'); b.onclick = pick(fn); return b; }
      function page(title, build) { p.innerHTML = ''; var back = U.el('button', 'mi', '<span>‹ Shape Effects</span>'); back.onclick = top; p.appendChild(back); p.appendChild(U.el('h4', null, esc(title))); build(); }
      function top() {
        p.innerHTML = ''; p.appendChild(U.el('h4', null, 'Shape Effects'));
        [['Shadow', pageShadow], ['Reflection', pageRefl], ['Glow', pageGlow], ['Soft Edges', pageSoft], ['Bevel', pageBevel], ['3-D Rotation', pageRot]].forEach(function (x) { var b = U.el('button', 'mi', '<span>' + x[0] + '</span><span style="margin-left:auto">›</span>'); b.onclick = function () { x[1](); }; p.appendChild(b); });
      }
      function pageShadow() { page('Shadow', function () { p.appendChild(item('No Shadow', function () { setEffect('outerShdw', null); })); SHADOWS.forEach(function (s) { p.appendChild(item(s[0], function () { setEffect('outerShdw', shadowXml(s[1], s[2])); })); }); }); }
      function pageRefl() { page('Reflection', function () { p.appendChild(item('No Reflection', function () { setEffect('reflection', null); })); [['Tight Reflection', 28000, 0], ['Half Reflection', 55000, 0], ['Full Reflection', 90000, 0]].forEach(function (r) { p.appendChild(item(r[0], function () { setEffect('reflection', '<a:reflection blurRad="6350" stA="52000" stPos="0" endA="300" endPos="' + r[1] + '" dist="0" dir="5400000" fadeDir="5400000" sy="-100000" algn="bl" rotWithShape="0"/>'); })); }); }); }
      function pageGlow() {
        page('Glow', function () {
          p.appendChild(item('No Glow', function () { setEffect('glow', null); }));
          [[63500, '5 pt'], [127000, '10 pt'], [228600, '18 pt']].forEach(function (z) {
            var r = U.el('div'); r.style.cssText = 'display:flex;align-items:center;gap:4px;padding:3px 8px'; var lb = U.el('span', null, esc(z[1])); lb.style.cssText = 'width:42px;font-size:12px;color:#bbb'; r.appendChild(lb);
            ACC.forEach(function (c, i) { var b = U.el('button', 'swatch'); b.style.cssText = 'width:26px;height:26px;border-radius:4px;border:1px solid #555;background:#' + c; b.title = z[1] + ' glow, accent ' + (i + 1); b.onclick = pick(function () { setEffect('glow', glowXml(z[0], i + 1)); }); r.appendChild(b); });
            p.appendChild(r);
          });
        });
      }
      function pageSoft() { page('Soft Edges', function () { p.appendChild(item('No Soft Edges', function () { setEffect('softEdge', null); })); [1, 2.5, 5, 10, 25, 50].forEach(function (pt) { p.appendChild(item(pt + ' Point', function () { setEffect('softEdge', '<a:softEdge rad="' + Math.round(pt * 12700) + '"/>'); })); }); }); }
      function pageBevel() { page('Bevel', function () { p.appendChild(item('No Bevel', function () { setSp('sp3d', null); })); [['Circle', 'circle'], ['Relaxed Inset', 'relaxedInset'], ['Cross', 'cross'], ['Cool Slant', 'coolSlant'], ['Angle', 'angle'], ['Soft Round', 'softRound'], ['Convex', 'convex'], ['Slope', 'slope'], ['Divot', 'divot'], ['Riblet', 'riblet'], ['Hard Edge', 'hardEdge'], ['Art Deco', 'artDeco']].forEach(function (b2) { p.appendChild(item(b2[0], function () { ensureScene(); setSp('sp3d', bevelXml(b2[1], 76200, 76200)); })); }); }); }
      function pageRot() { page('3-D Rotation', function () { p.appendChild(item('No Rotation', function () { setSp('scene3d', null); })); [['Rotate Left', 0, -25], ['Rotate Right', 0, 25], ['Tilt Up', 25, 0], ['Tilt Down', -25, 0], ['Isometric Left', 20, -30], ['Isometric Right', 20, 30]].forEach(function (r) { p.appendChild(item(r[0], function () { setSp('scene3d', rotXml(r[1], r[2])); })); }); }); }
      top();
    });
  }

  // ---------- Group, Ungroup, Distribute ----------
  App.group = function () {
    var nodes = selNodes(); if (nodes.length < 2) { U.toast('Select two or more objects to group'); return; }
    var parent = nodes[0].parentNode; if (nodes.some(function (n) { return n.parentNode !== parent; })) { U.toast('Objects must be on the same level'); return; }
    var d = nodes[0].ownerDocument, x0 = 1e15, y0 = 1e15, x1 = -1e15, y1 = -1e15;
    nodes.forEach(function (n) { var f = xfr(n); if (!f) return; x0 = Math.min(x0, f.x); y0 = Math.min(y0, f.y); x1 = Math.max(x1, f.x + f.cx); y1 = Math.max(y1, f.y + f.cy); });
    var all = Array.prototype.slice.call(parent.children).filter(function (c) { return nodes.indexOf(c) >= 0; }), last = all[all.length - 1], ref = last.nextSibling;
    var grpEl;
    App.mutate(function () {
      var id = E.nextShapeId(d), w = x1 - x0, h = y1 - y0;
      grpEl = C.fromXml(d, '<p:grpSp><p:nvGrpSpPr><p:cNvPr id="' + id + '" name="Group ' + id + '"/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="' + x0 + '" y="' + y0 + '"/><a:ext cx="' + w + '" cy="' + h + '"/><a:chOff x="' + x0 + '" y="' + y0 + '"/><a:chExt cx="' + w + '" cy="' + h + '"/></a:xfrm></p:grpSpPr></p:grpSp>');
      all.forEach(function (n) { parent.removeChild(n); });
      parent.insertBefore(grpEl, ref); all.forEach(function (n) { grpEl.appendChild(n); }); S.pkg.touch(d);
    });
    App.redrawAll(); App.select([grpEl]);
  };
  App.ungroup = function () {
    var gs = selNodes().filter(function (n) { return n.localName === 'grpSp'; }); if (!gs.length) { U.toast('Select a group first'); return; }
    var out = [];
    App.mutate(function () {
      gs.forEach(function (gp) {
        var xf = kid(kid(gp, 'grpSpPr'), 'xfrm'); if (!xf) return;
        var o = kid(xf, 'off'), e = kid(xf, 'ext'), co = kid(xf, 'chOff'), ce = kid(xf, 'chExt');
        var ox = atn(o, 'x', 0), oy = atn(o, 'y', 0), cx = atn(e, 'cx', 0), cy = atn(e, 'cy', 0), cox = co ? atn(co, 'x', ox) : ox, coy = co ? atn(co, 'y', oy) : oy, cex = ce ? atn(ce, 'cx', cx) : cx, cey = ce ? atn(ce, 'cy', cy) : cy;
        var sx = cex ? cx / cex : 1, sy = cey ? cy / cey : 1, parent = gp.parentNode, kidsList = Array.prototype.slice.call(gp.children).filter(isShape);
        kidsList.forEach(function (n) {
          var f = xfr(n);
          if (f) E.setXfrm(S.pkg, n, { x: ox + (f.x - cox) * sx, y: oy + (f.y - coy) * sy, cx: f.cx * sx, cy: f.cy * sy }, null);
          gp.removeChild(n); parent.insertBefore(n, gp); out.push(n);
        });
        parent.removeChild(gp); S.pkg.touch(gp.ownerDocument);
      });
    });
    App.redrawAll(); App.select(out);
  };
  function distribute(axis) {
    var nodes = selNodes(); if (nodes.length < 3) { U.toast('Select three or more objects'); return; }
    var k = axis === 'h' ? 'x' : 'y', sz = axis === 'h' ? 'cx' : 'cy';
    var items = nodes.map(function (n) { return { n: n, f: xfr(n) }; }).filter(function (i) { return i.f; }).sort(function (a, b) { return a.f[k] - b.f[k]; });
    var first = items[0].f[k], lastI = items[items.length - 1], span = lastI.f[k] + lastI.f[sz] - first, total = 0; items.forEach(function (i) { total += i.f[sz]; });
    var gap = (span - total) / (items.length - 1), pos = first;
    App.mutate(function () { items.forEach(function (i) { var v = { x: i.f.x, y: i.f.y, cx: i.f.cx, cy: i.f.cy }; v[k] = pos; E.setXfrm(S.pkg, i.n, v, null); pos += i.f[sz] + gap; }); });
    reselect(S.sel.slice());
  }

  // ---------- Size and Position ----------
  function sizeDialog() {
    var n = selNodes()[0]; if (!n) { U.toast('Select an object first'); return; } var f = xfr(n);
    U.modal(function (b, close) {
      b.appendChild(U.el('h3', null, 'Size and Position'));
      var inch = function (v) { return (v / EMU).toFixed(2); };
      b.appendChild(U.el('div', 'row', '<label>Width (in)<input type="number" step="0.1" id="spW" value="' + inch(f.cx) + '"></label><label>Height (in)<input type="number" step="0.1" id="spH" value="' + inch(f.cy) + '"></label>'));
      b.appendChild(U.el('div', 'row', '<label>Horizontal (in)<input type="number" step="0.1" id="spX" value="' + inch(f.x) + '"></label><label>Vertical (in)<input type="number" step="0.1" id="spY" value="' + inch(f.y) + '"></label>'));
      b.appendChild(U.el('div', 'row', '<label>Rotation (degrees)<input type="number" step="1" id="spR" value="' + Math.round(f.rot) + '"></label>'));
      var bt = U.el('div', 'btns'), c = U.el('button', 'btn', 'Cancel'), o = U.el('button', 'btn pri', 'OK');
      c.onclick = close;
      o.onclick = function () {
        var v = { x: +$('spX').value * EMU, y: +$('spY').value * EMU, cx: Math.max(0.05, +$('spW').value) * EMU, cy: Math.max(0.05, +$('spH').value) * EMU, rot: +$('spR').value || 0 }; close();
        App.mutate(function () { E.setXfrm(S.pkg, n, v, null); }); reselect([n]);
      };
      bt.appendChild(c); bt.appendChild(o); b.appendChild(bt);
    });
  }

  // ---------- Find and Replace ----------
  function allTexts() {
    var res = [];
    E.slidePaths(S.pkg).forEach(function (p) { var d = S.pkg.xml(p); Array.prototype.forEach.call(d.getElementsByTagNameNS(C.NSMAP.a, 't'), function (t) { res.push({ t: t, d: d }); }); });
    return res;
  }
  function replaceAll(find, rep, matchCase) {
    if (!find) return 0; var n = 0, re = new RegExp(find.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), matchCase ? 'g' : 'gi');
    var list = allTexts().filter(function (i) { re.lastIndex = 0; return re.test(i.t.textContent); }); if (!list.length) return 0;
    App.mutate(function () { list.forEach(function (i) { var s = i.t.textContent; i.t.textContent = s.replace(re, function () { n++; return rep; }); S.pkg.touch(i.d); }); });
    reselect(S.sel.slice()); return n;
  }
  function replaceAllText(find, rep, mc) {
    if (!find) return 0; var n = 0;
    App.mutate(function () { n = g.OXEX.replaceText(S.pkg, find, rep, mc); if (!n) return false; });
    if (n) reselect(S.sel.slice()); return n;
  }
  function replaceDialog() {
    U.modal(function (b, close) {
      b.appendChild(U.el('h3', null, 'Replace'));
      b.appendChild(U.el('div', 'row', '<label>Find what<input type="text" id="rpF"></label>'));
      b.appendChild(U.el('div', 'row', '<label>Replace with<input type="text" id="rpR"></label>'));
      b.appendChild(U.el('div', 'row', '<label style="flex-direction:row;gap:8px;align-items:center"><input type="checkbox" id="rpC"> Match case</label>'));
      var msg = U.el('div'); msg.style.cssText = 'font-size:13px;color:#aaa;min-height:18px;margin:4px 0'; b.appendChild(msg);
      var bt = U.el('div', 'btns'), c = U.el('button', 'btn', 'Close'), o = U.el('button', 'btn pri', 'Replace All');
      c.onclick = close;
      o.onclick = function () { var n = replaceAllText($('rpF').value, $('rpR').value, $('rpC').checked); msg.textContent = n ? n + ' replaced' : 'No matches found'; };
      bt.appendChild(c); bt.appendChild(o); b.appendChild(bt); setTimeout(function () { var f = $('rpF'); f && f.focus(); }, 50);
    });
  }

  // ---------- Header and Footer ----------
  function phNode(doc, type) { var t = E.tree(doc), r = null; kids(t, 'sp').forEach(function (s) { var p = X.phOf(s); if (p && at(p, 'type', '') === type) r = s; }); return r; }
  function layoutPh(slidePath, type) {
    var lr = S.pkg.relOfType(slidePath, 'slideLayout')[0]; if (!lr) return null; var ld = S.pkg.xml(lr.target), n = phNode(ld, type); if (n) return n;
    var mr = S.pkg.relOfType(lr.target, 'slideMaster')[0]; return mr ? phNode(S.pkg.xml(mr.target), type) : null;
  }
  function guid() { return '{' + 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) { var r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16).toUpperCase(); }) + '}'; }
  function hfBody(type, o) {
    if (type === 'sldNum') return '<a:p><a:fld id="' + guid() + '" type="slidenum"><a:rPr lang="en-US"/><a:t>‹#›</a:t></a:fld><a:endParaRPr lang="en-US"/></a:p>';
    if (type === 'dt') return o.dtAuto ? '<a:p><a:fld id="' + guid() + '" type="datetime1"><a:rPr lang="en-US"/><a:t>' + esc(new Date().toLocaleDateString('en-US')) + '</a:t></a:fld><a:endParaRPr lang="en-US"/></a:p>' : '<a:p><a:r><a:rPr lang="en-US"/><a:t>' + esc(o.dtText) + '</a:t></a:r></a:p>';
    return '<a:p><a:r><a:rPr lang="en-US"/><a:t>' + esc(o.ftText) + '</a:t></a:r></a:p>';
  }
  function applyHF(paths, o) {
    var W = App.slideSize();
    App.mutate(function () {
      paths.forEach(function (path, idx) {
        var d = S.pkg.xml(path), tr = E.tree(d), lr = S.pkg.relOfType(path, 'slideLayout')[0], isTitle = false;
        if (lr) { var ld = S.pkg.xml(lr.target), lt = ld.documentElement.getAttribute('type'); isTitle = lt === 'title'; }
        [['dt', o.dt], ['ftr', o.ftr], ['sldNum', o.num]].forEach(function (k) {
          var type = k[0], on = k[1] && !(o.skipTitle && isTitle), ex = phNode(d, type);
          if (!on) { if (ex) tr.removeChild(ex); return; }
          var body = hfBody(type, o);
          if (ex) { var tb = kid(ex, 'txBody'); kids(tb, 'p').forEach(function (p) { tb.removeChild(p); }); var tmp = C.fromXml(d, '<p:txBody xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"><a:bodyPr/><a:lstStyle/>' + body + '</p:txBody>'); kids(tmp, 'p').forEach(function (p) { tb.appendChild(p); }); return; }
          var lp = layoutPh(path, type), lph = lp && X.phOf(lp), id = E.nextShapeId(d);
          var ph = '<p:ph type="' + type + '"' + (lph && lph.getAttribute('sz') ? ' sz="' + lph.getAttribute('sz') + '"' : '') + (lph && lph.getAttribute('idx') ? ' idx="' + lph.getAttribute('idx') + '"' : '') + '/>';
          var sp = '';
          if (!lp) { var bw = Math.round(W.cx * 0.28), bh = 365125, y = W.cy - bh - 100000, x = type === 'dt' ? Math.round(W.cx * 0.04) : type === 'ftr' ? Math.round((W.cx - W.cx * 0.4) / 2) : Math.round(W.cx * 0.96 - bw); if (type === 'ftr') bw = Math.round(W.cx * 0.4); sp = '<a:xfrm><a:off x="' + x + '" y="' + y + '"/><a:ext cx="' + bw + '" cy="' + bh + '"/></a:xfrm>'; }
          var algn = type === 'dt' ? 'l' : type === 'ftr' ? 'ctr' : 'r';
          var xml = '<p:sp><p:nvSpPr><p:cNvPr id="' + id + '" name="' + (type === 'dt' ? 'Date Placeholder ' : type === 'ftr' ? 'Footer Placeholder ' : 'Slide Number Placeholder ') + (id - 1) + '"/><p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr><p:nvPr>' + ph + '</p:nvPr></p:nvSpPr><p:spPr>' + sp + '</p:spPr><p:txBody><a:bodyPr/><a:lstStyle/>' + body + '</p:txBody></p:sp>';
          var node = C.fromXml(d, xml);
          if (!lp) { var pp = C.fromXml(d, '<a:pPr algn="' + algn + '"/>'), p0 = kid(kid(node, 'txBody'), 'p'); p0.insertBefore(pp, p0.firstChild); var rpr = node.getElementsByTagNameNS(C.NSMAP.a, 'rPr'); Array.prototype.forEach.call(rpr, function (r) { r.setAttribute('sz', '1200'); r.appendChild(C.fromXml(d, '<a:solidFill><a:srgbClr val="898989"/></a:solidFill>')); }); }
          tr.appendChild(node);
        });
        S.pkg.touch(d);
      });
    });
    App.redrawAll();
  }
  function headerFooterDialog() {
    var cur = E.slidePaths(S.pkg)[S.cur], d = S.pkg.xml(cur), pd = phNode(d, 'dt'), pf = phNode(d, 'ftr'), pn = phNode(d, 'sldNum');
    var ftTxt = pf ? X.textOf(pf) : '', dtFld = pd && pd.getElementsByTagNameNS(C.NSMAP.a, 'fld').length > 0, dtTxt = pd && !dtFld ? X.textOf(pd) : '';
    U.modal(function (b, close) {
      b.appendChild(U.el('h3', null, 'Header and Footer'));
      var h = '<label style="flex-direction:row;gap:8px;align-items:center"><input type="checkbox" id="hfD"' + (pd ? ' checked' : '') + '> Date and time</label>' +
        '<label style="flex-direction:row;gap:8px;align-items:center;margin-left:22px"><input type="radio" name="hfM" id="hfA"' + (!pd || dtFld ? ' checked' : '') + '> Update automatically</label>' +
        '<label style="flex-direction:row;gap:8px;align-items:center;margin-left:22px"><input type="radio" name="hfM" id="hfF"' + (pd && !dtFld ? ' checked' : '') + '> Fixed <input type="text" id="hfT" value="' + esc(dtTxt) + '" style="flex:1"></label>' +
        '<label style="flex-direction:row;gap:8px;align-items:center"><input type="checkbox" id="hfN"' + (pn ? ' checked' : '') + '> Slide number</label>' +
        '<label style="flex-direction:row;gap:8px;align-items:center"><input type="checkbox" id="hfFo"' + (pf ? ' checked' : '') + '> Footer</label>' +
        '<label style="margin-left:22px"><input type="text" id="hfX" value="' + esc(ftTxt) + '"></label>' +
        '<label style="flex-direction:row;gap:8px;align-items:center"><input type="checkbox" id="hfS"> Don\'t show on title slide</label>';
      var w = U.el('div'); w.style.cssText = 'display:flex;flex-direction:column;gap:10px'; w.innerHTML = h; b.appendChild(w);
      var bt = U.el('div', 'btns'), c = U.el('button', 'btn', 'Cancel'), a = U.el('button', 'btn', 'Apply'), all = U.el('button', 'btn pri', 'Apply to All');
      var read = function () { return { dt: $('hfD').checked, dtAuto: $('hfA').checked, dtText: $('hfT').value, ftr: $('hfFo').checked, ftText: $('hfX').value, num: $('hfN').checked, skipTitle: $('hfS').checked }; };
      c.onclick = close; a.onclick = function () { var o = read(); close(); applyHF([cur], o); }; all.onclick = function () { var o = read(); close(); applyHF(E.slidePaths(S.pkg), o); };
      bt.appendChild(c); bt.appendChild(a); bt.appendChild(all); b.appendChild(bt);
    });
  }

  // ---------- Text tools ----------
  function textShapes() { return selNodes().filter(function (n) { return n.localName === 'sp' && kid(n, 'txBody'); }); }
  function fontEffectsMenu(anchor) {
    U.menu(anchor, [{ h: 'Font Effects' }, { t: 'Superscript', fn: function () { App.format({ baseline: 30000 }); } }, { t: 'Subscript', fn: function () { App.format({ baseline: -25000 }); } }, { t: 'Normal Baseline', fn: function () { App.format({ baseline: 0 }); } }, '-', { t: 'Small Caps', fn: function () { App.format({ cap: 'small' }); } }, { t: 'All Caps', fn: function () { App.format({ cap: 'all' }); } }, { t: 'No Caps', fn: function () { App.format({ cap: '' }); } }]);
  }
  function spacingMenu(anchor) {
    U.menu(anchor, [{ h: 'Character Spacing' }, { t: 'Very Tight', fn: function () { App.format({ spc: -300 }); } }, { t: 'Tight', fn: function () { App.format({ spc: -150 }); } }, { t: 'Normal', fn: function () { App.format({ spc: 0 }); } }, { t: 'Loose', fn: function () { App.format({ spc: 300 }); } }, { t: 'Very Loose', fn: function () { App.format({ spc: 600 }); } }]);
  }
  function caseFn(how) {
    return function () {
      var nodes = textShapes(); if (S.editing) { var nd = S.editing.node; nodes = nd && nd.localName === 'sp' ? [nd] : []; }
      if (!nodes.length) { U.toast('Select a text object first'); return; }
      App.mutate(function () {
        nodes.forEach(function (n) {
          Array.prototype.forEach.call(n.getElementsByTagNameNS(C.NSMAP.a, 't'), function (t) {
            var s = t.textContent;
            if (how === 'upper') s = s.toUpperCase(); else if (how === 'lower') s = s.toLowerCase();
            else if (how === 'title') s = s.toLowerCase().replace(/(^|\s)(\S)/g, function (m, a, b) { return a + b.toUpperCase(); });
            else if (how === 'sentence') s = s.toLowerCase().replace(/(^\s*|[.!?]\s+)([a-z])/g, function (m, a, b) { return a + b.toUpperCase(); });
            else if (how === 'toggle') s = s.split('').map(function (c) { return c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase(); }).join('');
            t.textContent = s;
          }); S.pkg.touch(n.ownerDocument);
        });
      }); reselect(nodes);
    };
  }
  function caseMenu(anchor) { U.menu(anchor, [{ h: 'Change Case' }, { t: 'Sentence case.', fn: caseFn('sentence') }, { t: 'lowercase', fn: caseFn('lower') }, { t: 'UPPERCASE', fn: caseFn('upper') }, { t: 'Capitalize Each Word', fn: caseFn('title') }, { t: 'tOGGLE cASE', fn: caseFn('toggle') }]); }
  function anchorFn(v) { return function () { var nodes = textShapes(); if (!nodes.length) { U.toast('Select a text object first'); return; } App.mutate(function () { nodes.forEach(function (n) { var bp = kid(kid(n, 'txBody'), 'bodyPr'); if (bp) bp.setAttribute('anchor', v); S.pkg.touch(n.ownerDocument); }); }); reselect(nodes); }; }
  function vertFn(v) { return function () { var nodes = textShapes(); if (!nodes.length) { U.toast('Select a text object first'); return; } App.mutate(function () { nodes.forEach(function (n) { var bp = kid(kid(n, 'txBody'), 'bodyPr'); if (bp) { if (v === 'horz') bp.removeAttribute('vert'); else bp.setAttribute('vert', v); } S.pkg.touch(n.ownerDocument); }); }); reselect(nodes); }; }
  function alignTextMenu(anchor) { U.menu(anchor, [{ h: 'Align Text' }, { t: 'Top', fn: anchorFn('t') }, { t: 'Middle', fn: anchorFn('ctr') }, { t: 'Bottom', fn: anchorFn('b') }, '-', { h: 'Text Direction' }, { t: 'Horizontal', fn: vertFn('horz') }, { t: 'Rotate all text 90°', fn: vertFn('vert') }, { t: 'Rotate all text 270°', fn: vertFn('vert270') }]); }

  // ---------- Video and audio ----------
  function toBytes(blob) { return new Response(blob).arrayBuffer().then(function (b) { return new Uint8Array(b); }); }
  function canvasPng(cv) { return new Promise(function (res) { cv.toBlob(function (b) { res(b); }, 'image/png'); }); }
  function audioPoster() {
    var cv = document.createElement('canvas'); cv.width = cv.height = 192; var c = cv.getContext('2d');
    c.fillStyle = '#1f6f8b'; c.beginPath(); c.arc(96, 96, 90, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(56, 80); c.lineTo(80, 80); c.lineTo(108, 56); c.lineTo(108, 136); c.lineTo(80, 112); c.lineTo(56, 112); c.closePath(); c.fill();
    c.strokeStyle = '#fff'; c.lineWidth = 8; c.lineCap = 'round'; c.beginPath(); c.arc(112, 96, 22, -0.9, 0.9); c.stroke(); c.beginPath(); c.arc(112, 96, 40, -0.9, 0.9); c.stroke(); return canvasPng(cv);
  }
  function videoPoster(url) {
    return new Promise(function (res) {
      var v = document.createElement('video'), done = false; v.muted = true; v.preload = 'auto'; v.setAttribute('playsinline', '');
      var fin = function (blob, w, h) { if (done) return; done = true; res({ blob: blob, w: w, h: h }); };
      var fallback = function () { var cv = document.createElement('canvas'); cv.width = 640; cv.height = 360; var c = cv.getContext('2d'); c.fillStyle = '#222'; c.fillRect(0, 0, 640, 360); canvasPng(cv).then(function (b) { fin(b, 640, 360); }); };
      v.onloadeddata = function () { try { v.currentTime = Math.min(0.1, (v.duration || 1) / 2); } catch (e) { fallback(); } };
      v.onseeked = function () { try { var cv = document.createElement('canvas'), w = v.videoWidth || 640, h = v.videoHeight || 360, k = Math.min(1, 960 / w); cv.width = Math.round(w * k); cv.height = Math.round(h * k); cv.getContext('2d').drawImage(v, 0, 0, cv.width, cv.height); canvasPng(cv).then(function (b) { fin(b, w, h); }); } catch (e) { fallback(); } };
      v.onerror = fallback; setTimeout(fallback, 6000); v.src = url;
    });
  }
  App.insertMedia = function (kind) {
    if (!S.pkg) return;
    Native.openFile(kind + '/*').then(function (f) { App.insertMediaFile(kind, f); });
  };
  App.insertMediaFile = function (kind, f) {
      if (!f) return; if (f.bytes.length > 80 * 1024 * 1024) { U.toast('The file is too large (limit 80 MB)'); return; }
      var ext = (f.name.split('.').pop() || '').toLowerCase(); if (!g.OXEX.MIME[ext] || g.OXEX.MIME[ext].indexOf(kind) !== 0) ext = kind === 'video' ? 'mp4' : 'mp3';
      var W = S.r.ctx.size.cx, H = S.r.ctx.size.cy;
      var go = function (poster, cx, cy) { toBytes(poster).then(function (pb) { var nn = App.addNode(function () { return E.addNode && g.OXEX.addMedia(S.pkg, App.curPath(), kind, f.bytes, ext, pb, (W - cx) / 2, (H - cy) / 2, cx, cy); });
        if (nn) { var sid = X.nvOf(nn) && C.kid(X.nvOf(nn), 'cNvPr').getAttribute('id'), dd = E.getAnims(S.pkg, App.curPath()); if (sid && !dd.other) { dd.list.push({ spid: sid, k: 'media', sub: 0, node: 'click', dur: 1, delay: 0, mo: { loop: false, hide: false, vol: 80, rewind: false } }); App.mutate(function () { E.setAnims(S.pkg, App.curPath(), dd.list); }); App.emit('anim'); } }
        U.toast(kind === 'video' ? 'Video added. It plays in Slide Show.' : 'Audio added. It plays in Slide Show.'); }); };
      if (kind === 'audio') { audioPoster().then(function (b) { go(b, 822960, 822960); }); return; }
      var url = URL.createObjectURL(new Blob([f.bytes], { type: g.OXEX.MIME[ext] }));
      videoPoster(url).then(function (r) { URL.revokeObjectURL(url); var k = Math.min(W * 0.7 / r.w, H * 0.7 / r.h); go(r.blob, r.w * k, r.h * k); });
  };

  // ---------- Comments ----------
  function authorName() { try { return localStorage.getItem('ms_author') || 'Author'; } catch (e) { return 'Author'; } }
  function curComments() { return g.OXEX.getComments(S.pkg, App.curPath()); }
  function allComments() { var out = []; E.slidePaths(S.pkg).forEach(function (p, i) { g.OXEX.getComments(S.pkg, p).forEach(function (c) { c.si = i; c.path = p; out.push(c); }); }); return out; }
  function commentDialog(existing) {
    if (existing && existing.modern) { modernDialog(existing); return; }
    U.modal(function (b, close) {
      b.appendChild(U.el('h3', null, existing ? 'Comment' : 'New Comment'));
      if (existing) b.appendChild(U.el('div', null, '<span style="font-size:12px;color:#aaa">' + esc(existing.author) + (existing.dt ? ' · ' + esc(new Date(existing.dt).toLocaleString('en-US')) : '') + '</span>'));
      if (!existing) b.appendChild(U.el('div', 'row', '<label>Author<input type="text" id="cmA" value="' + esc(authorName()) + '"></label>'));
      var ta = U.el('textarea'); ta.id = 'cmT'; ta.rows = 5; ta.style.cssText = 'width:100%;margin-top:8px;background:#2b2b2b;color:#eee;border:1px solid #555;border-radius:6px;padding:8px;font:14px Carlito,sans-serif'; ta.value = existing ? existing.text : ''; if (existing && existing.modern) { ta.readOnly = true; ta.rows = 8; } b.appendChild(ta);
      var bt = U.el('div', 'btns'), c = U.el('button', 'btn', 'Cancel'), o = U.el('button', 'btn pri', existing ? 'Save' : 'Post');
      c.onclick = close;
      if (existing) { var del = U.el('button', 'btn', 'Delete'); del.onclick = function () { close(); App.mutate(function () { g.OXEX.deleteComment(S.pkg, App.curPath(), existing.node); }); refreshComments(); RB.refresh(); }; bt.appendChild(del); }
      o.onclick = function () {
        var t = ta.value.trim(), nm0 = existing ? '' : (($('cmA').value || 'Author').trim() || 'Author'); if (!t) { close(); return; } close();
        if (existing) App.mutate(function () { g.OXEX.setCommentText(S.pkg, existing.node, t); });
        else { var nm = nm0; try { localStorage.setItem('ms_author', nm); } catch (e) { } var n = curComments().length; App.mutate(function () { if (useModern()) g.OXEX.addModern(S.pkg, App.curPath(), t, nm); else g.OXEX.addComment(S.pkg, App.curPath(), t, nm, 12 + (n % 8) * 22, 12 + (n % 8) * 22); }); }
        refreshComments(); RB.refresh();
      };
      bt.appendChild(c); bt.appendChild(o); b.appendChild(bt); setTimeout(function () { ta.focus(); }, 50);
    });
  }
  // berkas tanpa komentar lama memakai pilihan pengguna, berkas yang sudah modern selalu modern
  function useModern() { if (g.OXEX.hasModernComments(S.pkg)) return true; if (allComments().length) return false; try { return localStorage.getItem('ms_modern') === '1'; } catch (e) { return false; } }
  App.useModernComments = useModern;
  App.setModernComments = function (on) {
    if (!on) { if (g.OXEX.hasModernComments(S.pkg)) { U.toast('This file already uses modern comments'); return false; } try { localStorage.setItem('ms_modern', '0'); } catch (e) { } U.toast('New comments use the classic format'); return true; }
    try { localStorage.setItem('ms_modern', '1'); } catch (e) { } var n = 0; if (allComments().length && !g.OXEX.hasModernComments(S.pkg)) App.mutate(function () { n = g.OXEX.toModern(S.pkg); }); refreshComments(); U.toast(n ? n + ' comment' + (n > 1 ? 's' : '') + ' converted to modern comments' : 'New comments use the modern format, for Microsoft 365'); return true;
  };
  function modernDialog(c) {
    U.modal(function (b, close) {
      function again() { close(); refreshComments(); RB.refresh(); setTimeout(function () { var l = curComments().filter(function (x) { return x.node === c.node; })[0]; if (l) modernDialog(l); }, 60); }
      function who(a, dt) { return '<b style="font-size:13px">' + esc(a) + '</b> <span style="font-size:12px;color:#aaa">' + (dt ? esc(new Date(dt + (/Z|[+]/.test(dt) ? '' : 'Z')).toLocaleString('en-US')) : '') + '</span>'; }
      b.appendChild(U.el('h3', null, c.resolved ? 'Comment (resolved)' : 'Comment')); var th = U.el('div'); th.style.cssText = 'max-height:40vh;overflow:auto;display:grid;gap:8px';
      function item(a, dt, text, node, ind) {
        var d = U.el('div', 'cmitem', who(a, dt) + '<div style="white-space:pre-wrap;margin-top:3px">' + esc(text) + '</div>'); d.style.cssText = 'background:#1f1f1f;border-radius:6px;padding:8px 10px;margin-left:' + (ind ? 22 : 0) + 'px'; var r = U.el('div'); r.style.cssText = 'display:flex;gap:6px;margin-top:4px';
        var ed = U.el('button', 'btn', 'Edit'), de = U.el('button', 'btn', 'Delete');
        ed.onclick = function () { var t = U.el('textarea'); t.value = text; t.rows = 3; t.style.cssText = ta.style.cssText; d.innerHTML = ''; d.appendChild(t); var sv = U.el('button', 'btn pri', 'Save'); sv.onclick = function () { var v = t.value.trim(); if (v) App.mutate(function () { g.OXEX.setModernText(S.pkg, node, v); }); again(); }; d.appendChild(sv); t.focus(); };
        de.onclick = function () { App.mutate(function () { g.OXEX.deleteModern(S.pkg, App.curPath(), node); }); if (ind) again(); else { close(); refreshComments(); RB.refresh(); } };
        r.appendChild(ed); r.appendChild(de); d.appendChild(r); th.appendChild(d);
      }
      var ta = U.el('textarea'); ta.id = 'cmR'; ta.rows = 2; ta.placeholder = 'Reply'; ta.style.cssText = 'width:100%;box-sizing:border-box;margin-top:8px;background:#2b2b2b;color:#eee;border:1px solid #555;border-radius:6px;padding:8px;font:14px Carlito,sans-serif';
      item(c.author, c.dt, c.head, c.node, false); (c.replies || []).forEach(function (r) { item(r.author, r.dt, r.text, r.node, true); }); b.appendChild(th); b.appendChild(ta);
      var bt = U.el('div', 'btns'), cl = U.el('button', 'btn', 'Close'), rs = U.el('button', 'btn', c.resolved ? 'Reopen' : 'Resolve'), rp = U.el('button', 'btn pri', 'Reply');
      cl.onclick = close; rs.onclick = function () { App.mutate(function () { g.OXEX.resolveModern(S.pkg, c.node, !c.resolved); }); close(); refreshComments(); RB.refresh(); };
      rp.onclick = function () { var t = ta.value.trim(); if (!t) return; App.mutate(function () { g.OXEX.replyModern(S.pkg, c.node, t, authorName()); }); again(); };
      bt.appendChild(cl); bt.appendChild(rs); bt.appendChild(rp); b.appendChild(bt);
    });
  }
  function refreshComments() {
    var box = $('stageBox'); if (!box) return; Array.prototype.forEach.call(box.querySelectorAll('.cmbadge'), function (x) { x.remove(); });
    if (!S.pkg || $('editor').hidden || S.view !== 'normal') return;
    if (!S.showComments) return;
    var list = curComments(), st = $('stage').getBoundingClientRect(), br = box.getBoundingClientRect(), W = App.slideSize().cx / EMU * 576;
    list.forEach(function (c, i) { var b = U.el('div', 'cmbadge', String(i + 1)); b.title = c.author + ': ' + c.text; b.style.left = (st.left - br.left + c.x / W * st.width) + 'px'; b.style.top = (st.top - br.top + c.y / W * st.width) + 'px'; b.onclick = function () { commentDialog(c); }; box.appendChild(b); });
  }
  S.showComments = true;
  ['slide', 'doc', 'view', 'zoom', 'edit'].forEach(function (ev) { App.on(ev, function () { if (S.pkg) setTimeout(refreshComments, 30); }); });
  function commentsPane(anchor) {
    U.openPop(anchor, function (p, close) {
      p.appendChild(U.el('h4', null, 'Comments')); var list = allComments();
      if (!list.length) { var e = U.el('div', null, 'No comments in this presentation.'); e.style.cssText = 'padding:10px;color:#aaa;font-size:13px'; p.appendChild(e); return; }
      list.forEach(function (c) {
        var r = U.el('button', 'mi'); r.style.cssText = 'flex-direction:column;align-items:flex-start;gap:2px;max-width:320px;white-space:normal;text-align:left';
        r.innerHTML = '<b style="font-size:12px">' + esc(c.author) + ' · Slide ' + (c.si + 1) + '</b><span style="font-size:13px;white-space:normal">' + esc(c.text.slice(0, 140)) + '</span>';
        r.onclick = function () { close(); App.showSlide(c.si); setTimeout(function () { var l = curComments().filter(function (x) { return x.text === c.text && x.author === c.author; })[0]; if (l) commentDialog(l); }, 150); }; p.appendChild(r);
      });
    });
  }
  function stepComment(d) {
    var list = allComments(); if (!list.length) { U.toast('No comments in this presentation'); return; }
    var cur = S.cur, i = d > 0 ? list.findIndex(function (c) { return c.si > cur; }) : -1;
    if (d < 0) { for (var k = list.length - 1; k >= 0; k--) if (list[k].si < cur) { i = k; break; } }
    if (i < 0) i = d > 0 ? 0 : list.length - 1; App.showSlide(list[i].si);
  }
  RB.tabs.review = function () {
    return [
      grp('Comments', [btn('New Comment', null, function () { commentDialog(null); }, { big: true, glyph: '💬' }), btn('Delete', null, function () { var l = curComments(); if (!l.length) { U.toast('No comments on this slide'); return; } var last = l[l.length - 1]; App.mutate(function () { (last.modern ? g.OXEX.deleteModern : g.OXEX.deleteComment)(S.pkg, App.curPath(), last.node); }); refreshComments(); }, { big: true, glyph: '✕' }),
        btn('Previous', null, function () { stepComment(-1); }, { big: true, glyph: '‹' }), btn('Next', null, function () { stepComment(1); }, { big: true, glyph: '›' }),
        btn('Show Comments', null, function () { S.showComments = !S.showComments; refreshComments(); RB.refresh(); }, { big: true, glyph: '☰', on: function () { return !!S.showComments; } }), btn('Comments Pane', null, commentsPane, { big: true, glyph: '≡', car: true }), btn('Modern Comments', null, function () { App.setModernComments(!useModern()); RB.refresh(); }, { big: true, glyph: '⇄', on: useModern })])
    ];
  };

  // ---------- wiring into the ribbon ----------
  var tabs = RB.tabs, oHome = tabs.home, oInsert = tabs.insert, oView = tabs.view;
  tabs.home = function () {
    var gs = oHome();
    var BRUSH = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="3" width="13" height="6" rx="1"/><path d="M17 6h3v6H11v3"/><rect x="9" y="15" width="4" height="6" rx="1"/></svg>';
    var fp = btn('', null, function () { App.fmtPainter(); }, { sm: true, glyph: BRUSH, title: 'Format Painter', on: function () { return !!painter; } });
    var cb = findGrp(gs, 'Clipboard'); if (cb) { var it = cb.querySelector('.items'); var last = it.lastElementChild; if (last && last.tagName === 'DIV') last.appendChild(fp); else it.appendChild(fp); }
    var tt = grp('Text Tools', [col([row([btn('', null, fontEffectsMenu, { sm: true, glyph: 'x<sup style="font-size:9px">2</sup>', title: 'Font Effects' }), btn('', null, caseMenu, { sm: true, glyph: 'Aa', title: 'Change Case' })]), row([btn('', null, spacingMenu, { sm: true, glyph: 'AV', title: 'Character Spacing' }), btn('', null, alignTextMenu, { sm: true, glyph: 'T&#8597;', title: 'Align Text' })])])]);
    var par = findGrp(gs, 'Paragraph'), pi = gs.indexOf(par); if (pi >= 0) gs.splice(pi + 1, 0, tt); else gs.push(tt);
    var dr = findGrp(gs, 'Drawing'); addTo(dr, [btn('Effects', null, effectsMenu, { big: true, car: true, glyph: 'Fx', en: hasObj })]);
    var ed = findGrp(gs, 'Editing'); addTo(ed, [btn('Replace', null, replaceDialog, { big: true, glyph: 'ab' })]);
    // extend the Arrange menu with grouping, distribute and size
    var ar = null; gs.forEach(function (x) { Array.prototype.forEach.call(x.querySelectorAll ? x.querySelectorAll('button.rb') : [], function (b) { if (/Arrange/.test(b.textContent)) ar = b; }); });
    if (ar) { var oc = ar.onclick; ar.onclick = function (e) { var om = U.menu; U.menu = function (a, items) { U.menu = om; items.push('-', { h: 'Group' }, { t: 'Group', fn: App.group }, { t: 'Ungroup', fn: App.ungroup }, '-', { h: 'Distribute' }, { t: 'Distribute Horizontally', fn: function () { distribute('h'); } }, { t: 'Distribute Vertically', fn: function () { distribute('v'); } }, '-', { t: 'Size and Position…', fn: sizeDialog }); om(a, items); }; try { oc(e); } finally { U.menu = om; } }; }
    return gs;
  };
  tabs.insert = function () {
    var gs = oInsert(), tx = findGrp(gs, 'Text'); addTo(tx, [btn('Header and Footer', null, headerFooterDialog, { big: true, glyph: 'H/F' })]);
    var im = findGrp(gs, 'Images'); addTo(im, [btn('Video', null, function () { App.insertMedia('video'); }, { big: true, glyph: '\u25B6' }), btn('Audio', null, function () { App.insertMedia('audio'); }, { big: true, glyph: '\u266A' })]); return gs;
  };
  document.addEventListener('keydown', function (e) {
    if (!S.pkg || S.editing || !(e.ctrlKey || e.metaKey) || /INPUT|TEXTAREA|SELECT/.test((e.target || {}).tagName || '')) return;
    var k = (e.key || '').toLowerCase();
    if (k === 'g') { e.preventDefault(); if (e.shiftKey) App.ungroup(); else App.group(); }
  });
  App.sizeDialog = sizeDialog; App.headerFooter = headerFooterDialog; App.replaceDialog = replaceDialog; App.distribute = distribute; App.setEffect = setEffect;
  RB.more = { effectsMenu: effectsMenu, setEffect: setEffect, sizeDialog: sizeDialog, distribute: distribute, shadowXml: shadowXml, glowXml: glowXml, applyHF: applyHF, replaceAll: replaceAllText, caseFn: caseFn };
})(window);
