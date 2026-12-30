// Penyuntingan OOXML: mengubah XML langsung, lalu paket disimpan kembali sebagai .pptx.
(function (g) {
  'use strict';
  var C = g.OXC, X = g.OX, kid = C.kid, kids = C.kids, pth = C.pth, at = C.at, atn = C.atn, NS = C.NSMAP;
  var CT = 'application/vnd.openxmlformats-officedocument.presentationml.';
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  var NSD = 'xmlns:a="' + NS.a + '" xmlns:r="' + NS.r + '" xmlns:p="' + NS.p + '"';
  var GRP = '<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>';

  // ---------- paket dan struktur ----------
  function newDeck() {
    var b = atob(g.TEMPLATE_B64), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
    return C.Pkg.load(u);
  }
  function slideEntries(pkg) {
    var pr = pkg.xml('ppt/presentation.xml'), lst = pth(pr.documentElement, 'sldIdLst');
    return kids(lst, 'sldId').map(function (s) { var rid = s.getAttributeNS(NS.r, 'id'), rel = pkg.relBy('ppt/presentation.xml', rid); return { node: s, rid: rid, path: rel && rel.target }; }).filter(function (e) { return e.path; });
  }
  function slidePaths(pkg) { return slideEntries(pkg).map(function (e) { return e.path; }); }
  function layouts(pkg) {
    var out = [], seen = {};
    var pr = pkg.xml('ppt/presentation.xml');
    kids(pth(pr.documentElement, 'sldMasterIdLst'), 'sldMasterId').forEach(function (m) {
      var mr = pkg.relBy('ppt/presentation.xml', m.getAttributeNS(NS.r, 'id')); if (!mr) return;
      var md = pkg.xml(mr.target);
      kids(pth(md.documentElement, 'sldLayoutIdLst'), 'sldLayoutId').forEach(function (l) {
        var lr = pkg.relBy(mr.target, l.getAttributeNS(NS.r, 'id')); if (!lr || seen[lr.target]) return; seen[lr.target] = 1;
        var ld = pkg.xml(lr.target); out.push({ path: lr.target, master: mr.target, name: at(pth(ld.documentElement, 'cSld'), 'name', 'Layout'), type: at(ld.documentElement, 'type', '') });
      });
    });
    return out;
  }
  var LAYNAME = { 'Title Slide': 'Title Slide', 'Title and Content': 'Title and Content', 'Section Header': 'Section Header', 'Two Content': 'Two Content', 'Comparison': 'Comparison', 'Title Only': 'Title Only', 'Blank': 'Blank', 'Content with Caption': 'Content with Caption', 'Picture with Caption': 'Picture with Caption', 'Title and Vertical Text': 'Title and Vertical Text', 'Vertical Title and Text': 'Vertical Title and Text' };
  function layoutName(n) { return LAYNAME[n] || n; }
  function freePath(pkg, dir, base, ext) { var i = 1; while (pkg.has(dir + '/' + base + i + '.' + ext)) i++; return dir + '/' + base + i + '.' + ext; }
  function nextShapeId(doc) { var m = 1; var l = doc.getElementsByTagNameNS(NS.p, 'cNvPr'); for (var i = 0; i < l.length; i++) m = Math.max(m, +l[i].getAttribute('id') || 0); return m + 1; }
  function tree(doc) { return pth(doc.documentElement, 'cSld/spTree'); }
  function mkSlideXml(inner) { return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<p:sld ' + NSD + '><p:cSld><p:spTree>' + GRP + (inner || '') + '</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>'; }

  function registerSlide(pkg, path, layoutPath, afterIdx) {
    pkg.addPart(path, mkSlideXmlHolder.xml, CT + 'slide+xml');
    pkg.addRel(path, 'slideLayout', layoutPath);
    var rid = pkg.addRel('ppt/presentation.xml', 'slide', path);
    var pr = pkg.xml('ppt/presentation.xml'), lst = pth(pr.documentElement, 'sldIdLst');
    if (!lst) { lst = C.mk(pr, 'p:sldIdLst'); var after = pth(pr.documentElement, 'sldMasterIdLst') || pth(pr.documentElement, 'notesMasterIdLst'); after.parentNode.insertBefore(lst, after.nextSibling); }
    var ids = kids(lst).map(function (s) { return atn(s, 'id', 255); }), n = C.mk(pr, 'p:sldId', { id: Math.max.apply(null, ids.concat([255])) + 1 });
    n.setAttributeNS(NS.r, 'r:id', rid);
    var ch = kids(lst);
    if (afterIdx == null || afterIdx >= ch.length - 1) lst.appendChild(n); else lst.insertBefore(n, ch[afterIdx + 1]);
    pkg.touch(pr);
  }
  var mkSlideXmlHolder = { xml: '' };
  function addSlide(pkg, layoutPath, afterIdx) {
    var ld = pkg.xml(layoutPath), body = '', id = 2;
    kids(tree(ld)).forEach(function (sp) {
      if (sp.localName !== 'sp') return; var ph = X.phOf(sp); if (!ph) return;
      var t = at(ph, 'type', 'obj'); if (t === 'dt' || t === 'ftr' || t === 'sldNum') return;
      var nm = (t === 'title' || t === 'ctrTitle') ? 'Title' : t === 'subTitle' ? 'Subtitle' : 'Content Placeholder';
      body += '<p:sp><p:nvSpPr><p:cNvPr id="' + id + '" name="' + nm + ' ' + (id - 1) + '"/><p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr><p:nvPr><p:ph' + (t !== 'obj' ? ' type="' + t + '"' : '') + (at(ph, 'idx') != null ? ' idx="' + at(ph, 'idx') + '"' : '') + (at(ph, 'sz') ? ' sz="' + at(ph, 'sz') + '"' : '') + '/></p:nvPr></p:nvSpPr><p:spPr/><p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:endParaRPr lang="en-US"/></a:p></p:txBody></p:sp>'; id++;
    });
    mkSlideXmlHolder.xml = mkSlideXml(body);
    var path = freePath(pkg, 'ppt/slides', 'slide', 'xml');
    registerSlide(pkg, path, layoutPath, afterIdx);
    return path;
  }
  function duplicateSlide(pkg, idx) {
    var es = slideEntries(pkg), src = es[idx].path, path = freePath(pkg, 'ppt/slides', 'slide', 'xml');
    mkSlideXmlHolder.xml = C.ser(pkg.xml(src));
    var lay = pkg.relOfType(src, 'slideLayout')[0].target;
    registerSlide(pkg, path, lay, idx);
    pkg.rels(src).forEach(function (r) { if (/slideLayout|notesSlide|comments/.test(r.type)) return; var nid = pkg.addRel(path, r.type.split('/').pop(), r.ext ? r.target : r.target, r.ext); pkg._relMap = pkg._relMap || {}; });
    // ID relasi baru harus sama dengan lama agar r:embed tetap sah, jadi sinkronkan ulang
    var sd = pkg.xml(path), old = pkg.rels(src), nu = pkg.rels(path).filter(function (r) { return !/slideLayout/.test(r.type); });
    var map = {}; old.filter(function (r) { return !/slideLayout|notesSlide|comments/.test(r.type); }).forEach(function (r, i) { if (nu[i]) map[r.id] = nu[i].id; });
    var all = sd.getElementsByTagName('*');
    for (var i = 0; i < all.length; i++) { var el = all[i]; for (var k = 0; k < el.attributes.length; k++) { var a = el.attributes[k]; if (a.namespaceURI === NS.r && map[a.value]) a.value = map[a.value]; } }
    pkg.touch(sd);
    return idx + 1;
  }
  function deleteSlide(pkg, idx) { var e = slideEntries(pkg)[idx]; e.node.parentNode.removeChild(e.node); pkg.touch(pkg.xml('ppt/presentation.xml')); }
  function moveSlide(pkg, from, to) {
    var es = slideEntries(pkg), lst = es[0].node.parentNode, n = es[from].node; lst.removeChild(n);
    var rest = kids(lst); if (to >= rest.length) lst.appendChild(n); else lst.insertBefore(n, rest[to]);
    pkg.touch(pkg.xml('ppt/presentation.xml'));
  }
  function setLayout(pkg, slidePath, layoutPath) {
    var r = pkg.relOfType(slidePath, 'slideLayout')[0], d = pkg.xml(C.relPathOf(slidePath));
    kids(d.documentElement, 'Relationship').forEach(function (x) { if (x.getAttribute('Id') === r.id) x.setAttribute('Target', C.relativeTo(slidePath, layoutPath)); });
    pkg.touch(d);
    // tambahkan placeholder yang belum ada
    var sd = pkg.xml(slidePath), t = tree(sd), ld = pkg.xml(layoutPath), have = {};
    kids(t, 'sp').forEach(function (s) { var p = X.phOf(s); if (p) have[at(p, 'idx', at(p, 'type', 'obj'))] = 1; });
    kids(tree(ld), 'sp').forEach(function (sp) {
      var ph = X.phOf(sp); if (!ph) return; var ty = at(ph, 'type', 'obj'); if (/^(dt|ftr|sldNum)$/.test(ty)) return;
      if (have[at(ph, 'idx', ty)]) return;
      var id = nextShapeId(sd), el = C.fromXml(sd, '<p:sp><p:nvSpPr><p:cNvPr id="' + id + '" name="Placeholder ' + id + '"/><p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr><p:nvPr><p:ph' + (ty !== 'obj' ? ' type="' + ty + '"' : '') + (at(ph, 'idx') != null ? ' idx="' + at(ph, 'idx') + '"' : '') + '/></p:nvPr></p:nvSpPr><p:spPr/><p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:endParaRPr lang="en-US"/></a:p></p:txBody></p:sp>');
      t.appendChild(el);
    });
    pkg.touch(sd);
  }

  // ---------- bentuk ----------
  var ORD_R = ['ln', 'noFill', 'solidFill', 'gradFill', 'blipFill', 'pattFill', 'grpFill', 'effectLst', 'effectDag', 'highlight', 'uLnTx', 'uLn', 'uFillTx', 'uFill', 'latin', 'ea', 'cs', 'sym', 'hlinkClick', 'hlinkMouseOver', 'rtl', 'extLst'];
  var ORD_P = ['lnSpc', 'spcBef', 'spcAft', 'buClrTx', 'buClr', 'buSzTx', 'buSzPct', 'buSzPts', 'buFontTx', 'buFont', 'buNone', 'buAutoNum', 'buChar', 'buBlip', 'tabLst', 'defRPr', 'extLst'];
  var ORD_SP = ['xfrm', 'custGeom', 'prstGeom', 'noFill', 'solidFill', 'gradFill', 'blipFill', 'pattFill', 'grpFill', 'ln', 'effectLst', 'effectDag', 'scene3d', 'sp3d', 'extLst'];
  function putOrdered(parent, el, ord, removeNames) {
    kids(parent).forEach(function (c) { if ((removeNames || [el.localName]).indexOf(c.localName) >= 0) parent.removeChild(c); });
    var idx = ord.indexOf(el.localName), ref = null;
    kids(parent).forEach(function (c) { if (!ref && ord.indexOf(c.localName) > idx) ref = c; });
    parent.insertBefore(el, ref);
  }
  var FILLN = ['noFill', 'solidFill', 'gradFill', 'blipFill', 'pattFill', 'grpFill'];
  function solid(doc, hex) { return C.fromXml(doc, '<a:solidFill><a:srgbClr val="' + hex + '"/></a:solidFill>'); }
  function xfOf(sp, create) {
    var n = sp.localName, doc = sp.ownerDocument;
    if (n === 'graphicFrame') { var x = kid(sp, 'xfrm'); if (!x && create) { x = C.fromXml(doc, '<p:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/></p:xfrm>'); sp.insertBefore(x, kid(sp, 'graphic')); } return x; }
    var pr = n === 'grpSp' ? kid(sp, 'grpSpPr') : kid(sp, 'spPr'), xf = kid(pr, 'xfrm');
    if (!xf && create) { xf = C.fromXml(doc, '<a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/></a:xfrm>'); pr.insertBefore(xf, pr.firstChild); }
    return xf;
  }
  function setXfrm(pkg, sp, v, ctx) {
    var xf = xfOf(sp, true), o = kid(xf, 'off'), e = kid(xf, 'ext');
    if (v.x != null) { o.setAttribute('x', Math.round(v.x)); o.setAttribute('y', Math.round(v.y)); }
    if (v.cx != null) { e.setAttribute('cx', Math.max(0, Math.round(v.cx))); e.setAttribute('cy', Math.max(0, Math.round(v.cy))); }
    if (v.rot != null) { if (v.rot) xf.setAttribute('rot', Math.round(v.rot * 60000)); else xf.removeAttribute('rot'); }
    if (v.fh != null) { if (v.fh) xf.setAttribute('flipH', '1'); else xf.removeAttribute('flipH'); }
    if (v.fv != null) { if (v.fv) xf.setAttribute('flipV', '1'); else xf.removeAttribute('flipV'); }
    if (sp.localName === 'grpSp') { /* chOff dan chExt tetap, sehingga anak ikut berskala */ }
    pkg.touch(sp);
  }
  function setPlaceholderSnap(sp) { }
  function addNode(pkg, slidePath, xml) {
    var d = pkg.xml(slidePath), el = C.fromXml(d, xml); tree(d).appendChild(el); pkg.touch(d); return el;
  }
  function addTextBox(pkg, slidePath, x, y, cx, cy, text) {
    var d = pkg.xml(slidePath), id = nextShapeId(d);
    return addNode(pkg, slidePath, '<p:sp><p:nvSpPr><p:cNvPr id="' + id + '" name="TextBox ' + id + '"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="' + Math.round(x) + '" y="' + Math.round(y) + '"/><a:ext cx="' + Math.round(cx) + '" cy="' + Math.round(cy) + '"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/></p:spPr><p:txBody><a:bodyPr wrap="square" rtlCol="0"><a:spAutoFit/></a:bodyPr><a:lstStyle/><a:p>' + (text ? '<a:r><a:rPr lang="en-US" sz="1800"/><a:t>' + esc(text) + '</a:t></a:r>' : '<a:endParaRPr lang="en-US" sz="1800"/>') + '</a:p></p:txBody></p:sp>');
  }
  function addShape(pkg, slidePath, prst, x, y, cx, cy) {
    var d = pkg.xml(slidePath), id = nextShapeId(d), line = /^(line|straightConnector1|bentConnector3|curvedConnector3)$/.test(prst);
    if (line) {
      var tail = '';
      return addNode(pkg, slidePath, '<p:cxnSp><p:nvCxnSpPr><p:cNvPr id="' + id + '" name="Line ' + id + '"/><p:cNvCxnSpPr/><p:nvPr/></p:nvCxnSpPr><p:spPr><a:xfrm><a:off x="' + Math.round(x) + '" y="' + Math.round(y) + '"/><a:ext cx="' + Math.round(cx) + '" cy="' + Math.round(cy) + '"/></a:xfrm><a:prstGeom prst="' + (prst === 'line' ? 'line' : prst) + '"><a:avLst/></a:prstGeom></p:spPr><p:style><a:lnRef idx="1"><a:schemeClr val="accent1"/></a:lnRef><a:fillRef idx="0"><a:schemeClr val="accent1"/></a:fillRef><a:effectRef idx="0"><a:schemeClr val="accent1"/></a:effectRef><a:fontRef idx="minor"><a:schemeClr val="tx1"/></a:fontRef></p:style></p:cxnSp>');
    }
    return addNode(pkg, slidePath, '<p:sp><p:nvSpPr><p:cNvPr id="' + id + '" name="Shape ' + id + '"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="' + Math.round(x) + '" y="' + Math.round(y) + '"/><a:ext cx="' + Math.round(cx) + '" cy="' + Math.round(cy) + '"/></a:xfrm><a:prstGeom prst="' + prst + '"><a:avLst/></a:prstGeom></p:spPr><p:style><a:lnRef idx="2"><a:schemeClr val="accent1"><a:shade val="50000"/></a:schemeClr></a:lnRef><a:fillRef idx="1"><a:schemeClr val="accent1"/></a:fillRef><a:effectRef idx="0"><a:schemeClr val="accent1"/></a:effectRef><a:fontRef idx="minor"><a:schemeClr val="lt1"/></a:fontRef></p:style><p:txBody><a:bodyPr rtlCol="0" anchor="ctr"/><a:lstStyle/><a:p><a:pPr algn="ctr"/><a:endParaRPr lang="en-US" sz="1800"/></a:p></p:txBody></p:sp>');
  }
  var IMIME = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', svg: 'image/svg+xml', bmp: 'image/bmp', webp: 'image/webp' };
  function addPicture(pkg, slidePath, bytes, ext, cx, cy, x, y) {
    ext = (ext || 'png').toLowerCase(); if (ext === 'jpeg') ext = 'jpg';
    var mp = freePath(pkg, 'ppt/media', 'image', ext); pkg.zip.file(mp, bytes); pkg.ensureDefault(ext, IMIME[ext] || 'image/png');
    var rid = pkg.addRel(slidePath, 'image', mp), d = pkg.xml(slidePath), id = nextShapeId(d);
    var el = addNode(pkg, slidePath, '<p:pic><p:nvPicPr><p:cNvPr id="' + id + '" name="Picture ' + id + '"/><p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr><p:nvPr/></p:nvPicPr><p:blipFill><a:blip r:embed="' + rid + '"/><a:stretch><a:fillRect/></a:stretch></p:blipFill><p:spPr><a:xfrm><a:off x="' + Math.round(x) + '" y="' + Math.round(y) + '"/><a:ext cx="' + Math.round(cx) + '" cy="' + Math.round(cy) + '"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr></p:pic>');
    return el;
  }
  function addTable(pkg, slidePath, rows, cols, x, y, cx, cy) {
    var d = pkg.xml(slidePath), id = nextShapeId(d), cw = Math.round(cx / cols), rh = Math.round(cy / rows), grid = '', trs = '';
    for (var c = 0; c < cols; c++) grid += '<a:gridCol w="' + cw + '"/>';
    for (var r = 0; r < rows; r++) { trs += '<a:tr h="' + rh + '">'; for (c = 0; c < cols; c++) trs += '<a:tc><a:txBody><a:bodyPr/><a:lstStyle/><a:p><a:endParaRPr lang="en-US" sz="1800"/></a:p></a:txBody><a:tcPr/></a:tc>'; trs += '</a:tr>'; }
    return addNode(pkg, slidePath, '<p:graphicFrame><p:nvGraphicFramePr><p:cNvPr id="' + id + '" name="Table ' + id + '"/><p:cNvGraphicFramePr><a:graphicFrameLocks noGrp="1"/></p:cNvGraphicFramePr><p:nvPr/></p:nvGraphicFramePr><p:xfrm><a:off x="' + Math.round(x) + '" y="' + Math.round(y) + '"/><a:ext cx="' + (cw * cols) + '" cy="' + (rh * rows) + '"/></p:xfrm><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/table"><a:tbl><a:tblPr firstRow="1" bandRow="1"><a:tableStyleId>{5C22544A-7EE6-4342-B048-85BDC9FD1C3A}</a:tableStyleId></a:tblPr><a:tblGrid>' + grid + '</a:tblGrid>' + trs + '</a:tbl></a:graphicData></a:graphic></p:graphicFrame>');
  }
  function tableOp(pkg, tbl, op, r, c) {
    var d = tbl.ownerDocument, grid = kid(tbl, 'tblGrid'), trs = kids(tbl, 'tr'), cols = kids(grid, 'gridCol');
    function newTc() { return C.fromXml(d, '<a:tc><a:txBody><a:bodyPr/><a:lstStyle/><a:p><a:endParaRPr lang="en-US" sz="1800"/></a:p></a:txBody><a:tcPr/></a:tc>'); }
    if (op === 'addRow') { var src = trs[r], nr = src.cloneNode(true); kids(nr, 'tc').forEach(function (tc) { var n = newTc(); tc.parentNode.replaceChild(n, tc); }); src.parentNode.insertBefore(nr, src.nextSibling); }
    else if (op === 'delRow' && trs.length > 1) tbl.removeChild(trs[r]);
    else if (op === 'addCol') { var gc = cols[c].cloneNode(true); grid.insertBefore(gc, cols[c].nextSibling); trs.forEach(function (tr) { var tcs = kids(tr, 'tc'); tr.insertBefore(newTc(), tcs[c].nextSibling); }); }
    else if (op === 'delCol' && cols.length > 1) { grid.removeChild(cols[c]); trs.forEach(function (tr) { var tcs = kids(tr, 'tc'); tr.removeChild(tcs[c]); }); }
    pkg.touch(tbl);
  }
  function tableSize(tbl) { var w = 0, h = 0; kids(kid(tbl, 'tblGrid'), 'gridCol').forEach(function (c) { w += atn(c, 'w', 0); }); kids(tbl, 'tr').forEach(function (r) { h += atn(r, 'h', 0); }); return { w: w, h: h }; }
  function removeNode(pkg, sp) { var p = sp.parentNode; p.removeChild(sp); pkg.touch(p); }
  function duplicateNode(pkg, sp, dx, dy) {
    var c = sp.cloneNode(true), d = sp.ownerDocument, id = nextShapeId(d);
    var nv = X.nvOf(c), cn = nv && kid(nv, 'cNvPr'); if (cn) cn.setAttribute('id', id);
    var xf = xfOf(c, false); if (xf) { var o = kid(xf, 'off'); o.setAttribute('x', atn(o, 'x', 0) + dx); o.setAttribute('y', atn(o, 'y', 0) + dy); }
    sp.parentNode.insertBefore(c, sp.nextSibling); pkg.touch(sp); return c;
  }
  function reorder(pkg, sp, how) {
    var p = sp.parentNode, sibs = kids(p).filter(function (c) { return /^(sp|pic|grpSp|graphicFrame|cxnSp)$/.test(c.localName); }), i = sibs.indexOf(sp);
    if (how === 'front') p.appendChild(sp); else if (how === 'back') p.insertBefore(sp, sibs[0]);
    else if (how === 'up' && sibs[i + 1]) p.insertBefore(sp, sibs[i + 1].nextSibling); else if (how === 'down' && i > 0) p.insertBefore(sp, sibs[i - 1]);
    pkg.touch(p);
  }
  // isi dan garis bentuk
  function setFill(pkg, sp, hex) {
    var pr = kid(sp, 'spPr'); if (!pr) return;
    if (hex == null) putOrdered(pr, C.fromXml(sp.ownerDocument, '<a:noFill/>'), ORD_SP, FILLN); else putOrdered(pr, solid(sp.ownerDocument, hex), ORD_SP, FILLN);
    pkg.touch(sp);
  }
  function setLine(pkg, sp, o) {
    var pr = kid(sp, 'spPr'); if (!pr) return; var d = sp.ownerDocument, ln = kid(pr, 'ln');
    if (!ln) { ln = C.fromXml(d, '<a:ln/>'); putOrdered(pr, ln, ORD_SP); }
    if (o.w != null) ln.setAttribute('w', Math.round(o.w * 12700));
    if (o.color !== undefined) { kids(ln).forEach(function (c) { if (FILLN.indexOf(c.localName) >= 0) ln.removeChild(c); }); ln.insertBefore(o.color == null ? C.fromXml(d, '<a:noFill/>') : solid(d, o.color), ln.firstChild); }
    if (o.dash) { kids(ln, 'prstDash').forEach(function (c) { ln.removeChild(c); }); var pd = C.fromXml(d, '<a:prstDash val="' + o.dash + '"/>'), ref = null; kids(ln).forEach(function (c) { if (!ref && /^(round|bevel|miter|headEnd|tailEnd|extLst|custDash)$/.test(c.localName)) ref = c; }); ln.insertBefore(pd, ref); }
    if (o.head !== undefined || o.tail !== undefined) {
      ['head', 'tail'].forEach(function (k) { if (o[k] === undefined) return; kids(ln, k + 'End').forEach(function (c) { ln.removeChild(c); }); if (o[k]) { var e = C.fromXml(d, '<a:' + k + 'End type="' + o[k] + '"/>'); var rf = k === 'head' ? kid(ln, 'tailEnd') : null; ln.insertBefore(e, rf); } });
    }
    pkg.touch(sp);
  }
  function setBackground(pkg, slidePath, hex) {
    var d = pkg.xml(slidePath), cs = pth(d.documentElement, 'cSld'), bg = kid(cs, 'bg');
    if (bg) cs.removeChild(bg);
    if (hex != null) { bg = C.fromXml(d, '<p:bg><p:bgPr><a:solidFill><a:srgbClr val="' + hex + '"/></a:solidFill><a:effectLst/></p:bgPr></p:bg>'); cs.insertBefore(bg, cs.firstChild); }
    pkg.touch(d);
  }

  // ---------- teks ----------
  function runsOf(sp) { var out = []; var tb = kid(sp, 'txBody') || (sp.localName === 'tc' ? sp : null); if (!tb) return out; kids(tb, 'p').forEach(function (p) { kids(p).forEach(function (r) { if (r.localName === 'r' || r.localName === 'fld') out.push(r); }); }); return out; }
  function rPrOf(run, create) {
    var d = run.ownerDocument;
    if (run.localName === 'endParaRPr') return run;
    var r = kid(run, 'rPr'); if (!r && create) { r = C.fromXml(d, '<a:rPr lang="en-US"/>'); run.insertBefore(r, run.firstChild); } return r;
  }
  function fmtRun(run, o) {
    var rp = rPrOf(run, true), d = run.ownerDocument;
    ['b', 'i'].forEach(function (k) { if (o[k] != null) rp.setAttribute(k, o[k] ? '1' : '0'); });
    if (o.u != null) rp.setAttribute('u', o.u ? 'sng' : 'none');
    if (o.strike != null) rp.setAttribute('strike', o.strike ? 'sngStrike' : 'noStrike');
    if (o.sz != null) rp.setAttribute('sz', Math.round(o.sz * 100));
    if (o.baseline != null) { if (o.baseline) rp.setAttribute('baseline', o.baseline); else rp.removeAttribute('baseline'); }
    if (o.spc != null) { if (o.spc) rp.setAttribute('spc', Math.round(o.spc)); else rp.removeAttribute('spc'); }
    if (o.cap != null) { if (o.cap) rp.setAttribute('cap', o.cap); else rp.removeAttribute('cap'); }
    if (o.color !== undefined) { if (o.color) putOrdered(rp, solid(d, o.color), ORD_R, FILLN); }
    if (o.fillXml) putOrdered(rp, C.fromXml(d, o.fillXml), ORD_R, FILLN);
    if (o.lnXml !== undefined) { kids(rp, 'ln').forEach(function (c) { rp.removeChild(c); }); if (o.lnXml) putOrdered(rp, C.fromXml(d, o.lnXml), ORD_R); }
    if (o.effXml !== undefined) { kids(rp, 'effectLst').forEach(function (c) { rp.removeChild(c); }); if (o.effXml) putOrdered(rp, C.fromXml(d, o.effXml), ORD_R); }
    if (o.hl !== undefined) { kids(rp, 'highlight').forEach(function (c) { rp.removeChild(c); }); if (o.hl) putOrdered(rp, C.fromXml(d, '<a:highlight><a:srgbClr val="' + o.hl + '"/></a:highlight>'), ORD_R); }
    if (o.font) putOrdered(rp, C.fromXml(d, '<a:latin typeface="' + esc(o.font) + '"/>'), ORD_R);
    if (o.link) putOrdered(rp, C.fromXml(d, '<a:hlinkClick r:id="' + (o.link === '-' ? '' : o.link) + '"' + (o.linkAction ? ' action="' + esc(o.linkAction) + '"' : '') + '/>'), ORD_R);
    if (o.link === false) kids(rp, 'hlinkClick').forEach(function (c) { rp.removeChild(c); });
  }
  function fmtPara(p, o) {
    var d = p.ownerDocument, pp = kid(p, 'pPr');
    if (!pp) { pp = C.fromXml(d, '<a:pPr/>'); p.insertBefore(pp, p.firstChild); }
    if (o.algn) pp.setAttribute('algn', o.algn);
    if (o.lvl != null) { if (o.lvl) pp.setAttribute('lvl', o.lvl); else pp.removeAttribute('lvl'); }
    if (o.lvlDelta) { var lv = Math.max(0, Math.min(8, atn(pp, 'lvl', 0) + o.lvlDelta)); if (lv) pp.setAttribute('lvl', lv); else pp.removeAttribute('lvl'); }
    if (o.marL != null) pp.setAttribute('marL', o.marL); if (o.indent != null) pp.setAttribute('indent', o.indent);
    if (o.lnSpc) putOrdered(pp, C.fromXml(d, '<a:lnSpc><a:spcPct val="' + Math.round(o.lnSpc * 100000) + '"/></a:lnSpc>'), ORD_P);
    if (o.spcBef != null) putOrdered(pp, C.fromXml(d, '<a:spcBef><a:spcPts val="' + Math.round(o.spcBef * 100) + '"/></a:spcBef>'), ORD_P);
    if (o.spcAft != null) putOrdered(pp, C.fromXml(d, '<a:spcAft><a:spcPts val="' + Math.round(o.spcAft * 100) + '"/></a:spcAft>'), ORD_P);
    if (o.bu) {
      var BU = ['buNone', 'buAutoNum', 'buChar', 'buBlip'], el;
      if (o.bu === 'none') el = C.fromXml(d, '<a:buNone/>');
      else if (o.bu === 'num') { el = C.fromXml(d, '<a:buAutoNum type="' + esc(o.buNum || 'arabicPeriod') + '"/>'); }
      else el = C.fromXml(d, '<a:buChar char="' + esc(o.buChar || '•') + '"/>');
      if (o.bu !== 'none') { if (!pp.hasAttribute('marL') || pp.getAttribute('marL') === '0') { pp.setAttribute('marL', '342900'); pp.setAttribute('indent', '-342900'); } putOrdered(pp, C.fromXml(d, '<a:buFont typeface="' + esc(o.bu === 'num' ? (o.buFont || '+mj-lt') : (o.buFont || 'Arial')) + '"/>'), ORD_P); }
      putOrdered(pp, el, ORD_P, BU);
    }
  }
  function paragraphsOf(sp) { var tb = kid(sp, 'txBody') || (sp.localName === 'tc' ? sp : null); return tb ? kids(tb, 'p') : []; }
  // terapkan ke seluruh bentuk, atau ke daftar run bila ada pilihan teks
  function formatShape(pkg, sp, o, para) {
    paragraphsOf(sp).forEach(function (p) { if (para) fmtPara(p, para); if (o) { kids(p).forEach(function (r) { if (r.localName === 'r' || r.localName === 'fld' || r.localName === 'endParaRPr') fmtRun(r, o); }); if (!kid(p, 'endParaRPr') && o.sz != null) { var e = C.fromXml(p.ownerDocument, '<a:endParaRPr lang="en-US"/>'); p.appendChild(e); fmtRun(e, o); } } });
    pkg.touch(sp);
  }
  // pisahkan run pada batas pilihan; kembalikan run yang tercakup
  function splitRun(rn, off) { // pecah run pada offset karakter, kembalikan run kanan
    var t = kid(rn, 't'), s = t.textContent; if (off <= 0 || off >= s.length) return null;
    var c = rn.cloneNode(true); t.textContent = s.slice(0, off); kid(c, 't').textContent = s.slice(off);
    rn.parentNode.insertBefore(c, rn.nextSibling); return c;
  }
  function runsInRange(pkg, sp, a, b) {
    // a,b = {pi, ri, off}, urutan sesuai dokumen
    var ps = paragraphsOf(sp), out = [];
    for (var pi = a.pi; pi <= b.pi; pi++) {
      var rs = kids(ps[pi]).filter(function (r) { return r.localName === 'r' || r.localName === 'fld'; });
      for (var ri = (pi === a.pi ? a.ri : 0); ri <= (pi === b.pi ? b.ri : rs.length - 1); ri++) {
        var rn = rs[ri]; if (!rn) continue; var len = kid(rn, 't').textContent.length, from = (pi === a.pi && ri === a.ri) ? a.off : 0, to = (pi === b.pi && ri === b.ri) ? b.off : len;
        var target = rn;
        if (to < len) splitRun(rn, to);
        if (from > 0) target = splitRun(rn, from) || rn;
        if (to > from || len === 0) out.push(target);
      }
    }
    pkg.touch(sp); return out;
  }

  // ---------- kembalikan hasil sunting DOM ke XML ----------
  function stripZW(s) { return s.replace(/​/g, ''); }
  function commitBox(pkg, box) {
    var sp = box.__sp, tb = kid(sp, 'txBody') || (sp.localName === 'tc' ? sp : null); if (!tb) return false;
    var d = tb.ownerDocument, before = C.ser(tb), oldPs = kids(tb, 'p'), used = [], newPs = [], lastP = null;
    var divs = Array.prototype.filter.call(box.children, function (c) { return c.tagName === 'DIV'; });
    if (!divs.length) divs = [box];
    divs.forEach(function (div) {
      var p = div.__pn, fresh = false;
      if (!p || used.indexOf(p) >= 0) { fresh = true; p = d.createElementNS(NS.a, 'a:p'); if (lastP) { var pp = kid(lastP, 'pPr'); if (pp) p.appendChild(pp.cloneNode(true)); var e = kid(lastP, 'endParaRPr'); if (e) p.appendChild(e.cloneNode(true)); } }
      used.push(p); newPs.push(p);
      var pPr = kid(p, 'pPr'), endR = kid(p, 'endParaRPr'), tpl = null;
      var firstOld = kids(p).filter(function (r) { return r.localName === 'r' || r.localName === 'fld'; })[0];
      // kumpulkan run baru
      var out = [];
      function tplRun() { var last = out[out.length - 1]; return last || firstOld || null; }
      function mkRun(text, from) {
        var r;
        if (from && (from.localName === 'r')) r = from.cloneNode(true);
        else { r = d.createElementNS(NS.a, 'a:r'); var rp = endR ? endR.cloneNode(true) : (firstOld && kid(firstOld, 'rPr') ? kid(firstOld, 'rPr').cloneNode(true) : d.createElementNS(NS.a, 'a:rPr')); if (rp.localName !== 'rPr') { var n = d.createElementNS(NS.a, 'a:rPr'); while (rp.firstChild) n.appendChild(rp.firstChild); for (var i = 0; i < rp.attributes.length; i++) n.setAttribute(rp.attributes[i].name, rp.attributes[i].value); rp = n; } r.appendChild(rp); r.appendChild(d.createElementNS(NS.a, 'a:t')); }
        var t = kid(r, 't'); if (!t) { t = d.createElementNS(NS.a, 'a:t'); r.appendChild(t); } t.textContent = text0(text); return r;
        function text0(s) { return s; }
      }
      var srcOf = new Map();
      function walk(node) {
        node.childNodes.forEach(function (ch) {
          if (ch.nodeType === 3) { var t = stripZW(ch.nodeValue); if (t) { var prev = out[out.length - 1], r = mkRun(t, prev || firstOld); out.push(r); } return; }
          if (ch.nodeType !== 1) return;
          if (ch.classList && (ch.classList.contains('bu'))) return;
          if (ch.__mn) { out.push(ch.__mn.ownerDocument === d ? ch.__mn.cloneNode(true) : d.importNode(ch.__mn, true)); return; }
          if (ch.tagName === 'BR') { if (!ch.nextSibling && !ch.previousSibling) return; var br = d.createElementNS(NS.a, 'a:br'); var lr = out[out.length - 1] || firstOld; var rpb = lr && kid(lr, 'rPr'); if (rpb) br.appendChild(rpb.cloneNode(true)); out.push(br); return; }
          if (ch.__rn && !ch.__used) {
            ch.__used = true; var t2 = stripZW(ch.textContent);
            if (ch.__rn.localName === 'fld') { var f = ch.__rn.cloneNode(true); out.push(f); return; }
            if (t2 || ch.childNodes.length === 0 && false) out.push(mkRun(t2, ch.__rn));
            return;
          }
          if (ch.tagName === 'DIV') return;
          walk(ch);
        });
      }
      walk(div);
      divs.forEach(function () { });
      // hapus run lama
      kids(p).forEach(function (r) { if (r.localName === 'r' || r.localName === 'fld' || r.localName === 'br' || (g.OXMATH && g.OXMATH.isMath(r))) p.removeChild(r); });
      var ref = kid(p, 'endParaRPr');
      out.forEach(function (r) { p.insertBefore(r, ref); });
      lastP = p;
      // bersihkan penanda
      div.querySelectorAll('span').forEach(function (s) { s.__used = false; });
    });
    // gantikan paragraf
    oldPs.forEach(function (p) { if (tb.contains(p)) tb.removeChild(p); });
    newPs.forEach(function (p) { tb.appendChild(p); });
    var after = C.ser(tb);
    if (after !== before) { pkg.touch(tb); return true; }
    return false;
  }

  // ---------- catatan ----------
  function ensureNotesMaster(pkg) {
    var pr = pkg.xml('ppt/presentation.xml'), nm = pth(pr.documentElement, 'notesMasterIdLst/notesMasterId');
    if (nm) { var r = pkg.relBy('ppt/presentation.xml', nm.getAttributeNS(NS.r, 'id')); return r.target; }
    var path = 'ppt/notesMasters/notesMaster1.xml', thPath = freePath(pkg, 'ppt/theme', 'theme', 'xml');
    var mr = pkg.relOfType('ppt/presentation.xml', 'slideMaster')[0], th = pkg.relOfType(mr.target, 'theme')[0];
    pkg.addPart(thPath, C.ser(pkg.xml(th.target)), 'application/vnd.openxmlformats-officedocument.theme+xml');
    var xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<p:notesMaster ' + NSD + '><p:cSld><p:bg><p:bgRef idx="1001"><a:schemeClr val="bg1"/></p:bgRef></p:bg><p:spTree>' + GRP +
      '<p:sp><p:nvSpPr><p:cNvPr id="2" name="Slide Image Placeholder 1"/><p:cNvSpPr><a:spLocks noGrp="1" noRot="1" noChangeAspect="1"/></p:cNvSpPr><p:nvPr><p:ph type="sldImg" idx="2"/></p:nvPr></p:nvSpPr><p:spPr><a:xfrm><a:off x="685800" y="1143000"/><a:ext cx="5486400" cy="3086100"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/><a:ln w="12700"><a:solidFill><a:prstClr val="black"/></a:solidFill></a:ln></p:spPr></p:sp>' +
      '<p:sp><p:nvSpPr><p:cNvPr id="3" name="Notes Placeholder 2"/><p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr><p:nvPr><p:ph type="body" sz="quarter" idx="3"/></p:nvPr></p:nvSpPr><p:spPr><a:xfrm><a:off x="685800" y="4400550"/><a:ext cx="5486400" cy="3600450"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr><p:txBody><a:bodyPr vert="horz" lIns="91440" tIns="45720" rIns="91440" bIns="45720" rtlCol="0"/><a:lstStyle/><a:p><a:pPr lvl="0"/><a:r><a:rPr lang="en-US"/><a:t>Click to edit Master text styles</a:t></a:r></a:p></p:txBody></p:sp>' +
      '</p:spTree></p:cSld><p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/><p:notesStyle><a:lvl1pPr marL="0" algn="l" defTabSz="914400" rtl="0" eaLnBrk="1" latinLnBrk="0" hangingPunct="1"><a:defRPr sz="1200" kern="1200"><a:solidFill><a:schemeClr val="tx1"/></a:solidFill><a:latin typeface="+mn-lt"/><a:ea typeface="+mn-ea"/><a:cs typeface="+mn-cs"/></a:defRPr></a:lvl1pPr></p:notesStyle></p:notesMaster>';
    pkg.addPart(path, xml, CT + 'notesMaster+xml'); pkg.addRel(path, 'theme', thPath);
    var rid = pkg.addRel('ppt/presentation.xml', 'notesMaster', path);
    var lst = C.fromXml(pr, '<p:notesMasterIdLst><p:notesMasterId/></p:notesMasterIdLst>'); kid(lst, 'notesMasterId').setAttributeNS(NS.r, 'r:id', rid);
    var after = pth(pr.documentElement, 'sldMasterIdLst'); after.parentNode.insertBefore(lst, after.nextSibling); pkg.touch(pr);
    return path;
  }
  function notesSp(pkg, slidePath) {
    var nr = pkg.relOfType(slidePath, 'notesSlide')[0]; if (!nr) return null;
    var nd = pkg.xml(nr.target), found = null;
    kids(tree(nd), 'sp').forEach(function (s) { var p = X.phOf(s); if (p && at(p, 'type') === 'body') found = s; });
    return found;
  }
  function getNotes(pkg, slidePath) { var sp = notesSp(pkg, slidePath); return sp ? paragraphsOf(sp).map(X.textOf).join('\n') : ''; }
  function setNotes(pkg, slidePath, text) {
    var sp = notesSp(pkg, slidePath);
    if (!sp) {
      if (!text) return;
      var nm = ensureNotesMaster(pkg), path = freePath(pkg, 'ppt/notesSlides', 'notesSlide', 'xml');
      var xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<p:notes ' + NSD + '><p:cSld><p:spTree>' + GRP +
        '<p:sp><p:nvSpPr><p:cNvPr id="2" name="Slide Image Placeholder 1"/><p:cNvSpPr><a:spLocks noGrp="1" noRot="1" noChangeAspect="1"/></p:cNvSpPr><p:nvPr><p:ph type="sldImg"/></p:nvPr></p:nvSpPr><p:spPr/></p:sp>' +
        '<p:sp><p:nvSpPr><p:cNvPr id="3" name="Notes Placeholder 2"/><p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr><p:nvPr><p:ph type="body" idx="1"/></p:nvPr></p:nvSpPr><p:spPr/><p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:endParaRPr lang="en-US"/></a:p></p:txBody></p:sp></p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:notes>';
      pkg.addPart(path, xml, CT + 'notesSlide+xml'); pkg.addRel(path, 'notesMaster', nm); pkg.addRel(path, 'slide', slidePath); pkg.addRel(slidePath, 'notesSlide', path);
      sp = notesSp(pkg, slidePath);
    }
    var tb = kid(sp, 'txBody'), d = tb.ownerDocument;
    kids(tb, 'p').forEach(function (p) { tb.removeChild(p); });
    String(text).split('\n').forEach(function (line) { tb.appendChild(C.fromXml(d, line ? '<a:p><a:r><a:rPr lang="en-US"/><a:t>' + esc(line) + '</a:t></a:r></a:p>' : '<a:p><a:endParaRPr lang="en-US"/></a:p>')); });
    pkg.touch(tb);
  }

  // ---------- transisi ----------
  var TRANS = { none: null, fade: 'fade', push: 'push', wipe: 'wipe', split: 'split', cover: 'cover', uncover: 'pull', randomBars: 'randomBar', cut: 'cut', shape: 'circle', reveal: 'fade', morph: 'fade' };
  function getTransition(pkg, slidePath) {
    var d = pkg.xml(slidePath), root = d.documentElement, tr = kid(root, 'transition'), ac = kid(root, 'AlternateContent'), morph = false;
    if (ac) { var cho = kid(ac, 'Choice'); tr = pth(cho, 'transition'); if (tr && tr.getElementsByTagName('*').length && /morph/.test(C.ser(tr))) morph = true; if (!morph) tr = pth(ac, 'Fallback/transition') || tr; }
    if (!tr) return { type: 'none', dur: 0.7, adv: false, advTm: 5, click: true };
    var ty = 'none', ch = kids(tr)[0];
    if (morph) ty = 'morph'; else if (ch) { var n = ch.localName; ty = n === 'pull' ? 'uncover' : n === 'randomBar' ? 'randomBars' : n === 'circle' ? 'shape' : n; }
    var dur = tr.getAttributeNS('http://schemas.microsoft.com/office/powerpoint/2010/main', 'dur'); dur = dur ? +dur / 1000 : ({ slow: 1, med: 0.75, fast: 0.5 })[at(tr, 'spd', 'med')] || 0.75;
    return { type: ty, dur: dur, adv: tr.hasAttribute('advTm'), advTm: atn(tr, 'advTm', 5000) / 1000, click: at(tr, 'advClick', '1') !== '0', dir: ch && (ch.getAttribute('dir') || ch.getAttribute('thruBlk')) };
  }
  function setTransition(pkg, slidePath, o) {
    var d = pkg.xml(slidePath), root = d.documentElement;
    kids(root).forEach(function (c) { if (c.localName === 'transition' || (c.localName === 'AlternateContent' && /transition/.test(C.ser(c)))) root.removeChild(c); });
    if (o.type !== 'none' || o.adv) {
      var name = TRANS[o.type], inner = name ? '<p:' + name + (o.dir ? ' dir="' + o.dir + '"' : '') + '/>' : '';
      var at2 = ' spd="' + (o.dur >= 1 ? 'slow' : o.dur >= 0.75 ? 'med' : 'fast') + '"' + (o.click === false ? ' advClick="0"' : '') + (o.adv ? ' advTm="' + Math.round(o.advTm * 1000) + '"' : '');
      var xml;
      if (o.type === 'morph') xml = '<mc:AlternateContent xmlns:mc="' + NS.mc + '" xmlns:p14="http://schemas.microsoft.com/office/powerpoint/2010/main"><mc:Choice xmlns:p159="http://schemas.microsoft.com/office/powerpoint/2015/09/main" Requires="p159"><p:transition' + at2 + ' p14:dur="' + Math.round(o.dur * 1000) + '"><p159:morph option="byObject"/></p:transition></mc:Choice><mc:Fallback><p:transition' + at2 + '><p:fade/></p:transition></mc:Fallback></mc:AlternateContent>';
      else xml = '<mc:AlternateContent xmlns:mc="' + NS.mc + '"><mc:Choice xmlns:p14="http://schemas.microsoft.com/office/powerpoint/2010/main" Requires="p14"><p:transition' + at2 + ' p14:dur="' + Math.round(o.dur * 1000) + '">' + inner + '</p:transition></mc:Choice><mc:Fallback><p:transition' + at2 + '>' + inner + '</p:transition></mc:Fallback></mc:AlternateContent>';
      var el = C.fromXml(d, xml), ref = kid(root, 'timing') || kid(root, 'extLst');
      root.insertBefore(el, ref);
    }
    pkg.touch(d);
  }

  // ---------- tema, ukuran slide ----------
  var SCHEMES = {
    'Office': ['44546A', 'E7E6E6', '4472C4', 'ED7D31', 'A5A5A5', 'FFC000', '5B9BD5', '70AD47'],
    'Blue': ['17406D', 'DBEFF9', '0F6FC6', '009DD9', '0BD0D9', '10CF9B', '7CCA62', 'A5C249'],
    'Green': ['455F51', 'E3DED1', '549E39', '8AB833', 'C0CF3A', '029676', '4AB5C4', '0989B1'],
    'Red': ['505046', 'EEECE1', 'E84C22', 'FFBD47', 'B64926', 'FF8427', 'CC9900', 'B22600'],
    'Purple': ['632E62', 'E4DEEB', '92278F', '9B57D3', '755DD9', '665EB8', '45A5ED', '5982DB'],
    'Dark': ['2F2F2F', 'DDDDDD', '1C9FE2', 'F46E3A', '8CC63F', 'FDB913', 'A44CC0', 'E91E63']
  };
  function setThemeColors(pkg, name) {
    var s = SCHEMES[name]; if (!s) return;
    var mr = pkg.relOfType('ppt/presentation.xml', 'slideMaster'); mr.forEach(function (m) {
      var th = pkg.relOfType(m.target, 'theme')[0]; if (!th) return; var d = pkg.xml(th.target), cs = pth(d.documentElement, 'themeElements/clrScheme');
      ['dk2', 'lt2', 'accent1', 'accent2', 'accent3', 'accent4', 'accent5', 'accent6'].forEach(function (k, i) { var e = kid(cs, k); if (e) { while (e.firstChild) e.removeChild(e.firstChild); e.appendChild(C.fromXml(d, '<a:srgbClr val="' + s[i] + '"/>')); } });
      pkg.touch(d);
    });
    pkg.themeVer = (pkg.themeVer || 0) + 1;
  }
  function setThemeFonts(pkg, major, minor) {
    pkg.relOfType('ppt/presentation.xml', 'slideMaster').forEach(function (m) {
      var th = pkg.relOfType(m.target, 'theme')[0]; if (!th) return; var d = pkg.xml(th.target), fs = pth(d.documentElement, 'themeElements/fontScheme');
      var mj = pth(fs, 'majorFont/latin'), mn = pth(fs, 'minorFont/latin'); if (mj) mj.setAttribute('typeface', major); if (mn) mn.setAttribute('typeface', minor); pkg.touch(d);
    });
    pkg.themeVer = (pkg.themeVer || 0) + 1;
  }
  function setMasterBackground(pkg, hex) {
    pkg.relOfType('ppt/presentation.xml', 'slideMaster').forEach(function (m) {
      var d = pkg.xml(m.target), cs = pth(d.documentElement, 'cSld'), bg = kid(cs, 'bg'); if (bg) cs.removeChild(bg);
      cs.insertBefore(C.fromXml(d, '<p:bg><p:bgPr><a:solidFill><a:srgbClr val="' + hex + '"/></a:solidFill><a:effectLst/></p:bgPr></p:bg>'), cs.firstChild); pkg.touch(d);
    });
  }
  function setBackgroundStyle(pkg, style) {
    var dark = /^dark/.test(style), map = dark ? { bg1: 'dk1', tx1: 'lt1', bg2: 'dk2', tx2: 'lt2' } : { bg1: 'lt1', tx1: 'dk1', bg2: 'lt2', tx2: 'dk2' };
    pkg.relOfType('ppt/presentation.xml', 'slideMaster').forEach(function (m) {
      var d = pkg.xml(m.target), root = d.documentElement, cm = pth(root, 'clrMap'); for (var k in map) cm.setAttribute(k, map[k]);
      var cs = pth(root, 'cSld'), bg = kid(cs, 'bg'); if (bg) cs.removeChild(bg);
      cs.insertBefore(C.fromXml(d, '<p:bg><p:bgRef idx="1001"><a:schemeClr val="' + (/2$/.test(style) ? 'bg2' : 'bg1') + '"/></p:bgRef></p:bg>'), cs.firstChild); pkg.touch(d);
      pkg.relOfType(m.target, 'slideLayout').forEach(function (l) { var ld = pkg.xml(l.target), lc = pth(ld.documentElement, 'cSld'), lb = lc && kid(lc, 'bg'); if (lb) { lc.removeChild(lb); pkg.touch(ld); } });
    });
    pkg.themeVer = (pkg.themeVer || 0) + 1;
  }
  function setSlideSize(pkg, cx, cy) {
    var pr = pkg.xml('ppt/presentation.xml'), sz = pth(pr.documentElement, 'sldSz'), ox = atn(sz, 'cx', cx), oy = atn(sz, 'cy', cy), sx = cx / ox, sy = cy / oy;
    if (ox === cx && oy === cy) return;
    sz.setAttribute('cx', cx); sz.setAttribute('cy', cy); if (sz.hasAttribute('type')) sz.removeAttribute('type'); pkg.touch(pr);
    var parts = [];
    pkg.relOfType('ppt/presentation.xml', 'slideMaster').forEach(function (m) { parts.push(m.target); pkg.relOfType(m.target, 'slideLayout').forEach(function (l) { parts.push(l.target); }); });
    slidePaths(pkg).forEach(function (s) { parts.push(s); });
    parts.forEach(function (p) {
      var d = pkg.xml(p); if (!d) return; var all = d.getElementsByTagNameNS(NS.a, 'xfrm'), all2 = d.getElementsByTagNameNS(NS.p, 'xfrm'), list = Array.prototype.slice.call(all).concat(Array.prototype.slice.call(all2));
      list.forEach(function (x) {
        var inGrpPr = x.parentNode.localName === 'grpSpPr';
        var o = kid(x, 'off'), e = kid(x, 'ext'); if (o) { o.setAttribute('x', Math.round(atn(o, 'x', 0) * sx)); o.setAttribute('y', Math.round(atn(o, 'y', 0) * sy)); } if (e) { e.setAttribute('cx', Math.round(atn(e, 'cx', 0) * sx)); e.setAttribute('cy', Math.round(atn(e, 'cy', 0) * sy)); }
        // ruang anak grup tidak ikut diskalakan karena grup memetakannya sendiri
      });
      pkg.touch(d);
    });
  }

  // ---------- riwayat ----------
  var HIST_RE = /^(ppt\/presentation\.xml|ppt\/_rels\/presentation\.xml\.rels|\[Content_Types\]\.xml|ppt\/slides\/.*|ppt\/notesSlides\/.*|ppt\/comments\/.*|ppt\/commentAuthors\.xml|ppt\/notesMasters\/.*|ppt\/theme\/.*|ppt\/authors\.xml|ppt\/slideLayouts\/.*|ppt\/slideMasters\/.*)$/;
  function snapshot(pkg) { var s = { docs: {}, tv: pkg.themeVer || 0 }; Object.keys(pkg.text).forEach(function (p) { if (HIST_RE.test(p) && !pkg.docs[p]) s.docs[p] = pkg.text[p]; }); Object.keys(pkg.docs).forEach(function (p) {
      if (!HIST_RE.test(p)) return; var d = pkg.docs[p];
      // master, tata letak, dan tema jarang berubah, jadi hasil serialisasinya disimpan
      if (/^ppt\/(slideLayouts|slideMasters|theme)\//.test(p)) { if (d._serV !== (d._ver || 0) || d._ser == null) { d._ser = C.ser(d); d._serV = d._ver || 0; } s.docs[p] = d._ser; }
      else s.docs[p] = C.ser(d);
    }); return s; }
  function restore(pkg, s) {
    Object.keys(pkg.docs).concat(Object.keys(pkg.text)).forEach(function (p) { if (HIST_RE.test(p) && !(p in s.docs)) { delete pkg.docs[p]; delete pkg.dirty[p]; pkg.zip.remove(p); delete pkg.text[p]; } });
    Object.keys(s.docs).forEach(function (p) {
      if (!pkg.docs[p] && pkg.text[p] === s.docs[p]) return; // belum pernah diubah
      var d0 = pkg.docs[p]; if (d0 && d0._ser != null && d0._serV === (d0._ver || 0) && d0._ser === s.docs[p]) return;
      pkg.setXml(p, C.parse(s.docs[p]));
    });
    pkg.themes = {};
    pkg.themeVer = (pkg.themeVer || 0) + 1;
  }

  // ---------- ekspor ----------
  function reachable(pkg, over) {
    var seen = {}, q = ['/']; over = over || {};
    function walk(part) { // part: '' untuk akar
      var rp = part === '' ? '_rels/.rels' : C.relPathOf(part); var d = over[rp] ? C.parse(over[rp]) : pkg.xml(rp); if (!d) return;
      kids(d.documentElement, 'Relationship').forEach(function (r) {
        if (at(r, 'TargetMode') === 'External') return;
        var t = at(r, 'Target'), p = t.charAt(0) === '/' ? t.slice(1) : C.resolve(part === '' ? 'x' : part, t);
        if (seen[p]) return; seen[p] = 1; if (pkg.has(p)) walk(p);
      });
    }
    walk(''); return seen;
  }
  // relasi yang tidak lagi dirujuk (gambar, bagan, media, tautan dari objek yang sudah dihapus) dibuang saat ekspor
  function prunedRels(pkg) {
    var out = {}, RNS = C.NSMAP.r, ex = /\/(image|chart|media|video|audio|hyperlink|oleObject|package)$/;
    Object.keys(pkg.text).concat(Object.keys(pkg.docs)).forEach(function (p) {
      if (!/^ppt\/(slides|slideLayouts|slideMasters)\/[^/]+\.xml$/.test(p) || out[C.relPathOf(p)]) return;
      var d = pkg.xml(p), rd = pkg.xml(C.relPathOf(p)); if (!d || !rd) return;
      var used = {}, all = d.getElementsByTagName('*');
      for (var i = 0; i < all.length; i++) { var at2 = all[i].attributes; for (var j = 0; j < at2.length; j++) if (at2[j].namespaceURI === RNS || /^r:/.test(at2[j].name)) used[at2[j].value] = 1; }
      var cl = C.parse(C.ser(rd)), ch = false, isSlide = /^ppt\/slides\//.test(p);
      kids(cl.documentElement, 'Relationship').forEach(function (r) { var t = at(r, 'Type'); if ((ex.test(t) || isSlide && /\/slide$/.test(t)) && !used[at(r, 'Id')]) { cl.documentElement.removeChild(r); ch = true; } });
      if (ch) out[C.relPathOf(p)] = C.ser(cl);
    });
    return out;
  }
  function exportBytes(pkg) {
    var over = prunedRels(pkg), reach = reachable(pkg, over), ctDoc = pkg.xml('[Content_Types].xml'), clone = C.parse(C.ser(ctDoc)), root = clone.documentElement, keep = {};
    kids(root, 'Override').forEach(function (o) { var p = at(o, 'PartName').slice(1); if (!reach[p] && p !== 'ppt/presentation.xml') root.removeChild(o); });
    var skip = {};
    pkg.zip.forEach(function (p, f) { if (f.dir) return; if (p === '[Content_Types].xml' || p === '_rels/.rels') return; if (/\.rels$/.test(p)) { var part = p.replace(/_rels\//, '').replace(/\.rels$/, ''); if (!reach[part] && part !== 'ppt/presentation.xml') skip[p] = 1; return; } if (!reach[p]) skip[p] = 1; });
    pkg.exportOverride = { ct: C.ser(clone), skip: skip, replace: over };
    return pkg.toBytes();
  }


  // ---------- pakai ulang slide dari presentasi lain (Reuse Slides) ----------
  function ctInfo(pkg, path) {
    var d = pkg.xml('[Content_Types].xml'), ext = (path.split('.').pop() || '').toLowerCase(), r = { ct: null, ov: false };
    kids(d.documentElement, 'Override').forEach(function (o) { if (at(o, 'PartName') === '/' + path) { r.ct = at(o, 'ContentType'); r.ov = true; } });
    if (!r.ct) kids(d.documentElement, 'Default').forEach(function (o) { if ((at(o, 'Extension') || '').toLowerCase() === ext) r.ct = at(o, 'ContentType'); });
    return r;
  }
  function partData(pkg, path) {
    if (pkg.docs[path]) return C.ser(pkg.docs[path]);
    if (pkg.text[path] != null) return pkg.text[path];
    var f = pkg.zip.file(path); return f ? f.async('uint8array') : null;
  }
  function relsDoc() { return C.parse('<Relationships xmlns="' + NS.rel + '"/>'); }
  function addRelEl(d, id, type, target, ext) { var r = d.createElementNS(NS.rel, 'Relationship'); r.setAttribute('Id', id); r.setAttribute('Type', type); r.setAttribute('Target', target); if (ext) r.setAttribute('TargetMode', 'External'); d.documentElement.appendChild(r); }
  function copyPartTree(dst, src, sp, cache) {
    if (cache[sp]) return cache[sp];
    var data = partData(src, sp); if (data == null) return null;
    var i = sp.lastIndexOf('/'), dir = sp.slice(0, i), fn = sp.slice(i + 1), dot = fn.lastIndexOf('.'), ext = dot > 0 ? fn.slice(dot + 1) : 'bin', stem = (dot > 0 ? fn.slice(0, dot) : fn).replace(/\d+$/, '') || 'part';
    var np = freePath(dst, dir, stem, ext); cache[sp] = np;
    dst.zip.file(np, data); delete dst.text[np]; if (typeof data === 'string') dst.text[np] = data;
    var ci = ctInfo(src, sp); if (ci.ct) { if (ci.ov) dst.setOverride(np, ci.ct); else dst.ensureDefault(ext.toLowerCase(), ci.ct); }
    copyRels(dst, src, sp, np, cache, null);
    return np;
  }
  // salin berkas relasi; id tetap sama sehingga r:id di XML tetap sah
  function copyRels(dst, src, sp, np, cache, map) {
    var rd = src.xml(C.relPathOf(sp)); if (!rd) return [];
    var d = relsDoc(), dropped = [];
    kids(rd.documentElement, 'Relationship').forEach(function (r) {
      var type = at(r, 'Type', ''), tgt = at(r, 'Target', ''), ext = at(r, 'TargetMode') === 'External', id = at(r, 'Id');
      if (map) { var m = map(type, tgt, ext, id); if (m === false) { dropped.push(id); return; } if (typeof m === 'string') { addRelEl(d, id, type, C.relativeTo(np, m), false); return; } }
      if (ext) { addRelEl(d, id, type, tgt, true); return; }
      var c = copyPartTree(dst, src, C.resolve(sp, tgt), cache); if (!c) { dropped.push(id); return; }
      addRelEl(d, id, type, C.relativeTo(np, c), false);
    });
    dst.setXml(C.relPathOf(np), d); return dropped;
  }
  function registerMasters(dst, cache) {
    var pr = dst.xml('ppt/presentation.xml'), lst = pth(pr.documentElement, 'sldMasterIdLst'), used = [];
    kids(lst, 'sldMasterId').forEach(function (m) { used.push(atn(m, 'id', 0)); var r = dst.relBy('ppt/presentation.xml', m.getAttributeNS(NS.r, 'id')); var md = r && dst.xml(r.target); if (md) kids(pth(md.documentElement, 'sldLayoutIdLst'), 'sldLayoutId').forEach(function (l) { used.push(atn(l, 'id', 0)); }); });
    var next = Math.max.apply(null, used.concat([2147483647])) + 1;
    Object.keys(cache).forEach(function (k) {
      var np = cache[k]; if (!/\/slideMasters\/[^/]+\.xml$/.test(np)) return;
      var md = dst.xml(np); kids(pth(md.documentElement, 'sldLayoutIdLst'), 'sldLayoutId').forEach(function (l) { l.setAttribute('id', String(next + 1)); next++; }); dst.touch(md);
      var rid = dst.addRel('ppt/presentation.xml', 'slideMaster', np), m = C.mk(pr, 'p:sldMasterId', { id: next++ }); m.setAttributeNS(NS.r, 'r:id', rid); lst.appendChild(m);
      next++;
    });
    dst.touch(pr);
  }
  function importSlides(dst, src, indices, opts) {
    opts = opts || {}; var es = slideEntries(src), dls = layouts(dst), cache = {}, at0 = opts.after == null ? slideEntries(dst).length - 1 : opts.after, n = 0;
    indices.forEach(function (ix) {
      var e = es[ix]; if (!e) return; var sp = e.path, lr = src.relOfType(sp, 'slideLayout')[0], lay = null;
      if (opts.keepSource && lr) lay = copyPartTree(dst, src, lr.target, cache);
      else if (lr) {
        var sld = src.xml(lr.target), nm = at(pth(sld.documentElement, 'cSld'), 'name', ''), ty = at(sld.documentElement, 'type', '');
        var hit = dls.filter(function (l) { return l.name === nm; })[0] || (ty && dls.filter(function (l) { return l.type === ty; })[0]) || dls.filter(function (l) { return l.name === 'Title and Content'; })[0] || dls[0];
        lay = hit.path;
      }
      var np = freePath(dst, 'ppt/slides', 'slide', 'xml');
      mkSlideXmlHolder.xml = partData(src, sp);
      registerSlide(dst, np, lay, at0 + n);
      var dropped = copyRels(dst, src, sp, np, cache, function (type, tgt, ext) {
        if (/\/slideLayout$/.test(type)) return lay;
        if (/notesSlide$|\/comments$|commentAuthors|\/slide$/.test(type)) return false;
        return null;
      });
      var sd = dst.xml(np);
      if (dropped.length) { var all = Array.prototype.slice.call(sd.getElementsByTagName('*')); all.forEach(function (el) { for (var k = el.attributes.length - 1; k >= 0; k--) { var a = el.attributes[k]; if (a.namespaceURI === NS.r && dropped.indexOf(a.value) >= 0) { if (/^hlink/.test(el.localName)) { if (el.parentNode) el.parentNode.removeChild(el); return; } el.removeAttributeNS(NS.r, a.localName); } } }); dst.touch(sd); }
      try { var nt = getNotes(src, sp); if (nt) setNotes(dst, np, nt); } catch (e1) { }
      n++;
    });
    if (opts.keepSource) registerMasters(dst, cache);
    return n;
  }
  g.OXE = { importSlides: importSlides, newDeck: newDeck, slideEntries: slideEntries, slidePaths: slidePaths, layouts: layouts, layoutName: layoutName, addSlide: addSlide, duplicateSlide: duplicateSlide, deleteSlide: deleteSlide, moveSlide: moveSlide, setLayout: setLayout,
    xfOf: xfOf, setXfrm: setXfrm, addTextBox: addTextBox, addShape: addShape, addPicture: addPicture, addTable: addTable, tableOp: tableOp, tableSize: tableSize, removeNode: removeNode, duplicateNode: duplicateNode, reorder: reorder, setFill: setFill, setLine: setLine, setBackground: setBackground,
    fmtRun: fmtRun, fmtPara: fmtPara, formatShape: formatShape, runsInRange: runsInRange, paragraphsOf: paragraphsOf, runsOf: runsOf, commitBox: commitBox, getNotes: getNotes, setNotes: setNotes, getTransition: getTransition, setTransition: setTransition,
    SCHEMES: SCHEMES, setThemeColors: setThemeColors, setThemeFonts: setThemeFonts, setMasterBackground: setMasterBackground, setBackgroundStyle: setBackgroundStyle, setSlideSize: setSlideSize, addNode: addNode, snapshot: snapshot, restore: restore, putOrdered: putOrdered, ORD_R: ORD_R, ORD_SP: ORD_SP, FILLN: FILLN, ORD_P: ORD_P, exportBytes: exportBytes, nextShapeId: nextShapeId, tree: tree };
})(window);
