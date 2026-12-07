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
  function effectsMenu(anchor) {
    U.openPop(anchor, function (p, close) {
      p.appendChild(U.el('h4', null, 'Shadow'));
      var gs = U.el('div', 'cgrid'); gs.style.gridTemplateColumns = 'repeat(4,1fr)'; gs.style.gap = '4px';
      var none = U.el('button', 'mi', '<span>No Shadow</span>'); none.onclick = function () { close(); setEffect('outerShdw', null); }; p.appendChild(none);
      SHADOWS.forEach(function (s) { var b = U.el('button', 'mi', '<span>' + esc(s[0]) + '</span>'); b.onclick = function () { close(); setEffect('outerShdw', shadowXml(s[1], s[2])); }; p.appendChild(b); });
      p.appendChild(U.el('hr')); p.appendChild(U.el('h4', null, 'Glow'));
      var ng = U.el('button', 'mi', '<span>No Glow</span>'); ng.onclick = function () { close(); setEffect('glow', null); }; p.appendChild(ng);
      [[63500, '5 pt'], [127000, '10 pt'], [228600, '18 pt']].forEach(function (z) {
        var r = U.el('div'); r.style.cssText = 'display:flex;align-items:center;gap:4px;padding:3px 8px'; r.appendChild(U.el('span', null, esc(z[1]))); r.lastChild.style.cssText = 'width:42px;font-size:12px;color:#bbb';
        var cols = ['4472C4', 'ED7D31', 'A5A5A5', 'FFC000', '5B9BD5', '70AD47'];
        cols.forEach(function (c, i) { var b = U.el('button', 'swatch'); b.style.cssText = 'width:26px;height:26px;border-radius:4px;border:1px solid #555;background:#' + c; b.title = z[1] + ' glow, accent ' + (i + 1); b.onclick = function () { close(); setEffect('glow', glowXml(z[0], i + 1)); }; r.appendChild(b); });
        p.appendChild(r);
      });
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
  function replaceDialog() {
    U.modal(function (b, close) {
      b.appendChild(U.el('h3', null, 'Replace'));
      b.appendChild(U.el('div', 'row', '<label>Find what<input type="text" id="rpF"></label>'));
      b.appendChild(U.el('div', 'row', '<label>Replace with<input type="text" id="rpR"></label>'));
      b.appendChild(U.el('div', 'row', '<label style="flex-direction:row;gap:8px;align-items:center"><input type="checkbox" id="rpC"> Match case</label>'));
      var msg = U.el('div'); msg.style.cssText = 'font-size:13px;color:#aaa;min-height:18px;margin:4px 0'; b.appendChild(msg);
      var bt = U.el('div', 'btns'), c = U.el('button', 'btn', 'Close'), o = U.el('button', 'btn pri', 'Replace All');
      c.onclick = close;
      o.onclick = function () { var n = replaceAll($('rpF').value, $('rpR').value, $('rpC').checked); msg.textContent = n ? n + ' replaced' : 'No matches found'; };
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
  function alignTextMenu(anchor) { U.menu(anchor, [{ h: 'Align Text' }, { t: 'Top', fn: anchorFn('t') }, { t: 'Middle', fn: anchorFn('ctr') }, { t: 'Bottom', fn: anchorFn('b') }]); }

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
    var gs = oInsert(), tx = findGrp(gs, 'Text'); addTo(tx, [btn('Header and Footer', null, headerFooterDialog, { big: true, glyph: 'H/F' })]); return gs;
  };
  document.addEventListener('keydown', function (e) {
    if (!S.pkg || S.editing || !(e.ctrlKey || e.metaKey) || /INPUT|TEXTAREA|SELECT/.test((e.target || {}).tagName || '')) return;
    var k = (e.key || '').toLowerCase();
    if (k === 'g') { e.preventDefault(); if (e.shiftKey) App.ungroup(); else App.group(); }
  });
  App.sizeDialog = sizeDialog; App.headerFooter = headerFooterDialog; App.replaceDialog = replaceDialog; App.distribute = distribute; App.setEffect = setEffect;
  RB.more = { shadowXml: shadowXml, glowXml: glowXml, applyHF: applyHF, replaceAll: replaceAll, caseFn: caseFn };
})(window);
