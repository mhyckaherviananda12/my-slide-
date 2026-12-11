// Geometri bentuk bawaan DrawingML menjadi path SVG. Satuan piksel, w dan h ukuran kotak.
(function (g) {
  'use strict';
  var C = g.OXC;
  function A(av, n, d) { return av && av[n] != null ? av[n] : d; }
  function f(n) { return +n.toFixed(2); }
  function rad(d) { return d * Math.PI / 180; }
  function poly(pts) { return 'M' + pts.map(function (p) { return f(p[0]) + ' ' + f(p[1]); }).join('L') + 'Z'; }
  function arc(rx, ry, large, sweep, x, y) { return 'A' + f(rx) + ' ' + f(ry) + ' 0 ' + large + ' ' + sweep + ' ' + f(x) + ' ' + f(y); }
  var STAR = { 4: [12500, 100000, 100000], 5: [19098, 105146, 110557], 6: [28868, 115470, 100000], 7: [34601, 102572, 105210], 8: [37500, 100000, 100000], 10: [42533, 105146, 100000], 12: [37500, 100000, 100000], 16: [37500, 100000, 100000], 24: [37500, 100000, 100000], 32: [37500, 100000, 100000] };
  function star(n, w, h, av) {
    var d = STAR[n], a = A(av, 'adj', d[0]), hf = d[1] / 1e5, vf = d[2] / 1e5;
    var rx = w / 2 * hf, ry = h / 2 * vf, cx = w / 2, cy = h / 2 * vf, pts = [];
    for (var i = 0; i < n; i++) {
      var ao = rad(-90 + 360 / n * i), ai = rad(-90 + 360 / n * (i + 0.5));
      pts.push([cx + rx * Math.cos(ao), cy + ry * Math.sin(ao)]);
      pts.push([cx + rx * a / 50000 * Math.cos(ai), cy + ry * a / 50000 * Math.sin(ai)]);
    }
    return poly(pts);
  }
  function roundedRect(w, h, tl, tr, br, bl) {
    return 'M' + f(tl) + ' 0H' + f(w - tr) + (tr ? arc(tr, tr, 0, 1, w, tr) : '') + 'V' + f(h - br) + (br ? arc(br, br, 0, 1, w - br, h) : '') + 'H' + f(bl) + (bl ? arc(bl, bl, 0, 1, 0, h - bl) : '') + 'V' + f(tl) + (tl ? arc(tl, tl, 0, 1, tl, 0) : '') + 'Z';
  }
  function arrow(w, h, a1, a2, dir) {
    // a1 lebar batang (persen), a2 panjang kepala (persen dari sisi pendek)
    var ss = Math.min(w, h);
    if (dir === 'r' || dir === 'l') {
      var dx = Math.min(ss * a2 / 1e5, w), dy = h * a1 / 2e5, vc = h / 2, x1 = w - dx;
      var p = [[0, vc - dy], [x1, vc - dy], [x1, 0], [w, vc], [x1, h], [x1, vc + dy], [0, vc + dy]];
      if (dir === 'l') p = p.map(function (q) { return [w - q[0], q[1]]; });
      return poly(p);
    }
    var dy2 = Math.min(ss * a2 / 1e5, h), dx2 = w * a1 / 2e5, hc = w / 2, y1 = h - dy2;
    var q = [[hc - dx2, h], [hc - dx2, dy2], [0, dy2], [hc, 0], [w, dy2], [hc + dx2, dy2], [hc + dx2, h]];
    if (dir === 'd') q = q.map(function (r) { return [r[0], h - r[1]]; });
    return poly(q);
  }
  function wedge(w, h, av, kind) {
    var a1 = A(av, 'adj1', -20833), a2 = A(av, 'adj2', 62500), tx = w / 2 + w * a1 / 1e5, ty = h / 2 + h * a2 / 1e5;
    if (kind === 'ellipse') {
      var cx = w / 2, cy = h / 2, ang = Math.atan2(ty - cy, tx - cx), da = 0.25;
      var s1 = ang - da, s2 = ang + da, rx = w / 2, ry = h / 2;
      var p1 = [cx + rx * Math.cos(s1), cy + ry * Math.sin(s1)], p2 = [cx + rx * Math.cos(s2), cy + ry * Math.sin(s2)];
      return 'M' + f(p2[0]) + ' ' + f(p2[1]) + arc(rx, ry, 1, 1, p1[0], p1[1]) + 'L' + f(tx) + ' ' + f(ty) + 'Z';
    }
    var r = kind === 'round' ? Math.min(w, h) * A(av, 'adj3', 16667) / 1e5 : 0;
    // sisi mana tempat ekor keluar
    var side = (Math.abs(ty - h / 2) / (h / 2) > Math.abs(tx - w / 2) / (w / 2)) ? (ty > h / 2 ? 'b' : 't') : (tx > w / 2 ? 'r' : 'l');
    var x1 = w * 7 / 12, x2 = w * 2 / 12 * 5 / 5, ya = h * 7 / 12, yb = h * 2 / 12;
    var P = 'M' + f(r) + ' 0';
    if (side === 't') P += 'H' + f(w * 5 / 12 > 0 ? w * 2 / 12 : 0) + 'L' + f(tx) + ' ' + f(ty) + 'L' + f(w * 5 / 12) + ' 0';
    P += 'H' + f(w - r) + (r ? arc(r, r, 0, 1, w, r) : '');
    if (side === 'r') P += 'V' + f(h * 7 / 12) + 'L' + f(tx) + ' ' + f(ty) + 'L' + f(w) + ' ' + f(h * 10 / 12);
    P += 'V' + f(h - r) + (r ? arc(r, r, 0, 1, w - r, h) : '');
    if (side === 'b') P += 'H' + f(w * 7 / 12) + 'L' + f(tx) + ' ' + f(ty) + 'L' + f(w * 2 / 12) + ' ' + f(h);
    P += 'H' + f(r) + (r ? arc(r, r, 0, 1, 0, h - r) : '');
    if (side === 'l') P += 'V' + f(h * 10 / 12) + 'L' + f(tx) + ' ' + f(ty) + 'L0 ' + f(h * 7 / 12);
    P += 'V' + f(r) + (r ? arc(r, r, 0, 1, r, 0) : '') + 'Z';
    return P;
  }
  function scaled(pts, w, h, bw, bh) { return poly(pts.map(function (p) { return [p[0] * w / bw, p[1] * h / bh]; })); }

  // Mengembalikan {d, tr} d path SVG, tr kotak teks relatif [l,t,r,b] dalam persen (opsional)
  function preset(name, w, h, av) {
    var ss = Math.min(w, h), d, tr = null;
    switch (name) {
      case 'rect': case 'flowChartProcess': case 'flowChartPredefinedProcess': case 'flowChartAlternateProcess_': d = 'M0 0H' + f(w) + 'V' + f(h) + 'H0Z'; break;
      case 'roundRect': var r = ss * A(av, 'adj', 16667) / 1e5; d = roundedRect(w, h, r, r, r, r); var ti = r * 0.29289; tr = [ti, ti, ti, ti]; break;
      case 'flowChartAlternateProcess': var r2 = ss / 6; d = roundedRect(w, h, r2, r2, r2, r2); break;
      case 'round1Rect': var r3 = ss * A(av, 'adj', 16667) / 1e5; d = roundedRect(w, h, 0, r3, 0, 0); break;
      case 'round2SameRect': var ra = ss * A(av, 'adj1', 16667) / 1e5, rb = ss * A(av, 'adj2', 0) / 1e5; d = roundedRect(w, h, ra, ra, rb, rb); break;
      case 'round2DiagRect': var rc = ss * A(av, 'adj1', 16667) / 1e5, rd = ss * A(av, 'adj2', 0) / 1e5; d = roundedRect(w, h, rc, rd, rc, rd); break;
      case 'snip1Rect': var s1 = ss * A(av, 'adj', 16667) / 1e5; d = poly([[0, 0], [w - s1, 0], [w, s1], [w, h], [0, h]]); break;
      case 'snip2SameRect': var s2 = ss * A(av, 'adj1', 16667) / 1e5, s3 = ss * A(av, 'adj2', 0) / 1e5; d = poly([[s2, 0], [w - s2, 0], [w, s2], [w, h - s3], [w - s3, h], [s3, h], [0, h - s3], [0, s2]]); break;
      case 'snipRoundRect': var s4 = ss * A(av, 'adj1', 16667) / 1e5; d = poly([[s4, 0], [w - s4, 0], [w, s4], [w, h], [0, h], [0, s4]]); break;
      case 'ellipse': case 'flowChartConnector': d = 'M0 ' + f(h / 2) + arc(w / 2, h / 2, 1, 1, w, h / 2) + arc(w / 2, h / 2, 1, 1, 0, h / 2) + 'Z'; tr = [w * 0.1464, h * 0.1464, w * 0.1464, h * 0.1464]; break;
      case 'triangle': var tx = w * A(av, 'adj', 50000) / 1e5; d = poly([[tx, 0], [w, h], [0, h]]); tr = [w * 0.25, h * 0.5, w * 0.25, 0]; break;
      case 'rtTriangle': d = poly([[0, 0], [w, h], [0, h]]); break;
      case 'diamond': case 'flowChartDecision': d = poly([[w / 2, 0], [w, h / 2], [w / 2, h], [0, h / 2]]); tr = [w / 4, h / 4, w / 4, h / 4]; break;
      case 'parallelogram': var pa = ss * A(av, 'adj', 25000) / 1e5; d = poly([[pa, 0], [w, 0], [w - pa, h], [0, h]]); break;
      case 'flowChartInputOutput': var pb = w / 5; d = poly([[pb, 0], [w, 0], [w - pb, h], [0, h]]); break;
      case 'trapezoid': var za = ss * A(av, 'adj', 25000) / 1e5; d = poly([[za, 0], [w - za, 0], [w, h], [0, h]]); break;
      case 'flowChartManualOperation': d = poly([[0, 0], [w, 0], [w * 0.8, h], [w * 0.2, h]]); break;
      case 'pentagon': d = poly([[w / 2, 0], [w, h * 0.382], [w * 0.809, h], [w * 0.191, h], [0, h * 0.382]]); break;
      case 'hexagon': var ha = ss * A(av, 'adj', 25000) / 1e5; d = poly([[0, h / 2], [ha, 0], [w - ha, 0], [w, h / 2], [w - ha, h], [ha, h]]); break;
      case 'heptagon': d = star(7, w, h, { adj: 50000 }); break;
      case 'octagon': var oa = ss * A(av, 'adj', 29289) / 1e5; d = poly([[0, oa], [oa, 0], [w - oa, 0], [w, oa], [w, h - oa], [w - oa, h], [oa, h], [0, h - oa]]); break;
      case 'plus': case 'mathPlus': var pl = ss * A(av, 'adj', 25000) / 1e5; d = poly([[pl, 0], [w - pl, 0], [w - pl, pl], [w, pl], [w, h - pl], [w - pl, h - pl], [w - pl, h], [pl, h], [pl, h - pl], [0, h - pl], [0, pl], [pl, pl]]); break;
      case 'chevron': var ca = ss * A(av, 'adj', 50000) / 1e5; d = poly([[0, 0], [w - ca, 0], [w, h / 2], [w - ca, h], [0, h], [ca, h / 2]]); break;
      case 'homePlate': var hp = ss * A(av, 'adj', 50000) / 1e5; d = poly([[0, 0], [w - hp, 0], [w, h / 2], [w - hp, h], [0, h]]); break;
      case 'rightArrow': d = arrow(w, h, A(av, 'adj1', 50000), A(av, 'adj2', 50000), 'r'); break;
      case 'leftArrow': d = arrow(w, h, A(av, 'adj1', 50000), A(av, 'adj2', 50000), 'l'); break;
      case 'upArrow': d = arrow(w, h, A(av, 'adj1', 50000), A(av, 'adj2', 50000), 'u'); break;
      case 'downArrow': d = arrow(w, h, A(av, 'adj1', 50000), A(av, 'adj2', 50000), 'd'); break;
      case 'leftRightArrow': var l1 = A(av, 'adj1', 50000), l2 = A(av, 'adj2', 50000), dx = Math.min(ss * l2 / 1e5, w / 2), dy = h * l1 / 2e5, vc = h / 2;
        d = poly([[0, vc], [dx, 0], [dx, vc - dy], [w - dx, vc - dy], [w - dx, 0], [w, vc], [w - dx, h], [w - dx, vc + dy], [dx, vc + dy], [dx, h]]); break;
      case 'upDownArrow': var u1 = A(av, 'adj1', 50000), u2 = A(av, 'adj2', 50000), dy3 = Math.min(ss * u2 / 1e5, h / 2), dx3 = w * u1 / 2e5, hc = w / 2;
        d = poly([[hc, 0], [w, dy3], [hc + dx3, dy3], [hc + dx3, h - dy3], [w, h - dy3], [hc, h], [0, h - dy3], [hc - dx3, h - dy3], [hc - dx3, dy3], [0, dy3]]); break;
      case 'notchedRightArrow': var n1 = A(av, 'adj1', 50000), n2 = A(av, 'adj2', 50000), nd = Math.min(ss * n2 / 1e5, w), ny = h * n1 / 2e5, nv = h / 2, nn = ny * 0 + h * 0.15;
        d = poly([[0, nv - ny], [w - nd, nv - ny], [w - nd, 0], [w, nv], [w - nd, h], [w - nd, nv + ny], [0, nv + ny], [nn, nv]]); break;
      case 'star4': case 'star5': case 'star6': case 'star7': case 'star8': case 'star10': case 'star12': case 'star16': case 'star24': case 'star32': d = star(+name.slice(4), w, h, av); break;
      case 'heart': d = 'M' + f(w / 2) + ' ' + f(h) + 'C' + f(w * -0.1) + ' ' + f(h * 0.55) + ' ' + f(w * 0.05) + ' ' + f(h * -0.1) + ' ' + f(w / 2) + ' ' + f(h * 0.28) + 'C' + f(w * 0.95) + ' ' + f(h * -0.1) + ' ' + f(w * 1.1) + ' ' + f(h * 0.55) + ' ' + f(w / 2) + ' ' + f(h) + 'Z'; break;
      case 'lightningBolt': d = scaled([[8472, 0], [12860, 6080], [11050, 6797], [16830, 12007], [14500, 12840], [21600, 21600], [9540, 14270], [11800, 13540], [4340, 8040], [6530, 7400], [0, 1970]], w, h, 21600, 21600); break;
      case 'moon': var ma = A(av, 'adj', 50000), mx = w * ma / 1e5; d = 'M' + f(w) + ' 0A' + f(w) + ' ' + f(h / 2) + ' 0 0 0 ' + f(w) + ' ' + f(h) + 'A' + f(Math.max(1, w - mx)) + ' ' + f(h / 2) + ' 0 0 1 ' + f(w) + ' 0Z'; break;
      case 'sun': d = star(12, w, h, { adj: 35000 }); break;
      case 'smileyFace': d = 'M0 ' + f(h / 2) + arc(w / 2, h / 2, 1, 1, w, h / 2) + arc(w / 2, h / 2, 1, 1, 0, h / 2) + 'Z'; break;
      case 'donut': var dr = ss * A(av, 'adj', 25000) / 1e5; d = 'M0 ' + f(h / 2) + arc(w / 2, h / 2, 1, 1, w, h / 2) + arc(w / 2, h / 2, 1, 1, 0, h / 2) + 'ZM' + f(dr) + ' ' + f(h / 2) + arc(w / 2 - dr, h / 2 - dr, 1, 0, w - dr, h / 2) + arc(w / 2 - dr, h / 2 - dr, 1, 0, dr, h / 2) + 'Z'; break;
      case 'noSmoking': d = 'M0 ' + f(h / 2) + arc(w / 2, h / 2, 1, 1, w, h / 2) + arc(w / 2, h / 2, 1, 1, 0, h / 2) + 'Z'; break;
      case 'frame': var fr = ss * A(av, 'adj1', 12500) / 1e5; d = 'M0 0H' + f(w) + 'V' + f(h) + 'H0ZM' + f(fr) + ' ' + f(fr) + 'V' + f(h - fr) + 'H' + f(w - fr) + 'V' + f(fr) + 'Z'; break;
      case 'can': var ch = h * A(av, 'adj', 25000) / 2e5; d = 'M0 ' + f(ch) + 'A' + f(w / 2) + ' ' + f(ch) + ' 0 0 1 ' + f(w) + ' ' + f(ch) + 'V' + f(h - ch) + 'A' + f(w / 2) + ' ' + f(ch) + ' 0 0 1 0 ' + f(h - ch) + 'Z'; break;
      case 'cube': var cb = ss * A(av, 'adj', 25000) / 1e5; d = poly([[0, cb], [cb, 0], [w, 0], [w, h - cb], [w - cb, h], [0, h]]); break;
      case 'bevel': d = 'M0 0H' + f(w) + 'V' + f(h) + 'H0Z'; break;
      case 'foldedCorner': var fc = ss * (1 - A(av, 'adj', 16667) / 1e5 * 0.66) * 0 + ss * A(av, 'adj', 16667) / 1e5; d = poly([[0, 0], [w, 0], [w, h - fc], [w - fc, h], [0, h]]); break;
      case 'teardrop': d = 'M' + f(w / 2) + ' 0A' + f(w / 2) + ' ' + f(h / 2) + ' 0 1 0 ' + f(w) + ' ' + f(h / 2) + 'V0Z'; break;
      case 'flowChartTerminator': var tr2 = h / 2; d = roundedRect(w, h, tr2, tr2, tr2, tr2); break;
      case 'flowChartDocument': d = 'M0 0H' + f(w) + 'V' + f(h * 0.8) + 'C' + f(w * 0.75) + ' ' + f(h * 0.7) + ' ' + f(w * 0.5) + ' ' + f(h * 1.05) + ' 0 ' + f(h * 0.9) + 'Z'; break;
      case 'flowChartPreparation': d = poly([[0, h / 2], [w * 0.2, 0], [w * 0.8, 0], [w, h / 2], [w * 0.8, h], [w * 0.2, h]]); break;
      case 'flowChartDelay': d = 'M0 0H' + f(w / 2) + arc(w / 2, h / 2, 0, 1, w / 2, h) + 'H0Z'; break;
      case 'rightBracket': d = 'M0 0C' + f(w) + ' 0 ' + f(w) + ' 0 ' + f(w) + ' ' + f(h * 0.15) + 'V' + f(h * 0.85) + 'C' + f(w) + ' ' + f(h) + ' ' + f(w) + ' ' + f(h) + ' 0 ' + f(h); break;
      case 'leftBracket': d = 'M' + f(w) + ' 0C0 0 0 0 0 ' + f(h * 0.15) + 'V' + f(h * 0.85) + 'C0 ' + f(h) + ' 0 ' + f(h) + ' ' + f(w) + ' ' + f(h); break;
      case 'rightBrace': d = 'M0 0Q' + f(w / 2) + ' 0 ' + f(w / 2) + ' ' + f(h * 0.15) + 'V' + f(h * 0.4) + 'Q' + f(w / 2) + ' ' + f(h / 2) + ' ' + f(w) + ' ' + f(h / 2) + 'Q' + f(w / 2) + ' ' + f(h / 2) + ' ' + f(w / 2) + ' ' + f(h * 0.6) + 'V' + f(h * 0.85) + 'Q' + f(w / 2) + ' ' + f(h) + ' 0 ' + f(h); break;
      case 'leftBrace': d = 'M' + f(w) + ' 0Q' + f(w / 2) + ' 0 ' + f(w / 2) + ' ' + f(h * 0.15) + 'V' + f(h * 0.4) + 'Q' + f(w / 2) + ' ' + f(h / 2) + ' 0 ' + f(h / 2) + 'Q' + f(w / 2) + ' ' + f(h / 2) + ' ' + f(w / 2) + ' ' + f(h * 0.6) + 'V' + f(h * 0.85) + 'Q' + f(w / 2) + ' ' + f(h) + ' ' + f(w) + ' ' + f(h); break;
      case 'wedgeRectCallout': d = wedge(w, h, av, 'rect'); break;
      case 'wedgeRoundRectCallout': d = wedge(w, h, av, 'round'); break;
      case 'wedgeEllipseCallout': d = wedge(w, h, av, 'ellipse'); break;
      case 'cloud': case 'cloudCallout': d = cloud(w, h); break;
      case 'line': case 'straightConnector1': d = 'M0 0L' + f(w) + ' ' + f(h); return { d: d, open: true };
      case 'bentConnector2': d = 'M0 0H' + f(w) + 'V' + f(h); return { d: d, open: true };
      case 'bentConnector3': var bx = w * A(av, 'adj1', 50000) / 1e5; d = 'M0 0H' + f(bx) + 'V' + f(h) + 'H' + f(w); return { d: d, open: true };
      case 'bentConnector4': case 'bentConnector5': d = 'M0 0H' + f(w / 2) + 'V' + f(h) + 'H' + f(w); return { d: d, open: true };
      case 'curvedConnector2': d = 'M0 0C' + f(w / 2) + ' 0 ' + f(w) + ' ' + f(h / 2) + ' ' + f(w) + ' ' + f(h); return { d: d, open: true };
      case 'curvedConnector3': case 'curvedConnector4': case 'curvedConnector5': var cx3 = w * A(av, 'adj1', 50000) / 1e5; d = 'M0 0C' + f(cx3) + ' 0 ' + f(cx3) + ' ' + f(h / 2) + ' ' + f(cx3) + ' ' + f(h / 2) + 'C' + f(cx3) + ' ' + f(h) + ' ' + f(cx3) + ' ' + f(h) + ' ' + f(w) + ' ' + f(h); return { d: d, open: true };
      case 'arc': var a1 = A(av, 'adj1', 16200000) / 60000, a2 = A(av, 'adj2', 0) / 60000; return { d: arcPath(w, h, a1, a2), open: true };
      case 'pie': case 'chord': case 'blockArc':
        var p1 = A(av, 'adj1', name === 'blockArc' ? 10800000 : 0) / 60000, p2 = A(av, 'adj2', name === 'blockArc' ? 0 : 16200000) / 60000;
        if (name === 'pie') d = arcPath(w, h, p1, p2) + 'L' + f(w / 2) + ' ' + f(h / 2) + 'Z'; else if (name === 'chord') d = arcPath(w, h, p1, p2) + 'Z';
        else { var th = ss * A(av, 'adj3', 25000) / 1e5; d = arcPath(w, h, p1, p2) + 'L' + f(w / 2 + (w / 2 - th) * Math.cos(rad(p2))) + ' ' + f(h / 2 + (h / 2 - th) * Math.sin(rad(p2))) + arcRev(w - 2 * th, h - 2 * th, th, th, p2, p1) + 'Z'; }
        break;
      default: return null;
    }
    return { d: d, tr: tr };
  }
  function pt(w, h, deg) { var t = rad(deg), rx = w / 2, ry = h / 2; var a = Math.atan2(Math.sin(t) * rx, Math.cos(t) * ry); return [w / 2 + rx * Math.cos(a), h / 2 + ry * Math.sin(a)]; }
  function arcPath(w, h, st, en) {
    var a = pt(w, h, st), b = pt(w, h, en), sw = ((en - st) % 360 + 360) % 360;
    return 'M' + f(a[0]) + ' ' + f(a[1]) + arc(w / 2, h / 2, sw > 180 ? 1 : 0, 1, b[0], b[1]);
  }
  function arcRev(w, h, ox, oy, st, en) {
    var a = pt(w, h, st), b = pt(w, h, en), sw = ((st - en) % 360 + 360) % 360;
    return 'M' + f(a[0] + ox) + ' ' + f(a[1] + oy) + arc(w / 2, h / 2, sw > 180 ? 1 : 0, 0, b[0] + ox, b[1] + oy);
  }
  function cloud(w, h) {
    var s = function (x, y) { return f(x * w / 43200) + ' ' + f(y * h / 43200); };
    return 'M' + s(3900, 14370) + 'C' + s(-1700, 11300) + ' ' + s(1800, 3600) + ' ' + s(9300, 5200) + 'C' + s(10300, -1700) + ' ' + s(21000, -1600) + ' ' + s(22500, 3300) + 'C' + s(25500, -2200) + ' ' + s(36500, -500) + ' ' + s(36000, 6800) + 'C' + s(44500, 5500) + ' ' + s(46500, 17000) + ' ' + s(39800, 21300) + 'C' + s(44000, 29500) + ' ' + s(34500, 37500) + ' ' + s(28800, 33000) + 'C' + s(26500, 41500) + ' ' + s(13500, 42000) + ' ' + s(12000, 33800) + 'C' + s(4500, 38000) + ' ' + s(-2000, 28500) + ' ' + s(3900, 14370) + 'Z';
  }

  // ---------- custGeom ----------
  function evalGuides(gdLst, w, h, av) {
    var v = { w: w, h: h, l: 0, t: 0, r: w, b: h, hc: w / 2, vc: h / 2, ss: Math.min(w, h), ls: Math.max(w, h), wd2: w / 2, hd2: h / 2, wd4: w / 4, hd4: h / 4, wd8: w / 8, hd8: h / 8, cd2: 180, cd4: 90, cd8: 45, '3cd4': 270, '3cd8': 135, '5cd8': 225, '7cd8': 315, ssd2: Math.min(w, h) / 2, ssd4: Math.min(w, h) / 4, ssd6: Math.min(w, h) / 6, ssd8: Math.min(w, h) / 8, ssd16: Math.min(w, h) / 16, ssd32: Math.min(w, h) / 32 };
    for (var k in av) v[k] = av[k];
    function val(t) { if (t == null) return 0; if (v[t] != null) return v[t]; var n = +t; return isNaN(n) ? 0 : n; }
    C.kids(gdLst, 'gd').forEach(function (gd) {
      var nm = C.at(gd, 'name'), fm = C.at(gd, 'fmla', '').split(/\s+/), op = fm[0], a = val(fm[1]), b = val(fm[2]), c = val(fm[3]), r = 0;
      switch (op) {
        case 'val': r = a; break; case '*/': r = c ? a * b / c : 0; break; case '+-': r = a + b - c; break; case '+/': r = c ? (a + b) / c : 0; break;
        case 'abs': r = Math.abs(a); break; case 'sqrt': r = Math.sqrt(a); break; case 'min': r = Math.min(a, b); break; case 'max': r = Math.max(a, b); break;
        case 'mod': r = Math.sqrt(a * a + b * b + c * c); break; case 'sin': r = a * Math.sin(rad(b / 60000)); break; case 'cos': r = a * Math.cos(rad(b / 60000)); break;
        case 'tan': r = a * Math.tan(rad(b / 60000)); break; case 'at2': r = Math.atan2(b, a) * 180 / Math.PI * 60000; break;
        case 'cat2': r = a * Math.cos(Math.atan2(c, b)); break; case 'sat2': r = a * Math.sin(Math.atan2(c, b)); break;
        case 'pin': r = Math.max(a, Math.min(b, c)); break; case '?:': r = a > 0 ? b : c; break;
      }
      v[nm] = r;
    });
    return val;
  }
  function custPath(cg, w, h, av) {
    var val = evalGuides(C.kid(cg, 'gdLst'), w, h, av || {}), out = '', rects = [];
    C.kids(C.kid(cg, 'pathLst'), 'path').forEach(function (p) {
      var pw = C.atn(p, 'w', 0), ph = C.atn(p, 'h', 0), sx = pw ? w / pw : 1, sy = ph ? h / ph : 1, cx = 0, cy = 0;
      var X = function (e) { return val(C.at(e, 'x')) * sx; }, Y = function (e) { return val(C.at(e, 'y')) * sy; };
      var fill = C.at(p, 'fill', 'norm'), stroke = C.at(p, 'stroke', '1') !== '0' && C.at(p, 'stroke') !== 'false';
      var d = '';
      C.kids(p).forEach(function (c) {
        var n = c.localName, pts = C.kids(c, 'pt');
        if (n === 'moveTo') { cx = X(pts[0]); cy = Y(pts[0]); d += 'M' + f(cx) + ' ' + f(cy); }
        else if (n === 'lnTo') { cx = X(pts[0]); cy = Y(pts[0]); d += 'L' + f(cx) + ' ' + f(cy); }
        else if (n === 'cubicBezTo') { d += 'C' + pts.map(function (q) { return f(X(q)) + ' ' + f(Y(q)); }).join(' '); cx = X(pts[2]); cy = Y(pts[2]); }
        else if (n === 'quadBezTo') { d += 'Q' + pts.map(function (q) { return f(X(q)) + ' ' + f(Y(q)); }).join(' '); cx = X(pts[1]); cy = Y(pts[1]); }
        else if (n === 'arcTo') {
          var wR = val(C.at(c, 'wR')) * sx, hR = val(C.at(c, 'hR')) * sy, st = val(C.at(c, 'stAng')) / 60000, sw = val(C.at(c, 'swAng')) / 60000;
          var t1 = rad(st), t2 = rad(st + sw);
          // titik pusat dari titik sekarang
          var ex1 = Math.atan2(Math.sin(t1) * wR, Math.cos(t1) * hR), ex2 = Math.atan2(Math.sin(t2) * wR, Math.cos(t2) * hR);
          var ox = cx - wR * Math.cos(ex1), oy = cy - hR * Math.sin(ex1);
          var nx = ox + wR * Math.cos(ex2), ny = oy + hR * Math.sin(ex2);
          d += 'A' + f(wR) + ' ' + f(hR) + ' 0 ' + (Math.abs(sw) > 180 ? 1 : 0) + ' ' + (sw > 0 ? 1 : 0) + ' ' + f(nx) + ' ' + f(ny); cx = nx; cy = ny;
        } else if (n === 'close') d += 'Z';
      });
      out += d;
      p._fill = fill; p._stroke = stroke;
    });
    var tr = C.kid(cg, 'rect');
    return { d: out, tr: tr ? [val(C.at(tr, 'l')), val(C.at(tr, 't')), w - val(C.at(tr, 'r')), h - val(C.at(tr, 'b'))] : null };
  }

  // ---------- mesin bentuk bawaan dari definisi resmi (ox-presets.js) ----------
  function presetEngine(name, w, h, av) {
    var D = g.OXP && g.OXP[name]; if (!D) return null;
    var v = { w: w, h: h, l: 0, t: 0, r: w, b: h, hc: w / 2, vc: h / 2, ss: Math.min(w, h), ls: Math.max(w, h),
      cd2: 10800000, cd4: 5400000, cd8: 2700000, '3cd4': 16200000, '3cd8': 8100000, '5cd8': 13500000, '7cd8': 18900000 };
    [2, 3, 4, 5, 6, 8, 10, 12, 16, 32].forEach(function (k) { v['wd' + k] = w / k; v['hd' + k] = h / k; v['ssd' + k] = v.ss / k; });
    var a0 = D.a || {}; for (var k in a0) v[k] = a0[k];
    for (var k2 in av) if (av[k2] != null) v[k2] = av[k2];
    function val(t) { if (typeof t === 'number') return t; if (t == null) return 0; if (v[t] != null) return v[t]; var n = +t; return isNaN(n) ? 0 : n; }
    (D.g || []).forEach(function (gd) {
      var op = gd[1], a = val(gd[2]), b = val(gd[3]), c = val(gd[4]), r = 0;
      switch (op) {
        case 'val': r = a; break; case '*/': r = c ? a * b / c : 0; break; case '+-': r = a + b - c; break; case '+/': r = c ? (a + b) / c : 0; break;
        case 'abs': r = Math.abs(a); break; case 'sqrt': r = Math.sqrt(Math.max(0, a)); break; case 'min': r = Math.min(a, b); break; case 'max': r = Math.max(a, b); break;
        case 'mod': r = Math.sqrt(a * a + b * b + c * c); break; case 'sin': r = a * Math.sin(rad(b / 60000)); break; case 'cos': r = a * Math.cos(rad(b / 60000)); break;
        case 'tan': r = a * Math.tan(rad(b / 60000)); break; case 'at2': r = Math.atan2(b, a) * 180 / Math.PI * 60000; break;
        case 'cat2': r = a * Math.cos(Math.atan2(c, b)); break; case 'sat2': r = a * Math.sin(Math.atan2(c, b)); break;
        case 'pin': r = Math.max(a, Math.min(b, c)); break; case '?:': r = a > 0 ? b : c; break;
      }
      v[gd[0]] = r;
    });
    var paths = [], all = '';
    (D.p || []).forEach(function (p) {
      var pw = p.w || 0, ph = p.h || 0, sx = pw ? w / pw : 1, sy = ph ? h / ph : 1, cx = 0, cy = 0, d = '';
      (p.c || []).forEach(function (c) {
        var k = c[0];
        if (k === 'M') { cx = val(c[1]) * sx; cy = val(c[2]) * sy; d += 'M' + f(cx) + ' ' + f(cy); }
        else if (k === 'L') { cx = val(c[1]) * sx; cy = val(c[2]) * sy; d += 'L' + f(cx) + ' ' + f(cy); }
        else if (k === 'Q') { d += 'Q' + f(val(c[1]) * sx) + ' ' + f(val(c[2]) * sy) + ' ' + f(val(c[3]) * sx) + ' ' + f(val(c[4]) * sy); cx = val(c[3]) * sx; cy = val(c[4]) * sy; }
        else if (k === 'C') { d += 'C' + f(val(c[1]) * sx) + ' ' + f(val(c[2]) * sy) + ' ' + f(val(c[3]) * sx) + ' ' + f(val(c[4]) * sy) + ' ' + f(val(c[5]) * sx) + ' ' + f(val(c[6]) * sy); cx = val(c[5]) * sx; cy = val(c[6]) * sy; }
        else if (k === 'Z') d += 'Z';
        else if (k === 'A') {
          var wR = val(c[1]) * sx, hR = val(c[2]) * sy, st = val(c[3]) / 60000, sw = val(c[4]) / 60000;
          if (!wR || !hR || !sw) return;
          var segs = Math.max(1, Math.ceil(Math.abs(sw) / 90)), step = sw / segs;
          var t0 = rad(st), e0 = Math.atan2(Math.sin(t0) * wR, Math.cos(t0) * hR);
          var ox = cx - wR * Math.cos(e0), oy = cy - hR * Math.sin(e0);
          for (var i = 1; i <= segs; i++) {
            var t2 = rad(st + step * i), e2 = Math.atan2(Math.sin(t2) * wR, Math.cos(t2) * hR);
            // jaga arah putaran supaya parameter tidak melompat
            var nx = ox + wR * Math.cos(e2), ny = oy + hR * Math.sin(e2);
            d += 'A' + f(wR) + ' ' + f(hR) + ' 0 0 ' + (sw > 0 ? 1 : 0) + ' ' + f(nx) + ' ' + f(ny); cx = nx; cy = ny;
          }
        }
      });
      paths.push({ d: d, fill: p.f || 'norm', stroke: p.s !== 0 });
      all += d;
    });
    var tr = D.r ? [val(D.r[0]), val(D.r[1]), w - val(D.r[2]), h - val(D.r[3])] : null; // sisipan kiri, atas, kanan, bawah
    var open = /^(line|straightConnector1|bentConnector\d|curvedConnector\d)$/.test(name);
    return { d: all, paths: paths, tr: tr, open: open };
  }
  var presetHand = preset;
  function presetAny(name, w, h, av) { var HAND = { rect: 1 }; var e = HAND[name] ? null : presetEngine(name, w, h, av); return e || presetHand(name, w, h, av); }
  g.OXG = { preset: presetAny, custPath: custPath, engine: presetEngine };
})(window);
