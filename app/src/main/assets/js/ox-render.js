// Penggambar slide OOXML ke DOM. Mengikuti pewarisan slide, layout, master, dan tema.
(function (g) {
  'use strict';
  var C = g.OXC, G = g.OXG, kid = C.kid, kids = C.kids, pth = C.pth, at = C.at, atn = C.atn;
  var PX = 9525, uidn = 0;
  function e2p(v) { return v / PX; }
  function f2(n) { return +n.toFixed(2); }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }

  // ---------- konteks ----------
  function pres(pkg) { return pkg.xml('ppt/presentation.xml'); }
  function slideSize(pkg) { var s = pth(pres(pkg).documentElement, 'sldSz'); return { cx: atn(s, 'cx', 9144000), cy: atn(s, 'cy', 6858000) }; }
  function clrMapOf(node) { var m = {}; if (node) for (var i = 0; i < node.attributes.length; i++) m[node.attributes[i].name] = node.attributes[i].value; return m; }
  function chain(pkg, path) {
    var kind = /slideLayouts\//.test(path) ? 'layout' : /slideMasters\//.test(path) ? 'master' : 'slide';
    var c = { pkg: pkg, path: path, kind: kind, size: slideSize(pkg) };
    c.slide = kind === 'slide' ? pkg.xml(path) : null;
    if (kind === 'slide') { var lr = pkg.relOfType(path, 'slideLayout')[0]; c.layoutPath = lr && lr.target; }
    else if (kind === 'layout') c.layoutPath = path;
    c.layout = c.layoutPath ? pkg.xml(c.layoutPath) : null;
    if (kind === 'master') c.masterPath = path; else { var mr = c.layoutPath && pkg.relOfType(c.layoutPath, 'slideMaster')[0]; c.masterPath = mr && mr.target; }
    c.master = c.masterPath ? pkg.xml(c.masterPath) : null;
    c.theme = C.themeOf(pkg, c.masterPath);
    var cm = c.master && pth(c.master.documentElement, 'clrMap');
    c.clrMap = clrMapOf(cm);
    [c.layout, c.slide].forEach(function (d) { var o = d && pth(d.documentElement, 'clrMapOvr/overrideClrMapping'); if (o) c.clrMap = clrMapOf(o); });
    c.defText = pth(pres(pkg).documentElement, 'defaultTextStyle');
    c.txStyles = c.master && pth(c.master.documentElement, 'txStyles');
    return c;
  }
  function cctx(ctx, extra) { var o = {}; for (var k in ctx) o[k] = ctx[k]; for (var j in extra) o[j] = extra[j]; return o; }

  // ---------- placeholder ----------
  function nvOf(sp) { for (var c = sp.firstElementChild; c; c = c.nextElementSibling) if (/^nv/.test(c.localName)) return c; return null; }
  function phOf(sp) { var nv = nvOf(sp); return nv ? pth(nv, 'nvPr/ph') : null; }
  function normType(t) { t = t || 'obj'; if (t === 'ctrTitle' || t === 'title') return 'title'; if (t === 'dt' || t === 'ftr' || t === 'sldNum') return t; return 'body'; }
  function treeOf(doc) { return doc && pth(doc.documentElement, 'cSld/spTree'); }
  function findPh(tree, ph, typeOnly) {
    if (!tree || !ph) return null;
    var idx = typeOnly ? null : at(ph, 'idx'), tp = normType(at(ph, 'type')), best = null, byType = null;
    kids(tree).forEach(function (s) {
      if (s.localName !== 'sp' && s.localName !== 'pic' && s.localName !== 'graphicFrame') return;
      var p = phOf(s); if (!p) return;
      if (idx != null && at(p, 'idx') === idx && !best) best = s;
      if (normType(at(p, 'type')) === tp && !byType) byType = s;
    });
    return best || byType;
  }
  function phChain(ctx, sp) {
    var ph = phOf(sp); if (!ph) return [null, null];
    var lay = ctx.kind === 'slide' ? findPh(treeOf(ctx.layout), ph) : null;
    var mph = lay ? phOf(lay) : ph;
    var mas = ctx.kind === 'master' ? null : findPh(treeOf(ctx.master), mph, true);
    return [lay, mas];
  }

  // ---------- geometri xfrm ----------
  function xfrmEl(sp) {
    var n = sp.localName;
    if (n === 'graphicFrame') return kid(sp, 'xfrm');
    if (n === 'grpSp') return pth(sp, 'grpSpPr/xfrm');
    return pth(sp, 'spPr/xfrm');
  }
  function readX(x) {
    if (!x) return null;
    var o = kid(x, 'off'), e = kid(x, 'ext');
    return { x: atn(o, 'x', 0), y: atn(o, 'y', 0), cx: atn(e, 'cx', 0), cy: atn(e, 'cy', 0), rot: atn(x, 'rot', 0) / 60000, fh: at(x, 'flipH') === '1' || at(x, 'flipH') === 'true', fv: at(x, 'flipV') === '1' || at(x, 'flipV') === 'true',
      chx: atn(kid(x, 'chOff'), 'x', 0), chy: atn(kid(x, 'chOff'), 'y', 0), chcx: atn(kid(x, 'chExt'), 'cx', 0), chcy: atn(kid(x, 'chExt'), 'cy', 0) };
  }
  function effXfrm(sp, ctx) {
    var x = readX(xfrmEl(sp)); if (x) return x;
    var pc = phChain(ctx, sp);
    for (var i = 0; i < 2; i++) if (pc[i]) { var y = readX(xfrmEl(pc[i])); if (y) { y.rot = 0; return y; } }
    return null;
  }

  // ---------- isi, garis, efek ----------
  var uid = function (p) { return p + (++uidn); };
  function fillFrom(el, ctx) {
    // el berisi anak noFill, solidFill, gradFill, blipFill, pattFill
    for (var c = el.firstElementChild; c; c = c.nextElementSibling) {
      var n = c.localName;
      if (n === 'noFill') return { t: 'none' };
      if (n === 'solidFill') return { t: 'solid', c: C.colorChild(c, ctx) };
      if (n === 'gradFill') {
        var stops = kids(kid(c, 'gsLst'), 'gs').map(function (s) { return { pos: atn(s, 'pos', 0) / 1000, c: C.colorChild(s, ctx) }; });
        stops = stops.map(function (s, i) { s.i = i; return s; }).sort(function (a, b) { return a.pos - b.pos || a.i - b.i; });
        var lin = kid(c, 'lin'), pa = kid(c, 'path');
        return { t: 'grad', stops: stops, ang: lin ? atn(lin, 'ang', 0) / 60000 : null, path: pa ? at(pa, 'path', 'circle') : null, rect: pa && kid(pa, 'fillToRect'), scaled: lin && at(lin, 'scaled') === '1' };
      }
      if (n === 'blipFill') { var bl = kid(c, 'blip'); var sr = kid(c, 'srcRect'); var am = bl && kid(bl, 'alphaModFix'); return { t: 'blip', rid: bl && bl.getAttributeNS(C.NSMAP.r, 'embed'), src: sr, alpha: am ? atn(am, 'amt', 100000) / 1e5 : null, tile: kid(c, 'tile') ? { sx: atn(kid(c, 'tile'), 'sx', 100000) / 1e5, sy: atn(kid(c, 'tile'), 'sy', 100000) / 1e5, tx: atn(kid(c, 'tile'), 'tx', 0), ty: atn(kid(c, 'tile'), 'ty', 0) } : null }; }
      if (n === 'pattFill') return { t: 'solid', c: C.colorChild(kid(c, 'fgClr'), ctx) || C.colorChild(kid(c, 'bgClr'), ctx) };
      if (n === 'grpFill') return { t: 'group' };
    }
    return null;
  }
  function styleRef(sp, name) { return pth(sp, 'style/' + name); }
  function shapeFill(sp, ctx, chainSp) {
    var list = [sp].concat(chainSp || []);
    for (var i = 0; i < list.length; i++) {
      var s = list[i]; if (!s) continue;
      var spPr = kid(s, 'spPr') || kid(s, 'grpSpPr'); if (!spPr) continue;
      var f = fillFrom(spPr, ctx); if (f) return f;
    }
    var fr = styleRef(sp, 'fillRef');
    if (fr) {
      var idx = atn(fr, 'idx', 0); if (idx === 0) return { t: 'none' };
      var pc = C.colorChild(fr, ctx), lst = idx >= 1001 ? ctx.theme.bgFill : ctx.theme.fill, el = lst[(idx >= 1001 ? idx - 1001 : idx - 1)];
      if (el) return fillFrom(kid({ firstElementChild: el, }, 'x') || { firstElementChild: el }, cctx(ctx, { phClr: pc && pc.rgb })) || fillFrom(wrap(el), cctx(ctx, { phClr: pc && pc.rgb }));
    }
    return null;
  }
  function wrap(el) { return { firstElementChild: el }; }
  function mergeLn(base, el, ctx) {
    var o = base ? Object.assign({}, base) : { w: 0, fill: null, dash: 'solid', cap: 'flat', join: 'round', head: null, tail: null };
    if (!el) return o;
    if (el.hasAttribute('w')) o.w = atn(el, 'w', 0);
    if (el.hasAttribute('cap')) o.cap = at(el, 'cap');
    kids(el).forEach(function (c) {
      var n = c.localName;
      if (n === 'noFill') o.fill = { t: 'none' };
      else if (n === 'solidFill') o.fill = { t: 'solid', c: C.colorChild(c, ctx) };
      else if (n === 'gradFill') { var f = fillFrom(wrap(c), ctx); o.fill = f; }
      else if (n === 'prstDash') o.dash = at(c, 'val', 'solid');
      else if (n === 'custDash') o.dash = 'dash';
      else if (n === 'round' || n === 'bevel' || n === 'miter') o.join = n;
      else if (n === 'headEnd') o.head = at(c, 'type', 'none') === 'none' ? null : { type: at(c, 'type'), w: at(c, 'w', 'med'), l: at(c, 'len', 'med') };
      else if (n === 'tailEnd') o.tail = at(c, 'type', 'none') === 'none' ? null : { type: at(c, 'type'), w: at(c, 'w', 'med'), l: at(c, 'len', 'med') };
    });
    return o;
  }
  function shapeLine(sp, ctx, chainSp) {
    var base = null, lr = styleRef(sp, 'lnRef');
    if (lr) {
      var idx = atn(lr, 'idx', 0), pc = C.colorChild(lr, ctx);
      if (idx > 0 && ctx.theme.ln[idx - 1]) base = mergeLn(null, ctx.theme.ln[idx - 1], cctx(ctx, { phClr: pc && pc.rgb }));
      else base = { w: 0, fill: { t: 'none' }, dash: 'solid', cap: 'flat', join: 'round' };
      if (base && !base.fill && pc) base.fill = { t: 'solid', c: pc };
    }
    var list = (chainSp || []).concat([sp]).reverse();
    list.forEach(function (s) { if (!s) return; var spPr = kid(s, 'spPr'); var l = spPr && kid(spPr, 'ln'); if (l) base = mergeLn(base, l, ctx); });
    return base;
  }
  function applyEffects(el, sp, ctx, w, h, open) {
    var svg = el.firstChild; if (!svg || open || !svg.style) return;
    var flt = [], sh = shapeShadow(sp, ctx), glw = shapeGlow(sp, ctx), ef = pth(sp, 'spPr/effectLst');
    if (sh) flt.push('drop-shadow(' + f2(sh.x) + 'px ' + f2(sh.y) + 'px ' + f2(sh.blur / 2) + 'px ' + C.css(sh.c) + ')');
    if (glw) { flt.push('drop-shadow(0 0 ' + f2(glw.rad / 2) + 'px ' + C.css(glw.c) + ')'); flt.push('drop-shadow(0 0 ' + f2(glw.rad / 2) + 'px ' + C.css(glw.c) + ')'); }
    var bv = pth(sp, 'spPr/sp3d/bevelT'); if (bv) { var bw = Math.max(1, Math.min(5, e2p(atn(bv, 'w', 76200)) / 2.5)); flt.push('drop-shadow(' + f2(-bw) + 'px ' + f2(-bw) + 'px 0 rgba(255,255,255,.45))'); flt.push('drop-shadow(' + f2(bw) + 'px ' + f2(bw) + 'px 0 rgba(0,0,0,.25))'); }
    var se = ef && kid(ef, 'softEdge'); if (se) flt.push('blur(' + f2(Math.max(0.5, Math.min(e2p(atn(se, 'rad', 0)) / 2, Math.min(w, h) / 5))) + 'px)');
    if (flt.length) svg.style.filter = flt.join(' ');
    var rf = ef && kid(ef, 'reflection'); if (rf) { var end = Math.round(atn(rf, 'endPos', 35000) / 1000); svg.style.webkitBoxReflect = 'below 1px linear-gradient(transparent ' + (100 - end) + '%, rgba(255,255,255,.4))'; }
  }
  function shapeGlow(sp, ctx) {
    var spPr = kid(sp, 'spPr'), ef = spPr && kid(spPr, 'effectLst'), gl = ef && kid(ef, 'glow'); if (!gl) return null;
    var c = C.colorChild(gl, ctx); return c ? { rad: e2p(atn(gl, 'rad', 0)), c: c } : null;
  }
  function shapeShadow(sp, ctx) {
    var spPr = kid(sp, 'spPr'), ef = spPr && kid(spPr, 'effectLst'), sh = ef && kid(ef, 'outerShdw');
    if (!ef) { var er = styleRef(sp, 'effectRef'); if (er && atn(er, 'idx', 0) > 0) { var te = ctx.theme.effect[atn(er, 'idx', 0) - 1]; var l2 = te && kid(te, 'effectLst'); sh = l2 && kid(l2, 'outerShdw'); if (sh) { var pc = C.colorChild(er, ctx); ctx = cctx(ctx, { phClr: pc && pc.rgb }); } } }
    if (!sh) return null;
    var c = C.colorChild(sh, ctx), dist = e2p(atn(sh, 'dist', 0)), dir = atn(sh, 'dir', 0) / 60000 * Math.PI / 180, blur = e2p(atn(sh, 'blurRad', 0));
    return { x: dist * Math.cos(dir), y: dist * Math.sin(dir), blur: blur, c: c };
  }

  // ---------- SVG isi dan garis ----------
  function dashArr(d, w) {
    var u = Math.max(w, 1), m = { dash: [4, 3], sysDash: [3, 1], dot: [1, 3], sysDot: [1, 1], lgDash: [8, 3], dashDot: [4, 3, 1, 3], sysDashDot: [3, 1, 1, 1], lgDashDot: [8, 3, 1, 3], lgDashDotDot: [8, 3, 1, 3, 1, 3], sysDashDotDot: [3, 1, 1, 1, 1, 1] };
    return m[d] ? m[d].map(function (x) { return f2(x * u); }).join(' ') : '';
  }
  function gradDef(id, fl, w, h) {
    var st = fl.stops.map(function (s) { return '<stop offset="' + s.pos + '%" stop-color="' + C.css(s.c).replace(/rgba?\((\d+),(\d+),(\d+)(?:,([\d.]+))?\)/, function (m, r, g2, b, a) { return 'rgb(' + r + ',' + g2 + ',' + b + ')'; }) + '" stop-opacity="' + (s.c ? s.c.a : 1) + '"/>'; }).join('');
    if (fl.path) {
      var rc = fl.rect, l = rc ? atn(rc, 'l', 50000) : 50000, t = rc ? atn(rc, 't', 50000) : 50000, r = rc ? atn(rc, 'r', 50000) : 50000, b = rc ? atn(rc, 'b', 50000) : 50000;
      var cx = (l + (100000 - r)) / 2 / 1e5 * w, cy = (t + (100000 - b)) / 2 / 1e5 * h, rr = Math.max(w, h) * (fl.path === 'rect' ? 0.7071 : 0.7071);
      return '<radialGradient id="' + id + '" gradientUnits="userSpaceOnUse" cx="' + f2(cx) + '" cy="' + f2(cy) + '" r="' + f2(rr) + '">' + st + '</radialGradient>';
    }
    var a = (fl.ang || 0) * Math.PI / 180, dx = Math.cos(a), dy = Math.sin(a), len = Math.abs(w * dx) + Math.abs(h * dy), cx2 = w / 2, cy2 = h / 2;
    return '<linearGradient id="' + id + '" gradientUnits="userSpaceOnUse" x1="' + f2(cx2 - dx * len / 2) + '" y1="' + f2(cy2 - dy * len / 2) + '" x2="' + f2(cx2 + dx * len / 2) + '" y2="' + f2(cy2 + dy * len / 2) + '">' + st + '</linearGradient>';
  }
  function fillAttr(fl, w, h, defs, d, ctxp) {
    if (!fl || fl.t === 'none') return 'fill="none"';
    if (fl.t === 'solid') return fl.c ? 'fill="' + C.css(fl.c) + '"' : 'fill="none"';
    if (fl.t === 'grad') { var id = uid('gr'); defs.push(gradDef(id, fl, w, h)); return 'fill="url(#' + id + ')"'; }
    if (fl.t === 'blip') {
      var cp = uid('cp'), rel = ctxp.pkg.relBy(ctxp.path, fl.rid) || (ctxp.layoutPath && ctxp.pkg.relBy(ctxp.layoutPath, fl.rid)) || (ctxp.masterPath && ctxp.pkg.relBy(ctxp.masterPath, fl.rid));
      var sr = fl.src, l = sr ? atn(sr, 'l', 0) / 1e5 : 0, t = sr ? atn(sr, 't', 0) / 1e5 : 0, r = sr ? atn(sr, 'r', 0) / 1e5 : 0, b = sr ? atn(sr, 'b', 0) / 1e5 : 0;
      var iw = w / Math.max(0.01, 1 - l - r), ih = h / Math.max(0.01, 1 - t - b);
      defs.push('<clipPath id="' + cp + '"><path d="' + d + '"/></clipPath>');
      ctxp._extra = (ctxp._extra || '') + '<image clip-path="url(#' + cp + ')"' + (fl.tile ? ' data-tile="' + fl.tile.sx + ',' + fl.tile.sy + '"' : '') + (fl.alpha != null && fl.alpha < 1 ? ' opacity="' + fl.alpha + '"' : '') + ' data-media="' + esc(rel ? rel.target : '') + '" x="' + f2(-l * iw) + '" y="' + f2(-t * ih) + '" width="' + f2(iw) + '" height="' + f2(ih) + '" preserveAspectRatio="none"/>';
      return 'fill="none"';
    }
    return 'fill="none"';
  }
  function markerDef(id, end, lw, col) {
    var sz = { sm: 2, med: 3, lg: 5 }, wv = sz[end.w] || 3, lv = sz[end.l] || 3, s = Math.max(lw, 1.5);
    var W = wv * s, L = lv * s, body;
    if (end.type === 'oval') body = '<ellipse cx="' + L / 2 + '" cy="' + W / 2 + '" rx="' + L / 2 + '" ry="' + W / 2 + '" fill="' + col + '"/>';
    else if (end.type === 'diamond') body = '<path d="M0 ' + W / 2 + 'L' + L / 2 + ' 0L' + L + ' ' + W / 2 + 'L' + L / 2 + ' ' + W + 'Z" fill="' + col + '"/>';
    else if (end.type === 'arrow') body = '<path d="M0 0L' + L + ' ' + W / 2 + 'L0 ' + W + '" fill="none" stroke="' + col + '" stroke-width="' + s * 0.8 + '"/>';
    else if (end.type === 'stealth') body = '<path d="M0 0L' + L + ' ' + W / 2 + 'L0 ' + W + 'L' + L * 0.3 + ' ' + W / 2 + 'Z" fill="' + col + '"/>';
    else body = '<path d="M0 0L' + L + ' ' + W / 2 + 'L0 ' + W + 'Z" fill="' + col + '"/>';
    return '<marker id="' + id + '" markerUnits="userSpaceOnUse" markerWidth="' + f2(L) + '" markerHeight="' + f2(W) + '" refX="' + (end.type === 'oval' || end.type === 'diamond' ? L / 2 : L * 0.9) + '" refY="' + W / 2 + '" orient="auto-start-reverse" overflow="visible">' + body + '</marker>';
  }

  // ---------- teks ----------
  var FONTS = [
    [/^(times|georgia|cambria|garamond|book antiqua|palatino|constantia|baskerville|tinos|serif|rockwell|bookman|century$|mt extra)/i, 'Tinos', 1.15],
    [/^(courier|consolas|lucida console|monaco|cousine|menlo|andale)/i, 'Cousine', 1.17],
    [/^(arial|helvetica|verdana|tahoma|trebuchet|franklin|impact|arimo|liberation sans|microsoft sans|lucida sans|gill|century gothic|segoe ui$|roboto|open sans|poppins|montserrat|lato|inter)/i, 'Arimo', 1.15],
    [/^(calibri|aptos|segoe|candara|corbel|carlito|source sans|cambria math)/i, 'Carlito', 1.22]
  ];
  function fontOf(face, theme) {
    if (!face) face = theme.minor;
    if (face === '+mj-lt' || face === '+mj-ea' || face === '+mj-cs') face = theme.major;
    else if (face === '+mn-lt' || face === '+mn-ea' || face === '+mn-cs') face = theme.minor;
    for (var i = 0; i < FONTS.length; i++) if (FONTS[i][0].test(face)) return { css: '"' + FONTS[i][1] + '",sans-serif', lh: FONTS[i][2], name: face };
    return { css: '"' + face.replace(/"/g, '') + '","Carlito",sans-serif', lh: 1.22, name: face };
  }
  var WING = { '§': '▪', 'Ø': '➢', 'v': '❖', 'ü': '✓', 'q': '❑', 'l': '●', 'n': '■', '¨': '◆', 'ê': '❒', 'è': '➔', 'û': '✗', 'o': '○', 'p': '□', 'þ': '☑', 'x': '✖', 'Ÿ': '⬧', '': '▪' };
  function buChar(ch, font) {
    if (font && /wingdings|symbol/i.test(font)) return WING[ch] || (ch.charCodeAt(0) > 0xF000 ? '•' : WING[ch] || '•');
    return ch;
  }
  function numStr(type, n) {
    function alpha(k, up) { var s = ''; k--; do { s = String.fromCharCode((k % 26) + 97) + s; k = Math.floor(k / 26) - 1; } while (k >= 0); return up ? s.toUpperCase() : s; }
    function roman(k, up) { var m = [[1000, 'm'], [900, 'cm'], [500, 'd'], [400, 'cd'], [100, 'c'], [90, 'xc'], [50, 'l'], [40, 'xl'], [10, 'x'], [9, 'ix'], [5, 'v'], [4, 'iv'], [1, 'i']], s = ''; m.forEach(function (p) { while (k >= p[0]) { s += p[1]; k -= p[0]; } }); return up ? s.toUpperCase() : s; }
    var t = type || 'arabicPeriod', v;
    if (/^arabic/.test(t)) v = String(n); else if (/^alphaLc/.test(t)) v = alpha(n, false); else if (/^alphaUc/.test(t)) v = alpha(n, true); else if (/^romanLc/.test(t)) v = roman(n, false); else if (/^romanUc/.test(t)) v = roman(n, true); else v = String(n);
    if (/ParenBoth$/.test(t)) return '(' + v + ')'; if (/ParenR$/.test(t)) return v + ')'; if (/Plain$/.test(t)) return v; return v + '.';
  }
  function newPP() { return { a: {}, rpr: { a: {} } }; }
  function applyR(R, el) {
    if (!el) return;
    for (var i = 0; i < el.attributes.length; i++) R.a[el.attributes[i].name] = el.attributes[i].value;
    kids(el).forEach(function (c) {
      var n = c.localName;
      if (n === 'solidFill' || n === 'noFill' || n === 'gradFill') R.fill = c; else if (n === 'latin') R.latin = at(c, 'typeface'); else if (n === 'highlight') R.hl = c; else if (n === 'hlinkClick') R.hlink = c; else if (n === 'ln') R.ln = c; else if (n === 'effectLst') R.eff = c;
    });
  }
  function applyP(P, el) {
    if (!el) return;
    ['algn', 'marL', 'marR', 'indent', 'defTabSz'].forEach(function (k) { if (el.hasAttribute(k)) P.a[k] = el.getAttribute(k); });
    kids(el).forEach(function (c) {
      var n = c.localName;
      if (n === 'lnSpc' || n === 'spcBef' || n === 'spcAft') P[n] = c;
      else if (n === 'buClr' || n === 'buClrTx') P.buClr = c; else if (/^buSz/.test(n)) P.buSz = c; else if (n === 'buFont' || n === 'buFontTx') P.buFont = c;
      else if (n === 'buNone' || n === 'buChar' || n === 'buAutoNum' || n === 'buBlip') P.bu = c;
      else if (n === 'defRPr') applyR(P.rpr, c);
    });
  }
  function lvlEl(container, lvl) { return container ? kid(container, 'lvl' + (lvl + 1) + 'pPr') : null; }
  function styleList(ctx, sp, phTypeNorm, isPh) {
    var l = [];
    l.push(ctx.defText);
    var tx = ctx.txStyles;
    if (tx) {
      if (isPh) l.push(kid(tx, phTypeNorm === 'title' ? 'titleStyle' : (phTypeNorm === 'body' ? 'bodyStyle' : 'otherStyle')));
      else l.push(kid(tx, 'otherStyle'));
    }
    if (isPh) {
      var pc = phChain(ctx, sp);
      [pc[1], pc[0]].forEach(function (s) { if (s) l.push(pth(s, 'txBody/lstStyle')); });
    }
    l.push(pth(sp, 'txBody/lstStyle'));
    return l;
  }

  // ---------- render teks ----------
  function textFill(R, ctx, dflt) {
    if (R.fill) {
      if (R.fill.localName === 'noFill') return null;
      if (R.fill.localName === 'solidFill') { var c = C.colorChild(R.fill, ctx); return c ? C.css(c) : dflt; }
      if (R.fill.localName === 'gradFill') { var gs = kids(kid(R.fill, 'gsLst'), 'gs')[0]; var c2 = gs && C.colorChild(gs, ctx); return c2 ? C.css(c2) : dflt; }
    }
    return dflt;
  }
  function renderText(sp, ctx, host, o) {
    // o: {box:{w,h}, bodyPr, isPh, phType, defColor, edit, prompt, trInset}
    var tb = kid(sp, 'txBody'); if (!tb) return null;
    var bp = kid(tb, 'bodyPr'), phc = null;
    var isPh = !!phOf(sp), tn = isPh ? normType(at(phOf(sp), 'type')) : null;
    // bodyPr diwarisi of placeholder layout dan master
    var bps = [];
    if (isPh) { var pc = phChain(ctx, sp); [pc[1], pc[0]].forEach(function (s) { var b = s && pth(s, 'txBody/bodyPr'); if (b) bps.push(b); }); }
    bps.push(bp);
    function bpa(n, d) { for (var i = bps.length - 1; i >= 0; i--) if (bps[i] && bps[i].hasAttribute(n)) return bps[i].getAttribute(n); return d; }
    var lI = e2p(+bpa('lIns', 91440)), tI = e2p(+bpa('tIns', 45720)), rI = e2p(+bpa('rIns', 91440)), bI = e2p(+bpa('bIns', 45720));
    if (o.trInset) { lI += o.trInset[0]; tI += o.trInset[1]; rI += o.trInset[2]; bI += o.trInset[3]; }
    var anchor = bpa('anchor', 't'), wrap = bpa('wrap', 'square'), vert = bpa('vert', 'horz'), anchorCtr = bpa('anchorCtr', '0') === '1';
    var af = null;
    for (var i = bps.length - 1; i >= 0; i--) { var b = bps[i]; if (b && (kid(b, 'normAutofit') || kid(b, 'spAutoFit') || kid(b, 'noAutofit'))) { af = kid(b, 'normAutofit') || kid(b, 'spAutoFit') || kid(b, 'noAutofit'); break; } }
    var fscale = af && af.localName === 'normAutofit' ? atn(af, 'fontScale', 100000) / 1e5 : 1;
    var lred = af && af.localName === 'normAutofit' ? atn(af, 'lnSpcReduction', 0) / 1e5 : 0;
    var box = document.createElement('div'); box.className = 'tx';
    var st = box.style;
    st.position = 'absolute'; st.left = f2(lI) + 'px'; st.top = f2(tI) + 'px'; st.width = f2(Math.max(1, o.box.w - lI - rI)) + 'px'; st.height = f2(Math.max(1, o.box.h - tI - bI)) + 'px';
    st.display = 'flex'; st.flexDirection = 'column'; st.justifyContent = anchor === 'ctr' ? 'center' : anchor === 'b' ? 'flex-end' : 'flex-start';
    st.overflow = 'visible'; st.boxSizing = 'border-box';
    if (wrap === 'none') st.whiteSpace = 'pre'; 
    if (vert !== 'horz') { st.writingMode = 'vertical-rl'; if (vert === 'vert270') st.transform = 'rotate(180deg)'; }
    box.__sp = sp; box.__scale = fscale; box.__lred = lred;
    if (af && af.localName === 'normAutofit') box.dataset.autofit = '1';
    var fontPhDefault = o.defColor;
    var paras = kids(tb, 'p'), counters = {}, firstPara = true;
    var total = paras.map(function (p) { return textOf(p); }).join('').length;
    paras.forEach(function (p, pi) {
      var ppr = kid(p, 'pPr'), lvl = atn(ppr, 'lvl', 0);
      var P = newPP();
      var sl = styleList(ctx, sp, tn, isPh);
      sl.forEach(function (s, si) { if (o.styleColor && !isPh && si === sl.length - 1) { P.rpr.fill = null; } applyP(P, lvlEl(s, lvl)); });
      applyP(P, ppr);
      var pdiv = document.createElement('div'); pdiv.className = 'p'; pdiv.__pn = p; pdiv.dataset.pi = pi;
      var ps = pdiv.style;
      var algn = P.a.algn || 'l';
      ps.textAlign = algn === 'ctr' ? 'center' : algn === 'r' ? 'right' : algn === 'just' || algn === 'dist' ? 'justify' : 'left';
      var marL = e2p(+(P.a.marL || 0)), indent = e2p(+(P.a.indent || 0)), marR = e2p(+(P.a.marR || 0));
      ps.paddingLeft = f2(marL) + 'px'; ps.paddingRight = f2(marR) + 'px'; ps.textIndent = f2(indent) + 'px';
      ps.margin = '0'; ps.minWidth = '0'; ps.overflowWrap = 'break-word'; ps.wordBreak = 'normal';
      if (wrap !== 'none') ps.whiteSpace = 'pre-wrap';
      // ukuran dasar paragraf
      var runs = kids(p).filter(function (c) { return c.localName === 'r' || c.localName === 'fld' || c.localName === 'br' || isM(c); });
      var baseR = { a: {}, fill: P.rpr.fill, latin: P.rpr.latin }; Object.assign(baseR.a, P.rpr.a);
      var szP = atn({ getAttribute: function () { return baseR.a.sz; }, hasAttribute: function () { return true; } }, 'sz', 1800);
      var firstSz = szP, firstFont = P.rpr.latin;
      if (runs.length) { var r0 = kid(runs[0], 'rPr'); if (!r0 && isM(runs[0])) { var ar0 = runs[0].getElementsByTagNameNS(C.NSMAP.a, 'rPr')[0]; if (ar0 && ar0.hasAttribute('sz')) r0 = ar0; } if (r0 && r0.hasAttribute('sz')) firstSz = atn(r0, 'sz', szP); if (r0 && kid(r0, 'latin')) firstFont = at(kid(r0, 'latin'), 'typeface'); }
      else { var ep = kid(p, 'endParaRPr'); if (ep && ep.hasAttribute('sz')) firstSz = atn(ep, 'sz', szP); }
      var fpx = firstSz / 100 * 4 / 3 * fscale, fnt = fontOf(firstFont || P.rpr.latin, ctx.theme);
      ps.fontSize = f2(fpx) + 'px';
      // spasi baris
      var ls = P.lnSpc && kid(P.lnSpc, 'spcPct'), lsp = P.lnSpc && kid(P.lnSpc, 'spcPts');
      if (ls) ps.lineHeight = f2(atn(ls, 'val', 100000) / 1e5 * fnt.lh * (1 - lred * 0 )) ; else if (lsp) ps.lineHeight = f2(atn(lsp, 'val', 1200) / 100 * 4 / 3) + 'px'; else ps.lineHeight = String(fnt.lh);
      if (lred && ls) ps.lineHeight = f2((atn(ls, 'val', 100000) / 1e5 - lred) * fnt.lh);
      else if (lred) ps.lineHeight = f2((1 - lred) * fnt.lh);
      function spc(el) { if (!el) return 0; var pc = kid(el, 'spcPct'), pt = kid(el, 'spcPts'); if (pc) return atn(pc, 'val', 0) / 1e5 * fpx * 1.2; if (pt) return atn(pt, 'val', 0) / 100 * 4 / 3; return 0; }
      if (!firstPara) ps.marginTop = f2(spc(P.spcBef)) + 'px';
      ps.marginBottom = f2(spc(P.spcAft)) + 'px';
      // butir
      var bu = P.bu, hasBu = bu && bu.localName !== 'buNone' && (textOf(p).length > 0 || runs.length > 0 && false);
      var buSpan = null;
      if (bu && (bu.localName === 'buChar' || bu.localName === 'buAutoNum') && textOf(p).length > 0) {
        var bs = document.createElement('span'); bs.className = 'bu'; bs.contentEditable = 'false';
        var txt;
        if (bu.localName === 'buChar') txt = buChar(at(bu, 'char', '•'), P.buFont && at(P.buFont, 'typeface'));
        else {
          var cs = counters[lvl];
          for (var k in counters) if (+k > lvl) delete counters[k];
          var tp = at(bu, 'type'), sa = atn(bu, 'startAt', 1);
          if (cs && cs.type === tp && cs.start === sa) cs.n++; else cs = counters[lvl] = { type: tp, start: sa, n: sa };
          txt = numStr(tp, cs.n);
        }
        if (bu.localName === 'buChar') { for (var k2 in counters) if (+k2 >= lvl) delete counters[k2]; }
        bs.textContent = txt;
        var bcol = P.buClr && P.buClr.localName === 'buClr' ? C.css(C.colorChild(P.buClr, ctx)) : null;
        var bsz = P.buSz ? (P.buSz.localName === 'buSzPct' ? atn(P.buSz, 'val', 100000) / 1e5 : (P.buSz.localName === 'buSzPts' ? atn(P.buSz, 'val', 1800) / 100 * 4 / 3 / fpx : 1)) : 1;
        var bfont = P.buFont && P.buFont.localName === 'buFont' ? at(P.buFont, 'typeface') : null;
        var bst = bs.style; bst.display = 'inline-block'; bst.textIndent = '0'; bst.minWidth = f2(-indent) + 'px'; bst.whiteSpace = 'pre';
        if (bsz !== 1) bst.fontSize = f2(fpx * bsz) + 'px';
        if (bfont && !/wingdings|symbol/i.test(bfont)) bst.fontFamily = fontOf(bfont, ctx.theme).css;
        bst.color = bcol || '__RUNCOLOR__';
        buSpan = bs;
      } else { if (!bu || bu.localName === 'buNone') { if (counters[lvl]) delete counters[lvl]; for (var k3 in counters) if (+k3 > lvl) delete counters[k3]; } }
      var firstColor = null;
      if (buSpan) pdiv.appendChild(buSpan);
      var any = false;
      runs.forEach(function (rn, ri) {
        if (rn.localName === 'br') { pdiv.appendChild(document.createElement('br')); return; }
        if (isM(rn)) {
          var ms = document.createElement('span'), MX = g.OXMATH, blk = rn.getElementsByTagNameNS('http://schemas.openxmlformats.org/officeDocument/2006/math', 'oMathPara').length > 0, mr = rn.getElementsByTagNameNS(C.NSMAP.a, 'rPr')[0], mc = P.rpr.fill, mR = { a: {}, fill: mc };
          ms.className = 'mth' + (blk ? ' blk' : ''); ms.contentEditable = 'false'; ms.__mn = rn; ms.innerHTML = MX.toMathml(rn);
          if (mr && mr.hasAttribute('sz')) ms.style.fontSize = f2(atn(mr, 'sz', 1800) / 100 * 4 / 3 * fscale) + 'px';
          if (blk) { var mj = MX.justOf(rn); ms.style.textAlign = mj === 'left' ? 'left' : mj === 'right' ? 'right' : 'center'; }
          var mcol = textFill(mR, ctx, o.defColor); if (mcol) ms.style.color = mcol; pdiv.appendChild(ms); any = true; if (!firstColor) firstColor = mcol; return;
        }
        var R = { a: {}, fill: P.rpr.fill, latin: P.rpr.latin, hl: null, hlink: null, ln: P.rpr.ln, eff: P.rpr.eff }; Object.assign(R.a, P.rpr.a); if (o.bold && R.a.b == null) R.a.b = '1';
        applyR(R, kid(rn, 'rPr'));
        var sp2 = document.createElement('span'); sp2.__rn = rn; sp2.dataset.ri = ri;
        var s = sp2.style, sz = atn({ getAttribute: function () { return R.a.sz; }, hasAttribute: function () { return true; } }, 'sz', 1800);
        var px = sz / 100 * 4 / 3 * fscale, fo = fontOf(R.latin, ctx.theme);
        s.fontFamily = fo.css; s.fontSize = f2(px) + 'px';
        if (R.a.b === '1' || R.a.b === 'true') s.fontWeight = '700'; if (R.a.i === '1' || R.a.i === 'true') s.fontStyle = 'italic';
        var dec = []; if (R.a.u && R.a.u !== 'none') dec.push('underline'); if (R.a.strike && R.a.strike !== 'noStrike') dec.push('line-through');
        if (dec.length) s.textDecoration = dec.join(' ');
        var bl = atn({ getAttribute: function () { return R.a.baseline; }, hasAttribute: function () { return R.a.baseline != null; } }, 'baseline', 0);
        if (bl) { s.verticalAlign = bl > 0 ? 'super' : 'sub'; s.fontSize = f2(px * 0.65) + 'px'; s.lineHeight = '0'; }
        if (R.a.cap === 'all') s.textTransform = 'uppercase'; else if (R.a.cap === 'small') s.fontVariant = 'small-caps';
        if (R.a.spc) s.letterSpacing = f2(+R.a.spc / 100 * 4 / 3) + 'px';
        var col = textFill(R, ctx, o.defColor);
        if (R.hlink && !R.fill) col = C.css(C.colorOf({ localName: 'schemeClr', getAttribute: function () { return 'hlink'; }, firstElementChild: null }, ctx) || { rgb: [5, 99, 193], a: 1 });
        if (R.hlink) { s.textDecoration = 'underline'; col = C.css({ rgb: C.hex2rgb(ctx.theme.colors.hlink || '0563C1'), a: 1 }); }
        if (col) s.color = col; else s.color = 'transparent';
        runDeco(s, R, ctx, fscale);
        if (R.hl) { var hc = C.colorChild(R.hl, ctx); if (hc) s.backgroundColor = C.css(hc); }
        var t = rn.localName === 'fld' ? textOf1(rn) : textOf1(rn);
        if (rn.localName === 'fld' && /slidenum/i.test(at(rn, 'type', ''))) t = String(ctx.slideNo || t || '‹#›');
        sp2.textContent = t; if (R.hlink) { sp2.dataset.hlink = R.hlink.getAttributeNS(C.NSMAP.r, 'id') || ''; sp2.dataset.hact = at(R.hlink, 'action', ''); }
        pdiv.appendChild(sp2); any = true; if (!firstColor) firstColor = col;
      });
      if (!any) {
        var e = document.createElement('span'); e.className = 'ep'; e.textContent = '​'; e.style.fontSize = f2(fpx) + 'px'; pdiv.appendChild(e);
        if (!firstColor) { var ER = { a: {}, fill: P.rpr.fill }; applyR(ER, kid(p, 'endParaRPr')); firstColor = textFill(ER, ctx, o.defColor); }
        e.style.color = firstColor || 'transparent'; e.dataset.col = firstColor || '#000';
      }
      if (buSpan) buSpan.style.color = buSpan.style.color === '__RUNCOLOR__' || !buSpan.style.color ? (firstColor || o.defColor || '#000') : buSpan.style.color;
      if (buSpan && buSpan.style.color.indexOf('__') === 0) buSpan.style.color = firstColor || '#000';
      box.appendChild(pdiv); firstPara = false;
    });
    if (anchorCtr) { st.alignItems = 'center'; }
    host.appendChild(box);
    var ncol = +bpa('numCol', 1); if (ncol > 1 && vert === 'horz') { var cw = document.createElement('div'); cw.className = 'tx-cols'; cw.style.cssText = 'column-count:' + ncol + ';column-gap:' + f2(e2p(+bpa('spcCol', 0))) + 'px;column-fill:auto;height:100%;width:100%'; while (box.firstChild) cw.appendChild(box.firstChild); box.appendChild(cw); }
    return box;
  }
  // garis tepi teks, bayangan dan cahaya teks, isian gradasi teks (WordArt)
  function runDeco(s, R, ctx, fscale) {
    if (R.ln && !kid(R.ln, 'noFill')) { var lf = kid(R.ln, 'solidFill'), lc = lf && C.colorChild(lf, ctx); if (lc) s.webkitTextStroke = f2(Math.max(0.4, atn(R.ln, 'w', 9525) / 9525 * fscale)) + 'px ' + C.css(lc); }
    if (R.eff) {
      var sh = [];
      kids(R.eff).forEach(function (e) {
        var c = C.colorChild(e, ctx), cs = c ? C.css(c) : 'rgba(0,0,0,.4)';
        if (e.localName === 'outerShdw') { var d = atn(e, 'dist', 0) / 9525 * fscale, a = atn(e, 'dir', 0) / 60000 * Math.PI / 180, b = atn(e, 'blurRad', 0) / 9525 * fscale; sh.push(f2(d * Math.cos(a)) + 'px ' + f2(d * Math.sin(a)) + 'px ' + f2(b) + 'px ' + cs); }
        else if (e.localName === 'glow') { var r = atn(e, 'rad', 0) / 9525 * fscale; sh.push('0 0 ' + f2(r * 0.6) + 'px ' + cs, '0 0 ' + f2(r) + 'px ' + cs); }
      });
      if (sh.length) s.textShadow = sh.join(',');
    }
    if (R.fill && R.fill.localName === 'gradFill') {
      var gs = kids(kid(R.fill, 'gsLst'), 'gs').map(function (g2) { var c2 = C.colorChild(g2, ctx); return c2 ? C.css(c2) + ' ' + f2(atn(g2, 'pos', 0) / 1000) + '%' : null; }).filter(Boolean);
      var lin = kid(R.fill, 'lin'), ang = lin ? atn(lin, 'ang', 0) / 60000 : 90;
      if (gs.length > 1) { s.backgroundImage = 'linear-gradient(' + f2(ang + 90) + 'deg,' + gs.join(',') + ')'; s.webkitBackgroundClip = 'text'; s.backgroundClip = 'text'; s.color = 'transparent'; if (s.textShadow) s.textShadow = ''; }
    }
  }
  function linkAttrs(el, sp) { var nv = nvOf(sp), cn = nv && kid(nv, 'cNvPr'), hl = cn && kid(cn, 'hlinkClick'); if (!hl) return; var a = at(hl, 'action', ''); if (/ppaction:\/\/media/.test(a)) return; el.dataset.hlink = hl.getAttributeNS(C.NSMAP.r, 'id') || ''; el.dataset.hact = a; }
  function textOf1(r) { var t = kid(r, 't'); return t ? t.textContent : ''; }
  function textOf(p) { return kids(p).map(function (r) { return r.localName === 'br' ? '\n' : (r.localName === 'r' || r.localName === 'fld') ? textOf1(r) : ''; }).join(''); }

  // ---------- bentuk ----------
  function promptText(ph) {
    var t = at(ph, 'type', 'obj');
    if (t === 'title' || t === 'ctrTitle') return 'Click to add title';
    if (t === 'subTitle') return 'Click to add subtitle';
    if (t === 'pic') return 'Click icon to add picture';
    if (t === 'dt' || t === 'ftr' || t === 'sldNum') return '';
    return 'Click to add text';
  }
  function textEmpty(sp) { var tb = kid(sp, 'txBody'); if (!tb) return true; return kids(tb, 'p').every(function (p) { return textOf(p).length === 0 && !kids(p).some(isM); }); }
  function isM(n) { return !!g.OXMATH && g.OXMATH.isMath(n); }

  function renderShape(sp, ctx, parent, o) {
    var n = sp.localName, hid = pth(sp, 'nvSpPr/cNvPr') || pth(sp, 'nvPicPr/cNvPr') || pth(sp, 'nvCxnSpPr/cNvPr') || pth(sp, 'nvGrpSpPr/cNvPr') || pth(sp, 'nvGraphicFramePr/cNvPr');
    if (hid && at(hid, 'hidden') === '1' && !o.showHidden) return null;
    var xf = effXfrm(sp, ctx); if (!xf) return null;
    var pc = phChain(ctx, sp), chainSp = pc.filter(Boolean);
    var w = e2p(xf.cx), h = e2p(xf.cy), el = document.createElement('div');
    el.className = 'shp'; el.__node = sp; el.__xf = xf; linkAttrs(el, sp);
    var s = el.style;
    s.position = 'absolute'; s.left = f2(e2p(xf.x) - (o.ox || 0)) + 'px'; s.top = f2(e2p(xf.y) - (o.oy || 0)) + 'px'; s.width = f2(w) + 'px'; s.height = f2(h) + 'px';
    var tf = []; if (xf.rot) tf.push('rotate(' + xf.rot + 'deg)'); if (xf.fh || xf.fv) tf.push('scale(' + (xf.fh ? -1 : 1) + ',' + (xf.fv ? -1 : 1) + ')');
    if (tf.length) s.transform = tf.join(' ');
    var prst = pth(sp, 'spPr/prstGeom'), cust = pth(sp, 'spPr/custGeom'), av = {};
    if (!prst && !cust && chainSp.length) chainSp.forEach(function (c) { var p2 = pth(c, 'spPr/prstGeom'), c2 = pth(c, 'spPr/custGeom'); if (!prst && !cust) { prst = p2; cust = c2; } });
    var name = prst ? at(prst, 'prst', 'rect') : 'rect';
    if (prst) kids(kid(prst, 'avLst'), 'gd').forEach(function (gd) { var m = /val\s+(-?\d+)/.exec(at(gd, 'fmla', '')); if (m) av[at(gd, 'name')] = +m[1]; });
    if (cust) kids(kid(cust, 'avLst'), 'gd').forEach(function (gd) { var m = /val\s+(-?\d+)/.exec(at(gd, 'fmla', '')); if (m) av[at(gd, 'name')] = +m[1]; });
    var geo = cust ? G.custPath(cust, w, h, av) : (G.preset(name, w, h, av) || (o.warn && o.warn(name), G.preset('rect', w, h, {})));
    var open = geo.open;
    var fl = n === 'cxnSp' ? { t: 'none' } : shapeFill(sp, ctx, chainSp), ln = shapeLine(sp, ctx, chainSp);
    var isPic = n === 'pic', defs = [], ctxp = { pkg: ctx.pkg, path: ctx.path, layoutPath: ctx.layoutPath, masterPath: ctx.masterPath };
    if (isPic) {
      var blip = pth(sp, 'blipFill/blip'), rid = blip && blip.getAttributeNS(C.NSMAP.r, 'embed'), rel = rid && (ctx.pkg.relBy(ctx.path, rid));
      var sr = pth(sp, 'blipFill/srcRect'), l = sr ? atn(sr, 'l', 0) / 1e5 : 0, t = sr ? atn(sr, 't', 0) / 1e5 : 0, r = sr ? atn(sr, 'r', 0) / 1e5 : 0, b = sr ? atn(sr, 'b', 0) / 1e5 : 0;
      var iw = w / Math.max(0.01, 1 - l - r), ih = h / Math.max(0.01, 1 - t - b), cp = uid('cp');
      var ext = rel ? rel.target.split('.').pop().toLowerCase() : '';
      var inner;
      if (!rel) inner = '<rect width="' + w + '" height="' + h + '" fill="#d9d9d9"/><path d="M' + f2(w * .3) + ' ' + f2(h * .65) + 'L' + f2(w * .45) + ' ' + f2(h * .4) + 'L' + f2(w * .6) + ' ' + f2(h * .6) + 'L' + f2(w * .7) + ' ' + f2(h * .5) + 'L' + f2(w * .8) + ' ' + f2(h * .65) + 'Z" fill="#a6a6a6"/>';
      else { var bfx = blipFx(blip, ctx, defs); inner = '<image data-media="' + esc(rel.target) + '" x="' + f2(-l * iw) + '" y="' + f2(-t * ih) + '" width="' + f2(iw) + '" height="' + f2(ih) + '" preserveAspectRatio="none" clip-path="url(#' + cp + ')"' + bfx + '/>'; }
      defs.push('<clipPath id="' + cp + '"><path d="' + geo.d + '"/></clipPath>');
      var lnA = ln && ln.fill && ln.fill.t === 'solid' ? ' stroke="' + C.css(ln.fill.c) + '" stroke-width="' + f2(Math.max(0.25, e2p(ln.w || 9525))) + '"' + (dashArr(ln.dash, e2p(ln.w || 9525)) ? ' stroke-dasharray="' + dashArr(ln.dash, e2p(ln.w || 9525)) + '"' : '') + ' stroke-linejoin="' + (ln.join === 'bevel' ? 'bevel' : ln.join === 'miter' ? 'miter' : 'round') + '"' : '';
      el.innerHTML = '<svg class="geo" width="' + f2(Math.max(w, 1)) + '" height="' + f2(Math.max(h, 1)) + '" viewBox="0 0 ' + f2(Math.max(w, 1)) + ' ' + f2(Math.max(h, 1)) + '" overflow="visible"><defs>' + defs.join('') + '</defs><g clip-path="url(#' + cp + ')">' + inner + '</g>' + (lnA ? '<path d="' + geo.d + '" fill="none"' + lnA + '/>' : '') + '</svg>';
    } else {
      var fa = open && n !== 'sp' ? 'fill="none"' : (open ? 'fill="none"' : fillAttr(fl, w, h, defs, geo.d, ctxp));
      var la = 'stroke="none"';
      if (ln && ln.fill && ln.fill.t !== 'none') {
        var lw = Math.max(0.25, e2p(ln.w || 12700)), col = ln.fill.t === 'solid' ? C.css(ln.fill.c) : (ln.fill.stops && ln.fill.stops[0] ? C.css(ln.fill.stops[0].c) : '#000'), scol = col;
        if (ln.fill.t === 'grad' && ln.fill.stops && ln.fill.stops.length > 1) { var lgid = uid('lg'); defs.push(gradDef(lgid, ln.fill, w, h)); scol = 'url(#' + lgid + ')'; }
        la = 'stroke="' + scol + '" stroke-width="' + f2(lw) + '"';
        var da = dashArr(ln.dash, lw); if (da) la += ' stroke-dasharray="' + da + '"';
        la += ' stroke-linecap="' + (ln.cap === 'rnd' ? 'round' : ln.cap === 'sq' ? 'square' : 'butt') + '" stroke-linejoin="' + (ln.join === 'bevel' ? 'bevel' : ln.join === 'miter' ? 'miter' : 'round') + '"';
        if (open) {
          if (ln.head) { var hid2 = uid('mk'); defs.push(markerDef(hid2, ln.head, lw, col)); la += ' marker-start="url(#' + hid2 + ')"'; }
          if (ln.tail) { var tid = uid('mk'); defs.push(markerDef(tid, ln.tail, lw, col)); la += ' marker-end="url(#' + tid + ')"'; }
        }
      }
      var evenodd = /Z.*M/.test(geo.d) && (name === 'donut' || name === 'frame' || cust) ? ' fill-rule="evenodd"' : '';
      var cpaths = '';
      if (cust) {
        // setiap path kustom dapat berbeda isian, gambar ulang terpisah bila perlu
      }
      el.innerHTML = '<svg class="geo" width="' + f2(Math.max(w, 1)) + '" height="' + f2(Math.max(h, 1)) + '" viewBox="0 0 ' + f2(Math.max(w, 1)) + ' ' + f2(Math.max(h, 1)) + '" overflow="visible"><defs>' + defs.join('') + '</defs>' + (ctxp._extra || '') + (geo.paths && geo.paths.length > 1 || (geo.paths && geo.paths[0] && geo.paths[0].fill !== 'norm') ? multiPaths(geo.paths, fa, la) : '<path d="' + geo.d + '" ' + fa + ' ' + la + evenodd + '/>') + '</svg>';
    }
    applyEffects(el, sp, ctx, w, h, open);
    var avn = isPic && pth(sp, 'nvPicPr/nvPr'), avf = avn && (kid(avn, 'videoFile') || kid(avn, 'audioFile'));
    if (avf) { var avr = ctx.pkg.relBy(ctx.path, avf.getAttributeNS(C.NSMAP.r, 'link')); if (avr && !avr.ext) { el.setAttribute('data-av', avf.localName === 'videoFile' ? 'video' : 'audio'); el.setAttribute('data-avpath', avr.target); el.classList.add('av'); var trm = avn.getElementsByTagNameNS('*', 'trim')[0]; if (trm) el.setAttribute('data-trim', (trm.getAttribute('st') || 0) + ',' + (trm.getAttribute('end') || 0)); } }
    var rot3 = pth(sp, 'spPr/scene3d/camera/rot'); if (rot3) { var d3 = function (k) { var v = atn(rot3, k, 0) / 60000; return v > 180 ? v - 360 : v; }; var t3 = 'perspective(1100px) rotateX(' + f2(-d3('lat')) + 'deg) rotateY(' + f2(d3('lon')) + 'deg)'; s.transform = (s.transform ? s.transform + ' ' : '') + t3; }
    // teks
    var ph = phOf(sp), isPlaceholderEmpty = ph && textEmpty(sp);
    if (!isPic && kid(sp, 'txBody')) {
      var fr = styleRef(sp, 'fontRef'), dcol = null;
      if (fr) { var fc = C.colorChild(fr, ctx); if (fc) dcol = C.css(fc); }
      if (!dcol) dcol = C.css({ rgb: C.hex2rgb(ctx.theme.colors[(ctx.clrMap && ctx.clrMap.tx1) || 'dk1'] || '000000'), a: 1 });
      if (isPlaceholderEmpty && !o.edit) { /* tidak digambar */ }
      else {
        var tr = geo.tr;
        var tbx = renderText(sp, ctx, el, { box: { w: w, h: h }, defColor: dcol, trInset: tr, styleColor: !!fr });
        if (tbx && isPlaceholderEmpty && o.edit) {
          // teks petunjuk
          var lay = pc[0] || pc[1], lt = lay && textOf1x(lay);
          tbx.classList.add('prompt'); tbx.__prompt = true;
          var pdiv = tbx.firstChild; if (pdiv) { var span = pdiv.querySelector('.ep'); if (span) { span.textContent = (lt && !/^Click to|^Edit Master/i.test(lt)) ? lt : promptText(ph); span.style.color = '#8a8a8a'; } }
        }
      }
    }
    if (o.edit && ph && isPlaceholderEmpty) el.classList.add('emptyph');
    if (o.edit && ph) el.classList.add('isph');
    parent.appendChild(el);
    return el;
  }
  function textOf1x(sp) { var tb = kid(sp, 'txBody'); if (!tb) return ''; return kids(tb, 'p').map(textOf).join('\n').replace(/\n+$/, ''); }

  function renderTree(tree, ctx, parent, o) {
    kids(tree).forEach(function (sp) {
      var n = sp.localName;
      if (n === 'sp' || n === 'pic' || n === 'cxnSp') {
        if (o.skipPh && phOf(sp)) return;
        renderShape(sp, ctx, parent, o);
      } else if (n === 'grpSp') renderGroup(sp, ctx, parent, o);
      else if (n === 'graphicFrame') renderFrame(sp, ctx, parent, o);
      else if (n === 'AlternateContent') {
        var fb = kid(sp, 'Fallback'), ch = kid(sp, 'Choice'), pick = fb || ch;
        if (pick) { var tmp = { firstElementChild: null }; renderTree(pick, ctx, parent, o); }
      }
    });
  }
  function renderGroup(gp, ctx, parent, o) {
    var hg = pth(gp, 'nvGrpSpPr/cNvPr'); if (hg && at(hg, 'hidden') === '1' && !(o && o.showHidden)) return;
    var xf = readX(pth(gp, 'grpSpPr/xfrm')); if (!xf) return;
    var el = document.createElement('div'); el.className = 'shp grp'; el.__node = gp; el.__xf = xf; linkAttrs(el, gp);
    var s = el.style, w = e2p(xf.cx), h = e2p(xf.cy);
    s.position = 'absolute'; s.left = f2(e2p(xf.x) - (o.ox || 0)) + 'px'; s.top = f2(e2p(xf.y) - (o.oy || 0)) + 'px'; s.width = f2(w) + 'px'; s.height = f2(h) + 'px';
    var tf = []; if (xf.rot) tf.push('rotate(' + xf.rot + 'deg)'); if (xf.fh || xf.fv) tf.push('scale(' + (xf.fh ? -1 : 1) + ',' + (xf.fv ? -1 : 1) + ')');
    if (tf.length) s.transform = tf.join(' ');
    // anak berada di ruang chOff/chExt, dipetakan ke ukuran grup lewat skala pembungkus
    var inner = document.createElement('div'), sx = xf.chcx ? xf.cx / xf.chcx : 1, sy = xf.chcy ? xf.cy / xf.chcy : 1;
    inner.style.cssText = 'position:absolute;left:0;top:0;width:' + f2(e2p(xf.chcx || xf.cx)) + 'px;height:' + f2(e2p(xf.chcy || xf.cy)) + 'px;transform-origin:0 0;transform:scale(' + f2(sx) + ',' + f2(sy) + ')';
    el.appendChild(inner);
    var o2 = Object.assign({}, o, { ox: e2p(xf.chx), oy: e2p(xf.chy) });
    renderTree(gp, ctx, inner, o2);
    // teks di dalam grup tidak ikut membesar; lawan skala hanya bila berbeda jauh (diabaikan)
    parent.appendChild(el);
  }

  // ---------- bingkai grafis (tabel, bagan, SmartArt) ----------
  function renderFrame(gf, ctx, parent, o) {
    var hf = pth(gf, 'nvGraphicFramePr/cNvPr'); if (hf && at(hf, 'hidden') === '1' && !(o && o.showHidden)) return;
    var xf = readX(kid(gf, 'xfrm')); if (!xf) { var pcx = phChain(ctx, gf); for (var i = 0; i < 2 && !xf; i++) if (pcx[i]) xf = readX(xfrmEl(pcx[i])); }
    if (!xf) return;
    var el = document.createElement('div'); el.className = 'shp frame'; el.__node = gf; el.__xf = xf;
    var s = el.style, w = e2p(xf.cx), h = e2p(xf.cy);
    s.position = 'absolute'; s.left = f2(e2p(xf.x) - (o.ox || 0)) + 'px'; s.top = f2(e2p(xf.y) - (o.oy || 0)) + 'px'; s.width = f2(w) + 'px'; s.height = f2(h) + 'px';
    if (xf.rot) s.transform = 'rotate(' + xf.rot + 'deg)';
    var gd = pth(gf, 'graphic/graphicData'), uri = at(gd, 'uri', '');
    if (/drawingml\/2006\/table$/.test(uri)) g.OXT.renderTable(kid(gd, 'tbl'), ctx, el, w, h, o);
    else if (/drawingml\/2006\/chart$/.test(uri)) { var cr = kid(gd, 'chart'), rid = cr && cr.getAttributeNS(C.NSMAP.r, 'id'), rel = rid && ctx.pkg.relBy(ctx.path, rid); g.OXT.renderChart(rel && rel.target, ctx, el, w, h); }
    else if (/diagram$/.test(uri)) {
      var dr = ctx.pkg.relOfType(ctx.path, 'diagramDrawing')[0], dd = dr && ctx.pkg.xml(dr.target);
      if (dd) { var tr = pth(dd.documentElement, 'spTree'); var o2 = Object.assign({}, o, { ox: 0, oy: 0 }); renderTree(tr, cctx(ctx, { path: dr.target }), el, o2); }
      else el.innerHTML = '<div class="ph-box">SmartArt</div>';
    } else if (/\/ole$/.test(uri) && gd.getElementsByTagNameNS('*', 'pic')[0]) {
      renderShape(gd.getElementsByTagNameNS('*', 'pic')[0], ctx, parent, o); return;
    } else el.innerHTML = '<div class="ph-box">Object not supported</div>';
    parent.appendChild(el);
  }

  // ---------- latar ----------
  function bgOf(doc, ctx) {
    var bg = doc && pth(doc.documentElement, 'cSld/bg'); if (!bg) return null;
    var pr = kid(bg, 'bgPr');
    if (pr) return fillFrom(pr, ctx);
    var rf = kid(bg, 'bgRef');
    if (rf) {
      var idx = atn(rf, 'idx', 1001), pc = C.colorChild(rf, ctx), el = ctx.theme.bgFill[idx - 1001];
      if (idx >= 1001 && el) return fillFrom(wrap(el), cctx(ctx, { phClr: pc && pc.rgb }));
      if (pc) return { t: 'solid', c: pc };
    }
    return null;
  }
  function applyBg(div, fl, ctx, W, H) {
    if (!fl || fl.t === 'none') { div.style.background = '#fff'; return; }
    if (fl.t === 'solid') div.style.background = C.css(fl.c);
    else if (fl.t === 'grad') {
      var st = fl.stops.map(function (s) { return C.css(s.c) + ' ' + s.pos + '%'; }).join(',');
      if (fl.path) { var rc = fl.rect; var cx = rc ? (atn(rc, 'l', 50000) + (100000 - atn(rc, 'r', 50000))) / 2000 : 50, cy = rc ? (atn(rc, 't', 50000) + (100000 - atn(rc, 'b', 50000))) / 2000 : 50; div.style.background = 'radial-gradient(circle at ' + cx + '% ' + cy + '%,' + st + ')'; }
      else div.style.background = 'linear-gradient(' + (((fl.ang || 0) + 90) % 360) + 'deg,' + st + ')';
    } else if (fl.t === 'blip') {
      var path = ctx._bgPath, rel = ctx.pkg.relBy(ctx._bgOwner, fl.rid);
      if (rel) { div.dataset.bgmedia = rel.target; if (fl.tile) { div.dataset.tile = fl.tile.sx + ',' + fl.tile.sy; div.style.backgroundRepeat = 'repeat'; } else { div.style.backgroundSize = '100% 100%'; div.style.backgroundRepeat = 'no-repeat'; } }
    }
  }

  // ---------- slide ----------
  function renderSlide(pkg, slidePath, opts) {
    opts = opts || {};
    var ctx = chain(pkg, slidePath); ctx.slideNo = opts.slideNo;
    var W = e2p(ctx.size.cx), H = e2p(ctx.size.cy);
    var root = document.createElement('div'); root.className = 'slide-root';
    root.style.cssText = 'position:absolute;left:0;top:0;overflow:hidden;width:' + f2(W) + 'px;height:' + f2(H) + 'px;transform-origin:0 0';
    root.__ctx = ctx;
    // latar
    var owner = null, bf = null;
    [[ctx.slide, ctx.path], [ctx.layout, ctx.layoutPath], [ctx.master, ctx.masterPath]].forEach(function (pr) { if (bf || !pr[0]) return; var b = bgOf(pr[0], cctx(ctx, {})); if (b) { bf = b; owner = pr[1]; } });
    var bgDiv = document.createElement('div'); bgDiv.className = 'bg'; bgDiv.style.cssText = 'position:absolute;inset:0';
    ctx._bgOwner = owner; applyBg(bgDiv, bf, ctx, W, H); root.appendChild(bgDiv);
    if (!bf) bgDiv.style.background = '#fff';
    var o = { edit: !!opts.edit, warn: opts.warn };
    var showMaster = !ctx.layout || at(ctx.layout.documentElement, 'showMasterSp', '1') !== '0';
    var showMasterSl = !ctx.slide || at(ctx.slide.documentElement, 'showMasterSp', '1') !== '0';
    if (ctx.kind === 'slide' || ctx.kind === 'layout') {
      if (ctx.master && showMaster && showMasterSl && ctx.kind !== 'master') {
        var mctx = chain(pkg, ctx.masterPath); mctx.slideNo = opts.slideNo;
        renderTree(treeOf(ctx.master), mctx, root, { skipPh: true, edit: false });
      }
      if (ctx.layout && showMasterSl) {
        var lctx = chain(pkg, ctx.layoutPath); lctx.slideNo = opts.slideNo;
        if (ctx.kind === 'slide') renderTree(treeOf(ctx.layout), lctx, root, { skipPh: true, edit: false });
      }
    }
    var main = ctx.kind === 'slide' ? ctx.slide : ctx.kind === 'layout' ? ctx.layout : ctx.master;
    renderTree(treeOf(main), ctx, root, ctx.kind === 'slide' || opts.editAny ? o : { edit: false });
    return { root: root, ctx: ctx, w: W, h: H };
  }
  // bentuk bawaan berlapis, misalnya wajah smiley dan kubus
  function multiPaths(paths, fa, la) {
    var out = '';
    // isian semua lapisan dulu, lalu garis di atasnya
    paths.forEach(function (p) {
      if (p.fill === 'none' || fa === 'fill="none"') return;
      out += '<path d="' + p.d + '" ' + fa + ' stroke="none"/>';
      if (p.fill !== 'norm') out += '<path d="' + p.d + '" fill="' + (/^darken/.test(p.fill) ? '#000' : '#fff') + '" fill-opacity="' + (/Less$/.test(p.fill) ? 0.2 : 0.4) + '" stroke="none"/>';
    });
    paths.forEach(function (p) { if (p.stroke) out += '<path d="' + p.d + '" fill="none" ' + la + '/>'; });
    return out;
  }
  // isian gambar berubin pada bentuk SVG
  function tileImage(el, u, dpi) {
    var sc = el.getAttribute('data-tile').split(','), im = new Image(), dk = 96 / (dpi || 96);
    im.onload = function () {
      var svg = el.ownerSVGElement; if (!svg) return;
      var ns = 'http://www.w3.org/2000/svg', defs = svg.querySelector('defs'), id = uid('tl');
      var pw = im.naturalWidth * sc[0] * dk, ph = im.naturalHeight * sc[1] * dk;
      var pat = document.createElementNS(ns, 'pattern'); pat.setAttribute('id', id); pat.setAttribute('patternUnits', 'userSpaceOnUse'); pat.setAttribute('width', pw); pat.setAttribute('height', ph);
      var i2 = document.createElementNS(ns, 'image'); i2.setAttribute('href', u); i2.setAttribute('width', pw); i2.setAttribute('height', ph); pat.appendChild(i2); defs.appendChild(pat);
      var r = document.createElementNS(ns, 'rect'); r.setAttribute('x', 0); r.setAttribute('y', 0); r.setAttribute('width', svg.getAttribute('width')); r.setAttribute('height', svg.getAttribute('height')); r.setAttribute('fill', 'url(#' + id + ')');
      var cpa = el.getAttribute('clip-path'); if (cpa) r.setAttribute('clip-path', cpa);
      el.parentNode.replaceChild(r, el);
    };
    im.src = u;
  }
  // setelah dipasang ke dokumen, isi gambar of paket
  function hydrate(root, pkg) {
    try { if (root.isConnected) autofit(root); } catch (e) { }
    var els = root.querySelectorAll('[data-media]');
    for (var i = 0; i < els.length; i++) (function (el) {
      var p = el.getAttribute('data-media'); if (!p) return;
      pkg.mediaUrl(p, function (u) { if (el.tagName.toLowerCase() === 'image') { el.setAttribute('href', u); if (el.getAttribute('data-tile')) tileImage(el, u, pkg.dpis && pkg.dpis[p]); } else el.src = u; });
    })(els[i]);
    var bgs = root.querySelectorAll('[data-bgmedia]');
    for (var j = 0; j < bgs.length; j++) (function (el) { pkg.mediaUrl(el.getAttribute('data-bgmedia'), function (u) { el.style.backgroundImage = 'url(' + u + ')'; var t = el.dataset.tile; if (t) { var im = new Image(); im.onload = function () { var sc = t.split(','); var dk = 96 / ((pkg.dpis && pkg.dpis[el.getAttribute('data-bgmedia')]) || 96); el.style.backgroundSize = f2(im.naturalWidth * sc[0] * dk) + 'px ' + f2(im.naturalHeight * sc[1] * dk) + 'px'; }; im.src = u; } }); })(bgs[j]);
  }
  // efek gambar (lum, grayscl, duotone, biLevel, alphaModFix) menjadi filter SVG
  function blipFx(blip, ctx, defs) {
    if (!blip) return '';
    var ops = [], op = '', id = uid('bf');
    kids(blip).forEach(function (e) {
      var n = e.localName;
      if (n === 'grayscl') ops.push('<feColorMatrix type="saturate" values="0"/>');
      else if (n === 'biLevel') { var th = atn(e, 'thresh', 50000) / 1e5; ops.push('<feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncR type="linear" slope="255" intercept="' + f2(-255 * th) + '"/><feFuncG type="linear" slope="255" intercept="' + f2(-255 * th) + '"/><feFuncB type="linear" slope="255" intercept="' + f2(-255 * th) + '"/></feComponentTransfer>'); }
      else if (n === 'duotone') {
        var cs = kids(e).map(function (c) { var v = null; try { v = C.colorOf(c, ctx); } catch (x) { } return v && v.rgb ? v.rgb : null; }).filter(Boolean);
        if (cs.length >= 2) { var a = cs[0], b = cs[1]; ops.push('<feColorMatrix type="saturate" values="0"/><feComponentTransfer>' + ['R', 'G', 'B'].map(function (ch, i) { return '<feFunc' + ch + ' type="table" tableValues="' + f2(a[i] / 255) + ' ' + f2(b[i] / 255) + '"/>'; }).join('') + '</feComponentTransfer>'); }
      }
      else if (n === 'lum') {
        var br = atn(e, 'bright', 0) / 1e5, ct = atn(e, 'contrast', 0) / 1e5, sl = ct >= 0 ? 1 / Math.max(0.02, 1 - ct) : 1 + ct, ic = 0.5 - 0.5 * sl + br;
        ops.push('<feComponentTransfer>' + ['R', 'G', 'B'].map(function (ch) { return '<feFunc' + ch + ' type="linear" slope="' + f2(sl) + '" intercept="' + f2(ic) + '"/>'; }).join('') + '</feComponentTransfer>');
      }
      else if (n === 'alphaModFix') op = ' opacity="' + f2(atn(e, 'amt', 100000) / 1e5) + '"';
    });
    if (!ops.length) return op;
    defs.push('<filter id="' + id + '" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">' + ops.join('') + '</filter>');
    return op + ' filter="url(#' + id + ')"';
  }
  // kecilkan teks yang meluap pada kotak dengan normAutofit
  function autofit(root) {
    var boxes = root.querySelectorAll('.tx[data-autofit]');
    for (var i = 0; i < boxes.length; i++) {
      var b = boxes[i]; if (b.__prompt || b.isContentEditable) continue;
      var ps = Array.prototype.filter.call(b.children, function (c) { return c.offsetParent !== null || c.getClientRects().length; }); if (!ps.length) continue;
      var bh = b.getBoundingClientRect().height; if (!bh) continue;
      var els = b.querySelectorAll('*'), s0 = b.__scale || 1;
      Array.prototype.forEach.call(els, function (e) { if (!e.__o) e.__o = { fs: e.style.fontSize, lh: e.style.lineHeight, mt: e.style.marginTop, mb: e.style.marginBottom }; });
      var px = function (v, f) { return /px$/.test(v || '') ? f2(parseFloat(v) * f) + 'px' : v; };
      var apply = function (f) { Array.prototype.forEach.call(els, function (e) { var o = e.__o; if (o.fs) e.style.fontSize = px(o.fs, f); if (o.lh) e.style.lineHeight = px(o.lh, f); if (o.mt) e.style.marginTop = px(o.mt, f); if (o.mb) e.style.marginBottom = px(o.mb, f); }); };
      var need = function () { var a = ps[0].getBoundingClientRect(), z = ps[ps.length - 1].getBoundingClientRect(); return z.bottom - a.top; };
      var fits = function (s) { apply(s / s0); return need() <= bh + 0.5; };
      if (fits(1)) { b.__fit = 1; continue; }
      var lo = 0.25, hi = 1; for (var k = 0; k < 8; k++) { var mid = (lo + hi) / 2; if (fits(mid)) lo = mid; else hi = mid; }
      apply(lo / s0); b.__fit = lo;
    }
  }
  g.OXR_text = function (sp, ctx, host, o) { return renderText(sp, ctx, host, o); };
  g.OX = { chain: chain, renderSlide: renderSlide, hydrate: hydrate, slideSize: slideSize, e2p: e2p, phOf: phOf, normType: normType, findPh: findPh, phChain: phChain, effXfrm: effXfrm, readX: readX, textOf: textOf, textEmpty: textEmpty, xfrmEl: xfrmEl, nvOf: nvOf, treeOf: treeOf, fontOf: fontOf, renderTree: renderTree, newPP: newPP, applyP: applyP, applyR: applyR, styleList: styleList, lvlEl: lvlEl, fillFrom: fillFrom, shapeFill: shapeFill, pres: pres, promptText: promptText };
})(window);
