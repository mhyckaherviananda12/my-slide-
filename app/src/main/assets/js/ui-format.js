// Tab kontekstual Shape Format dan Picture Format: gaya bentuk, WordArt, ukuran, Alt Text,
// koreksi dan warna gambar, transparansi, gaya gambar, crop interaktif, crop ke bentuk, rasio.
(function (g) {
  'use strict';
  var U = g.UI, $ = U.$, App = g.App, S = App.S, E = g.OXE, X = g.OX, C = g.OXC, RB = App.RB, kid = C.kid, kids = C.kids, at = C.at, atn = C.atn, esc = U.esc;
  var btn = RB.btn, grp = RB.grp, row = RB.row, col = RB.col;
  var CM = 360000, PXE = 9525;
  var EFF_ORDER = ['blur', 'fillOverlay', 'glow', 'innerShdw', 'outerShdw', 'prstShdw', 'reflection', 'softEdge'];

  function isMedia(n) { return n && n.localName === 'pic' && n.getElementsByTagNameNS('*', 'videoFile').length + n.getElementsByTagNameNS('*', 'audioFile').length > 0; }
  function isPic(n) { return n && n.localName === 'pic' && !isMedia(n); }
  function isShp(n) { return n && /^(sp|cxnSp|grpSp)$/.test(n.localName); }
  function pics() { return S.sel.filter(isPic); }
  function shps() { return S.sel.filter(isShp); }
  function objs() { return S.sel.filter(function (n) { return isShp(n) || isPic(n); }); }
  function refresh(list) { App.renderStage(); App.refreshThumb(); App.select((list || S.sel).filter(function (n) { return n && n.parentNode; })); }
  function mut(nodes, fn) { if (!nodes.length) { U.toast('Select an object first'); return; } var keep = S.sel.slice(); App.mutate(function () { nodes.forEach(fn); }); refresh(keep); }
  function theme() { return App.theme() || { colors: {} }; }
  function hexOf(key) { var c = theme().colors[key]; return c || ({ dk1: '000000', lt1: 'FFFFFF', dk2: '44546A', lt2: 'E7E6E6', accent1: '4472C4', accent2: 'ED7D31', accent3: 'A5A5A5', accent4: 'FFC000', accent5: '5B9BD5', accent6: '70AD47' })[key] || '000000'; }
  function sc(key, mods) { return '<a:schemeClr val="' + key + '">' + (mods || '') + '</a:schemeClr>'; }
  function spPr(n) { return n.localName === 'grpSp' ? kid(n, 'grpSpPr') : kid(n, 'spPr'); }
  function putFill(n, xml) { var pr = spPr(n); if (!pr) return; E.putOrdered(pr, C.fromXml(n.ownerDocument, xml), E.ORD_SP, E.FILLN); S.pkg.touch(n); }
  function putLn(n, xml) { var pr = spPr(n); if (!pr) return; kids(pr, 'ln').forEach(function (c) { pr.removeChild(c); }); if (xml) E.putOrdered(pr, C.fromXml(n.ownerDocument, xml), E.ORD_SP); S.pkg.touch(n); }
  function lnNode(n) { var pr = spPr(n); if (!pr) return null; var ln = kid(pr, 'ln'); if (!ln) { ln = C.fromXml(n.ownerDocument, '<a:ln/>'); E.putOrdered(pr, ln, E.ORD_SP); } return ln; }
  function effKey(n, key, xml) {
    var pr = spPr(n); if (!pr) return; var d = n.ownerDocument, cur = kid(pr, 'effectLst'), st = {};
    if (cur) kids(cur).forEach(function (c) { st[c.localName] = C.ser(c); });
    if (key === '*') st = {}; else if (xml) st[key] = xml; else delete st[key];
    var inner = EFF_ORDER.map(function (k) { return st[k] || ''; }).join('');
    if (!inner && key === '*') { if (cur) pr.removeChild(cur); S.pkg.touch(d); return; }
    E.putOrdered(pr, C.fromXml(d, '<a:effectLst>' + inner + '</a:effectLst>'), E.ORD_SP); S.pkg.touch(d);
  }
  function ensureStyle(n) {
    var st = kid(n, 'style'); if (st) return st;
    st = C.fromXml(n.ownerDocument, '<p:style><a:lnRef idx="2">' + sc('accent1', '<a:shade val="50000"/>') + '</a:lnRef><a:fillRef idx="1">' + sc('accent1') + '</a:fillRef><a:effectRef idx="0">' + sc('accent1') + '</a:effectRef><a:fontRef idx="minor">' + sc('lt1') + '</a:fontRef></p:style>');
    var pr = spPr(n); n.insertBefore(st, pr ? pr.nextSibling : null); return st;
  }
  function setFontRef(n, key) { if (n.localName !== 'sp') return; var st = ensureStyle(n), fr = kid(st, 'fontRef'); kids(fr).forEach(function (c) { fr.removeChild(c); }); fr.appendChild(C.fromXml(n.ownerDocument, sc(key))); }
  function mix(hex, k) { return U.shade(hex, k); }

  // ---------- Shape Styles ----------
  var STY_COLS = ['dk1', 'accent1', 'accent2', 'accent3', 'accent4', 'accent5', 'accent6'];
  var SHD = '<a:outerShdw blurRad="57150" dist="19050" dir="5400000" algn="ctr" rotWithShape="0"><a:srgbClr val="000000"><a:alpha val="63000"/></a:srgbClr></a:outerShdw>';
  var STY_ROWS = [
    { n: 'Colored Outline', fill: function (c) { return '<a:solidFill>' + sc('lt1') + '</a:solidFill>'; }, ln: function (c) { return '<a:ln w="12700"><a:solidFill>' + sc(c) + '</a:solidFill></a:ln>'; }, font: function () { return 'dk1'; }, pv: function (h) { return ['FFFFFF', h, '000000']; } },
    { n: 'Colored Fill', fill: function (c) { return '<a:solidFill>' + sc(c) + '</a:solidFill>'; }, ln: function (c) { return '<a:ln w="12700"><a:solidFill>' + sc(c, '<a:shade val="50000"/>') + '</a:solidFill></a:ln>'; }, font: function (c) { return c === 'dk1' ? 'lt1' : 'lt1'; }, pv: function (h) { return [h, mix(h, -0.5), 'FFFFFF']; } },
    { n: 'Light 1 Outline, Colored Fill', fill: function (c) { return '<a:solidFill>' + sc(c) + '</a:solidFill>'; }, ln: function () { return '<a:ln w="19050"><a:solidFill>' + sc('lt1') + '</a:solidFill></a:ln>'; }, font: function () { return 'lt1'; }, eff: SHD, pv: function (h) { return [h, 'FFFFFF', 'FFFFFF']; } },
    { n: 'Subtle Effect', fill: function (c) { return '<a:solidFill>' + sc(c, '<a:lumMod val="20000"/><a:lumOff val="80000"/>') + '</a:solidFill>'; }, ln: function (c) { return '<a:ln w="12700"><a:solidFill>' + sc(c) + '</a:solidFill></a:ln>'; }, font: function (c) { return 'dk1'; }, pv: function (h) { return [mix(h, 0.8), h, '000000']; } },
    { n: 'Moderate Effect', fill: function (c) { return '<a:gradFill rotWithShape="1"><a:gsLst><a:gs pos="0">' + sc(c, '<a:satMod val="103000"/><a:lumMod val="102000"/><a:tint val="94000"/>') + '</a:gs><a:gs pos="50000">' + sc(c, '<a:satMod val="110000"/><a:lumMod val="100000"/><a:shade val="100000"/>') + '</a:gs><a:gs pos="100000">' + sc(c, '<a:lumMod val="99000"/><a:satMod val="120000"/><a:shade val="78000"/>') + '</a:gs></a:gsLst><a:lin ang="5400000" scaled="0"/></a:gradFill>'; }, ln: function () { return '<a:ln><a:noFill/></a:ln>'; }, font: function () { return 'lt1'; }, eff: SHD, pv: function (h) { return [mix(h, 0.15), mix(h, -0.2), 'FFFFFF']; } },
    { n: 'Intense Effect', fill: function (c) { return '<a:gradFill rotWithShape="1"><a:gsLst><a:gs pos="0">' + sc(c, '<a:satMod val="103000"/><a:lumMod val="102000"/><a:tint val="94000"/>') + '</a:gs><a:gs pos="100000">' + sc(c, '<a:shade val="63000"/><a:satMod val="120000"/>') + '</a:gs></a:gsLst><a:lin ang="5400000" scaled="0"/></a:gradFill>'; }, ln: function () { return '<a:ln><a:noFill/></a:ln>'; }, font: function () { return 'lt1'; }, eff: '<a:outerShdw blurRad="76200" dist="38100" dir="5400000" algn="t" rotWithShape="0"><a:srgbClr val="000000"><a:alpha val="40000"/></a:srgbClr></a:outerShdw>', pv: function (h) { return [h, mix(h, -0.4), 'FFFFFF']; } },
    { n: 'Transparent, Colored Outline', fill: function () { return '<a:noFill/>'; }, ln: function (c) { return '<a:ln w="19050"><a:solidFill>' + sc(c) + '</a:solidFill></a:ln>'; }, font: function (c) { return c; }, pv: function (h) { return [null, h, h]; } }
  ];
  function applyShapeStyle(rw, c) {
    mut(shps(), function (n) {
      if (n.localName === 'grpSp') { Array.prototype.forEach.call(n.getElementsByTagNameNS(C.NSMAP.p, 'sp'), function (s) { styleOne(s, rw, c); }); return; }
      styleOne(n, rw, c);
    });
  }
  function styleOne(n, rw, c) {
    if (n.localName === 'cxnSp') { putLn(n, rw.ln(c).replace('<a:ln>', '<a:ln w="19050">').replace('<a:noFill/>', '<a:solidFill>' + sc(c) + '</a:solidFill>')); return; }
    putFill(n, rw.fill(c)); putLn(n, rw.ln(c)); effKey(n, '*', null); if (rw.eff) effKey(n, 'outerShdw', rw.eff); setFontRef(n, rw.font(c)); S.pkg.touch(n);
  }
  function stylesGallery(anchor) {
    U.openPop(anchor, function (p, close) {
      p.appendChild(U.el('h4', null, 'Theme Styles'));
      STY_ROWS.forEach(function (rw) {
        var r = U.el('div'); r.style.cssText = 'display:flex;gap:6px;padding:3px 8px';
        STY_COLS.forEach(function (c) {
          var cs = rw.pv(hexOf(c)), b = U.el('button', 'stycell', 'Abc'); b.title = rw.n + ', ' + c.replace('accent', 'Accent ').replace('dk1', 'Dark 1');
          b.style.cssText = 'width:44px;height:30px;border-radius:3px;font:600 12px Carlito,sans-serif;background:' + (cs[0] ? '#' + cs[0] : 'transparent') + ';border:2px solid #' + cs[1] + ';color:#' + cs[2];
          b.onclick = function () { close(); applyShapeStyle(rw, c); }; r.appendChild(b);
        });
        p.appendChild(r);
      });
    });
  }

  // ---------- isian, garis ----------
  function curSolidHex(n) { var pr = spPr(n), f = pr && kid(pr, 'solidFill'), c = f && C.colorChild(f, S.r.ctx); if (!c) return hexOf('accent1'); return c.rgb.map(function (v) { return ('0' + Math.round(v).toString(16)).slice(-2); }).join('').toUpperCase(); }
  function gradXml(hex, ang, radial) {
    var a = mix(hex, 0.45), b = hex, z = mix(hex, -0.35);
    return '<a:gradFill rotWithShape="1"><a:gsLst><a:gs pos="0"><a:srgbClr val="' + a + '"/></a:gs><a:gs pos="50000"><a:srgbClr val="' + b + '"/></a:gs><a:gs pos="100000"><a:srgbClr val="' + z + '"/></a:gs></a:gsLst>' + (radial ? '<a:path path="circle"><a:fillToRect l="50000" t="50000" r="50000" b="50000"/></a:path>' : '<a:lin ang="' + Math.round(ang * 60000) + '" scaled="1"/>') + '</a:gradFill>';
  }
  function fillMenu(anchor, nodes, isText) {
    if (!nodes().length && !(isText && S.editing)) { U.toast('Select a shape first'); return; }
    U.openPop(anchor, function (p, close) {
      function mi(label, fn) { var b = U.el('button', 'mi', '<span>' + esc(label) + '</span>'); b.onclick = function () { close(); fn(); }; p.appendChild(b); return b; }
      mi('Colors…', function () { setTimeout(function () { U.colorMenu(anchor, { none: isText ? 'No Fill' : 'No Fill' }, function (h) { applyFillXml(h ? '<a:solidFill><a:srgbClr val="' + h + '"/></a:solidFill>' : '<a:noFill/>'); }); }, 0); });
      if (!isText) mi('Picture…', function () { pickImage(function (bytes, ext) { var keep = S.sel.slice(); App.mutate(function () { nodes().forEach(function (n) { if (n.localName !== 'sp') return; var rid = addMedia(App.curPath(), bytes, ext); putFill(n, '<a:blipFill dpi="0" rotWithShape="1"><a:blip r:embed="' + rid + '"/><a:srcRect/><a:stretch><a:fillRect/></a:stretch></a:blipFill>'); }); }); refresh(keep); }); });
      p.appendChild(U.el('h4', null, 'Gradient'));
      var gr = U.el('div', 'cgrid'); gr.style.gridTemplateColumns = 'repeat(5,34px)'; gr.style.gap = '4px';
      var base = isText ? hexOf('accent1') : curSolidHex(nodes()[0] || S.sel[0]);
      [[90, 0], [0, 0], [45, 0], [135, 0], [0, 1], [270, 0], [180, 0], [225, 0], [315, 0]].forEach(function (gd) {
        var b = U.el('button'); var a = mix(base, 0.45), z = mix(base, -0.35);
        b.style.cssText = 'width:34px;height:34px;border-radius:3px;background:' + (gd[1] ? 'radial-gradient(#' + a + ',#' + base + ',#' + z + ')' : 'linear-gradient(' + (gd[0] + 90) + 'deg,#' + a + ',#' + base + ',#' + z + ')');
        b.title = gd[1] ? 'Radial' : 'Linear ' + gd[0] + '°'; b.onclick = function () { close(); applyFillXml(gradXml(base, gd[0], gd[1])); }; gr.appendChild(b);
      });
      p.appendChild(gr);
      if (!isText) {
        p.appendChild(U.el('h4', null, 'Transparency'));
        var tr = U.el('div'); tr.style.cssText = 'display:flex;gap:4px;padding:2px 8px;flex-wrap:wrap';
        [0, 25, 50, 75, 90].forEach(function (v) { var b = U.el('button', 'chip', v + '%'); b.onclick = function () { close(); setFillAlpha(nodes(), v); }; tr.appendChild(b); });
        p.appendChild(tr);
      }
      function applyFillXml(x) { if (isText) App.format({ fillXml: x }); else mut(nodes(), function (n) { if (n.localName === 'cxnSp') return; if (n.localName === 'grpSp') { Array.prototype.forEach.call(n.getElementsByTagNameNS(C.NSMAP.p, 'sp'), function (s) { putFill(s, x); }); return; } putFill(n, x); }); }
    });
  }
  function setFillAlpha(nodes, pct) {
    mut(nodes, function (n) {
      var pr = spPr(n); if (!pr) return; var f = kid(pr, 'solidFill');
      if (!f) { putFill(n, '<a:solidFill><a:srgbClr val="' + curSolidHex(n) + '"/></a:solidFill>'); f = kid(pr, 'solidFill'); }
      var cl = f.firstElementChild; if (!cl) return; kids(cl, 'alpha').forEach(function (a) { cl.removeChild(a); });
      if (pct) cl.appendChild(C.fromXml(n.ownerDocument, '<a:alpha val="' + Math.round((100 - pct) * 1000) + '"/>')); S.pkg.touch(n);
    });
  }
  function outlineMenu(anchor, nodes, isText) {
    if (!nodes().length && !(isText && S.editing)) { U.toast('Select an object first'); return; }
    function ap(fn) { if (isText) return; mut(nodes(), function (n) { var ln = lnNode(n); if (ln) fn(ln, n); }); }
    function textLn(o) { var w = o.w != null ? o.w : 1; App.format({ lnXml: o.none ? null : '<a:ln w="' + Math.round(w * 12700) + '"><a:solidFill><a:srgbClr val="' + (o.c || '000000') + '"/></a:solidFill></a:ln>' }); }
    U.openPop(anchor, function (p, close) {
      function mi(label, fn, extra) { var b = U.el('button', 'mi', (extra || '') + '<span>' + esc(label) + '</span>'); b.onclick = function () { close(); fn(); }; p.appendChild(b); return b; }
      mi('Colors…', function () { setTimeout(function () { U.colorMenu(anchor, { none: 'No Outline' }, function (h) { if (isText) return textLn(h ? { c: h } : { none: true }); ap(function (ln) { kids(ln).forEach(function (c) { if (E.FILLN.indexOf(c.localName) >= 0) ln.removeChild(c); }); ln.insertBefore(C.fromXml(ln.ownerDocument, h ? '<a:solidFill><a:srgbClr val="' + h + '"/></a:solidFill>' : '<a:noFill/>'), ln.firstChild); }); }); }, 0); });
      mi('No Outline', function () { if (isText) return textLn({ none: true }); ap(function (ln) { kids(ln).forEach(function (c) { if (E.FILLN.indexOf(c.localName) >= 0) ln.removeChild(c); }); ln.insertBefore(C.fromXml(ln.ownerDocument, '<a:noFill/>'), ln.firstChild); }); });
      p.appendChild(U.el('h4', null, 'Weight'));
      [0.25, 0.5, 0.75, 1, 1.5, 2.25, 3, 4.5, 6].forEach(function (w) {
        mi(w + ' pt', function () { if (isText) return textLn({ w: w, c: hexOf('accent1') }); ap(function (ln) { ln.setAttribute('w', Math.round(w * 12700)); if (!kids(ln).some(function (c) { return E.FILLN.indexOf(c.localName) >= 0; })) ln.insertBefore(C.fromXml(ln.ownerDocument, '<a:solidFill>' + sc('accent1', '<a:shade val="50000"/>') + '</a:solidFill>'), ln.firstChild); }); }, '<span style="display:inline-block;width:56px;border-top:' + Math.max(1, w * 1.33) + 'px solid #ddd;margin-right:6px"></span>');
      });
      if (isText) return;
      p.appendChild(U.el('h4', null, 'Dashes'));
      [['solid', 'Solid'], ['sysDot', 'Round Dot'], ['sysDash', 'Square Dot'], ['dash', 'Dash'], ['dashDot', 'Dash Dot'], ['lgDash', 'Long Dash'], ['lgDashDot', 'Long Dash Dot']].forEach(function (d) {
        mi(d[1], function () { ap(function (ln) { kids(ln, 'prstDash').forEach(function (c) { ln.removeChild(c); }); var pd = C.fromXml(ln.ownerDocument, '<a:prstDash val="' + d[0] + '"/>'), ref = null; kids(ln).forEach(function (c) { if (!ref && /^(round|bevel|miter|headEnd|tailEnd|extLst)$/.test(c.localName)) ref = c; }); ln.insertBefore(pd, ref); }); });
      });
      p.appendChild(U.el('h4', null, 'Arrows'));
      [['No Arrows', null, null], ['Arrow at End', null, 'triangle'], ['Arrow at Start', 'triangle', null], ['Arrows at Both Ends', 'triangle', 'triangle'], ['Open Arrow at End', null, 'arrow'], ['Oval at End', null, 'oval']].forEach(function (a) {
        mi(a[0], function () { ap(function (ln) { ['headEnd', 'tailEnd'].forEach(function (k) { kids(ln, k).forEach(function (c) { ln.removeChild(c); }); }); var ex = kid(ln, 'extLst'); if (a[1]) ln.insertBefore(C.fromXml(ln.ownerDocument, '<a:headEnd type="' + a[1] + '"/>'), ex); if (a[2]) ln.insertBefore(C.fromXml(ln.ownerDocument, '<a:tailEnd type="' + a[2] + '"/>'), ex); }); });
      });
    });
  }

  // ---------- WordArt ----------
  var WA = [
    { n: 'Fill: Black, Text color 1; Shadow', fill: '<a:solidFill>' + sc('tx1') + '</a:solidFill>', ln: null, eff: '<a:effectLst><a:outerShdw blurRad="38100" dist="38100" dir="2700000" algn="tl"><a:srgbClr val="000000"><a:alpha val="43137"/></a:srgbClr></a:outerShdw></a:effectLst>', pv: 'color:#111;text-shadow:2px 2px 2px rgba(0,0,0,.45)' },
    { n: 'Fill: Accent 1; Shadow', fill: '<a:solidFill>' + sc('accent1') + '</a:solidFill>', ln: null, eff: '<a:effectLst><a:outerShdw blurRad="38100" dist="38100" dir="2700000" algn="tl"><a:srgbClr val="000000"><a:alpha val="43137"/></a:srgbClr></a:outerShdw></a:effectLst>', pv: function () { return 'color:#' + hexOf('accent1') + ';text-shadow:2px 2px 2px rgba(0,0,0,.45)'; } },
    { n: 'Fill: Accent 2; Outline: Accent 2', fill: '<a:solidFill>' + sc('accent2', '<a:lumMod val="60000"/><a:lumOff val="40000"/>') + '</a:solidFill>', ln: '<a:ln w="12700"><a:solidFill>' + sc('accent2') + '</a:solidFill></a:ln>', eff: null, pv: function () { return 'color:#' + mix(hexOf('accent2'), 0.4) + ';-webkit-text-stroke:1px #' + hexOf('accent2'); } },
    { n: 'Fill: White; Outline: Accent 1; Glow: Accent 1', fill: '<a:solidFill>' + sc('bg1') + '</a:solidFill>', ln: '<a:ln w="9525"><a:solidFill>' + sc('accent1') + '</a:solidFill></a:ln>', eff: '<a:effectLst><a:glow rad="63500">' + sc('accent1', '<a:alpha val="40000"/>') + '</a:glow></a:effectLst>', pv: function () { return 'color:#fff;-webkit-text-stroke:1px #' + hexOf('accent1') + ';text-shadow:0 0 6px #' + hexOf('accent1'); } },
    { n: 'Gradient Fill: Gold', fill: '<a:gradFill><a:gsLst><a:gs pos="0">' + sc('accent4', '<a:lumMod val="60000"/><a:lumOff val="40000"/>') + '</a:gs><a:gs pos="100000">' + sc('accent4', '<a:lumMod val="75000"/>') + '</a:gs></a:gsLst><a:lin ang="5400000" scaled="0"/></a:gradFill>', ln: null, eff: null, pv: function () { return 'background:linear-gradient(#' + mix(hexOf('accent4'), 0.4) + ',#' + mix(hexOf('accent4'), -0.25) + ');-webkit-background-clip:text;color:transparent'; } },
    { n: 'Gradient Fill: Blue', fill: '<a:gradFill><a:gsLst><a:gs pos="0">' + sc('accent1', '<a:lumMod val="60000"/><a:lumOff val="40000"/>') + '</a:gs><a:gs pos="100000">' + sc('accent1', '<a:lumMod val="50000"/>') + '</a:gs></a:gsLst><a:lin ang="5400000" scaled="0"/></a:gradFill>', ln: null, eff: null, pv: function () { return 'background:linear-gradient(#' + mix(hexOf('accent1'), 0.4) + ',#' + mix(hexOf('accent1'), -0.5) + ');-webkit-background-clip:text;color:transparent'; } },
    { n: 'Outline: Accent 1', fill: '<a:noFill/>', ln: '<a:ln w="15875"><a:solidFill>' + sc('accent1') + '</a:solidFill></a:ln>', eff: null, pv: function () { return 'color:transparent;-webkit-text-stroke:1px #' + hexOf('accent1'); } },
    { n: 'Fill: Accent 6; Glow', fill: '<a:solidFill>' + sc('accent6') + '</a:solidFill>', ln: null, eff: '<a:effectLst><a:glow rad="101600">' + sc('accent6', '<a:satMod val="175000"/><a:alpha val="40000"/>') + '</a:glow></a:effectLst>', pv: function () { return 'color:#' + hexOf('accent6') + ';text-shadow:0 0 8px #' + hexOf('accent6'); } }
  ];
  function wordArtGallery(anchor) {
    if (!S.sel.length && !S.editing) { U.toast('Select text or a shape first'); return; }
    U.openPop(anchor, function (p, close) {
      p.appendChild(U.el('h4', null, 'WordArt Styles'));
      var gr = U.el('div'); gr.style.cssText = 'display:grid;grid-template-columns:repeat(4,54px);gap:6px;padding:4px 8px';
      WA.forEach(function (w) { var b = U.el('button', null, '<span style="font:700 26px Carlito,sans-serif;' + (typeof w.pv === 'function' ? w.pv() : w.pv) + '">A</span>'); b.title = w.n; b.style.cssText = 'height:48px;background:#fafafa;border-radius:4px'; b.onclick = function () { close(); App.format({ fillXml: w.fill, lnXml: w.ln, effXml: w.eff }); }; gr.appendChild(b); });
      p.appendChild(gr);
      var cl = U.el('button', 'mi', '<span>Clear WordArt</span>'); cl.onclick = function () { close(); App.format({ fillXml: '<a:solidFill>' + sc('tx1') + '</a:solidFill>', lnXml: null, effXml: null }); }; p.appendChild(cl);
    });
  }
  function textEffectsMenu(anchor) {
    if (!S.sel.length && !S.editing) { U.toast('Select text or a shape first'); return; }
    U.openPop(anchor, function (p, close) {
      function mi(label, fn) { var b = U.el('button', 'mi', '<span>' + esc(label) + '</span>'); b.onclick = function () { close(); fn(); }; p.appendChild(b); }
      p.appendChild(U.el('h4', null, 'Shadow'));
      mi('No Shadow', function () { App.format({ effXml: null }); });
      [['Offset Bottom Right', 2700000], ['Offset Bottom', 5400000], ['Offset Right', 0], ['Offset Top', 16200000]].forEach(function (s) { mi(s[0], function () { App.format({ effXml: '<a:effectLst><a:outerShdw blurRad="38100" dist="38100" dir="' + s[1] + '" algn="tl"><a:srgbClr val="000000"><a:alpha val="43137"/></a:srgbClr></a:outerShdw></a:effectLst>' }); }); });
      p.appendChild(U.el('h4', null, 'Glow'));
      var r = U.el('div'); r.style.cssText = 'display:flex;gap:4px;padding:3px 8px';
      ['accent1', 'accent2', 'accent3', 'accent4', 'accent5', 'accent6'].forEach(function (c) { var b = U.el('button'); b.style.cssText = 'width:26px;height:26px;border-radius:4px;background:#' + hexOf(c); b.title = 'Glow ' + c; b.onclick = function () { close(); App.format({ effXml: '<a:effectLst><a:glow rad="101600">' + sc(c, '<a:satMod val="175000"/><a:alpha val="40000"/>') + '</a:glow></a:effectLst>' }); }; r.appendChild(b); });
      p.appendChild(r);
    });
  }

  // ---------- Arrange, Size, Alt Text ----------
  function rotMenu(anchor) {
    U.menu(anchor, [{ t: 'Rotate Right 90°', fn: function () { rot(90); } }, { t: 'Rotate Left 90°', fn: function () { rot(-90); } }, { t: 'Flip Vertical', fn: function () { flip('v'); } }, { t: 'Flip Horizontal', fn: function () { flip('h'); } }, '-', { t: 'More Rotation Options…', fn: RB.more.sizeDialog }]);
  }
  function rot(d) { mut(objs(), function (n) { var f = X.effXfrm(n, S.r.ctx); E.setXfrm(S.pkg, n, { rot: (((f.rot || 0) + d) % 360 + 360) % 360, x: f.x, y: f.y, cx: f.cx, cy: f.cy }); }); }
  function flip(w) { mut(objs(), function (n) { var f = X.effXfrm(n, S.r.ctx); E.setXfrm(S.pkg, n, w === 'h' ? { fh: !f.fh } : { fv: !f.fv }); }); }
  function alignMenu(anchor) { U.menu(anchor, [{ t: 'Align Left', fn: function () { App.align('l'); } }, { t: 'Align Center', fn: function () { App.align('c'); } }, { t: 'Align Right', fn: function () { App.align('r'); } }, { t: 'Align Top', fn: function () { App.align('t'); } }, { t: 'Align Middle', fn: function () { App.align('m'); } }, { t: 'Align Bottom', fn: function () { App.align('b'); } }, '-', { t: 'Distribute Horizontally', fn: function () { RB.more.distribute('h'); } }, { t: 'Distribute Vertically', fn: function () { RB.more.distribute('v'); } }]); }
  function groupMenu(anchor) { U.menu(anchor, [{ t: 'Group', fn: App.group }, { t: 'Ungroup', fn: App.ungroup }]); }
  function arrangeGrp() {
    return grp('Arrange', [col([btn('Bring Forward', null, function (b) { U.menu(b, [{ t: 'Bring Forward', fn: function () { App.reorder('up'); } }, { t: 'Bring to Front', fn: function () { App.reorder('front'); } }]); }, { sm: true, car: true, glyph: '⬒' }), btn('Send Backward', null, function (b) { U.menu(b, [{ t: 'Send Backward', fn: function () { App.reorder('down'); } }, { t: 'Send to Back', fn: function () { App.reorder('back'); } }]); }, { sm: true, car: true, glyph: '⬓' }), btn('Selection Pane', null, function () { App.selectionPane && App.selectionPane(); }, { sm: true, glyph: '☰' })]),
      col([btn('Align', null, alignMenu, { sm: true, car: true, glyph: '⫷' }), btn('Group', null, groupMenu, { sm: true, car: true, glyph: '▣' }), btn('Rotate', null, rotMenu, { sm: true, car: true, glyph: '⟳' })])]);
  }
  function sizeGrp(lockDefault) {
    var hI = U.el('input'), wI = U.el('input'), lk = { on: lockDefault };
    [hI, wI].forEach(function (i) { i.type = 'number'; i.step = '0.01'; i.min = '0.05'; i.style.cssText = 'width:78px'; });
    function cur() { var n = objs()[0]; return n && X.effXfrm(n, S.r.ctx); }
    function load() { var f = cur(); hI.disabled = wI.disabled = !f; if (!f) { hI.value = wI.value = ''; return; } if (document.activeElement !== hI) hI.value = (f.cy / CM).toFixed(2); if (document.activeElement !== wI) wI.value = (f.cx / CM).toFixed(2); }
    function setDim(which) {
      var n = objs()[0], f = cur(); if (!f) return; var h = Math.max(0.05, +hI.value || 0) * CM, w = Math.max(0.05, +wI.value || 0) * CM, lock = lk.on || isPic(n) && lockDefault;
      if (lock) { if (which === 'h') w = f.cx * h / f.cy; else h = f.cy * w / f.cx; }
      App.mutate(function () { E.setXfrm(S.pkg, n, { x: f.x, y: f.y, cx: w, cy: h }); }); refresh([n]);
    }
    hI.onchange = function () { setDim('h'); }; wI.onchange = function () { setDim('w'); };
    RB.onState(load); setTimeout(load, 0);
    var lock = btn('', null, function (b) { lk.on = !lk.on; b.classList.toggle('on', lk.on); }, { sm: true, glyph: '🔒', title: 'Lock Aspect Ratio', on: function () { return lk.on; } });
    return [row([U.el('span', 'lbl', 'Height'), hI, U.el('span', 'lbl', 'cm')]), row([U.el('span', 'lbl', 'Width'), wI, U.el('span', 'lbl', 'cm'), lock])];
  }
  function altText() {
    var n = objs()[0] || S.sel[0]; if (!n) { U.toast('Select an object first'); return; }
    var nv = X.nvOf(n), cn = nv && kid(nv, 'cNvPr'); if (!cn) return;
    U.modal(function (b, close) {
      b.appendChild(U.el('h3', null, 'Alt Text'));
      b.appendChild(U.el('p', null, 'How would you describe this object to someone who cannot see it?'));
      var ta = U.el('textarea'); ta.rows = 4; ta.style.cssText = 'width:100%;box-sizing:border-box'; ta.value = at(cn, 'descr', ''); b.appendChild(ta);
      var bt = U.el('div', 'btns'), c = U.el('button', 'btn', 'Cancel'), o = U.el('button', 'btn pri', 'OK');
      c.onclick = close; o.onclick = function () { var v = ta.value.trim(); close(); App.mutate(function () { if (v) cn.setAttribute('descr', v); else cn.removeAttribute('descr'); S.pkg.touch(cn); }); U.toast(v ? 'Alt text saved' : 'Alt text removed'); };
      bt.appendChild(c); bt.appendChild(o); b.appendChild(bt); setTimeout(function () { ta.focus(); }, 50);
    });
  }
  App.altText = altText;
  function changeShape(anchor) {
    var list = shps().filter(function (n) { return n.localName === 'sp'; }).concat(pics()); if (!list.length) { U.toast('Select a shape first'); return; }
    U.openPop(anchor, function (p, close) {
      p.appendChild(U.el('h4', null, 'Change Shape'));
      var gal = U.el('div', 'gal'); gal.style.gridTemplateColumns = 'repeat(' + (innerWidth < 500 ? 4 : 6) + ',58px)';
      RB.SHAPES.filter(function (s) { return !/^(line|straightConnector1|bentConnector3|curvedConnector3)$/.test(s[0]); }).forEach(function (s) { var b = U.el('button', null, RB.shapeThumb(s[0]) + '<span style="font-size:10px">' + esc(s[1]) + '</span>'); b.title = s[1]; b.onclick = function () { close(); setGeom(list, s[0]); }; gal.appendChild(b); });
      p.appendChild(gal);
    });
  }
  function setGeom(list, prst) {
    mut(list, function (n) { var pr = spPr(n); if (!pr) return; E.putOrdered(pr, C.fromXml(n.ownerDocument, '<a:prstGeom prst="' + prst + '"><a:avLst/></a:prstGeom>'), E.ORD_SP, ['prstGeom', 'custGeom']); });
  }
  App.setGeom = setGeom;

  RB.addContext({ id: 'shapefmt', label: 'Shape Format', before: 'table', test: function () { return !S.editing && shps().length > 0 || (S.editing && S.editing.node && S.editing.node.localName === 'sp'); } });
  RB.tabs.shapefmt = function () {
    var sN = function () { return shps(); };
    return [
      grp('Insert Shapes', [btn('Shapes', 'shapes', RB.shapeGallery, { big: true, car: true }), col([btn('Edit Shape', null, changeShape, { sm: true, car: true, glyph: '◇', title: 'Change Shape' }), btn('Text Box', 'textbox', RB.insertTextBox, { sm: true })])]),
      grp('Shape Styles', [btn('Quick Styles', null, stylesGallery, { big: true, car: true, glyph: '<span style="display:inline-block;width:26px;height:18px;border:2px solid #4472c4;background:#dae3f3;border-radius:2px"></span>' }), col([btn('Shape Fill', 'fill', function (b) { fillMenu(b, sN); }, { sm: true, car: true }), btn('Shape Outline', 'outline', function (b) { outlineMenu(b, sN); }, { sm: true, car: true }), btn('Shape Effects', null, RB.more.effectsMenu, { sm: true, car: true, glyph: 'Fx' })])]),
      grp('WordArt Styles', [btn('Quick Styles', null, wordArtGallery, { big: true, car: true, glyph: '<b style="font:700 22px Carlito;color:#5b9bd5;-webkit-text-stroke:1px #fff">A</b>' }), col([btn('Text Fill', null, function (b) { fillMenu(b, sN, true); }, { sm: true, car: true, glyph: '<b style="border-bottom:3px solid #c00000">A</b>' }), btn('Text Outline', null, function (b) { outlineMenu(b, sN, true); }, { sm: true, car: true, glyph: '<b style="-webkit-text-stroke:1px #fff;color:transparent">A</b>' }), btn('Text Effects', null, textEffectsMenu, { sm: true, car: true, glyph: '<b style="text-shadow:0 0 4px #5b9bd5">A</b>' })])]),
      grp('Accessibility', [btn('Alt Text', null, altText, { big: true, glyph: '⌨' })]),
      arrangeGrp(),
      grp('Size', [col(sizeGrp(false))])
    ];
  };

  // ---------- gambar ----------
  function pickImage(cb) {
    Native.openFile('image/*').then(function (f) {
      if (!f) return; var ext = (f.name.split('.').pop() || 'png').toLowerCase(); if (!/^(png|jpe?g|gif|bmp|svg|webp)$/.test(ext)) ext = /png/.test(f.mime) ? 'png' : 'jpg'; if (ext === 'jpeg') ext = 'jpg';
      cb(f.bytes, ext);
    });
  }
  function addMedia(slidePath, bytes, ext) {
    var i = 1; while (S.pkg.zip.file('ppt/media/image' + i + '.' + ext)) i++;
    var mp = 'ppt/media/image' + i + '.' + ext; S.pkg.zip.file(mp, bytes, { createFolders: false });
    S.pkg.ensureDefault(ext, C.MIME[ext] || 'image/png');
    return S.pkg.addRel(slidePath, 'image', mp);
  }
  App.addMedia = addMedia;
  function blipOf(n) { return C.pth(n, 'blipFill/blip'); }
  function picPath(n) { var b = blipOf(n), rid = b && b.getAttributeNS(C.NSMAP.r, 'embed'), rel = rid && S.pkg.relBy(App.curPath(), rid); return rel && rel.target; }
  function natSize(n, cb) {
    var p = picPath(n); if (!p) return cb(null);
    S.pkg.mediaUrl(p, function (u) { var im = new Image(); im.onload = function () { cb({ w: im.naturalWidth, h: im.naturalHeight, url: u }); }; im.onerror = function () { cb(null); }; im.src = u; });
  }
  function setBlipFx(nodes, names, xml) { // hapus efek bernama lalu tambah xml
    mut(nodes, function (n) {
      var b = blipOf(n); if (!b) return; kids(b).forEach(function (c) { if (names.indexOf(c.localName) >= 0) b.removeChild(c); });
      if (xml) { var ex = kid(b, 'extLst'); var frag = C.fromXml(n.ownerDocument, '<a:x>' + xml + '</a:x>'); kids(frag).forEach(function (c) { b.insertBefore(c, ex); }); }
      S.pkg.touch(n);
    });
  }
  function cssFx(bright, contrast) { return 'brightness(' + (1 + bright) + ') contrast(' + (1 + contrast) + ')'; }
  function correctionsMenu(anchor) {
    var n = pics()[0]; if (!n) return;
    natSize(n, function (ns) {
      U.openPop(anchor, function (p, close) {
        p.appendChild(U.el('h4', null, 'Brightness and Contrast'));
        var gr = U.el('div'); gr.style.cssText = 'display:grid;grid-template-columns:repeat(5,64px);gap:6px;padding:4px 8px';
        [-0.4, -0.2, 0, 0.2, 0.4].forEach(function (ct) {
          [-0.4, -0.2, 0, 0.2, 0.4].forEach(function (br) {
            var b = U.el('button'); b.title = 'Brightness ' + Math.round(br * 100) + '%, Contrast ' + Math.round(ct * 100) + '%';
            b.style.cssText = 'width:64px;height:46px;border-radius:3px;background:#333 center/cover no-repeat url(' + (ns ? ns.url : '') + ');filter:' + cssFx(br, ct);
            b.onclick = function () { close(); setBlipFx(pics(), ['lum'], br || ct ? '<a:lum bright="' + Math.round(br * 1e5) + '" contrast="' + Math.round(ct * 1e5) + '"/>' : ''); };
            gr.appendChild(b);
          });
        });
        p.appendChild(gr);
      });
    });
  }
  var RECOLOR = [
    ['No Recolor', '', 'none'], ['Grayscale', '<a:grayscl/>', 'grayscale(1)'], ['Sepia', '<a:duotone><a:prstClr val="black"/><a:srgbClr val="D9C3A5"><a:tint val="50000"/><a:satMod val="180000"/></a:srgbClr></a:duotone>', 'sepia(1)'],
    ['Washout', '<a:lum bright="70000" contrast="-70000"/>', 'brightness(1.6) contrast(0.35)'], ['Black and White', '<a:biLevel thresh="50000"/>', 'grayscale(1) contrast(30)'],
    ['Accent 1 Dark', 'accent1', ''], ['Accent 2 Dark', 'accent2', ''], ['Accent 5 Dark', 'accent5', ''], ['Accent 6 Dark', 'accent6', '']
  ];
  function colorMenu2(anchor) {
    var n = pics()[0]; if (!n) return;
    natSize(n, function (ns) {
      U.openPop(anchor, function (p, close) {
        p.appendChild(U.el('h4', null, 'Recolor'));
        var gr = U.el('div'); gr.style.cssText = 'display:grid;grid-template-columns:repeat(3,76px);gap:6px;padding:4px 8px';
        RECOLOR.forEach(function (r) {
          var acc = /^accent/.test(r[1]), xml = acc ? '<a:duotone>' + sc(r[1], '<a:shade val="45000"/><a:satMod val="135000"/>') + '<a:prstClr val="white"/></a:duotone>' : r[1];
          var b = U.el('button', null, '<span style="font-size:10px;position:absolute;left:0;right:0;bottom:0;background:#000a;color:#fff">' + esc(r[0]) + '</span>'); b.title = r[0];
          b.style.cssText = 'position:relative;width:76px;height:56px;border-radius:3px;background:#333 center/cover no-repeat url(' + (ns ? ns.url : '') + ');filter:' + (acc ? 'grayscale(1) sepia(1) hue-rotate(180deg)' : r[2]);
          b.onclick = function () { close(); setBlipFx(pics(), ['grayscl', 'duotone', 'biLevel', 'lum'].filter(function (k) { return r[1] || k !== 'lum'; }), xml); };
          gr.appendChild(b);
        });
        p.appendChild(gr);
      });
    });
  }
  function transpMenu(anchor) {
    U.menu(anchor, [{ h: 'Picture Transparency' }].concat([0, 15, 30, 50, 65, 80, 95].map(function (v) { return { t: v + '%', fn: function () { setBlipFx(pics(), ['alphaModFix'], v ? '<a:alphaModFix amt="' + (100 - v) * 1000 + '"/>' : ''); } }; })));
  }
  function changePicture() {
    var n = pics()[0]; if (!n) return;
    pickImage(function (bytes, ext) {
      var keep = S.sel.slice();
      App.mutate(function () { var rid = addMedia(App.curPath(), bytes, ext); var b = blipOf(n); b.setAttributeNS(C.NSMAP.r, 'r:embed', rid); var sr = C.pth(n, 'blipFill/srcRect'); if (sr) kids(sr.parentNode, 'srcRect').forEach(function (s) { ['l', 't', 'r', 'b'].forEach(function (k) { s.removeAttribute(k); }); }); S.pkg.touch(n); });
      refresh(keep); U.toast('Picture changed');
    });
  }
  function resetPicture(withSize) {
    var list = pics(); if (!list.length) return;
    var go = function (sizes) {
      mut(list, function (n, i) {
        var b = blipOf(n); kids(b).forEach(function (c) { if (c.localName !== 'extLst') b.removeChild(c); });
        var pr = spPr(n); effKey(n, '*', null); kids(pr, 'ln').forEach(function (c) { pr.removeChild(c); }); E.putOrdered(pr, C.fromXml(n.ownerDocument, '<a:prstGeom prst="rect"><a:avLst/></a:prstGeom>'), E.ORD_SP, ['prstGeom', 'custGeom']);
        if (withSize) { var bf = kid(n, 'blipFill'), sr = kid(bf, 'srcRect'); if (sr) bf.removeChild(sr); var ns = sizes[list.indexOf(n)], f = X.effXfrm(n, S.r.ctx); if (ns && f) { var k = Math.min(S.r.ctx.size.cx * 0.9 / (ns.w * PXE), S.r.ctx.size.cy * 0.9 / (ns.h * PXE), 1); E.setXfrm(S.pkg, n, { x: f.x, y: f.y, cx: ns.w * PXE * k, cy: ns.h * PXE * k }); } }
      });
    };
    if (!withSize) return go([]);
    var sizes = [], left = list.length; list.forEach(function (n, i) { natSize(n, function (ns) { sizes[i] = ns; if (!--left) go(sizes); }); });
  }
  var PSTY = [
    ['Simple Frame, White', { ln: '<a:ln w="88900" cap="sq"><a:solidFill><a:srgbClr val="FFFFFF"/></a:solidFill><a:miter lim="800000"/></a:ln>', sh: '<a:outerShdw blurRad="55000" dist="18000" dir="5400000" algn="tl" rotWithShape="0"><a:srgbClr val="000000"><a:alpha val="40000"/></a:srgbClr></a:outerShdw>' }],
    ['Simple Frame, Black', { ln: '<a:ln w="88900" cap="sq"><a:solidFill><a:srgbClr val="000000"/></a:solidFill><a:miter lim="800000"/></a:ln>' }],
    ['Drop Shadow Rectangle', { sh: '<a:outerShdw blurRad="76200" dist="38100" dir="5400000" algn="t" rotWithShape="0"><a:srgbClr val="000000"><a:alpha val="40000"/></a:srgbClr></a:outerShdw>' }],
    ['Center Shadow Rectangle', { sh: '<a:outerShdw blurRad="152400" algn="ctr" rotWithShape="0"><a:srgbClr val="000000"><a:alpha val="45000"/></a:srgbClr></a:outerShdw>' }],
    ['Rounded Diagonal Corner, White', { geo: 'round2DiagRect', ln: '<a:ln w="88900" cap="sq"><a:solidFill><a:srgbClr val="FFFFFF"/></a:solidFill><a:miter lim="800000"/></a:ln>', sh: '<a:outerShdw blurRad="55000" dist="18000" dir="5400000" algn="tl" rotWithShape="0"><a:srgbClr val="000000"><a:alpha val="40000"/></a:srgbClr></a:outerShdw>' }],
    ['Snip Diagonal Corner, White', { geo: 'snip2DiagRect', ln: '<a:ln w="88900" cap="sq"><a:solidFill><a:srgbClr val="FFFFFF"/></a:solidFill><a:miter lim="800000"/></a:ln>' }],
    ['Soft Edge Rectangle', { soft: '<a:softEdge rad="112500"/>' }],
    ['Reflected Rounded Rectangle', { geo: 'roundRect', refl: '<a:reflection blurRad="12700" stA="38000" endPos="28000" dist="5000" dir="5400000" sy="-100000" algn="bl" rotWithShape="0"/>' }],
    ['Oval', { geo: 'ellipse', sh: '<a:outerShdw blurRad="63500" dist="25400" dir="5400000" algn="t" rotWithShape="0"><a:srgbClr val="000000"><a:alpha val="35000"/></a:srgbClr></a:outerShdw>' }],
    ['Rounded Rectangle', { geo: 'roundRect' }]
  ];
  function picStyles(anchor) {
    var n = pics()[0]; if (!n) return;
    natSize(n, function (ns) {
      U.openPop(anchor, function (p, close) {
        p.appendChild(U.el('h4', null, 'Picture Styles'));
        var gr = U.el('div'); gr.style.cssText = 'display:grid;grid-template-columns:repeat(5,62px);gap:8px;padding:6px 10px';
        PSTY.forEach(function (s) {
          var o = s[1], b = U.el('button'); b.title = s[0];
          var rad = o.geo === 'ellipse' ? '50%' : /round/i.test(o.geo || '') ? '10px' : /snip/.test(o.geo || '') ? '0' : '0';
          b.style.cssText = 'width:62px;height:46px;background:#888 center/cover no-repeat url(' + (ns ? ns.url : '') + ');border-radius:' + rad + ';' + (o.ln ? 'border:3px solid ' + (/000000/.test(o.ln) ? '#000' : '#fff') + ';' : '') + (o.sh ? 'box-shadow:0 3px 6px #000a;' : '') + (o.soft ? 'mask-image:radial-gradient(#000 55%,transparent 80%);-webkit-mask-image:radial-gradient(#000 55%,transparent 80%);' : '');
          b.onclick = function () { close(); mut(pics(), function (n2) { var pr = spPr(n2); E.putOrdered(pr, C.fromXml(n2.ownerDocument, '<a:prstGeom prst="' + (o.geo || 'rect') + '"><a:avLst/></a:prstGeom>'), E.ORD_SP, ['prstGeom', 'custGeom']); putLn(n2, o.ln || null); effKey(n2, '*', null); if (o.sh) effKey(n2, 'outerShdw', o.sh); if (o.soft) effKey(n2, 'softEdge', o.soft); if (o.refl) effKey(n2, 'reflection', o.refl); }); };
          gr.appendChild(b);
        });
        p.appendChild(gr);
      });
    });
  }

  // ---------- Crop ----------
  var crop = null;
  function srcOf(n) { var sr = C.pth(n, 'blipFill/srcRect'); return { l: sr ? atn(sr, 'l', 0) / 1e5 : 0, t: sr ? atn(sr, 't', 0) / 1e5 : 0, r: sr ? atn(sr, 'r', 0) / 1e5 : 0, b: sr ? atn(sr, 'b', 0) / 1e5 : 0 }; }
  function setSrc(n, s) {
    var bf = kid(n, 'blipFill'), sr = kid(bf, 'srcRect');
    if (!sr) { sr = C.fromXml(n.ownerDocument, '<a:srcRect/>'); bf.insertBefore(sr, kid(bf, 'stretch') || kid(bf, 'tile') || null); }
    ['l', 't', 'r', 'b'].forEach(function (k) { var v = Math.round(s[k] * 1e5); if (Math.abs(v) < 2) sr.removeAttribute(k); else sr.setAttribute(k, v); });
    S.pkg.touch(n);
  }
  function startCrop() {
    var n = pics()[0]; if (!n) { U.toast('Select a picture first'); return; }
    var f = X.effXfrm(n, S.r.ctx); if (f.rot) { U.toast('Crop works on pictures that are not rotated'); return; }
    natSize(n, function (ns) { crop = { n: n, url: ns ? ns.url : '' }; App.drawSel(); U.toast('Drag the black handles to crop. Tap Crop again or outside to finish.'); RB.refresh(); });
  }
  function endCrop() { if (!crop) return; crop = null; App.drawSel(); RB.refresh(); App.refreshThumb(); }
  App.endCrop = endCrop; App.cropOn = function () { return !!crop; };
  function geomNow(n) { var f = X.effXfrm(n, S.r.ctx), s = srcOf(n), iw = f.cx / Math.max(0.01, 1 - s.l - s.r), ih = f.cy / Math.max(0.01, 1 - s.t - s.b); return { f: f, s: s, ix: f.x - s.l * iw, iy: f.y - s.t * ih, iw: iw, ih: ih }; }
  (App.selHooks = App.selHooks || []).push(function (L) {
    if (!crop) return;
    if (S.sel[0] !== crop.n || !crop.n.parentNode) { crop = null; return; }
    Array.prototype.forEach.call(L.querySelectorAll('.hd,.rot,.rl'), function (e) { e.remove(); });
    var gm = geomNow(crop.n), z = S.zoom, p2 = function (v) { return v / PXE; };
    var ghost = U.el('div', 'cropghost'); ghost.style.cssText = 'position:absolute;left:' + p2(gm.ix) + 'px;top:' + p2(gm.iy) + 'px;width:' + p2(gm.iw) + 'px;height:' + p2(gm.ih) + 'px;background:center/100% 100% no-repeat url(' + crop.url + ');opacity:.45;pointer-events:auto;outline:' + (1 / z) + 'px dashed #888;cursor:move;touch-action:none';
    var rx1 = (gm.f.x - gm.ix) / gm.iw * 100, ry1 = (gm.f.y - gm.iy) / gm.ih * 100, rx2 = (gm.f.x + gm.f.cx - gm.ix) / gm.iw * 100, ry2 = (gm.f.y + gm.f.cy - gm.iy) / gm.ih * 100;
    ghost.style.clipPath = 'polygon(evenodd,0% 0%,100% 0%,100% 100%,0% 100%,0% 0%,' + rx1 + '% ' + ry1 + '%,' + rx1 + '% ' + ry2 + '%,' + rx2 + '% ' + ry2 + '%,' + rx2 + '% ' + ry1 + '%,' + rx1 + '% ' + ry1 + '%)';
    L.insertBefore(ghost, L.firstChild);
    var fr = U.el('div'); fr.style.cssText = 'position:absolute;left:' + p2(gm.f.x) + 'px;top:' + p2(gm.f.y) + 'px;width:' + p2(gm.f.cx) + 'px;height:' + p2(gm.f.cy) + 'px;pointer-events:auto;cursor:move;touch-action:none;box-shadow:0 0 0 ' + (1.5 / z) + 'px #fff';
    L.appendChild(fr);
    var hs = (innerWidth < 700 ? 22 : 16) / z, th = 4 / z;
    [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]].forEach(function (h) {
      var d = U.el('div', 'cph'); var corner = h[0] && h[1];
      var w = corner ? hs : (h[0] ? th : hs * 1.4), hh = corner ? hs : (h[1] ? th : hs * 1.4);
      d.style.cssText = 'position:absolute;background:#000;border:' + (1 / z) + 'px solid #fff;pointer-events:auto;touch-action:none;width:' + w + 'px;height:' + hh + 'px;left:' + (p2(gm.f.x) + (h[0] + 1) / 2 * p2(gm.f.cx) - w / 2) + 'px;top:' + (p2(gm.f.y) + (h[1] + 1) / 2 * p2(gm.f.cy) - hh / 2) + 'px;cursor:' + (corner ? (h[0] === h[1] ? 'nwse' : 'nesw') : h[0] ? 'ew' : 'ns') + '-resize';
      d.onpointerdown = function (e) { dragCrop(e, h); };
      L.appendChild(d);
    });
    fr.onpointerdown = ghost.onpointerdown = function (e) { dragCrop(e, null); };
  });
  function dragCrop(e, h) {
    e.preventDefault(); e.stopPropagation(); var n = crop.n, g0 = geomNow(n), sx = e.clientX, sy = e.clientY, based = false, tg = e.target;
    try { tg.setPointerCapture(e.pointerId); } catch (x) { }
    function mv(ev) {
      if (!based) { App.beginLive(); based = true; }
      var dx = (ev.clientX - sx) / S.zoom * PXE, dy = (ev.clientY - sy) / S.zoom * PXE;
      var x0 = g0.f.x, y0 = g0.f.y, x1 = g0.f.x + g0.f.cx, y1 = g0.f.y + g0.f.cy, ix = g0.ix, iy = g0.iy;
      if (!h) { // geser gambar di bawah bingkai
        ix = Math.min(x0, Math.max(x1 - g0.iw, g0.ix + dx)); iy = Math.min(y0, Math.max(y1 - g0.ih, g0.iy + dy));
      } else {
        var mn = 6 * PXE;
        if (h[0] < 0) x0 = Math.max(ix, Math.min(x1 - mn, x0 + dx)); if (h[0] > 0) x1 = Math.min(ix + g0.iw, Math.max(x0 + mn, x1 + dx));
        if (h[1] < 0) y0 = Math.max(iy, Math.min(y1 - mn, y0 + dy)); if (h[1] > 0) y1 = Math.min(iy + g0.ih, Math.max(y0 + mn, y1 + dy));
      }
      E.setXfrm(S.pkg, n, { x: x0, y: y0, cx: x1 - x0, cy: y1 - y0 });
      setSrc(n, { l: (x0 - ix) / g0.iw, t: (y0 - iy) / g0.ih, r: (ix + g0.iw - x1) / g0.iw, b: (iy + g0.ih - y1) / g0.ih });
      S.dirty = true; App.renderStage();
    }
    function up() { tg.removeEventListener('pointermove', mv); tg.removeEventListener('pointerup', up); tg.removeEventListener('pointercancel', up); if (based) App.endLive(); App.renderStage(); App.select([n]); }
    tg.addEventListener('pointermove', mv); tg.addEventListener('pointerup', up); tg.addEventListener('pointercancel', up);
  }
  App.on('sel', function () { if (crop && S.sel[0] !== crop.n) endCrop(); });
  App.on('slide', function () { if (crop) endCrop(); });
  document.addEventListener('keydown', function (e) { if (crop && (e.key === 'Escape' || e.key === 'Enter')) { e.preventDefault(); endCrop(); } }, true);
  function cropFillFit(mode) {
    var n = pics()[0]; if (!n) return;
    natSize(n, function (ns) {
      if (!ns) return; var f = X.effXfrm(n, S.r.ctx), A = ns.w / ns.h, F = f.cx / f.cy, s;
      if (mode === 'fill') s = A > F ? { l: (1 - F / A) / 2, r: (1 - F / A) / 2, t: 0, b: 0 } : { t: (1 - A / F) / 2, b: (1 - A / F) / 2, l: 0, r: 0 };
      else s = A > F ? { t: -(A / F - 1) / 2, b: -(A / F - 1) / 2, l: 0, r: 0 } : { l: -(F / A - 1) / 2, r: -(F / A - 1) / 2, t: 0, b: 0 };
      App.mutate(function () { setSrc(n, s); }); refresh([n]);
    });
  }
  function cropRatio(rw, rh) {
    var n = pics()[0]; if (!n) return;
    natSize(n, function (ns) {
      if (!ns) return; var gm = geomNow(n), A = ns.w / ns.h, r = rw / rh, cx = gm.ix + gm.iw / 2, cy = gm.iy + gm.ih / 2, w, h;
      if (A > r) { h = gm.ih; w = h * r; } else { w = gm.iw; h = w / r; }
      var x0 = cx - w / 2, y0 = cy - h / 2;
      App.mutate(function () { E.setXfrm(S.pkg, n, { x: x0, y: y0, cx: w, cy: h }); setSrc(n, { l: (x0 - gm.ix) / gm.iw, t: (y0 - gm.iy) / gm.ih, r: (gm.ix + gm.iw - x0 - w) / gm.iw, b: (gm.iy + gm.ih - y0 - h) / gm.ih }); }); refresh([n]);
    });
  }
  function cropMenu(anchor) {
    U.openPop(anchor, function (p, close) {
      function mi(label, fn) { var b = U.el('button', 'mi', '<span>' + esc(label) + '</span>'); b.onclick = function () { close(); fn(); }; p.appendChild(b); }
      mi(crop ? 'Finish Crop' : 'Crop', function () { if (crop) endCrop(); else startCrop(); });
      p.appendChild(U.el('h4', null, 'Crop to Shape'));
      var gal = U.el('div', 'gal'); gal.style.gridTemplateColumns = 'repeat(6,48px)';
      ['rect', 'roundRect', 'ellipse', 'triangle', 'diamond', 'hexagon', 'octagon', 'star5', 'heart', 'cloud', 'snip2DiagRect', 'round2DiagRect'].forEach(function (s) { var b = U.el('button', null, RB.shapeThumb(s)); b.title = s; b.onclick = function () { close(); setGeom(pics(), s); }; gal.appendChild(b); });
      p.appendChild(gal);
      p.appendChild(U.el('h4', null, 'Aspect Ratio'));
      var ar = U.el('div'); ar.style.cssText = 'display:flex;flex-wrap:wrap;gap:4px;padding:2px 8px';
      [[1, 1], [2, 3], [3, 2], [3, 4], [4, 3], [9, 16], [16, 9], [16, 10]].forEach(function (r) { var b = U.el('button', 'chip', r[0] + ':' + r[1]); b.onclick = function () { close(); cropRatio(r[0], r[1]); }; ar.appendChild(b); });
      p.appendChild(ar);
      mi('Fill', function () { cropFillFit('fill'); }); mi('Fit', function () { cropFillFit('fit'); });
    });
  }

  RB.addContext({ id: 'picfmt', label: 'Picture Format', before: 'table', test: function () { return pics().length > 0; } });
  RB.tabs.picfmt = function () {
    var pN = function () { return pics(); };
    return [
      grp('Adjust', [btn('Corrections', null, correctionsMenu, { big: true, car: true, glyph: '☀' }), btn('Color', null, colorMenu2, { big: true, car: true, glyph: '◑' }), btn('Transparency', null, transpMenu, { big: true, car: true, glyph: '▦' }),
        col([btn('Change Picture', 'image', changePicture, { sm: true }), btn('Reset Picture', null, function (b) { U.menu(b, [{ t: 'Reset Picture', fn: function () { resetPicture(false); } }, { t: 'Reset Picture and Size', fn: function () { resetPicture(true); } }]); }, { sm: true, car: true, glyph: '↺' })])]),
      grp('Picture Styles', [btn('Quick Styles', null, picStyles, { big: true, car: true, glyph: '🖼' }), col([btn('Picture Border', 'outline', function (b) { outlineMenu(b, pN); }, { sm: true, car: true }), btn('Picture Effects', null, RB.more.effectsMenu, { sm: true, car: true, glyph: 'Fx' })])]),
      grp('Accessibility', [btn('Alt Text', null, altText, { big: true, glyph: '⌨' })]),
      arrangeGrp(),
      grp('Size', [btn('Crop', null, function (b) { cropMenu(b); }, { big: true, car: true, glyph: '⌗', on: function () { return !!crop; } }), col(sizeGrp(true))])
    ];
  };
  // ketuk dua kali pada gambar membuka crop seperti PowerPoint pada layar sentuh tidak, jadi lewat tombol saja
  App.startCrop = startCrop; App.cropFillFit = cropFillFit; App.cropRatio = cropRatio;
  App.picFx = { setBlipFx: function (xml, names) { setBlipFx(pics(), names, xml); }, reset: resetPicture, styles: PSTY, applyStyle: function (i) { var o = PSTY[i][1]; mut(pics(), function (n2) { var pr = spPr(n2); E.putOrdered(pr, C.fromXml(n2.ownerDocument, '<a:prstGeom prst="' + (o.geo || 'rect') + '"><a:avLst/></a:prstGeom>'), E.ORD_SP, ['prstGeom', 'custGeom']); putLn(n2, o.ln || null); effKey(n2, '*', null); if (o.sh) effKey(n2, 'outerShdw', o.sh); if (o.soft) effKey(n2, 'softEdge', o.soft); if (o.refl) effKey(n2, 'reflection', o.refl); }); } };
  App.shapeFx = { applyStyle: function (ri, ci) { applyShapeStyle(STY_ROWS[ri], STY_COLS[ci]); }, wordArt: function (i) { var w = WA[i]; App.format({ fillXml: w.fill, lnXml: w.ln, effXml: w.eff }); }, fillXml: function (x) { mut(shps(), function (n) { putFill(n, x); }); }, gradXml: gradXml, setFillAlpha: function (v) { setFillAlpha(shps(), v); } };
})(window);
