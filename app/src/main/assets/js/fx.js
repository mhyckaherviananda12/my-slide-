// Slide show runtime: transitions between slides and object animations.
(function (g) {
  'use strict';
  var E = g.OXE, X = g.OX, C = g.OXC, kid = C.kid;
  var DV = { l: [-1, 0], r: [1, 0], u: [0, -1], d: [0, 1], lu: [-1, -1], ld: [-1, 1], ru: [1, -1], rd: [1, 1] };
  function clamp(v, a, b) { return Math.max(a === undefined ? 0 : a, Math.min(b === undefined ? 1 : b, v)); }
  function ease(p) { return p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2; }
  function rnd(seed) { var s = seed || 7; return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
  function rectsPath(list) { var s = ''; for (var i = 0; i < list.length; i++) { var r = list[i]; if (r[2] > 0.3 && r[3] > 0.3) s += 'M' + r[0].toFixed(1) + ' ' + r[1].toFixed(1) + 'h' + r[2].toFixed(1) + 'v' + r[3].toFixed(1) + 'h' + (-r[2]).toFixed(1) + 'z'; } return s ? 'path("' + s + '")' : 'path("M0 0")'; }
  function polyPath(polys) { var s = ''; polys.forEach(function (pl) { if (pl.length < 3) return; s += 'M' + pl.map(function (q) { return q[0].toFixed(1) + ' ' + q[1].toFixed(1); }).join('L') + 'z'; }); return s ? 'path("' + s + '")' : 'path("M0 0")'; }
  function drive(dur, fn, done) {
    var t0 = performance.now(), raf = 0, dead = false;
    function step(t) { if (dead) return; var p = clamp((t - t0) / (dur * 1000)); fn(p); if (p >= 1) { dead = true; done && done(); } else raf = requestAnimationFrame(step); }
    fn(0); raf = requestAnimationFrame(step);
    return { cancel: function () { if (!dead) { dead = true; cancelAnimationFrame(raf); fn(1); done && done(); } } };
  }

  // ---------- transitions ----------
  var EXCITING = ['dissolve', 'checker', 'blinds', 'wheel', 'ripple', 'honeycomb', 'glitter', 'vortex', 'shred', 'switch', 'flip', 'gallery', 'cube', 'doors', 'box', 'zoom', 'wipe', 'push', 'split', 'fallOver', 'origami'];
  function run(oldW, newW, t, done) {
    var spec = E.transSpec(t), id = spec.id, a = spec.a, dur = Math.max(0.1, t.dur || 0.7), stage = document.getElementById('showStage');
    var W = parseFloat(newW.style.width), H = parseFloat(newW.style.height), cleanup = [];
    function fin() { cleanup.forEach(function (f) { try { f(); } catch (e) { } }); if (oldW && oldW.parentNode) oldW.remove(); newW.style.cssText = newW.style.cssText.replace(/(clip-path|transform|opacity|filter)[^;]*;?/g, ''); stage.style.perspective = ''; done && done(); }
    if (!oldW || id === 'none') { fin(); return { cancel: function () { } }; }
    if (id === 'random') id = EXCITING[Math.floor(Math.random() * EXCITING.length)];
    var dv = DV[a.dir] || [0, -1], dx = dv[0], dy = dv[1], rg = rnd(11), cx = W / 2, cy = H / 2, R = Math.sqrt(cx * cx + cy * cy);
    function clip(p) { newW.style.clipPath = p; }
    function tf(el, s) { el.style.transform = s; }
    function persp() { stage.style.perspective = Math.round(W * 1.6) + 'px'; }
    var fn = null, over = false; // over: new above old (default); !over: old above new
    function cells(cols, rows, mode) {
      var cw = W / cols, ch = H / rows, th = [], i, j; for (j = 0; j < rows; j++) for (i = 0; i < cols; i++) th.push(rg());
      return function (p) { var out = [], k = 0, q; for (j = 0; j < rows; j++) for (i = 0; i < cols; i++, k++) { q = mode === 'diag' ? clamp((p * 1.5 - (i / cols + j / rows) * 0.5 - th[k] * 0.2) * 3) : clamp((p - th[k] * 0.6) / 0.4); if (q > 0) out.push([i * cw + cw * (1 - q) / 2, j * ch + ch * (1 - q) / 2, cw * q + 0.6, ch * q + 0.6]); } clip(rectsPath(out)); };
    }
    function hexes(size, mode) {
      var w = size * Math.sqrt(3), h = size * 1.5, cols = Math.ceil(W / w) + 2, rows = Math.ceil(H / h) + 2, th = [], i, j;
      for (j = 0; j < rows; j++) for (i = 0; i < cols; i++) th.push(mode === 'glitter' ? clamp(((dx >= 0 ? (i * w) / W : 1 - (i * w) / W) * 0.6) + rg() * 0.4) : rg());
      return function (p) { var polys = [], k = 0; for (j = 0; j < rows; j++) for (i = 0; i < cols; i++, k++) { var q = clamp((p - th[k] * 0.55) / 0.45); if (q <= 0) continue; var x = i * w + (j % 2 ? w / 2 : 0) - w, y = j * h - h, pl = []; for (var m = 0; m < 6; m++) { var an = Math.PI / 180 * (60 * m - 30), r = size * q * (mode === 'glitter' ? 1.05 : 1.02); pl.push([x + w / 2 + r * Math.cos(an), y + size + r * Math.sin(an)]); } polys.push(pl); } clip(polyPath(polys)); };
    }
    function strips(n, vertical, stag, from) {
      var th = []; for (var i = 0; i < n; i++) th.push(stag === 'rand' ? rg() * 0.5 : stag === 'seq' ? i / n * 0.6 : (i % 2) * 0.3);
      return function (p) { var out = [], s = (vertical ? W : H) / n; for (var i = 0; i < n; i++) { var q = clamp((p - th[i]) / (1 - Math.max.apply(null, th))); if (vertical) out.push([i * s, from === 'b' ? H * (1 - q) : 0, s + 0.6, H * q]); else out.push([from === 'r' ? W * (1 - q) : 0, i * s, W * q, s + 0.6]); } clip(rectsPath(out)); };
    }
    switch (id) {
      case 'push': fn = function (p) { tf(newW, 'translate(' + (-dx * W * (1 - p)) + 'px,' + (-dy * H * (1 - p)) + 'px)'); tf(oldW, 'translate(' + (dx * W * p) + 'px,' + (dy * H * p) + 'px)'); }; break;
      case 'cover': fn = function (p) { tf(newW, 'translate(' + (-dx * W * (1 - p)) + 'px,' + (-dy * H * (1 - p)) + 'px)'); }; break;
      case 'uncover': stage.insertBefore(newW, oldW); fn = function (p) { tf(oldW, 'translate(' + (dx * W * p) + 'px,' + (dy * H * p) + 'px)'); }; break;
      case 'reveal': stage.insertBefore(newW, oldW); fn = function (p) { tf(oldW, 'translate(' + (dx * W * p) + 'px,' + (dy * H * p) + 'px)'); if (a.thruBlk) oldW.style.opacity = 1 - clamp(p * 1.4 - 0.1); }; break;
      case 'wipe': fn = function (p) { var q = (1 - p) * 100; clip(dx > 0 ? 'inset(0 ' + q + '% 0 0)' : dx < 0 ? 'inset(0 0 0 ' + q + '%)' : dy < 0 ? 'inset(' + q + '% 0 0 0)' : 'inset(0 0 ' + q + '% 0)'); }; break;
      case 'split': fn = function (p) { var q = (1 - p) * 50, v = a.orient === 'vert'; if (a.dir === 'in') { var r = []; if (v) { r = [[0, 0, W * p / 2, H], [W - W * p / 2, 0, W * p / 2, H]]; } else r = [[0, 0, W, H * p / 2], [0, H - H * p / 2, W, H * p / 2]]; clip(rectsPath(r)); } else clip(v ? 'inset(0 ' + q + '% 0 ' + q + '%)' : 'inset(' + q + '% 0 ' + q + '% 0)'); }; break;
      case 'randomBar': fn = strips(30, a.dir !== 'vert' ? false : true, 'rand', 'r'); break;
      case 'shape': fn = function (p) { var r = p * R * 1.05, e = a.tag === 'plus' ? p : 0; if (a.tag === 'diamond') clip(polyPath([[cx, cy - r], [cx + r * W / H > W ? cx + r : cx + r * 1, cy], [cx, cy + r], [cx - r, cy]])); else if (a.tag === 'plus') clip(rectsPath([[cx - W * p / 2 * 1.1, cy - H * p * 0.18, W * p * 1.1, H * p * 0.36], [cx - W * p * 0.18, cy - H * p / 2 * 1.1, W * p * 0.36, H * p * 1.1]])); else clip('circle(' + r + 'px at 50% 50%)'); }; break;
      case 'flash': { var fl = document.createElement('div'); fl.style.cssText = 'position:absolute;inset:0;background:#fff;pointer-events:none;z-index:9;opacity:0'; stage.appendChild(fl); cleanup.push(function () { fl.remove(); }); newW.style.opacity = 0; fn = function (p) { fl.style.opacity = p < .5 ? p * 2 : (1 - p) * 2; newW.style.opacity = p < .5 ? 0 : 1; oldW.style.opacity = p < .5 ? 1 : 0; }; break; }
      case 'fade': if (a.thruBlk) { stage.style.background = '#000'; cleanup.push(function () { stage.style.background = ''; }); newW.style.opacity = 0; fn = function (p) { oldW.style.opacity = clamp(1 - p * 2); newW.style.opacity = clamp(p * 2 - 1); }; } else fn = function (p) { newW.style.opacity = p; }; break;
      case 'dissolve': fn = cells(48, 27, 'rand'); break;
      case 'checker': { var ch2 = 12, rw2 = 8, cw2 = W / ch2, rh2 = H / rw2; fn = function (p) { var out = []; for (var j = 0; j < rw2; j++) for (var i = 0; i < ch2; i++) { var par = (i + j) % 2, q = clamp(par ? p * 2 : p * 2 - 1); if (a.dir === 'vert') out.push([i * cw2, j * rh2, cw2 + 0.5, rh2 * q + 0.5]); else out.push([i * cw2, j * rh2, cw2 * q + 0.5, rh2 + 0.5]); } clip(rectsPath(out)); }; break; }
      case 'blinds': if (a.dir === 'horz') fn = function (p) { var out = []; for (var i = 0; i < 8; i++) out.push([0, i * H / 8, W, H / 8 * p + 0.5]); clip(rectsPath(out)); }; else fn = function (p) { var out = []; for (var i = 0; i < 8; i++) out.push([i * W / 8, 0, W / 8 * p + 0.5, H]); clip(rectsPath(out)); }; break;
      case 'wheel': fn = function (p) { var k = +a.spokes || 1, polys = [], span = 2 * Math.PI / k, R2 = R * 1.1; for (var s = 0; s < k; s++) { var a0 = -Math.PI / 2 + s * span, pts = [[cx, cy]], n = Math.max(2, Math.ceil(span * p * 24)); for (var i = 0; i <= n; i++) { var an = a0 + span * p * i / n; pts.push([cx + R2 * Math.cos(an), cy + R2 * Math.sin(an)]); } polys.push(pts); } clip(polyPath(polys)); }; break;
      case 'ripple': { var ox = /l/.test(a.dir || '') ? 0 : /r/.test(a.dir || '') ? W : cx, oy = /u/.test(a.dir || '') ? 0 : /d/.test(a.dir || '') ? H : cy; fn = function (p) { clip('circle(' + (p * Math.hypot(Math.max(ox, W - ox), Math.max(oy, H - oy)) * 1.02) + 'px at ' + ox + 'px ' + oy + 'px)'); }; break; }
      case 'honeycomb': fn = hexes(Math.max(34, W / 22), 'honey'); break;
      case 'glitter': fn = hexes(Math.max(26, W / 30), 'glitter'); break;
      case 'shred': fn = a.pattern === 'particle' ? cells(24, 14, 'rand') : strips(14, true, 'alt', a.dir === 'in' ? 'b' : 't'); break;
      case 'vortex': fn = function (p) { var e = ease(p); tf(newW, 'rotate(' + ((1 - e) * -360) + 'deg) scale(' + (0.2 + 0.8 * e) + ')'); newW.style.opacity = clamp(p * 2); oldW.style.opacity = clamp(1 - p * 1.5); tf(oldW, 'rotate(' + (e * 180) + 'deg) scale(' + (1 - 0.7 * e) + ')'); }; break;
      case 'switch': persp(); fn = function (p) { var s = dx || 1, e = ease(p); tf(oldW, 'translateX(' + (-s * W * 0.5 * e) + 'px) rotateY(' + (s * 55 * e) + 'deg) scale(' + (1 - 0.3 * e) + ')'); oldW.style.opacity = clamp(1 - e * 1.1); tf(newW, 'translateX(' + (s * W * 0.5 * (1 - e)) + 'px) rotateY(' + (-s * 55 * (1 - e)) + 'deg) scale(' + (0.7 + 0.3 * e) + ')'); newW.style.opacity = clamp(e * 1.4); }; break;
      case 'flip': persp(); fn = function (p) { var s = dx || 1; if (p < .5) { tf(oldW, 'rotateY(' + (-s * 180 * p) + 'deg)'); newW.style.opacity = 0; } else { oldW.style.opacity = 0; newW.style.opacity = 1; tf(newW, 'rotateY(' + (s * 180 * (1 - p)) + 'deg)'); } }; break;
      case 'gallery': case 'conveyor': case 'pan': case 'ferris': persp(); fn = function (p) { var e = ease(p), k = Math.sin(Math.PI * e), s = dx || (dy ? 0 : 1), rz = id === 'ferris' ? 18 : 0, ry = id === 'gallery' ? 25 : id === 'conveyor' ? 12 : 0; tf(oldW, 'translate(' + (s * W * e) + 'px,' + (dy * H * e + (id === 'ferris' ? -H * 0.15 * k : 0)) + 'px) scale(' + (1 - (id === 'pan' ? 0.15 : 0.25) * k) + ') rotateY(' + (-s * ry * k) + 'deg) rotate(' + (s * rz * k) + 'deg)'); tf(newW, 'translate(' + (-s * W * (1 - e)) + 'px,' + (-dy * H * (1 - e) + (id === 'ferris' ? H * 0.15 * k : 0)) + 'px) scale(' + (1 - (id === 'pan' ? 0.15 : 0.25) * k) + ') rotateY(' + (s * ry * k) + 'deg) rotate(' + (-s * rz * k) + 'deg)'); }; break;
      case 'cube': case 'box': case 'rotate': case 'orbit': persp(); fn = function (p) { var e = ease(p), v = !!dy && !dx, sgn = v ? dy : (dx || 1), ax = v ? 'rotateX' : 'rotateY', z = (v ? H : W) / 2, sc = (id === 'box' ? 0.8 : id === 'orbit' ? 0.7 : 1) - 0, k = Math.sin(Math.PI * e), s2 = 1 - (1 - sc) * k; if (id === 'rotate') { tf(oldW, 'translateZ(' + (-z) + 'px) ' + ax + '(' + (-sgn * 90 * e) + 'deg) translateZ(' + z + 'px)'); tf(newW, 'translateZ(' + (-z) + 'px) ' + ax + '(' + (sgn * 90 * (1 - e)) + 'deg) translateZ(' + z + 'px)'); } else { tf(oldW, 'scale(' + s2 + ') translateZ(' + (-z) + 'px) ' + ax + '(' + (sgn * -90 * e) + 'deg) translateZ(' + z + 'px)'); tf(newW, 'scale(' + s2 + ') translateZ(' + (-z) + 'px) ' + ax + '(' + (sgn * 90 * (1 - e)) + 'deg) translateZ(' + z + 'px)'); } }; break;
      case 'doors': case 'window': case 'curtains': { var oc = oldW.cloneNode(true), hv = a.dir === 'horz'; stage.insertBefore(newW, oldW); oldW.style.visibility = 'hidden'; stage.appendChild(oc); var oc2 = oldW.cloneNode(true); oc2.style.visibility = ''; oc.style.visibility = ''; stage.appendChild(oc2); cleanup.push(function () { oc.remove(); oc2.remove(); }); if (id === 'window') persp(); oc.style.clipPath = hv ? 'inset(0 0 50% 0)' : 'inset(0 50% 0 0)'; oc2.style.clipPath = hv ? 'inset(50% 0 0 0)' : 'inset(0 0 0 50%)'; oc.style.transformOrigin = hv ? 'center top' : 'left center'; oc2.style.transformOrigin = hv ? 'center bottom' : 'right center'; fn = function (p) { var e = ease(p); if (id === 'window') { oc.style.transform = hv ? 'rotateX(' + (90 * e) + 'deg)' : 'rotateY(' + (-90 * e) + 'deg)'; oc2.style.transform = hv ? 'rotateX(' + (-90 * e) + 'deg)' : 'rotateY(' + (90 * e) + 'deg)'; } else { oc.style.transform = hv ? 'translateY(' + (-H / 2 * e) + 'px)' : 'translateX(' + (-W / 2 * e) + 'px)'; oc2.style.transform = hv ? 'translateY(' + (H / 2 * e) + 'px)' : 'translateX(' + (W / 2 * e) + 'px)'; } }; break; }
      case 'zoom': if (a.dir === 'out') { stage.insertBefore(newW, oldW); fn = function (p) { var e = ease(p); tf(oldW, 'scale(' + (1 - 0.85 * e) + ')'); oldW.style.opacity = 1 - e; }; } else fn = function (p) { var e = ease(p); tf(newW, 'scale(' + (0.15 + 0.85 * e) + ')'); newW.style.opacity = e; }; break;
      case 'flythrough': fn = function (p) { var e = ease(p), o = a.dir === 'out'; tf(oldW, 'scale(' + (o ? 1 - 0.6 * e : 1 + 1.2 * e) + ')'); oldW.style.opacity = clamp(1 - e * 1.3); tf(newW, 'scale(' + (o ? 2 - e : 0.4 + 0.6 * e + (a.hasBounce ? 0.08 * Math.sin(Math.PI * e) : 0)) + ')'); newW.style.opacity = clamp(e * 1.3); }; break;
      case 'prestige': fn = function (p) { var e = ease(p); tf(newW, 'scale(' + (1.12 - 0.12 * e) + ')'); newW.style.opacity = e; tf(oldW, 'scale(' + (1 - 0.1 * e) + ')'); oldW.style.opacity = 1 - e * 0.5; }; break;
      case 'fallOver': stage.insertBefore(newW, oldW); fn = function (p) { var e = p * p, s = a.invX === '1' ? -1 : 1; oldW.style.transformOrigin = s > 0 ? '0 100%' : '100% 100%'; tf(oldW, 'rotate(' + (s * 95 * e) + 'deg)'); oldW.style.opacity = 1 - e * 0.6; }; break;
      case 'drape': stage.insertBefore(newW, oldW); fn = function (p) { var e = p * p; oldW.style.clipPath = ''; var out = [], n = 14, s = W / n; for (var i = 0; i < n; i++) { var q = clamp((p - (i % 3) * 0.07) / 0.8); out.push([i * s, H * q * q, s + 0.5, H]); } oldW.style.clipPath = rectsPath(out); }; break;
      case 'wind': fn = strips(12, false, 'rand', a.invX === '1' ? 'l' : 'r'); break;
      case 'fracture': case 'crush': fn = id === 'crush' ? cells(18, 10, 'rand') : cells(26, 15, 'diag'); break;
      case 'peelOff': case 'pageCurl': stage.insertBefore(newW, oldW); fn = function (p) { var s = a.invX === '1' ? -1 : 1, d = p * (W + H); oldW.style.clipPath = polyPath([s > 0 ? [[0, 0], [W, 0], [W, Math.max(0, H - d)], [Math.max(0, W - d), H], [0, H]] : [[W, 0], [0, 0], [0, Math.max(0, H - d)], [Math.min(W, d), H], [W, H]]]); }; break;
      case 'airplane': stage.insertBefore(newW, oldW); fn = function (p) { var e = p * p, s = a.invX === '1' ? -1 : 1; tf(oldW, 'translate(' + (s * W * 1.1 * e) + 'px,' + (-H * 0.8 * e) + 'px) rotate(' + (-s * 25 * e) + 'deg) scale(' + (1 - 0.5 * e) + ')'); oldW.style.opacity = 1 - e * 0.5; }; break;
      case 'origami': persp(); stage.insertBefore(newW, oldW); fn = function (p) { var e = ease(p), s = a.invX === '1' ? -1 : 1; oldW.style.transformOrigin = s > 0 ? 'left center' : 'right center'; tf(oldW, 'rotateY(' + (s * -95 * e) + 'deg)'); oldW.style.opacity = 1 - e * 0.7; }; break;
      case 'morph': return morph(oldW, newW, dur, a, fin);
      default: fn = function (p) { newW.style.opacity = p; };
    }
    var linear = /^(wipe|split|dissolve|checker|blinds|wheel|ripple|honeycomb|glitter|shred|randomBar|shape|fracture|crush|wind|peelOff|pageCurl|drape|fade|flash)$/.test(id);
    return drive(dur, function (p) { fn(linear ? p : ease(p)); }, fin);
  }

  // Morph: matching objects (by name) glide from the old position and size to the new one.
  function nameOf(el) { var n = el.__node, nv = n && X.nvOf(n), pr = nv && kid(nv, 'cNvPr'); return pr ? pr.getAttribute('name') : null; }
  function morph(oldW, newW, dur, a, fin) {
    var anims = [], om = {}, nr = newW.getBoundingClientRect(), orr = oldW.getBoundingClientRect(), ms = { duration: dur * 1000, easing: 'ease-in-out', fill: 'both' };
    oldW.querySelectorAll('.shp').forEach(function (e) { var k = nameOf(e); if (k && !e.parentNode.closest('.shp')) om[k] = e; });
    var bg = newW.querySelector('.bg'); if (bg) anims.push(bg.animate([{ opacity: 0 }, { opacity: 1 }], ms));
    newW.querySelectorAll('.shp').forEach(function (e) {
      if (e.parentNode.closest('.shp')) return; var k = nameOf(e), o = k && om[k];
      if (o) { var a1 = o.getBoundingClientRect(), a2 = e.getBoundingClientRect(), sx = a2.width ? a1.width / a2.width : 1, sy = a2.height ? a1.height / a2.height : 1; e.style.transformOrigin = '0 0'; anims.push(e.animate([{ transform: 'translate(' + (a1.left - a2.left) + 'px,' + (a1.top - a2.top) + 'px) scale(' + sx + ',' + sy + ')' }, { transform: 'none' }], ms)); o.style.visibility = 'hidden'; delete om[k]; }
      else anims.push(e.animate([{ opacity: 0 }, { opacity: 1 }], ms));
    });
    Object.keys(om).forEach(function (k) { anims.push(om[k].animate([{ opacity: 1 }, { opacity: 0 }], ms)); });
    oldW.querySelectorAll('.bg').forEach(function (b) { b.style.opacity = 1; });
    newW.style.opacity = 1; var h = null, done = false;
    function once() { if (done) return; done = true; fin(); }
    var tm = setTimeout(once, dur * 1000 + 60); return { cancel: function () { clearTimeout(tm); anims.forEach(function (x) { try { x.cancel(); } catch (e) { } }); once(); } };
  }

  // ---------- object animations ----------
  function shapeMap(wrap) { var m = {}; wrap.querySelectorAll('.shp').forEach(function (e) { var n = e.__node, nv = n && X.nvOf(n), pr = nv && kid(nv, 'cNvPr'); if (pr) m[pr.getAttribute('id')] = e; }); return m; }
  function steps(list) {
    var out = [], step = null, inner = null;
    list.forEach(function (e) {
      if (e.node === 'click' || !step) { step = { effs: [], click: e.node === 'click' }; out.push(step); inner = { start: 0, end: 0 }; }
      else if (e.node === 'after') { inner = { start: inner.end, end: inner.end }; }
      var st = inner.start + (e.delay || 0); step.effs.push({ e: e, at: st }); inner.end = Math.max(inner.end, st + e.dur);
    });
    return out;
  }
  function playMedia(el, e) {
    var m = el.querySelector('video,audio'); if (!m) return; var mo = e.mo || {};
    el.style.visibility = 'visible'; m.loop = !!mo.loop; m.volume = Math.max(0, Math.min(1, (mo.vol == null ? 80 : mo.vol) / 100));
    var go = function () { try { m.currentTime = +(m.dataset.trimSt || 0); } catch (x) { } var pr = m.play(); if (pr && pr.catch) pr.catch(function () { }); };
    if (m.readyState < 1) m.addEventListener('loadedmetadata', go, { once: true }); else go();
  }
  function prepare(wrap, list) {
    var map = shapeMap(wrap), st = steps(list);
    list.forEach(function (e) { if (e.k !== 'media') return; var el = map[e.spid]; if (!el) return; var m = el.querySelector('video,audio'); if (m) { m.controls = false; el.__timed = true; } if (e.mo && e.mo.hide) el.style.visibility = 'hidden'; });
    list.forEach(function (e) { var el = map[e.spid]; if (el && ((E.ABY && E.ABY[e.k] && E.ABY[e.k].cls === 'entr') || (g.OXFX.ABY[e.k] && g.OXFX.ABY[e.k].cls === 'entr'))) el.style.visibility = 'hidden'; });
    return { map: map, steps: st, i: 0, timers: [], anims: [] };
  }
  function applyState(s, upTo) {
    for (var k = 0; k < upTo && k < s.steps.length; k++) s.steps[k].effs.forEach(function (x) { var el = s.map[x.e.spid], a = g.OXFX.ABY[x.e.k]; if (!el || !a) return; if (a.cls === 'entr') el.style.visibility = 'visible'; if (a.cls === 'exit') el.style.visibility = 'hidden'; });
    s.i = upTo;
  }
  function playStep(s, wrap) {
    var step = s.steps[s.i++]; if (!step) return 0; var total = 0;
    var wr = wrap.getBoundingClientRect();
    step.effs.forEach(function (x) {
      var e = x.e, a = g.OXFX.ABY[e.k], el = s.map[e.spid]; if (!a || !el) return;
      if (e.k === 'media') { s.timers.push(setTimeout(function () { playMedia(el, e); }, x.at)); return; }
      total = Math.max(total, x.at + e.dur);
      s.timers.push(setTimeout(function () { effect(el, a, e, wr, s); }, x.at));
    });
    return total;
  }
  function effect(el, a, e, wr, s) {
    var r = el.getBoundingClientRect(), d = e.dur, opt = { duration: d, easing: 'ease-out', fill: 'both' }, ex = a.cls === 'exit', k = a.k.replace(/(In|Out)$/, ''), sub = e.sub, kf = null;
    function A(frames, o) { try { var an = el.animate(frames, Object.assign({}, opt, o || {})); s.anims.push(an); return an; } catch (x) { return null; } }
    function end() { if (ex) el.style.visibility = 'hidden'; }
    if (!ex && a.cls === 'entr') el.style.visibility = 'visible';
    var from = { 8: [-(r.right - wr.left), 0], 2: [wr.right - r.left, 0], 1: [0, -(r.bottom - wr.top)], 4: [0, wr.bottom - r.top] }[sub] || [0, 0];
    var fr = null, wipe = { 8: ['inset(0 100% 0 0)', 'inset(0)'], 2: ['inset(0 0 0 100%)', 'inset(0)'], 1: ['inset(0 0 100% 0)', 'inset(0)'], 4: ['inset(100% 0 0 0)', 'inset(0)'] }[sub] || ['inset(0 100% 0 0)', 'inset(0)'];
    if (a.cls === 'emph') {
      if (a.k === 'spin') fr = [{ transform: 'rotate(0)' }, { transform: 'rotate(' + (sub ? -360 : 360) + 'deg)' }]; else if (a.k === 'grow') fr = [{ transform: 'scale(1)' }, { transform: 'scale(' + (sub ? 0.5 : 1.5) + ')' }]; else if (a.k === 'teeter') fr = [{ transform: 'rotate(0)' }, { transform: 'rotate(-6deg)' }, { transform: 'rotate(6deg)' }, { transform: 'rotate(-6deg)' }, { transform: 'rotate(0)' }]; else fr = [{ transform: 'scale(1)' }, { transform: 'scale(1.05)' }, { transform: 'scale(1)' }];
      A(fr, { easing: 'ease-in-out', fill: 'none' }); return;
    }
    var o2 = ex ? function (f) { return f.slice().reverse(); } : function (f) { return f; };
    switch (k) {
      case 'appear': case 'disappear': end(); return;
      case 'fade': fr = [{ opacity: 0 }, { opacity: 1 }]; break;
      case 'flyIn': case 'flyOut': fr = [{ transform: 'translate(' + from[0] + 'px,' + from[1] + 'px)' }, { transform: 'none' }]; break;
      case 'floatIn': case 'floatOut': fr = [{ transform: 'translateY(' + (sub ? 40 : -40) + 'px)', opacity: 0 }, { transform: 'none', opacity: 1 }]; break;
      case 'wipe': fr = [{ clipPath: wipe[0] }, { clipPath: wipe[1] }]; break;
      case 'split': fr = [{ clipPath: 'inset(0 50% 0 50%)' }, { clipPath: 'inset(0)' }]; break;
      case 'wheel': fr = [{ clipPath: 'circle(0% at 50% 50%)' }, { clipPath: 'circle(75% at 50% 50%)' }]; break;
      case 'bars': fr = [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0)' }]; break;
      case 'zoom': fr = [{ transform: 'scale(0)', opacity: 0 }, { transform: 'none', opacity: 1 }]; break;
      default: fr = [{ opacity: 0 }, { opacity: 1 }];
    }
    var an = A(o2(fr)); if (ex) { if (an) an.onfinish = end; else end(); }
  }
  function cancel(s) { if (!s) return; s.timers.forEach(clearTimeout); s.anims.forEach(function (a) { try { a.cancel(); } catch (e) { } }); s.timers = []; s.anims = []; }
  g.FX = { playMedia: playMedia, run: run, prepare: prepare, applyState: applyState, playStep: playStep, cancel: cancel, steps: steps };
})(window);
