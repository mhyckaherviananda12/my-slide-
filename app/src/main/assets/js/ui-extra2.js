// Fitur tambahan gelombang 2: galeri tema desain, Merge Shapes, pemeriksa aksesibilitas, ejaan,
// eyedropper, dan tombol panduan pintar.
(function (g) {
  'use strict';
  var U = g.UI, $ = U.$, App = g.App, S = App.S, E = g.OXE, X = g.OX, C = g.OXC, G = g.OXG, RB = App.RB, kid = C.kid, kids = C.kids, at = C.at, atn = C.atn, pth = C.pth, esc = U.esc, NS = C.NSMAP;
  var btn = RB.btn, grp = RB.grp;
  var PXE = 9525;

  function wrapTab(tab, fn) { var o = RB.tabs[tab]; if (!o) return; RB.tabs[tab] = function () { var gs = o.apply(this, arguments) || []; return fn(gs) || gs; }; }
  function groupOf(gs, label) { var h = null; gs.forEach(function (gr) { var l = gr && gr.querySelector && gr.querySelector('.gl'); if (l && l.textContent === label) h = gr; }); return h; }

  // ================= galeri tema desain =================
  Object.assign(E.SCHEMES, {
    'Teal': ['1F3B4D', 'E8F1F2', '138D90', 'F6A04D', '5DB7DE', 'E85D75', '7A9E7E', '3D5A80'],
    'Ocean': ['10304A', 'E6EEF5', '1B6CA8', '2BB3C0', 'F2B134', 'EF6F6C', '5E8C61', '7E57C2'],
    'Sunset': ['3B1F2B', 'FBEDE4', 'E4572E', 'F3A712', 'A8C686', '669BBC', '29335C', 'DB2B39'],
    'Berry': ['3A1E3F', 'F5E9F2', 'B5179E', '7209B7', 'F72585', '4361EE', '4CC9F0', 'F4A261'],
    'Forest': ['1E3226', 'EEF2E6', '2D6A4F', '95D5B2', 'D4A373', '6C584C', '52796F', 'E9C46A'],
    'Graphite': ['262A33', 'D7DCE2', '4F9DDE', 'F2A541', '7CC6A4', 'E86A92', 'B39CD0', 'F2E863'],
    'Navy': ['0B1D3A', 'DCE6F2', '3E7CB1', 'F0B429', '81A4CD', 'E4572E', '7BC67E', 'C7A9E0'],
    'Sand': ['4A3F35', 'F4EFE6', 'B5835A', '6B8F71', 'D9A441', '8C5E58', '5D7B93', 'A3A380']
  });
  function sp(id, name, prst, x, y, w, h, fill, extra) {
    return '<p:sp xmlns:p="' + NS.p + '" xmlns:a="' + NS.a + '"><p:nvSpPr><p:cNvPr id="' + id + '" name="msDesign ' + name + '"/><p:cNvSpPr/><p:nvPr userDrawn="1"/></p:nvSpPr><p:spPr><a:xfrm' + (extra && extra.rot ? ' rot="' + extra.rot + '"' : '') + (extra && extra.fh ? ' flipH="1"' : '') + '><a:off x="' + Math.round(x) + '" y="' + Math.round(y) + '"/><a:ext cx="' + Math.round(w) + '" cy="' + Math.round(h) + '"/></a:xfrm><a:prstGeom prst="' + prst + '"><a:avLst/></a:prstGeom>' + fill + '<a:ln><a:noFill/></a:ln></p:spPr></p:sp>';
  }
  function sc(v, a) { return '<a:solidFill><a:schemeClr val="' + v + '">' + (a != null ? '<a:alpha val="' + a + '"/>' : '') + '</a:schemeClr></a:solidFill>'; }
  var DESIGNS = [
    { n: 'Office', scheme: 'Office', fonts: ['Calibri Light', 'Calibri'], style: 'light1', deco: function () { return []; } },
    { n: 'Band', scheme: 'Teal', fonts: ['Georgia', 'Calibri'], style: 'light1', deco: function (W, H) { return [['rect', 0, 0, W * 0.035, H, sc('accent1')], ['rect', W * 0.035, 0, W * 0.006, H, sc('accent2')]]; } },
    { n: 'Horizon', scheme: 'Ocean', fonts: ['Trebuchet MS', 'Trebuchet MS'], style: 'light1', deco: function (W, H) { return [['rect', 0, H * 0.93, W, H * 0.07, sc('accent1')], ['rect', 0, H * 0.915, W, H * 0.008, sc('accent2')]]; } },
    { n: 'Ribbon', scheme: 'Sunset', fonts: ['Verdana', 'Verdana'], style: 'light1', deco: function (W, H) { return [['rect', 0, 0, W, H * 0.045, sc('accent1')], ['rect', W * 0.82, H * 0.045, W * 0.18, H * 0.012, sc('accent2')]]; } },
    { n: 'Corners', scheme: 'Berry', fonts: ['Century Gothic', 'Century Gothic'], style: 'light1', deco: function (W, H) { return [['rtTriangle', W * 0.9, 0, W * 0.1, H * 0.17, sc('accent1'), { rot: 10800000, fh: 1 }], ['rtTriangle', 0, H * 0.85, W * 0.08, H * 0.15, sc('accent2')]]; } },
    { n: 'Circles', scheme: 'Forest', fonts: ['Cambria', 'Calibri'], style: 'light2', deco: function (W, H) { return [['ellipse', W * 0.78, H * 0.62, W * 0.36, W * 0.36, sc('accent1', 35000)], ['ellipse', W * 0.88, H * 0.5, W * 0.16, W * 0.16, sc('accent2', 45000)]]; } },
    { n: 'Slate', scheme: 'Graphite', fonts: ['Segoe UI', 'Segoe UI'], style: 'dark1', bg: '<a:gradFill rotWithShape="1"><a:gsLst><a:gs pos="0"><a:srgbClr val="2E3440"/></a:gs><a:gs pos="100000"><a:srgbClr val="1B1F27"/></a:gs></a:gsLst><a:lin ang="5400000" scaled="0"/></a:gradFill>', deco: function (W, H) { return [['rect', W * 0.06, H * 0.24, W * 0.12, H * 0.008, sc('accent1')]]; } },
    { n: 'Midnight', scheme: 'Navy', fonts: ['Arial', 'Arial'], style: 'dark1', bg: '<a:solidFill><a:srgbClr val="0B1D3A"/></a:solidFill>', deco: function (W, H) { return [['rect', 0, H * 0.96, W, H * 0.04, sc('accent1')], ['ellipse', W * -0.08, H * -0.15, W * 0.25, W * 0.25, sc('accent2', 25000)]]; } },
    { n: 'Paper', scheme: 'Sand', fonts: ['Garamond', 'Garamond'], style: 'light2', deco: function (W, H) { return [['rect', W * 0.04, H * 0.06, W * 0.004, H * 0.88, sc('accent1')], ['rect', W * 0.048, H * 0.06, W * 0.0015, H * 0.88, sc('accent1')]]; } }
  ];
  App.DESIGNS = DESIGNS;
  App.applyDesign = function (name) {
    var d = DESIGNS.filter(function (x) { return x.n === name; })[0]; if (!d) return false;
    var sz = X.slideSize(S.pkg), W = sz.cx, H = sz.cy;
    App.mutate(function () {
      E.setThemeColors(S.pkg, d.scheme); E.setThemeFonts(S.pkg, d.fonts[0], d.fonts[1]); E.setBackgroundStyle(S.pkg, d.style);
      S.pkg.relOfType('ppt/presentation.xml', 'slideMaster').forEach(function (m) {
        var md = S.pkg.xml(m.target), tree = E.tree(md);
        kids(tree).forEach(function (n) { var nv = X.nvOf(n), c = nv && kid(nv, 'cNvPr'); if (c && /^msDesign /.test(at(c, 'name', ''))) tree.removeChild(n); });
        if (d.bg) { var cs = pth(md.documentElement, 'cSld'), bg = kid(cs, 'bg'); if (bg) cs.removeChild(bg); cs.insertBefore(C.fromXml(md, '<p:bg xmlns:p="' + NS.p + '" xmlns:a="' + NS.a + '"><p:bgPr>' + d.bg + '<a:effectLst/></p:bgPr></p:bg>'), cs.firstChild); }
        var first = kids(tree).filter(function (n) { return !/^(nvGrpSpPr|grpSpPr|extLst)$/.test(n.localName); })[0] || null;
        d.deco(W, H).forEach(function (s, i) { var id = E.nextShapeId(md); tree.insertBefore(C.fromXml(md, sp(id, d.n + ' ' + (i + 1), s[0], s[1], s[2], s[3], s[4], s[5], s[6])), first); });
        S.pkg.touch(md);
        // tata letak judul memperlihatkan bentuk master
        S.pkg.relOfType(m.target, 'slideLayout').forEach(function (l) { var ld = S.pkg.xml(l.target); if (ld && ld.documentElement.getAttribute('showMasterSp') === '0' && d.deco(W, H).length) { ld.documentElement.removeAttribute('showMasterSp'); S.pkg.touch(ld); } });
      });
    });
    S.pkg.themes = {}; App.redrawAll(); App.rebuildThumbs(); return true;
  };
  function designTile(d) {
    var sch = E.SCHEMES[d.scheme], dark = /^dark/.test(d.style), bg = dark ? (d.n === 'Midnight' ? '#0B1D3A' : '#262A33') : (d.style === 'light2' ? '#' + sch[1] : '#ffffff'), tx = dark ? '#ffffff' : '#' + sch[0];
    var W = 120, H = 68, parts = d.deco(W, H).map(function (s) {
      var col = /accent2/.test(s[5]) ? sch[3] : sch[2], al = /alpha val="(\d+)"/.exec(s[5]), op = al ? +al[1] / 1e5 : 1;
      var r = s[0] === 'ellipse' ? 'border-radius:50%;' : '', clip = s[0] === 'rtTriangle' ? (s[6] ? 'clip-path:polygon(0 0,100% 0,100% 100%);' : 'clip-path:polygon(0 0,0 100%,100% 100%);') : '';
      return '<i style="position:absolute;left:' + s[1] + 'px;top:' + s[2] + 'px;width:' + s[3] + 'px;height:' + s[4] + 'px;background:#' + col + ';opacity:' + op + ';' + r + clip + '"></i>';
    }).join('');
    return '<div class="dtile" style="position:relative;width:' + W + 'px;height:' + H + 'px;overflow:hidden;background:' + bg + ';border-radius:3px">' + parts + '<b style="position:absolute;left:14px;top:20px;font:600 15px ' + d.fonts[0] + ',sans-serif;color:' + tx + '">Aa</b><span style="position:absolute;left:14px;top:42px;display:flex;gap:2px">' + sch.slice(2, 6).map(function (c) { return '<i style="width:9px;height:6px;background:#' + c + '"></i>'; }).join('') + '</span></div>';
  }
  function themesGallery(anchor) {
    U.openPop(anchor, function (p, close) {
      p.appendChild(U.el('h4', null, 'Themes'));
      var gr = U.el('div'); gr.style.cssText = 'display:grid;grid-template-columns:repeat(3,auto);gap:8px;padding:4px';
      DESIGNS.forEach(function (d) { var b = U.el('button', 'mi dthm', designTile(d) + '<span style="display:block;text-align:center;font-size:12px;margin-top:3px">' + d.n + '</span>'); b.style.cssText = 'display:block;padding:4px;height:auto'; b.title = d.n; b.onclick = function () { close(); App.applyDesign(d.n); U.toast('Theme ' + d.n + ' applied', 'Undo', App.undo); }; gr.appendChild(b); });
      p.appendChild(gr);
    });
  }
  wrapTab('design', function (gs) { var t = groupOf(gs, 'Themes'); if (t) { var it = t.querySelector('.items'); it.insertBefore(btn('Themes', 'theme', themesGallery, { big: true, car: true }), it.firstChild); } });

  // ================= Merge Shapes =================
  var svgNS = 'http://www.w3.org/2000/svg', probe = null;
  function probePath(d) { if (!probe) { probe = document.createElementNS(svgNS, 'svg'); probe.setAttribute('style', 'position:absolute;left:-9999px;top:0;width:1px;height:1px'); document.body.appendChild(probe); } var p = document.createElementNS(svgNS, 'path'); p.setAttribute('d', d); probe.appendChild(p); return p; }
  function rdp(pts, eps) {
    if (pts.length < 3) return pts; var a = pts[0], b = pts[pts.length - 1], dmax = 0, idx = 0, dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
    for (var i = 1; i < pts.length - 1; i++) { var d = Math.abs(dy * pts[i][0] - dx * pts[i][1] + b[0] * a[1] - b[1] * a[0]) / L; if (d > dmax) { dmax = d; idx = i; } }
    if (dmax > eps) { var l = rdp(pts.slice(0, idx + 1), eps), r = rdp(pts.slice(idx), eps); return l.slice(0, -1).concat(r); }
    return [a, b];
  }
  function ringsOf(n) {
    var f = X.effXfrm(n, S.r.ctx); if (!f) return [];
    var w = f.cx / PXE, h = f.cy / PXE, prst = pth(n, 'spPr/prstGeom'), cust = pth(n, 'spPr/custGeom'), av = {};
    [prst, cust].forEach(function (gm) { if (gm) kids(kid(gm, 'avLst'), 'gd').forEach(function (gd) { var m = /val\s+(-?\d+)/.exec(at(gd, 'fmla', '')); if (m) av[at(gd, 'name')] = +m[1]; }); });
    var geo = cust ? G.custPath(cust, w, h, av) : G.preset(prst ? at(prst, 'prst', 'rect') : 'rect', w, h, av); if (!geo) return [];
    var d = geo.paths ? geo.paths.filter(function (p) { return p.fill !== 'none'; }).map(function (p) { return p.d; }).join('') : geo.d;
    var cx = w / 2, cy = h / 2, a = (f.rot || 0) * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a), ox = f.x / PXE, oy = f.y / PXE, out = [];
    d.split(/(?=M)/).forEach(function (sub) {
      if (!/[LCQAZlcqaz]/.test(sub)) return; var p = probePath(sub), L = 0; try { L = p.getTotalLength(); } catch (e) { }
      if (!L) { p.remove(); return; } var n2 = Math.max(12, Math.min(2000, Math.ceil(L / 0.5))), pts = [];
      for (var i = 0; i <= n2; i++) { var q = p.getPointAtLength(L * i / n2); pts.push([q.x, q.y]); } p.remove();
      // cincin tertutup: pecah di titik terjauh supaya penyederhanaan tidak meruntuhkan cincin
      var last = pts[pts.length - 1]; if (Math.hypot(last[0] - pts[0][0], last[1] - pts[0][1]) < 0.01) pts.pop();
      var far = 0, fd = -1; pts.forEach(function (q, i) { var dd = Math.hypot(q[0] - pts[0][0], q[1] - pts[0][1]); if (dd > fd) { fd = dd; far = i; } });
      if (far > 0) { var h1 = rdp(pts.slice(0, far + 1), 0.15), h2 = rdp(pts.slice(far).concat([pts[0]]), 0.15); pts = h1.slice(0, -1).concat(h2.slice(0, -1)); }
      pts = pts.map(function (q) { var x = q[0], y = q[1]; if (f.fh) x = w - x; if (f.fv) y = h - y; x -= cx; y -= cy; return [ox + cx + x * ca - y * sa, oy + cy + x * sa + y * ca]; });
      if (pts.length >= 3) out.push(pts);
    });
    return out;
  }
  function geomOf(n) { var rs = ringsOf(n), PC = g.polygonClipping, geom = null; rs.forEach(function (r) { geom = geom ? PC.xor(geom, [[r]]) : [[r]]; }); return geom || []; }
  function pathXml(mp, bx, by) {
    return mp.map(function (poly) { return poly.map(function (ring) { var r = ring.slice(); if (r.length > 1 && r[0][0] === r[r.length - 1][0] && r[0][1] === r[r.length - 1][1]) r.pop(); return r.map(function (q, i) { return '<a:' + (i ? 'lnTo' : 'moveTo') + '><a:pt x="' + Math.round((q[0] - bx) * PXE) + '" y="' + Math.round((q[1] - by) * PXE) + '"/></a:' + (i ? 'lnTo' : 'moveTo') + '>'; }).join('') + '<a:close/>'; }).join(''); }).join('');
  }
  function bboxOf(mp) { var x1 = 1e18, y1 = 1e18, x2 = -1e18, y2 = -1e18; mp.forEach(function (poly) { poly.forEach(function (ring) { ring.forEach(function (q) { x1 = Math.min(x1, q[0]); y1 = Math.min(y1, q[1]); x2 = Math.max(x2, q[0]); y2 = Math.max(y2, q[1]); }); }); }); return { x: x1, y: y1, w: x2 - x1, h: y2 - y1 }; }
  function makeShape(doc, src, mp, idx) {
    var b = bboxOf(mp), id = E.nextShapeId(doc), cx = Math.max(1, Math.round(b.w * PXE)), cy = Math.max(1, Math.round(b.h * PXE));
    var spPr = kid(src, 'spPr'), keep = spPr ? kids(spPr).filter(function (k) { return !/^(xfrm|prstGeom|custGeom)$/.test(k.localName); }).map(C.ser).join('') : '';
    var style = kid(src, 'style'), tb = idx === 0 ? kid(src, 'txBody') : null;
    var x = '<p:sp xmlns:p="' + NS.p + '" xmlns:a="' + NS.a + '"><p:nvSpPr><p:cNvPr id="' + id + '" name="Freeform ' + id + '"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="' + Math.round(b.x * PXE) + '" y="' + Math.round(b.y * PXE) + '"/><a:ext cx="' + cx + '" cy="' + cy + '"/></a:xfrm><a:custGeom><a:avLst/><a:gdLst/><a:ahLst/><a:cxnLst/><a:rect l="l" t="t" r="r" b="b"/><a:pathLst><a:path w="' + cx + '" h="' + cy + '">' + pathXml(mp, b.x, b.y) + '</a:path></a:pathLst></a:custGeom>' + keep + '</p:spPr>' + (style ? C.ser(style) : '') + (tb ? C.ser(tb) : '<p:txBody><a:bodyPr rtlCol="0" anchor="ctr"/><a:lstStyle/><a:p><a:pPr algn="ctr"/><a:endParaRPr lang="en-US" dirty="0"/></a:p></p:txBody>') + '</p:sp>';
    return C.fromXml(doc, x);
  }
  App.mergeShapes = function (op) {
    var PC = g.polygonClipping; if (!PC) { U.toast('Merge Shapes is not available'); return 0; }
    var nodes = S.sel.filter(function (n) { return n.localName === 'sp'; });
    if (nodes.length < 2) { U.toast('Select two or more shapes to merge'); return 0; }
    var geoms = nodes.map(geomOf).filter(function (gm) { return gm.length; }); if (geoms.length < 2) { U.toast('These shapes cannot be merged'); return 0; }
    var res = [];
    try {
      if (op === 'union') res = [PC.union.apply(null, geoms)];
      else if (op === 'combine') res = [PC.xor.apply(null, geoms)];
      else if (op === 'intersect') res = [PC.intersection.apply(null, geoms)];
      else if (op === 'subtract') res = [PC.difference.apply(null, geoms)];
      else if (op === 'fragment') {
        var pieces = [geoms[0]];
        geoms.slice(1).forEach(function (s) { var np = [], cover = PC.union.apply(null, pieces.length > 1 ? pieces : [pieces[0], pieces[0]]); pieces.forEach(function (p) { np.push(PC.intersection(p, s)); np.push(PC.difference(p, s)); }); np.push(PC.difference(s, cover)); pieces = np; });
        res = []; pieces.forEach(function (mp) { mp.forEach(function (poly) { res.push([poly]); }); });
      }
    } catch (e) { console.error(e); U.toast('Merge failed for these shapes'); return 0; }
    res = res.filter(function (mp) { return mp && mp.length && bboxOf(mp).w > 0.5 && bboxOf(mp).h > 0.5; });
    if (!res.length) { U.toast('The shapes do not overlap'); return 0; }
    var made = [];
    App.mutate(function () {
      var first = nodes[0], par = first.parentNode, doc = first.ownerDocument;
      res.forEach(function (mp, i) { var n = makeShape(doc, first, mp, i); par.insertBefore(n, first); made.push(n); });
      nodes.forEach(function (n) { if (n.parentNode) n.parentNode.removeChild(n); });
      S.pkg.touch(doc);
    });
    App.redrawAll(); App.select(made); App.refreshThumb && App.refreshThumb();
    return made.length;
  };
  function mergeMenu(anchor) {
    U.menu(anchor, [{ h: 'Merge Shapes' }, { t: 'Union', ic: 'merge', fn: function () { App.mergeShapes('union'); } }, { t: 'Combine', ic: 'merge', fn: function () { App.mergeShapes('combine'); } }, { t: 'Fragment', ic: 'merge', fn: function () { App.mergeShapes('fragment'); } }, { t: 'Intersect', ic: 'merge', fn: function () { App.mergeShapes('intersect'); } }, { t: 'Subtract', ic: 'merge', fn: function () { App.mergeShapes('subtract'); } }]);
  }
  wrapTab('shapefmt', function (gs) { var t = groupOf(gs, 'Insert Shapes'); var b = btn('Merge Shapes', 'merge', mergeMenu, { big: true, car: true }); if (t) t.querySelector('.items').appendChild(b); else gs.unshift(grp('Insert Shapes', [b])); });

  // ================= aksesibilitas =================
  function cnv(n) { var nv = X.nvOf(n); return nv && kid(nv, 'cNvPr'); }
  function isDecorative(c) { return !!c && /decorative[^>]*val="1"/.test(C.ser(c)); }
  function titleOf(doc) { var t = ''; kids(E.tree(doc), 'sp').forEach(function (s) { var ph = X.phOf(s), ty = ph && at(ph, 'type', ''); if (ty === 'title' || ty === 'ctrTitle') { var tx = Array.prototype.map.call(s.getElementsByTagNameNS(NS.a, 't'), function (x) { return x.textContent; }).join('').trim(); if (tx) t = tx; } }); return t; }
  App.checkAccessibility = function () {
    var out = [], titles = {};
    E.slidePaths(S.pkg).forEach(function (p, si) {
      var d = S.pkg.xml(p); if (!d) return; var tree = E.tree(d), t = titleOf(d);
      if (!t) out.push({ kind: 'title', slide: si, msg: 'Missing slide title' }); else (titles[t.toLowerCase()] = titles[t.toLowerCase()] || []).push(si);
      var all = tree.getElementsByTagName('*');
      for (var i = 0; i < all.length; i++) {
        var n = all[i], ln = n.localName; if (n.namespaceURI !== NS.p || !/^(pic|graphicFrame|grpSp)$/.test(ln)) continue;
        var c = cnv(n); if (!c || isDecorative(c)) continue;
        if (ln === 'graphicFrame' && n.getElementsByTagNameNS(NS.a, 'tbl').length) {
          var tp = n.getElementsByTagNameNS(NS.a, 'tblPr')[0]; if (!tp || at(tp, 'firstRow') !== '1') out.push({ kind: 'table', slide: si, node: n, msg: 'Table has no header row' });
          continue;
        }
        if (ln === 'grpSp') continue;
        if (!(at(c, 'descr', '') || '').trim()) out.push({ kind: 'alt', slide: si, node: n, msg: 'Missing alternative text', name: at(c, 'name', ln) });
      }
    });
    Object.keys(titles).forEach(function (k) { if (titles[k].length > 1) titles[k].forEach(function (si) { out.push({ kind: 'dup', slide: si, msg: 'Duplicate slide title' }); }); });
    out.sort(function (a, b) { return a.slide - b.slide; });
    return out;
  };
  function setAlt(n, text, deco) {
    App.mutate(function () {
      var c = cnv(n); if (!c) return; if (text != null) c.setAttribute('descr', text);
      if (deco) { var ext = c.ownerDocument.createElementNS(NS.a, 'a:extLst'); ext.appendChild(C.fromXml(c.ownerDocument, '<a:ext xmlns:a="' + NS.a + '" uri="{C183D7F6-B498-43B3-948B-1728B52AA6E4}"><adec:decorative xmlns:adec="http://schemas.microsoft.com/office/drawing/2017/decorative" val="1"/></a:ext>')); var old = kid(c, 'extLst'); if (old) c.removeChild(old); c.appendChild(ext); }
      S.pkg.touch(c.ownerDocument);
    });
  }
  App.setAltText = setAlt;
  function accessibilityDialog() {
    var list = App.checkAccessibility();
    U.modal(function (b, close) {
      $('modalBox').classList.add('wide');
      b.appendChild(U.el('h3', null, 'Accessibility'));
      if (!list.length) { b.appendChild(U.el('p', null, 'No accessibility issues found. People with disabilities should not have difficulty reading this presentation.')); }
      else b.appendChild(U.el('p', null, list.length + ' issue' + (list.length > 1 ? 's' : '') + ' found. Tap Go to open the slide, or type alternative text right here.'));
      var box = U.el('div'); box.style.cssText = 'max-height:52vh;overflow:auto;display:grid;gap:6px';
      list.forEach(function (it) {
        var r = U.el('div', 'acc-row'); r.style.cssText = 'display:flex;gap:8px;align-items:center;padding:6px 8px;background:#1f1f1f;border-radius:6px;flex-wrap:wrap';
        r.innerHTML = '<span style="min-width:62px;color:#aaa">Slide ' + (it.slide + 1) + '</span><b style="flex:1">' + esc(it.msg) + (it.name ? ' <span style="font-weight:400;color:#aaa">(' + esc(it.name) + ')</span>' : '') + '</b>';
        if (it.kind === 'alt') {
          var inp = U.el('input', 'sel2'); inp.placeholder = 'Describe this object'; inp.style.cssText = 'flex:2;min-width:180px';
          var sv = U.el('button', 'btn', 'Save'); sv.onclick = function () { if (!inp.value.trim()) return; setAlt(it.node, inp.value.trim()); r.style.opacity = 0.5; sv.disabled = true; dc.disabled = true; };
          var dc = U.el('button', 'btn', 'Decorative'); dc.onclick = function () { setAlt(it.node, null, true); r.style.opacity = 0.5; sv.disabled = true; dc.disabled = true; };
          r.appendChild(inp); r.appendChild(sv); r.appendChild(dc);
        }
        var go = U.el('button', 'btn pri', 'Go'); go.onclick = function () { close(); App.showSlide(it.slide, true); if (it.node) App.select([it.node]); }; r.appendChild(go);
        box.appendChild(r);
      });
      b.appendChild(box);
      var bt = U.el('div', 'btns'), c = U.el('button', 'btn', 'Close'); c.onclick = function () { close(); App.redrawAll(); }; bt.appendChild(c); b.appendChild(bt);
    });
  }
  App.accessibilityDialog = accessibilityDialog;

  // ================= ejaan =================
  try { App.spellOn = localStorage.getItem('ms_spell') === '1'; } catch (e) { App.spellOn = false; }
  App.toggleSpell = function () { App.spellOn = !App.spellOn; try { localStorage.setItem('ms_spell', App.spellOn ? '1' : '0'); } catch (e) { } var nt = $('notesText'); if (nt) nt.spellcheck = App.spellOn; U.toast(App.spellOn ? 'Spelling check is on while you type' : 'Spelling check is off'); RB.refresh(); };
  if ($('notesText')) $('notesText').spellcheck = !!App.spellOn;
  wrapTab('review', function (gs) {
    gs.unshift(grp('Proofing', [btn('Spelling', 'spell', App.toggleSpell, { big: true, on: function () { return App.spellOn; } })]));
    gs.splice(1, 0, grp('Accessibility', [btn('Check Accessibility', 'access', accessibilityDialog, { big: true })]));
  });

  // ================= eyedropper =================
  App.eyedropper = function (cb) {
    if (!S.pkg || !App.slideCanvas) return;
    U.busy(true, 'Preparing eyedropper…');
    var W = Math.round(S.r.w * 2);
    App.slideCanvas(S.cur, W).then(function (cv) {
      U.busy(false);
      var k = cv.width / S.r.w, ctx = cv.getContext('2d'), ov = document.createElement('div'), lp = document.createElement('div');
      ov.id = 'eyeLayer'; ov.style.cssText = 'position:absolute;left:0;top:0;right:0;bottom:0;z-index:20;cursor:crosshair;touch-action:none';
      lp.style.cssText = 'position:absolute;width:44px;height:44px;border-radius:50%;border:3px solid #fff;box-shadow:0 0 0 1px #000,0 2px 8px #0008;pointer-events:none;display:none';
      ov.appendChild(lp); $('stageBox').appendChild(ov); U.toast('Tap a color on the slide');
      function colAt(e) { var r = $('stageBox').getBoundingClientRect(), x = (e.clientX - r.left) / S.zoom * k, y = (e.clientY - r.top) / S.zoom * k; x = Math.max(0, Math.min(cv.width - 1, x)); y = Math.max(0, Math.min(cv.height - 1, y)); var px = ctx.getImageData(Math.floor(x), Math.floor(y), 1, 1).data; return ((1 << 24) + (px[0] << 16) + (px[1] << 8) + px[2]).toString(16).slice(1).toUpperCase(); }
      function show(e) { var r = $('stageBox').getBoundingClientRect(), h = colAt(e); lp.style.display = 'block'; lp.style.left = (e.clientX - r.left - 22) + 'px'; lp.style.top = (e.clientY - r.top - 70) + 'px'; lp.style.background = '#' + h; }
      ov.onpointermove = show; ov.onpointerdown = function (e) { e.preventDefault(); e.stopPropagation(); show(e); ov.setPointerCapture && ov.setPointerCapture(e.pointerId); };
      ov.onpointerup = function (e) { e.preventDefault(); e.stopPropagation(); var h = colAt(e); ov.remove(); cb(h); };
      App.__eyeCancel = function () { if (ov.parentNode) { ov.remove(); return true; } return false; };
    }, function () { U.busy(false); U.toast('Eyedropper is not available for this slide'); });
  };
  App.pixelAt = function (x, y) { return App.slideCanvas(S.cur, Math.round(S.r.w)).then(function (cv) { var p = cv.getContext('2d').getImageData(Math.round(x), Math.round(y), 1, 1).data; return ((1 << 24) + (p[0] << 16) + (p[1] << 8) + p[2]).toString(16).slice(1).toUpperCase(); }); };
  setTimeout(function () { var oBack = g.onAndroidBack; g.onAndroidBack = function () { if (App.__eyeCancel && App.__eyeCancel()) return true; return oBack ? oBack.apply(this, arguments) : false; }; }, 0);

  // ================= tombol panduan pintar =================
  wrapTab('view', function (gs) { var t = groupOf(gs, 'Show'); var b = btn('Smart Guides', 'ruler', function (x) { App.smartGuides = !App.smartGuides; x.classList.toggle('on', App.smartGuides); U.toast(App.smartGuides ? 'Smart guides on' : 'Smart guides off'); }, { big: true, on: function () { return App.smartGuides; } }); if (t) t.querySelector('.items').appendChild(b); });
})(window);
