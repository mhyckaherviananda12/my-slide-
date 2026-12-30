// Mesin Slide Master: tata letak baru, ganda, hapus, ganti nama, placeholder, dan pemindahan
// format teks dari contoh di master ke gaya tingkat (txStyles atau lstStyle) supaya slide ikut berubah.
(function (g) {
  'use strict';
  var C = g.OXC, X = g.OX, E = g.OXE, kid = C.kid, kids = C.kids, pth = C.pth, at = C.at, atn = C.atn, NS = C.NSMAP;
  var CT = 'application/vnd.openxmlformats-officedocument.presentationml.';
  var NSD = 'xmlns:a="' + NS.a + '" xmlns:r="' + NS.r + '" xmlns:p="' + NS.p + '"';
  var GRP = '<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>';
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function isMaster(path) { return /\/slideMasters\//.test(path || ''); }
  function masterOf(pkg, path) { if (isMaster(path)) return path; var r = pkg.relOfType(path, 'slideMaster')[0]; return r && r.target; }
  function freePath(pkg, dir, base) { var i = 1; while (pkg.has(dir + '/' + base + i + '.xml') || pkg.text[dir + '/' + base + i + '.xml'] != null) i++; return dir + '/' + base + i + '.xml'; }
  function nextMasterId(pkg) {
    var pr = pkg.xml('ppt/presentation.xml'), m = 2147483647;
    kids(pth(pr.documentElement, 'sldMasterIdLst'), 'sldMasterId').forEach(function (e) {
      m = Math.max(m, atn(e, 'id', 0)); var r = pkg.relBy('ppt/presentation.xml', e.getAttributeNS(NS.r, 'id')), md = r && pkg.xml(r.target);
      if (md) kids(pth(md.documentElement, 'sldLayoutIdLst'), 'sldLayoutId').forEach(function (l) { m = Math.max(m, atn(l, 'id', 0)); });
    });
    return m + 1;
  }
  function usedBy(pkg, layoutPath) { return E.slidePaths(pkg).filter(function (p) { var r = pkg.relOfType(p, 'slideLayout')[0]; return r && r.target === layoutPath; }).length; }
  function nameOf(pkg, path) { var d = pkg.xml(path); return isMaster(path) ? 'Slide Master' : at(pth(d.documentElement, 'cSld'), 'name', 'Layout'); }
  function uniqueName(pkg, base) { var have = {}; E.layouts(pkg).forEach(function (l) { have[l.name] = 1; }); if (!have[base]) return base; var i = 1; while (have[i + '_' + base]) i++; return i + '_' + base; }

  function registerLayout(pkg, master, path, xml, afterLayout) {
    pkg.addPart(path, xml, CT + 'slideLayout+xml');
    var md = pkg.xml(master), lst = pth(md.documentElement, 'sldLayoutIdLst'), id = nextMasterId(pkg);
    if (!lst) { lst = C.mk(md, 'p:sldLayoutIdLst'); var cm = kid(md.documentElement, 'clrMap'); md.documentElement.insertBefore(lst, cm ? cm.nextSibling : null); }
    var rid = pkg.addRel(master, 'slideLayout', path), n = C.mk(md, 'p:sldLayoutId', { id: id }); n.setAttributeNS(NS.r, 'r:id', rid);
    var ref = null; if (afterLayout) kids(lst, 'sldLayoutId').forEach(function (l) { var r = pkg.relBy(master, l.getAttributeNS(NS.r, 'id')); if (r && r.target === afterLayout) ref = l.nextSibling; });
    lst.insertBefore(n, ref || kid(lst, 'extLst') || null); pkg.touch(md);
  }
  function addLayout(pkg, cur) {
    var master = masterOf(pkg, cur), md = pkg.xml(master), path = freePath(pkg, 'ppt/slideLayouts', 'slideLayout'), body = '', id = 2;
    kids(E.tree(md), 'sp').forEach(function (sp) {
      var ph = X.phOf(sp), t = ph && at(ph, 'type', 'obj'); if (!/^(title|dt|ftr|sldNum)$/.test(t || '')) return;
      var tb = kid(sp, 'txBody'), ps = tb ? kids(tb, 'p').map(C.ser).join('') : '<a:p/>';
      body += '<p:sp><p:nvSpPr><p:cNvPr id="' + id + '" name="' + esc(at(X.nvOf(sp) && kid(X.nvOf(sp), 'cNvPr'), 'name', 'Placeholder')) + '"/><p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr><p:nvPr><p:ph type="' + t + '"' + (t === 'title' ? '' : ' sz="' + at(ph, 'sz', 'quarter') + '" idx="' + (t === 'dt' ? 10 : t === 'ftr' ? 11 : 12) + '"') + '/></p:nvPr></p:nvSpPr><p:spPr/><p:txBody><a:bodyPr/><a:lstStyle/>' + ps + '</p:txBody></p:sp>'; id++;
    });
    var xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<p:sldLayout ' + NSD + ' preserve="1" userDrawn="1"><p:cSld name="' + esc(uniqueName(pkg, 'Custom Layout')) + '"><p:spTree>' + GRP + body + '</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>';
    registerLayout(pkg, master, path, xml, isMaster(cur) ? null : cur); pkg.addRel(path, 'slideMaster', master); return path;
  }
  function dupLayout(pkg, cur) {
    if (isMaster(cur)) return null; var master = masterOf(pkg, cur), d = pkg.xml(cur), nm = uniqueName(pkg, nameOf(pkg, cur)), path = freePath(pkg, 'ppt/slideLayouts', 'slideLayout');
    var cd = C.parse(C.ser(d)); pth(cd.documentElement, 'cSld').setAttribute('name', nm); cd.documentElement.setAttribute('preserve', '1');
    var xml = C.ser(cd); if (xml.indexOf('<?xml') !== 0) xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' + xml;
    registerLayout(pkg, master, path, xml, cur);
    var rd = pkg.xml(C.relPathOf(cur)); if (rd) pkg.setXml(C.relPathOf(path), C.parse(C.ser(rd))); // satu folder, jadi target relatif tetap sama
    return path;
  }
  function delLayout(pkg, cur) {
    if (isMaster(cur)) return 'The slide master cannot be deleted'; var n = usedBy(pkg, cur); if (n) return 'This layout is used by ' + n + ' slide' + (n > 1 ? 's' : '');
    var master = masterOf(pkg, cur), md = pkg.xml(master), lst = pth(md.documentElement, 'sldLayoutIdLst'), ls = kids(lst, 'sldLayoutId'); if (ls.length < 2) return 'A master needs at least one layout';
    ls.forEach(function (l) { var id = l.getAttributeNS(NS.r, 'id'), r = pkg.relBy(master, id); if (r && r.target === cur) { lst.removeChild(l); pkg.removeRel(master, id); } });
    pkg.touch(md); return null;
  }
  function rename(pkg, cur, name) {
    if (isMaster(cur)) { var tr = pkg.relOfType(cur, 'theme')[0], td = tr && pkg.xml(tr.target); if (td) { td.documentElement.setAttribute('name', name); pkg.touch(td); } return; }
    var d = pkg.xml(cur); pth(d.documentElement, 'cSld').setAttribute('name', name); pkg.touch(d);
  }

  // ---------- placeholder ----------
  var LV = '<a:p><a:pPr lvl="0"/><a:r><a:rPr lang="en-US"/><a:t>Click to edit Master text styles</a:t></a:r></a:p>' + ['Second', 'Third', 'Fourth', 'Fifth'].map(function (n, i) { return '<a:p><a:pPr lvl="' + (i + 1) + '"/><a:r><a:rPr lang="en-US"/><a:t>' + n + ' level</a:t></a:r></a:p>'; }).join('');
  var PHN = { obj: 'Content', body: 'Text', pic: 'Picture', chart: 'Chart', tbl: 'Table', media: 'Media', title: 'Title', dt: 'Date', ftr: 'Footer', sldNum: 'Slide Number' };
  function hasPh(pkg, path, type) { return kids(E.tree(pkg.xml(path)), 'sp').filter(function (s) { var p = X.phOf(s), t = p && at(p, 'type', 'obj'); return p && (t === type || (type === 'title' && t === 'ctrTitle')); })[0] || null; }
  function addPh(pkg, path, type, box) {
    var d = pkg.xml(path), tree = E.tree(d), sz = X.slideSize(pkg), id = E.nextShapeId(d), W = sz.cx, H = sz.cy, mas = isMaster(path), idx = 12;
    kids(tree, 'sp').forEach(function (s) { var p = X.phOf(s); if (p) idx = Math.max(idx, atn(p, 'idx', 0)); }); idx++;
    var std = { title: [0.07, 0.06, 0.86, 0.17], dt: [0.07, 0.92, 0.22, 0.06], ftr: [0.33, 0.92, 0.34, 0.06], sldNum: [0.71, 0.92, 0.22, 0.06], body: [0.07, 0.27, 0.86, 0.62] }[type] || [0.3, 0.3, 0.4, 0.45];
    var b = box || std.map(function (v, i) { return Math.round(v * (i % 2 ? H : W)); }), known = /^(title|dt|ftr|sldNum)$/.test(type);
    var inherit = !mas && known, xf = inherit ? '' : '<a:xfrm><a:off x="' + b[0] + '" y="' + b[1] + '"/><a:ext cx="' + b[2] + '" cy="' + b[3] + '"/></a:xfrm>' + (mas ? '<a:prstGeom prst="rect"><a:avLst/></a:prstGeom>' : '');
    var pa = type === 'obj' ? ' sz="half" idx="' + idx + '"' : type === 'title' ? ' type="title"' : known ? ' type="' + type + '" sz="' + (type === 'dt' ? 'half' : 'quarter') + '" idx="' + (mas ? { dt: 2, ftr: 3, sldNum: 4 }[type] : { dt: 10, ftr: 11, sldNum: 12 }[type]) + '"' : ' type="' + type + '"' + (mas && type === 'body' ? ' idx="1"' : ' sz="quarter" idx="' + idx + '"');
    var tx = type === 'title' ? '<a:p><a:r><a:rPr lang="en-US"/><a:t>Click to edit Master title style</a:t></a:r></a:p>' : (type === 'obj' || type === 'body') ? LV : type === 'sldNum' ? '<a:p><a:fld id="{B6F15528-21DE-4FAA-801E-634DDDAF4B2B}" type="slidenum"><a:rPr lang="en-US"/><a:t>‹#›</a:t></a:fld><a:endParaRPr lang="en-US"/></a:p>' : type === 'dt' ? '<a:p><a:fld id="{5BCAD085-E8A6-8845-BD4E-CB4CCA059FC4}" type="datetimeFigureOut"><a:rPr lang="en-US"/><a:t>1/1/2027</a:t></a:fld><a:endParaRPr lang="en-US"/></a:p>' : '<a:p><a:endParaRPr lang="en-US"/></a:p>';
    var ls = mas && /^(dt|ftr|sldNum)$/.test(type) ? '<a:lstStyle><a:lvl1pPr algn="' + (type === 'dt' ? 'l' : type === 'ftr' ? 'ctr' : 'r') + '"><a:defRPr sz="1200"><a:solidFill><a:schemeClr val="tx1"><a:tint val="75000"/></a:schemeClr></a:solidFill></a:defRPr></a:lvl1pPr></a:lstStyle>' : '<a:lstStyle/>';
    var sp = C.fromXml(d, '<p:sp ' + NSD + '><p:nvSpPr><p:cNvPr id="' + id + '" name="' + (PHN[type] || 'Content') + ' Placeholder ' + (id - 1) + '"/><p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr><p:nvPr><p:ph' + pa + '/></p:nvPr></p:nvSpPr><p:spPr>' + xf + '</p:spPr><p:txBody><a:bodyPr' + (mas && /^(dt|ftr|sldNum|title)$/.test(type) ? ' anchor="ctr"' : '') + '/>' + ls + tx + '</p:txBody></p:sp>');
    tree.insertBefore(sp, kid(tree, 'extLst')); pkg.touch(d); return sp;
  }
  function togglePh(pkg, path, types) {
    var ex = types.map(function (t) { return hasPh(pkg, path, t); }), d = pkg.xml(path);
    if (ex.some(Boolean)) { ex.forEach(function (s) { if (s) s.parentNode.removeChild(s); }); pkg.touch(d); return false; }
    types.forEach(function (t) { addPh(pkg, path, t); }); return true;
  }

  // ---------- format contoh dipindah ke gaya tingkat ----------
  var RA = ['sz', 'b', 'i', 'u', 'strike', 'cap', 'spc'], PA = ['algn', 'marL', 'indent'], FILLS = ['noFill', 'solidFill', 'gradFill'], BUS = ['buNone', 'buAutoNum', 'buChar', 'buBlip'];
  var PK = { lnSpc: ['lnSpc'], spcBef: ['spcBef'], spcAft: ['spcAft'], bu: BUS, buFont: ['buFontTx', 'buFont'], buClr: ['buClrTx', 'buClr'], buSz: ['buSzTx', 'buSzPct', 'buSzPts'] };
  function props(p) { // semua properti eksplisit pada satu paragraf contoh
    var out = [], pp = kid(p, 'pPr');
    if (pp) { PA.forEach(function (a) { if (pp.hasAttribute(a)) out.push({ k: 'P' + a, w: 'pa', a: a, v: pp.getAttribute(a), o: pp }); }); Object.keys(PK).forEach(function (k) { kids(pp).forEach(function (c) { if (PK[k].indexOf(c.localName) >= 0) out.push({ k: 'P' + k, w: 'pe', rm: PK[k], el: c, v: C.ser(c), o: pp }); }); }); }
    kids(p).forEach(function (r) {
      var rp = /^(r|fld)$/.test(r.localName) ? kid(r, 'rPr') : r.localName === 'endParaRPr' ? r : null; if (!rp) return;
      RA.forEach(function (a) { if (rp.hasAttribute(a)) out.push({ k: 'R' + a, w: 'ra', a: a, v: rp.getAttribute(a), o: rp }); });
      kids(rp).forEach(function (c) { var f = FILLS.indexOf(c.localName) >= 0; if (f || /^(latin|ea|cs)$/.test(c.localName)) out.push({ k: 'R' + (f ? 'fill' : c.localName), w: 're', rm: f ? E.FILLN : [c.localName], el: c, v: C.ser(c), o: rp }); });
    });
    return out;
  }
  function eachPh(pkg, path, fn) { var d = pkg.xml(path); if (d) kids(E.tree(d), 'sp').forEach(function (sp) { var ph = X.phOf(sp), tb = ph && kid(sp, 'txBody'); if (!tb) return; var id = at(kid(X.nvOf(sp), 'cNvPr'), 'id'); kids(tb, 'p').forEach(function (p) { fn(sp, ph, p, atn(kid(p, 'pPr'), 'lvl', 0), path + '|' + id); }); }); }
  function baseline(pkg, path) { var b = {}; eachPh(pkg, path, function (sp, ph, p, lvl, key) { props(p).forEach(function (q) { var k = key + '|' + lvl + '|' + q.k; (b[k] = b[k] || {})[q.v] = 1; }); }); return b; }
  function lvlOf(box, lvl, create) {
    var n = 'lvl' + (lvl + 1) + 'pPr', e = kid(box, n); if (e || !create) return e; e = box.ownerDocument.createElementNS(NS.a, 'a:' + n);
    var ref = null; kids(box).forEach(function (c) { var m = /^lvl(\d)pPr$/.exec(c.localName); if (!ref && ((m && +m[1] > lvl + 1) || c.localName === 'extLst')) ref = c; }); box.insertBefore(e, ref); return e;
  }
  function defR(l, create) { var e = kid(l, 'defRPr'); if (!e && create) { e = l.ownerDocument.createElementNS(NS.a, 'a:defRPr'); E.putOrdered(l, e, E.ORD_P); } return e; }
  function strip(l, q) { if (!l) return; if (q.w === 'pa') l.removeAttribute(q.a); else if (q.w === 'pe') kids(l).forEach(function (c) { if (q.rm.indexOf(c.localName) >= 0) l.removeChild(c); }); else { var r = defR(l); if (!r) return; if (q.w === 'ra') r.removeAttribute(q.a); else kids(r).forEach(function (c) { if (q.rm.indexOf(c.localName) >= 0) r.removeChild(c); }); } }
  function put(l, q) { if (q.w === 'pa') l.setAttribute(q.a, q.v); else if (q.w === 'pe') E.putOrdered(l, q.el.cloneNode(true), E.ORD_P, q.rm); else { var r = defR(l, true); if (q.w === 'ra') r.setAttribute(q.a, q.v); else E.putOrdered(r, q.el.cloneNode(true), E.ORD_R, q.rm); } }
  function hoist(pkg, path, base) {
    var d = pkg.xml(path), mas = isMaster(path), n = 0, jobs = []; if (!d) return 0;
    eachPh(pkg, path, function (sp, ph, p, lvl, key) { props(p).forEach(function (q) { var k = key + '|' + lvl + '|' + q.k; if (base[k] && base[k][q.v]) return; jobs.push({ sp: sp, ph: ph, lvl: lvl, q: q, k: k }); }); });
    jobs.forEach(function (j) {
      var tn = X.normType(at(j.ph, 'type')), tb = kid(j.sp, 'txBody'), own = kid(tb, 'lstStyle'), box = null;
      if (!own) { own = d.createElementNS(NS.a, 'a:lstStyle'); tb.insertBefore(own, kids(tb, 'p')[0] || null); }
      if (mas && (tn === 'title' || tn === 'body')) { var ts = pth(d.documentElement, 'txStyles'); box = ts && kid(ts, tn + 'Style'); if (box) strip(lvlOf(own, j.lvl), j.q); }
      put(lvlOf(box || own, j.lvl, true), j.q); delete base[j.k];
      if (j.q.w === 'pa' || j.q.w === 'ra') j.q.o.removeAttribute(j.q.a); else if (j.q.el.parentNode) j.q.el.parentNode.removeChild(j.q.el);
      n++;
    });
    if (n) pkg.touch(d); return n;
  }
  g.OXM = { isMaster: isMaster, masterOf: masterOf, addLayout: addLayout, dupLayout: dupLayout, delLayout: delLayout, rename: rename, nameOf: nameOf, usedBy: usedBy, hasPh: hasPh, addPh: addPh, togglePh: togglePh, baseline: baseline, hoist: hoist };
})(window);
