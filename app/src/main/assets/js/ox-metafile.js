// Pembaca WMF dan EMF ke kanvas, supaya gambar vektor bawaan Office tampil.
(function (g) {
  'use strict';
  var STOCK_BRUSH = { 0: '#fff', 1: '#c0c0c0', 2: '#808080', 3: '#404040', 4: '#000', 5: null };
  function rgb(c) { return 'rgb(' + (c & 255) + ',' + ((c >> 8) & 255) + ',' + ((c >> 16) & 255) + ')'; }

  // ---------- DIB ke ImageData (BI_RGB saja) ----------
  function dibToCanvas(dv, off, len, hdrOnlyOff) {
    var hs = dv.getUint32(off, true), w, h, bpp, comp, top = false, colors = 0;
    if (hs === 12) { w = dv.getUint16(off + 4, true); h = dv.getUint16(off + 6, true); bpp = dv.getUint16(off + 10, true); comp = 0; }
    else { w = dv.getInt32(off + 4, true); h = dv.getInt32(off + 8, true); bpp = dv.getUint16(off + 14, true); comp = dv.getUint32(off + 16, true); colors = dv.getUint32(off + 32, true); }
    if (h < 0) { top = true; h = -h; }
    if (!w || !h || w > 8000 || h > 8000) return null;
    if (comp !== 0 && comp !== 3) return null;
    var pal = [], p = off + hs;
    if (comp === 3 && hs === 40) p += 12;
    if (bpp <= 8) { var n = colors || (1 << bpp); for (var i = 0; i < n; i++) { pal.push([dv.getUint8(p + i * 4 + 2), dv.getUint8(p + i * 4 + 1), dv.getUint8(p + i * 4)]); } p += n * (hs === 12 ? 3 : 4); }
    var bits = hdrOnlyOff != null ? hdrOnlyOff : p;
    var stride = ((w * bpp + 31) >> 5) << 2;
    var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    var cx = cv.getContext('2d'), im = cx.createImageData(w, h), d = im.data;
    for (var y = 0; y < h; y++) {
      var sy = top ? y : h - 1 - y, row = bits + sy * stride;
      if (row + stride > dv.byteLength + 4) break;
      for (var x = 0; x < w; x++) {
        var r, gg, b, a = 255, o = (y * w + x) * 4;
        if (bpp === 24) { b = dv.getUint8(row + x * 3); gg = dv.getUint8(row + x * 3 + 1); r = dv.getUint8(row + x * 3 + 2); }
        else if (bpp === 32) { b = dv.getUint8(row + x * 4); gg = dv.getUint8(row + x * 4 + 1); r = dv.getUint8(row + x * 4 + 2); }
        else if (bpp === 8) { var c8 = pal[dv.getUint8(row + x)] || [0, 0, 0]; r = c8[0]; gg = c8[1]; b = c8[2]; }
        else if (bpp === 4) { var by = dv.getUint8(row + (x >> 1)), c4 = pal[(x & 1) ? by & 15 : by >> 4] || [0, 0, 0]; r = c4[0]; gg = c4[1]; b = c4[2]; }
        else if (bpp === 1) { var c1 = pal[(dv.getUint8(row + (x >> 3)) >> (7 - (x & 7))) & 1] || [0, 0, 0]; r = c1[0]; gg = c1[1]; b = c1[2]; }
        else if (bpp === 16) { var v = dv.getUint16(row + x * 2, true); r = ((v >> 10) & 31) * 255 / 31; gg = ((v >> 5) & 31) * 255 / 31; b = (v & 31) * 255 / 31; }
        else return null;
        d[o] = r; d[o + 1] = gg; d[o + 2] = b; d[o + 3] = a;
      }
    }
    cx.putImageData(im, 0, 0); return cv;
  }

  // ---------- keadaan gambar bersama ----------
  function Ctx(W, H) {
    var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    var c = cv.getContext('2d'); c.lineJoin = 'round';
    return { cv: cv, c: c, W: W, H: H };
  }
  function newState() { return { wo: [0, 0], we: [1, 1], vo: [0, 0], ve: [1, 1], m: [1, 0, 0, 1, 0, 0], pen: { w: 1, c: '#000', none: false, dash: 0 }, brush: '#fff', textColor: '#000', bk: '#fff', fill: 1, pos: [0, 0], font: { h: 12, face: 'Arial', b: false, i: false, ang: 0 }, align: 0, clip: false }; }
  function mapPt(S, x, y) {
    // dunia -> logika -> perangkat
    var m = S.m, X = x * m[0] + y * m[2] + m[4], Y = x * m[1] + y * m[3] + m[5];
    return [(X - S.wo[0]) * S.ve[0] / (S.we[0] || 1) + S.vo[0], (Y - S.wo[1]) * S.ve[1] / (S.we[1] || 1) + S.vo[1]];
  }

  // ---------- WMF ----------
  function renderWmf(buf) {
    var dv = new DataView(buf), off = 0, l = 0, t = 0, r = 0, b = 0;
    if (dv.getUint32(0, true) === 0x9AC6CDD7) { l = dv.getInt16(6, true); t = dv.getInt16(8, true); r = dv.getInt16(10, true); b = dv.getInt16(12, true); off = 22; }
    off += 18;
    var S = newState(), objs = [], stack = [], W0 = 0, H0 = 0, ctxO = null, path = null;
    var haveBox = r !== l;
    S.wo = [l, t]; S.we = [r - l || 1, b - t || 1];
    var sc = 1, outW = 0, outH = 0;
    function init() {
      if (ctxO) return;
      var w = Math.abs(S.we[0]), h = Math.abs(S.we[1]); sc = 1024 / Math.max(w, h);
      outW = Math.max(1, Math.round(w * sc)); outH = Math.max(1, Math.round(h * sc));
      ctxO = Ctx(outW, outH); S.vo = [0, 0]; S.ve = [outW * (S.we[0] < 0 ? -1 : 1), outH * (S.we[1] < 0 ? -1 : 1)];
    }
    function P(x, y) { var m = mapPt(S, x, y); return m; }
    function strokeIt(c, d) { if (S.pen.none) return; c.lineWidth = Math.max(1, S.pen.w * Math.abs(S.ve[0] / (S.we[0] || 1))); c.strokeStyle = S.pen.c; c.stroke(); }
    function fillIt(c) { if (S.brush) { c.fillStyle = S.brush; c.fill(S.fill === 2 ? 'nonzero' : 'evenodd'); } }
    function poly(pts, close, fill) {
      var c = ctxO.c; c.beginPath();
      pts.forEach(function (p, i) { var q = P(p[0], p[1]); if (i) c.lineTo(q[0], q[1]); else c.moveTo(q[0], q[1]); });
      if (close) c.closePath(); if (fill) fillIt(c); strokeIt(c);
    }
    var firstSet = false;
    while (off + 6 <= dv.byteLength) {
      var size = dv.getUint32(off, true), fn = dv.getUint16(off + 4, true), p = off + 6;
      if (size < 3) break;
      var s16 = function (i) { return dv.getInt16(p + i * 2, true); };
      switch (fn) {
        case 0x020B: S.wo = [s16(1), s16(0)]; break;
        case 0x020C: S.we = [s16(1), s16(0)]; break;
        case 0x0103: break;
        case 0x0106: S.fill = s16(0); break;
        case 0x0209: S.textColor = rgb(dv.getUint32(p, true)); break;
        case 0x0201: S.bk = rgb(dv.getUint32(p, true)); break;
        case 0x001E: stack.push(JSON.stringify([S.pen, S.brush, S.textColor, S.font, S.wo, S.we])); break;
        case 0x0127: var n = s16(0); if (n < 0) { var st = stack.splice(stack.length + n, 1 - n)[0]; if (st) { var a = JSON.parse(st); S.pen = a[0]; S.brush = a[1]; S.textColor = a[2]; S.font = a[3]; } } break;
        case 0x02FC: { init(); var bs = dv.getUint16(p, true), bc = dv.getUint32(p + 2, true); objs[firstFree(objs)] = { t: 'b', c: bs === 1 ? null : rgb(bc) }; break; }
        case 0x02FA: { var ps = dv.getUint16(p, true), pw = dv.getInt16(p + 2, true), pc = dv.getUint32(p + 6, true); objs[firstFree(objs)] = { t: 'p', w: pw || 1, c: rgb(pc), none: ps === 5 }; break; }
        case 0x02FB: { var fh = dv.getInt16(p, true), esc = dv.getInt16(p + 4, true), wt = dv.getInt16(p + 8, true), it = dv.getUint8(p + 10), face = ''; for (var q = p + 18; q < off + size * 2 && dv.getUint8(q); q++) face += String.fromCharCode(dv.getUint8(q)); objs[firstFree(objs)] = { t: 'f', h: Math.abs(fh), face: face || 'Arial', b: wt >= 600, i: !!it, ang: esc / 10 }; break; }
        case 0x00F7: case 0x01F9: objs[firstFree(objs)] = { t: 'x' }; break;
        case 0x012D: { var o = objs[dv.getUint16(p, true)]; if (o) { if (o.t === 'b') S.brush = o.c; else if (o.t === 'p') S.pen = o; else if (o.t === 'f') S.font = o; } break; }
        case 0x01F0: objs[dv.getUint16(p, true)] = null; break;
        case 0x0214: init(); S.pos = [s16(1), s16(0)]; break;
        case 0x0213: { init(); var c0 = ctxO.c, a0 = P(S.pos[0], S.pos[1]), a1 = P(s16(1), s16(0)); c0.beginPath(); c0.moveTo(a0[0], a0[1]); c0.lineTo(a1[0], a1[1]); strokeIt(c0); S.pos = [s16(1), s16(0)]; break; }
        case 0x0324: case 0x0325: { init(); var cnt = s16(0), pts = []; for (var i = 0; i < cnt; i++) pts.push([s16(1 + i * 2), s16(2 + i * 2)]); poly(pts, fn === 0x0324, fn === 0x0324); break; }
        case 0x0538: { init(); var np = s16(0), cs = [], pp = p + 2 + np * 2, c1 = ctxO.c; c1.beginPath(); for (var k = 0; k < np; k++) cs.push(dv.getUint16(p + 2 + k * 2, true)); for (var k2 = 0; k2 < np; k2++) { for (var j = 0; j < cs[k2]; j++) { var q2 = P(dv.getInt16(pp, true), dv.getInt16(pp + 2, true)); pp += 4; if (j) c1.lineTo(q2[0], q2[1]); else c1.moveTo(q2[0], q2[1]); } c1.closePath(); } fillIt(c1); strokeIt(c1); break; }
        case 0x041B: case 0x0418: { init(); var c2 = ctxO.c, aa = P(s16(3), s16(2)), bb = P(s16(1), s16(0)); c2.beginPath(); if (fn === 0x041B) c2.rect(aa[0], aa[1], bb[0] - aa[0], bb[1] - aa[1]); else c2.ellipse((aa[0] + bb[0]) / 2, (aa[1] + bb[1]) / 2, Math.abs(bb[0] - aa[0]) / 2, Math.abs(bb[1] - aa[1]) / 2, 0, 0, Math.PI * 2); fillIt(c2); strokeIt(c2); break; }
        case 0x061C: { init(); var c3 = ctxO.c, ra = P(s16(3), s16(2)), rb = P(s16(1), s16(0)), rr = Math.abs(P(s16(5), 0)[0] - P(0, 0)[0]) / 2; c3.beginPath(); if (c3.roundRect) c3.roundRect(ra[0], ra[1], rb[0] - ra[0], rb[1] - ra[1], rr); else c3.rect(ra[0], ra[1], rb[0] - ra[0], rb[1] - ra[1]); fillIt(c3); strokeIt(c3); break; }
        case 0x0416: { init(); var c4 = ctxO.c, ca = P(s16(3), s16(2)), cb = P(s16(1), s16(0)); if (!S.clip) { c4.save(); S.clip = true; } c4.beginPath(); c4.rect(ca[0], ca[1], cb[0] - ca[0], cb[1] - ca[1]); c4.clip(); break; }
        case 0x0A32: case 0x0521: {
          init(); var c5 = ctxO.c, ty, tx, cntc, to, txt = '';
          if (fn === 0x0521) { cntc = s16(0); to = p + 2; var padd = cntc + (cntc & 1); ty = dv.getInt16(to + padd, true); tx = dv.getInt16(to + padd + 2, true); }
          else { ty = s16(0); tx = s16(1); cntc = s16(2); var fo = dv.getUint16(p + 6, true); to = p + 8 + ((fo & 6) ? 8 : 0); }
          for (var m2 = 0; m2 < cntc; m2++) txt += String.fromCharCode(dv.getUint8(to + m2));
          var pt = P(tx, ty), fsz = Math.abs(S.font.h) * Math.abs(S.ve[1] / (S.we[1] || 1));
          c5.save(); c5.fillStyle = S.textColor; c5.font = (S.font.i ? 'italic ' : '') + (S.font.b ? 'bold ' : '') + fsz + 'px ' + (S.font.face || 'Arial') + ',sans-serif'; c5.textBaseline = (S.align & 24) === 24 ? 'alphabetic' : 'top'; c5.textAlign = (S.align & 6) === 6 ? 'center' : (S.align & 2) ? 'right' : 'left';
          c5.translate(pt[0], pt[1]); if (S.font.ang) c5.rotate(-S.font.ang * Math.PI / 180); c5.fillText(txt, 0, 0); c5.restore(); break;
        }
        case 0x012E: S.align = s16(0); break;
        case 0x0F43: case 0x0B41: case 0x0940: {
          init();
          var dx, dy, dw, dh, sx0, sy0, sw0, sh0, dibOff;
          if (fn === 0x0F43) { dh = s16(5); dw = s16(6); dy = s16(7); dx = s16(8); dibOff = p + 22; }
          else if (fn === 0x0B41) { dh = s16(5); dw = s16(6); dy = s16(7); dx = s16(8); dibOff = p + 22; }
          else { dh = s16(3); dw = s16(4); dy = s16(5); dx = s16(6); dibOff = p + 16; }
          try { var bm = dibToCanvas(dv, dibOff, 0); if (bm) { var d0 = P(dx, dy), d1 = P(dx + dw, dy + dh); ctxO.c.drawImage(bm, d0[0], d0[1], d1[0] - d0[0], d1[1] - d0[1]); } } catch (e) { }
          break;
        }
        case 0x0000: off = dv.byteLength; break;
      }
      off += size * 2;
    }
    init(); if (S.clip) ctxO.c.restore();
    return ctxO.cv;
    function firstFree(a) { for (var i = 0; i < a.length; i++) if (!a[i]) return i; return a.length; }
  }

  // ---------- EMF ----------
  function renderEmf(buf) {
    var dv = new DataView(buf), bl = dv.getInt32(8, true), bt = dv.getInt32(12, true), br = dv.getInt32(16, true), bb = dv.getInt32(20, true);
    var fl = dv.getInt32(24, true), ft = dv.getInt32(28, true), fr = dv.getInt32(32, true), fb = dv.getInt32(36, true);
    var devW = dv.getInt32(72, true), devH = dv.getInt32(76, true), mmW = dv.getInt32(80, true), mmH = dv.getInt32(84, true);
    var w = br - bl, h = bb - bt;
    if (w <= 0 || h <= 0) { var rw = (fr - fl) / 100 * (devW / (mmW || 1)); var rh = (fb - ft) / 100 * (devH / (mmH || 1)); w = Math.round(rw) || 1; h = Math.round(rh) || 1; bl = 0; bt = 0; }
    var sc = 1024 / Math.max(w, h), outW = Math.max(1, Math.round(w * sc)), outH = Math.max(1, Math.round(h * sc));
    var O = Ctx(outW, outH), c = O.c;
    var S = newState(); S.wo = [0, 0]; S.we = [1, 1]; S.vo = [0, 0]; S.ve = [1, 1]; S.mapMode = 1;
    var objs = {}, stack = [], inPath = false, pathC = null, off = 0, clipSaved = 0;
    // perangkat -> kanvas
    function D(pt) { return [(pt[0] - bl) * sc, (pt[1] - bt) * sc]; }
    function P(x, y) {
      var m = S.m, X = x * m[0] + y * m[2] + m[4], Y = x * m[1] + y * m[3] + m[5];
      if (S.mapMode === 1) return D([X, Y]);
      var r = [(X - S.wo[0]) * S.ve[0] / (S.we[0] || 1) + S.vo[0], (Y - S.wo[1]) * S.ve[1] / (S.we[1] || 1) + S.vo[1]]; return D(r);
    }
    function scl() { var x = Math.abs(S.m[0]) || 1; if (S.mapMode !== 1) x *= Math.abs(S.ve[0] / (S.we[0] || 1)); return x * sc; }
    function stroke() { if (S.pen.none) return; c.lineWidth = Math.max(1, S.pen.w * scl()); c.strokeStyle = S.pen.c; c.lineCap = 'butt'; c.stroke(); }
    function fill() { if (S.brush) { c.fillStyle = S.brush; c.fill(S.fill === 2 ? 'nonzero' : 'evenodd'); } }
    function use(h) {
      if (h & 0x80000000) { var i = h & 0x7fffffff; if (i <= 5) S.brush = STOCK_BRUSH[i]; else if (i === 6) S.pen = { w: 1, c: '#fff' }; else if (i === 7) S.pen = { w: 1, c: '#000' }; else if (i === 8) S.pen = { w: 1, c: '#000', none: true }; return; }
      var o = objs[h]; if (!o) return; if (o.t === 'b') S.brush = o.c; else if (o.t === 'p') S.pen = o; else if (o.t === 'f') S.font = o;
    }
    function pts(p, n, is16, stride) { var a = []; for (var i = 0; i < n; i++) a.push(is16 ? [dv.getInt16(p + i * 4, true), dv.getInt16(p + i * 4 + 2, true)] : [dv.getInt32(p + i * 8, true), dv.getInt32(p + i * 8 + 4, true)]); return a; }
    function addPoly(a, close, move) { a.forEach(function (q, i) { var d = P(q[0], q[1]); if (i === 0 && move !== false) c.moveTo(d[0], d[1]); else c.lineTo(d[0], d[1]); }); if (close) c.closePath(); }
    function bez(a, start) { for (var i = 0; i + 2 < a.length; i += 3) { var q1 = P(a[i][0], a[i][1]), q2 = P(a[i + 1][0], a[i + 1][1]), q3 = P(a[i + 2][0], a[i + 2][1]); c.bezierCurveTo(q1[0], q1[1], q2[0], q2[1], q3[0], q3[1]); } }
    var curX = 0, curY = 0;
    while (off + 8 <= dv.byteLength) {
      var type = dv.getUint32(off, true), size = dv.getUint32(off + 4, true), p = off + 8;
      if (size < 8) break;
      var i32 = function (k) { return dv.getInt32(p + k * 4, true); };
      switch (type) {
        case 9: S.we = [i32(0), i32(1)]; break;
        case 10: S.wo = [i32(0), i32(1)]; break;
        case 11: S.ve = [i32(0), i32(1)]; break;
        case 12: S.vo = [i32(0), i32(1)]; break;
        case 17: S.mapMode = i32(0); break;
        case 19: S.fill = i32(0); break;
        case 22: S.align = i32(0); break;
        case 24: S.textColor = rgb(dv.getUint32(p, true)); break;
        case 25: S.bk = rgb(dv.getUint32(p, true)); break;
        case 33: stack.push(JSON.stringify({ m: S.m, wo: S.wo, we: S.we, vo: S.vo, ve: S.ve, mm: S.mapMode, pen: S.pen, brush: S.brush, font: S.font, tc: S.textColor, fill: S.fill })); c.save(); clipSaved++; break;
        case 34: { var n = i32(0), k = n < 0 ? stack.length + n : n - 1; if (k >= 0 && k < stack.length) { while (stack.length > k + 1) { stack.pop(); c.restore(); clipSaved--; } var a = JSON.parse(stack.pop()); c.restore(); clipSaved--; S.m = a.m; S.wo = a.wo; S.we = a.we; S.vo = a.vo; S.ve = a.ve; S.mapMode = a.mm; S.pen = a.pen; S.brush = a.brush; S.font = a.font; S.textColor = a.tc; S.fill = a.fill; } break; }
        case 35: S.m = [dv.getFloat32(p, true), dv.getFloat32(p + 4, true), dv.getFloat32(p + 8, true), dv.getFloat32(p + 12, true), dv.getFloat32(p + 16, true), dv.getFloat32(p + 20, true)]; break;
        case 36: {
          var xf = [dv.getFloat32(p, true), dv.getFloat32(p + 4, true), dv.getFloat32(p + 8, true), dv.getFloat32(p + 12, true), dv.getFloat32(p + 16, true), dv.getFloat32(p + 20, true)], md = dv.getUint32(p + 24, true), m = S.m;
          function mul(a, b) { return [a[0] * b[0] + a[1] * b[2], a[0] * b[1] + a[1] * b[3], a[2] * b[0] + a[3] * b[2], a[2] * b[1] + a[3] * b[3], a[4] * b[0] + a[5] * b[2] + b[4], a[4] * b[1] + a[5] * b[3] + b[5]]; }
          if (md === 1) S.m = [1, 0, 0, 1, 0, 0]; else if (md === 2) S.m = mul(xf, m); else if (md === 3) S.m = mul(m, xf); else if (md === 4) S.m = xf; break;
        }
        case 37: use(dv.getUint32(p, true)); break;
        case 38: { var ih = dv.getUint32(p, true), ps = dv.getUint32(p + 4, true); objs[ih] = { t: 'p', w: dv.getInt32(p + 8, true) || 1, c: rgb(dv.getUint32(p + 16, true)), none: ps === 5 }; break; }
        case 95: { var ih2 = dv.getUint32(p, true), ps2 = dv.getUint32(p + 20, true), pw2 = dv.getUint32(p + 24, true), bst = dv.getUint32(p + 28, true), pc2 = dv.getUint32(p + 32, true); objs[ih2] = { t: 'p', w: pw2 || 1, c: rgb(pc2), none: (ps2 & 15) === 5 || bst === 1 }; break; }
        case 39: { var ih3 = dv.getUint32(p, true), bs = dv.getUint32(p + 4, true), bc = dv.getUint32(p + 8, true); objs[ih3] = { t: 'b', c: bs === 1 ? null : rgb(bc) }; break; }
        case 82: { var ih4 = dv.getUint32(p, true), fh = dv.getInt32(p + 4, true), esc = dv.getInt32(p + 12, true), wt = dv.getInt32(p + 20, true), it = dv.getUint8(p + 24), face = ''; for (var q = p + 32; q < p + 96; q += 2) { var ch = dv.getUint16(q, true); if (!ch) break; face += String.fromCharCode(ch); } objs[ih4] = { t: 'f', h: Math.abs(fh), face: face || 'Arial', b: wt >= 600, i: !!it, ang: esc / 10 }; break; }
        case 40: delete objs[dv.getUint32(p, true)]; break;
        case 27: curX = i32(0); curY = i32(1); if (inPath) { var m0 = P(curX, curY); c.moveTo(m0[0], m0[1]); } break;
        case 54: { var a0 = P(curX, curY), a1 = P(i32(0), i32(1)); if (!inPath) c.beginPath(); c.moveTo(a0[0], a0[1]); c.lineTo(a1[0], a1[1]); if (!inPath) stroke(); curX = i32(0); curY = i32(1); break; }
        case 3: case 86: case 4: case 87: case 2: case 85: case 5: case 88: case 6: case 89: {
          var is16 = type >= 85, cnt = dv.getUint32(p + 16, true), a = pts(p + 20, cnt, is16);
          if (!inPath) c.beginPath();
          if (type === 3 || type === 86) { addPoly(a, true); if (!inPath) { fill(); stroke(); } }
          else if (type === 4 || type === 87) { addPoly(a, false); if (!inPath) stroke(); }
          else if (type === 2 || type === 85) { var s0 = P(a[0][0], a[0][1]); c.moveTo(s0[0], s0[1]); bez(a.slice(1)); if (!inPath) { stroke(); } }
          else if (type === 5 || type === 88) { var cs = P(curX, curY); c.moveTo(cs[0], cs[1]); bez(a); if (!inPath) stroke(); }
          else { var cs2 = P(curX, curY); c.moveTo(cs2[0], cs2[1]); addPoly(a, false, false); if (!inPath) stroke(); }
          if (a.length) { curX = a[a.length - 1][0]; curY = a[a.length - 1][1]; }
          break;
        }
        case 7: case 90: case 8: case 91: {
          var is16b = type >= 85, np = dv.getUint32(p + 16, true), tot = dv.getUint32(p + 20, true), cn = [], pp = p + 24 + np * 4;
          for (var k3 = 0; k3 < np; k3++) cn.push(dv.getUint32(p + 24 + k3 * 4, true));
          if (!inPath) c.beginPath(); var pos = pp;
          cn.forEach(function (ct) { var a2 = pts(pos, ct, is16b); pos += ct * (is16b ? 4 : 8); addPoly(a2, type === 8 || type === 91); });
          if (!inPath) { if (type === 8 || type === 91) fill(); stroke(); }
          break;
        }
        case 43: case 42: case 44: {
          var ra = P(i32(0), i32(1)), rb = P(i32(2), i32(3)); c.beginPath();
          if (type === 43) c.rect(ra[0], ra[1], rb[0] - ra[0], rb[1] - ra[1]);
          else if (type === 42) c.ellipse((ra[0] + rb[0]) / 2, (ra[1] + rb[1]) / 2, Math.abs(rb[0] - ra[0]) / 2, Math.abs(rb[1] - ra[1]) / 2, 0, 0, Math.PI * 2);
          else { var rr = Math.abs(i32(4)) * sc / 2; if (c.roundRect) c.roundRect(ra[0], ra[1], rb[0] - ra[0], rb[1] - ra[1], rr); else c.rect(ra[0], ra[1], rb[0] - ra[0], rb[1] - ra[1]); }
          if (!inPath) { fill(); stroke(); } break;
        }
        case 59: c.beginPath(); inPath = true; break;
        case 60: inPath = false; break;
        case 61: c.closePath(); break;
        case 62: fill(); break;
        case 63: fill(); stroke(); break;
        case 64: stroke(); break;
        case 67: { c.save(); clipSaved++; c.clip(S.fill === 2 ? 'nonzero' : 'evenodd'); c.beginPath(); break; }
        case 30: { var ca = P(i32(0), i32(1)), cb = P(i32(2), i32(3)); c.save(); clipSaved++; c.beginPath(); c.rect(ca[0], ca[1], cb[0] - ca[0], cb[1] - ca[1]); c.clip(); c.beginPath(); break; }
        case 84: {
          var rx = i32(7), ry = i32(8), cc = dv.getUint32(p + 36, true), oo = dv.getUint32(p + 40, true), txt = '';
          for (var t0 = 0; t0 < cc; t0++) txt += String.fromCharCode(dv.getUint16(off + oo + t0 * 2, true));
          var dp = P(rx, ry), fsz = S.font.h * scl() / (S.mapMode === 1 ? 1 : 1);
          c.save(); c.fillStyle = S.textColor; c.font = (S.font.i ? 'italic ' : '') + (S.font.b ? 'bold ' : '') + Math.max(4, fsz) + 'px ' + (S.font.face || 'Arial') + ',sans-serif';
          c.textBaseline = (S.align & 24) === 24 ? 'alphabetic' : 'top'; c.textAlign = (S.align & 6) === 6 ? 'center' : (S.align & 2) ? 'right' : 'left';
          c.translate(dp[0], dp[1]); if (S.font.ang) c.rotate(-S.font.ang * Math.PI / 180); c.fillText(txt, 0, 0); c.restore(); break;
        }
        case 81: {
          var bmi = dv.getUint32(p + 40, true), bits = dv.getUint32(p + 48, true);
          var dxd = i32(4), dyd = i32(5), wd = i32(16), hd = i32(17);
          try { var bm = dibToCanvas(dv, off + bmi, 0, off + bits); if (bm) { var d0 = P(dxd, dyd), d1 = P(dxd + wd, dyd + hd); c.drawImage(bm, d0[0], d0[1], d1[0] - d0[0], d1[1] - d0[1]); } } catch (e) { }
          break;
        }
        case 76: case 77: {
          var bo = dv.getUint32(p + 76, true), bs = dv.getUint32(p + 80, true), bo2 = dv.getUint32(p + 84, true);
          if (bo && bs) { try { var bm2 = dibToCanvas(dv, off + bo, 0, off + bo2); if (bm2) { var xx = i32(4), yy = i32(5), ww = i32(6), hh = i32(7), q0 = P(xx, yy), q1 = P(xx + ww, yy + hh); c.drawImage(bm2, q0[0], q0[1], q1[0] - q0[0], q1[1] - q0[1]); } } catch (e) { } }
          break;
        }
        case 14: off = dv.byteLength; break;
      }
      off += size;
    }
    while (clipSaved-- > 0) c.restore();
    return O.cv;
  }

  // Titik masuk: ubah byte menjadi data URL PNG, atau null bila gagal.
  function toDataUrl(bytes, ext) {
    try {
      var buf = bytes.buffer ? bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) : bytes;
      var cv = /wmf/i.test(ext) ? renderWmf(buf) : renderEmf(buf);
      return cv.toDataURL('image/png');
    } catch (e) { return null; }
  }
  g.OXMF = { toDataUrl: toDataUrl, renderWmf: renderWmf, renderEmf: renderEmf };
})(window);
