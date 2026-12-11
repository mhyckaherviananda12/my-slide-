// Slide Show dengan transisi, Presenter View, tinta (pena, stabilo, laser, penghapus), navigator slide,
// layar hitam atau putih, Set Up Slide Show (loop, rentang, pakai waktu), Rehearse Timings, cetak PDF.
(function (g) {
  'use strict';
  var U = g.UI, $ = U.$, App = g.App, S = App.S, E = g.OXE, X = g.OX, C = g.OXC, kid = C.kid, at = C.at, atn = C.atn;
  var sh = null;
  function pref(k, v) { try { if (v === undefined) return localStorage.getItem('myslide.' + k); localStorage.setItem('myslide.' + k, v); } catch (e) { return null; } }

  // ---------- pengaturan pertunjukan (presProps.xml) ----------
  function presPropsPath() { var r = S.pkg.relOfType('ppt/presentation.xml', 'presProps')[0]; return r ? r.target : null; }
  function showSetup() {
    var o = { loop: false, useTimings: true, from: 0, to: 0, kiosk: false }, p = presPropsPath(), d = p && S.pkg.xml(p), sp = d && kid(d.documentElement, 'showPr');
    if (sp) { o.loop = at(sp, 'loop') === '1' || at(sp, 'loop') === 'true'; o.useTimings = !(at(sp, 'useTimings') === '0' || at(sp, 'useTimings') === 'false'); var rg = kid(sp, 'sldRg'); if (rg) { o.from = atn(rg, 'st', 0); o.to = atn(rg, 'end', 0); } o.kiosk = !!kid(sp, 'kiosk'); }
    return o;
  }
  function writeSetup(o) {
    var p = presPropsPath(), d;
    if (!p) { p = 'ppt/presProps.xml'; S.pkg.addPart(p, '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<p:presentationPr xmlns:a="' + C.NSMAP.a + '" xmlns:r="' + C.NSMAP.r + '" xmlns:p="' + C.NSMAP.p + '"/>', 'application/vnd.openxmlformats-officedocument.presentationml.presProps+xml'); S.pkg.addRel('ppt/presentation.xml', 'presProps', p); }
    d = S.pkg.xml(p); var root = d.documentElement, sp = kid(root, 'showPr');
    if (sp) root.removeChild(sp);
    var xml = '<p:showPr' + (o.loop ? ' loop="1"' : '') + ' showNarration="1"' + (o.useTimings ? '' : ' useTimings="0"') + '>' + (o.kiosk ? '<p:kiosk/>' : '<p:present/>') + (o.from > 0 && o.to >= o.from ? '<p:sldRg st="' + o.from + '" end="' + o.to + '"/>' : '<p:sldAll/>') + '</p:showPr>';
    var ref = null; C.kids(root).forEach(function (k) { if (!ref && /^(clrMru|extLst)$/.test(k.localName)) ref = k; }); root.insertBefore(C.fromXml(d, xml), ref); S.pkg.touch(d);
  }
  App.showSetup = showSetup; App.writeShowSetup = writeSetup;
  function setupDialog() {
    var o = showSetup(), n = E.slidePaths(S.pkg).length;
    U.modal(function (b, close) {
      b.appendChild(U.el('h3', null, 'Set Up Slide Show'));
      b.appendChild(U.el('label', 'row', '<input type="checkbox" id="ssLoop"' + (o.loop ? ' checked' : '') + '> Loop continuously until Esc'));
      b.appendChild(U.el('label', 'row', '<input type="checkbox" id="ssKiosk"' + (o.kiosk ? ' checked' : '') + '> Browsed at a kiosk (full screen, loops, advances by timings)'));
      b.appendChild(U.el('label', 'row', '<input type="checkbox" id="ssTime"' + (o.useTimings ? ' checked' : '') + '> Use slide timings when present'));
      b.appendChild(U.el('label', 'row', '<input type="checkbox" id="ssPres"' + (pref('presenter') === '1' ? ' checked' : '') + '> Use Presenter View (notes, next slide, timer)'));
      b.appendChild(U.el('div', 'row', 'Show slides from <input type="number" id="ssFrom" min="1" max="' + n + '" value="' + (o.from || 1) + '" style="width:64px"> to <input type="number" id="ssTo" min="1" max="' + n + '" value="' + (o.to || n) + '" style="width:64px">'));
      var bt = U.el('div', 'btns'), c = U.el('button', 'btn', 'Cancel'), ok = U.el('button', 'btn pri', 'OK');
      c.onclick = close;
      ok.onclick = function () {
        var f = Math.max(1, Math.min(n, +$('ssFrom').value || 1)), t = Math.max(f, Math.min(n, +$('ssTo').value || n)), all = f === 1 && t === n;
        var no = { loop: $('ssLoop').checked || $('ssKiosk').checked, kiosk: $('ssKiosk').checked, useTimings: $('ssTime').checked || $('ssKiosk').checked, from: all ? 0 : f, to: all ? 0 : t };
        pref('presenter', $('ssPres').checked ? '1' : '0'); close();
        App.mutate(function () { writeSetup(no); }); U.toast('Slide show settings saved');
      };
      bt.appendChild(c); bt.appendChild(ok); b.appendChild(bt);
    });
  }
  App.setupShow = setupDialog;

  function visible() {
    var o = showSetup(), out = [];
    E.slidePaths(S.pkg).forEach(function (p, i) { if (S.pkg.xml(p).documentElement.getAttribute('show') === '0') return; if (o.from > 0 && (i + 1 < o.from || i + 1 > o.to)) return; out.push(i); });
    return out.length ? out : [0];
  }
  function stageBox() { var st = $('showStage'); return { w: st.clientWidth || innerWidth, h: st.clientHeight || innerHeight }; }
  function mkWrap(i, restore) {
    var st = $('showStage'), w = U.el('div', 'shwrap'), p = E.slidePaths(S.pkg)[i], r = X.renderSlide(S.pkg, p, { slideNo: i + 1 });
    var bx = stageBox(), k = Math.min(bx.w / r.w, bx.h / r.h), W = r.w * k, H = r.h * k;
    w.style.cssText = 'left:' + (bx.w - W) / 2 + 'px;top:' + (bx.h - H) / 2 + 'px;width:' + W + 'px;height:' + H + 'px';
    r.root.style.transform = 'scale(' + k + ')'; w.appendChild(r.root); X.hydrate(r.root, S.pkg); st.appendChild(w); if (g.mountMedia) g.mountMedia(w, S.pkg);
    w.__idx = i;
    if (sh && !sh.preview && !sh.noAnim) { var al = E.getAnims(S.pkg, p).list; if (al.length) { w.__fx = g.FX.prepare(w, al); if (restore) g.FX.applyState(w.__fx, restore); } }
    return w;
  }
  function runTrans(o, n, t, d) { return g.FX.run(o, n, t, d); }
  App.present = function (start, preview, single, opts) {
    if (!S.pkg) return; if (S.editing) App.commitEdit(); opts = opts || {};
    var vis = visible(), pos = Math.max(0, vis.indexOf(start)); if (vis.indexOf(start) < 0) { pos = 0; for (var k = 0; k < vis.length; k++) if (vis[k] >= start) { pos = k; break; } }
    var setup = showSetup(), el = $('show'), st = $('showStage'); st.innerHTML = ''; el.hidden = false; Native.keepScreenOn(true);
    var presenter = !preview && !single && (opts.presenter != null ? opts.presenter : pref('presenter') === '1');
    sh = { vis: vis, pos: pos, cur: null, tr: null, timer: 0, ended: false, hudT: 0, single: !!single, preview: !!preview, ink: {}, tool: null, presenter: presenter, t0: Date.now(), paused: 0, pauseAt: 0, setup: setup, rehearse: !!opts.rehearse, times: {}, slideT0: Date.now(), noAnim: false };
    el.classList.toggle('presenter', presenter); el.classList.toggle('rehearse', sh.rehearse);
    sh.cur = mkWrap(vis[pos]); autoFx(sh.cur); updNum(); armAuto(); inkResize(); updPanel();
    hud(); tick();
  };
  function updNum() { $('showNum').textContent = (sh.pos + 1) + ' / ' + sh.vis.length; }
  function tOf(i) { return E.getTransition(S.pkg, E.slidePaths(S.pkg)[i]); }
  function leaveSlide() { if (!sh) return; var idx = sh.vis[sh.pos]; sh.times[idx] = (sh.times[idx] || 0) + (Date.now() - sh.slideT0); sh.slideT0 = Date.now(); }
  function go(delta) {
    if (!sh) return; if (sh.blank) { unblank(); return; } if (sh.tr) { sh.tr.cancel(); sh.tr = null; }
    var fx = sh.cur && sh.cur.__fx;
    if (fx && !sh.ended) {
      if (delta > 0 && fx.i < fx.steps.length) { g.FX.playStep(fx, sh.cur); return; }
      if (delta < 0 && fx.i > 0) { var keep = fx.i - 1, idx0 = sh.vis[sh.pos]; g.FX.cancel(fx); sh.cur.remove(); sh.cur = mkWrap(idx0, keep); drawInk(); return; }
    }
    if (sh.single && delta > 0) return endShow();
    var np = sh.pos + delta;
    if (np < 0) { if (sh.setup.loop && !sh.preview) np = sh.vis.length - 1; else return; }
    if (np >= sh.vis.length) {
      if (sh.preview) return endShow();
      if (sh.setup.loop && !sh.rehearse) { np = 0; }
      else { if (!sh.ended) { leaveSlide(); sh.ended = true; var d = U.el('div', 'shwrap shend', ''); d.style.cssText = 'inset:0;background:#000;color:#888;display:grid;place-items:center;font-size:18px'; d.textContent = 'End of slide show. Tap to exit.'; $('showStage').appendChild(d); sh.endEl = d; clearTimeout(sh.timer); updPanel(); } else endShow(); return; }
    }
    if (sh.ended) { sh.endEl && sh.endEl.remove(); sh.ended = false; }
    jump(np, delta > 0);
  }
  function jump(np, withTrans) {
    leaveSlide();
    var oldW = sh.cur; sh.pos = np; var nw = mkWrap(sh.vis[np]); sh.cur = nw;
    var t = withTrans ? tOf(sh.vis[np]) : { type: 'none' };
    sh.tr = runTrans(oldW, nw, t, function () { sh && (sh.tr = null); autoFx(nw); }); updNum(); armAuto(); drawInk(); updPanel();
  }
  function goTo(k) { if (!sh) return; if (sh.tr) { sh.tr.cancel(); sh.tr = null; } if (sh.ended) { sh.endEl && sh.endEl.remove(); sh.ended = false; } jump(Math.max(0, Math.min(sh.vis.length - 1, k)), false); }
  function autoFx(w) { var fx = w && w.__fx; if (fx && fx.steps[0] && !fx.steps[0].click && fx.i === 0) { var tot = g.FX.playStep(fx, w); chainAuto(w, tot); } }
  function chainAuto(w, tot) { var fx = w.__fx; if (fx && fx.steps[fx.i] && !fx.steps[fx.i].click) setTimeout(function () { if (sh && sh.cur === w) chainAuto(w, g.FX.playStep(fx, w)); }, tot); }
  function armAuto() { clearTimeout(sh.timer); var t = tOf(sh.vis[sh.pos]); if (t.adv && !sh.preview && !sh.rehearse && sh.setup.useTimings) sh.timer = setTimeout(function () { go(1); }, Math.max(0.1, t.advTm) * 1000 + (t.dur || 0) * 500); }
  function endShow() {
    if (!sh) return; clearTimeout(sh.timer); clearTimeout(sh.hudT); clearInterval(sh.tickI); if (!sh.ended) leaveSlide();
    var idx = sh.vis[sh.pos], ink = sh.ink, rehearse = sh.rehearse, times = sh.times, pv = sh.preview;
    $('show').hidden = true; $('showStage').innerHTML = ''; $('show').classList.remove('hud', 'presenter', 'rehearse', 'blank-b', 'blank-w'); $('showNav').hidden = true; setTool(null, true); Native.keepScreenOn(false);
    sh = null; if (!pv) App.showSlide(idx);
    var has = Object.keys(ink).some(function (k) { return ink[k] && ink[k].length; });
    if (has) U.confirmBox('Keep ink annotations?', 'You drew on the slides during the show. Keep the ink on the slides?', 'Keep', function () { keepInk(ink); });
    if (rehearse) {
      var tot = 0; Object.keys(times).forEach(function (k) { tot += times[k]; });
      U.confirmBox('Rehearse Timings', 'The total time for the slide show was ' + fmtT(tot) + '. Do you want to keep the new slide timings?', 'Keep', function () {
        App.mutate(function () { Object.keys(times).forEach(function (k) { var p = E.slidePaths(S.pkg)[+k]; if (!p) return; var t = E.getTransition(S.pkg, p); t.adv = true; t.advTm = Math.max(1, Math.round(times[k] / 1000)); E.setTransition(S.pkg, p, t); }); });
        App.rebuildThumbs(); U.toast('Slide timings saved');
      });
    }
  }
  function hud() { var el = $('show'); el.classList.add('hud'); clearTimeout(sh.hudT); if (!sh.presenter && !sh.tool && !sh.rehearse) sh.hudT = setTimeout(function () { el.classList.remove('hud'); }, 2800); }
  function fmtT(ms) { var s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; s %= 60; return (h ? h + ':' : '') + (h && m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s; }
  function tick() { clearInterval(sh.tickI); sh.tickI = setInterval(function () { if (!sh) return; var el = $('presTimer'), el2 = $('showTime'); var t = (sh.pauseAt || Date.now()) - sh.t0 - sh.paused; if (el) el.textContent = fmtT(t); if (el2) el2.textContent = sh.rehearse ? fmtT(Date.now() - sh.slideT0) + ' · ' + fmtT(t) : ''; var ck = $('presClock'); if (ck) ck.textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); }, 500); }

  // ---------- Presenter View ----------
  function updPanel() {
    if (!sh || !sh.presenter) return;
    var ps = E.slidePaths(S.pkg), nx = sh.vis[sh.pos + 1], box = $('presNext');
    box.innerHTML = '';
    if (nx != null) { var pv = U.el('div', 'pv'); box.appendChild(pv); try { App.drawPreview(pv, ps[nx], Math.max(120, box.clientWidth - 4), nx + 1); } catch (e) { } }
    else box.appendChild(U.el('div', 'presend', sh.setup.loop ? 'Back to the first slide' : 'End of slide show'));
    var notes = E.getNotes(S.pkg, ps[sh.vis[sh.pos]]) || '';
    $('presNotes').textContent = notes || 'No notes for this slide.'; $('presNotes').classList.toggle('empty', !notes);
    $('presCount').textContent = 'Slide ' + (sh.pos + 1) + ' of ' + sh.vis.length;
  }
  function togglePresenter() { if (!sh) return; sh.presenter = !sh.presenter; pref('presenter', sh.presenter ? '1' : '0'); $('show').classList.toggle('presenter', sh.presenter); relayout(); updPanel(); hud(); }
  function relayout() { if (!sh) return; var i = sh.vis[sh.pos], keep = sh.cur && sh.cur.__fx ? sh.cur.__fx.i : null; Array.prototype.forEach.call($('showStage').querySelectorAll('.shwrap:not(.shend)'), function (w) { w.remove(); }); sh.cur = mkWrap(i, keep); inkResize(); }
  var nsz = 18;
  function notesZoom(d) { nsz = Math.max(12, Math.min(40, nsz + d)); $('presNotes').style.fontSize = nsz + 'px'; }

  // ---------- tinta ----------
  var INK = { pen: { c: '#E81224', w: 3, a: 1 }, hl: { c: '#FFF100', w: 18, a: 0.45 } };
  function inkCanvas() { return $('inkLayer'); }
  function inkResize() { var cv = inkCanvas(), st = $('showStage'); if (!cv) return; var dpr = devicePixelRatio || 1; cv.width = st.clientWidth * dpr; cv.height = st.clientHeight * dpr; cv.style.width = st.clientWidth + 'px'; cv.style.height = st.clientHeight + 'px'; drawInk(); }
  function slideRect() { var w = sh && sh.cur, st = $('showStage'); if (!w) return null; var a = w.getBoundingClientRect(), b = st.getBoundingClientRect(); return { x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height }; }
  function drawInk(extra) {
    var cv = inkCanvas(); if (!cv || !sh) return; var cx = cv.getContext('2d'), dpr = devicePixelRatio || 1; cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, cv.width, cv.height);
    var r = slideRect(); if (!r) return; var list = (sh.ink[sh.vis[sh.pos]] || []).concat(extra ? [extra] : []);
    list.forEach(function (s) {
      if (s.pts.length < 1) return; cx.save(); cx.globalAlpha = s.a; cx.strokeStyle = s.c; cx.lineWidth = s.w * r.w / 1280; cx.lineCap = 'round'; cx.lineJoin = 'round'; if (s.a < 1) cx.globalCompositeOperation = 'multiply';
      cx.beginPath(); s.pts.forEach(function (p, i) { var x = r.x + p[0] * r.w, y = r.y + p[1] * r.h; if (i) cx.lineTo(x, y); else cx.moveTo(x, y); }); if (s.pts.length === 1) cx.lineTo(r.x + s.pts[0][0] * r.w + 0.1, r.y + s.pts[0][1] * r.h); cx.stroke(); cx.restore();
    });
  }
  function setTool(t, quiet) {
    if (sh) sh.tool = t; var el = $('show'); el.classList.toggle('inking', !!t); el.dataset.tool = t || '';
    Array.prototype.forEach.call(document.querySelectorAll('#showHud [data-tool]'), function (b) { b.classList.toggle('on', b.dataset.tool === t); });
    var lz = $('laserDot'); if (lz) lz.hidden = t !== 'laser';
    if (sh && !quiet) hud();
  }
  App.showTool = function (t) { setTool(t); };
  var stroke = null;
  function inkDown(e) {
    if (!sh || !sh.tool || e.target.closest('#showHud') || e.target.closest('#presPanel') || e.target.closest('#showNav')) return false;
    var r = slideRect(), b = $('showStage').getBoundingClientRect(); if (!r) return false;
    var p = [(e.clientX - b.left - r.x) / r.w, (e.clientY - b.top - r.y) / r.h];
    if (sh.tool === 'laser') { moveLaser(e); return true; }
    if (sh.tool === 'eraser') { eraseAt(p); stroke = { erase: true }; return true; }
    var o = INK[sh.tool]; stroke = { pts: [p], c: o.c, w: o.w, a: o.a, tool: sh.tool };
    try { e.target.setPointerCapture(e.pointerId); } catch (x) { }
    return true;
  }
  function inkMove(e) {
    if (!sh || !sh.tool) return; if (sh.tool === 'laser') { moveLaser(e); return; } if (!stroke) return;
    var r = slideRect(), b = $('showStage').getBoundingClientRect(), p = [(e.clientX - b.left - r.x) / r.w, (e.clientY - b.top - r.y) / r.h];
    if (stroke.erase) { eraseAt(p); return; }
    var l = stroke.pts[stroke.pts.length - 1]; if (Math.hypot((p[0] - l[0]) * r.w, (p[1] - l[1]) * r.h) < 1.5) return;
    stroke.pts.push(p); drawInk(stroke);
  }
  function inkUp() { if (!sh || !stroke) return; if (!stroke.erase && stroke.pts.length) { var k = sh.vis[sh.pos]; (sh.ink[k] = sh.ink[k] || []).push(stroke); } stroke = null; drawInk(); }
  function eraseAt(p) {
    var k = sh.vis[sh.pos], list = sh.ink[k] || [], r = slideRect(), before = list.length;
    sh.ink[k] = list.filter(function (s) { return !s.pts.some(function (q) { return Math.hypot((q[0] - p[0]) * r.w, (q[1] - p[1]) * r.h) < 14; }); });
    if (sh.ink[k].length !== before) drawInk();
  }
  function moveLaser(e) { var d = $('laserDot'); if (!d) return; d.style.left = e.clientX + 'px'; d.style.top = e.clientY + 'px'; }
  function clearInk() { if (!sh) return; sh.ink[sh.vis[sh.pos]] = []; drawInk(); }
  // goresan menjadi bentuk freeform (custGeom) yang bisa dibuka PowerPoint
  function inkXml(doc, id, s, size) {
    var pts = s.pts.map(function (p) { return [p[0] * size.cx, p[1] * size.cy]; }), simp = simplify(pts, size.cx / 4000);
    var x0 = 1e15, y0 = 1e15, x1 = -1e15, y1 = -1e15; simp.forEach(function (p) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); });
    var w = Math.max(12700, Math.round(x1 - x0)), h = Math.max(12700, Math.round(y1 - y0)), lw = Math.max(3175, Math.round(s.w / 1280 * size.cx));
    var path = simp.map(function (p, i) { return (i ? '<a:lnTo>' : '<a:moveTo>') + '<a:pt x="' + Math.round(p[0] - x0) + '" y="' + Math.round(p[1] - y0) + '"/>' + (i ? '</a:lnTo>' : '</a:moveTo>'); }).join('');
    if (simp.length === 1) path += '<a:lnTo><a:pt x="' + Math.round(simp[0][0] - x0 + 1) + '" y="' + Math.round(simp[0][1] - y0) + '"/></a:lnTo>';
    var hex = s.c.replace('#', '').toUpperCase();
    return '<p:sp><p:nvSpPr><p:cNvPr id="' + id + '" name="Ink ' + id + '"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="' + Math.round(x0) + '" y="' + Math.round(y0) + '"/><a:ext cx="' + w + '" cy="' + h + '"/></a:xfrm><a:custGeom><a:avLst/><a:gdLst/><a:ahLst/><a:cxnLst/><a:rect l="l" t="t" r="r" b="b"/><a:pathLst><a:path w="' + w + '" h="' + h + '" fill="none">' + path + '</a:path></a:pathLst></a:custGeom><a:noFill/><a:ln w="' + lw + '" cap="rnd"><a:solidFill><a:srgbClr val="' + hex + '">' + (s.a < 1 ? '<a:alpha val="' + Math.round(s.a * 100000) + '"/>' : '') + '</a:srgbClr></a:solidFill><a:round/></a:ln></p:spPr></p:sp>';
  }
  function simplify(pts, eps) { // Ramer Douglas Peucker
    if (pts.length < 3) return pts;
    function rdp(a, b) { var mx = 0, mi = -1, A = pts[a], B = pts[b], dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy) || 1; for (var i = a + 1; i < b; i++) { var d = Math.abs(dy * pts[i][0] - dx * pts[i][1] + B[0] * A[1] - B[1] * A[0]) / L; if (d > mx) { mx = d; mi = i; } } if (mx > eps) return rdp(a, mi).slice(0, -1).concat(rdp(mi, b)); return [A, B]; }
    return rdp(0, pts.length - 1);
  }
  App.inkXml = inkXml;
  function keepInk(ink) {
    var ps = E.slidePaths(S.pkg), size = X.slideSize(S.pkg);
    App.mutate(function () { Object.keys(ink).forEach(function (k) { var p = ps[+k]; if (!p || !ink[k].length) return; var d = S.pkg.xml(p); ink[k].forEach(function (s) { E.addNode(S.pkg, p, inkXml(d, E.nextShapeId(d), s, size)); }); }); });
    App.rebuildThumbs(); App.showSlide(S.cur, true); U.toast('Ink kept on the slides');
  }

  // ---------- navigator dan layar kosong ----------
  function navOpen() {
    if (!sh) return; var nv = $('showNav'), ps = E.slidePaths(S.pkg); nv.innerHTML = ''; nv.hidden = false;
    var hd = U.el('div', 'navhd', '<b>All Slides</b>'), x = U.el('button', null, '✕'); x.onclick = function () { nv.hidden = true; }; hd.appendChild(x); nv.appendChild(hd);
    var gr = U.el('div', 'navgrid'); nv.appendChild(gr);
    sh.vis.forEach(function (idx, k) { var t = U.el('button', 'navth' + (k === sh.pos ? ' on' : ''), '<div class="pv"></div><span>' + (idx + 1) + '</span>'); gr.appendChild(t); try { App.drawPreview(t.querySelector('.pv'), ps[idx], 180, idx + 1); } catch (e) { } t.onclick = function (ev) { ev.stopPropagation(); nv.hidden = true; goTo(k); }; });
  }
  function blank(kind) { if (!sh) return; sh.blank = kind; $('show').classList.remove('blank-b', 'blank-w'); $('show').classList.add('blank-' + kind); }
  function unblank() { if (!sh) return; sh.blank = null; $('show').classList.remove('blank-b', 'blank-w'); }

  // ---------- HUD dan masukan ----------
  (function buildUi() {
    var show = $('show'), hudEl = $('showHud');
    var cv = document.createElement('canvas'); cv.id = 'inkLayer'; show.insertBefore(cv, hudEl);
    var lz = U.el('div'); lz.id = 'laserDot'; lz.hidden = true; show.appendChild(lz);
    var nav = U.el('div'); nav.id = 'showNav'; nav.hidden = true; show.appendChild(nav);
    var panel = U.el('div'); panel.id = 'presPanel'; panel.innerHTML = '<div class="presTop"><span id="presCount"></span><span id="presTimer">0:00</span><button id="presPause" title="Pause timer">❚❚</button><button id="presReset" title="Restart timer">↺</button><span id="presClock"></span></div><div class="presLbl" id="presNextLbl">Next</div><div id="presNext"></div><div class="presLbl">Notes <button id="nzOut">A−</button><button id="nzIn">A+</button></div><div id="presNotes"></div>';
    show.appendChild(panel);
    var time = U.el('span'); time.id = 'showTime'; hudEl.insertBefore(time, $('showEnd'));
    function hb(label, title, fn, tool) { var b = U.el('button', 'hb', label); b.title = title; if (tool) b.dataset.tool = tool; b.onclick = function (e) { e.stopPropagation(); fn(); hud(); }; hudEl.insertBefore(b, $('showEnd')); return b; }
    hb('✎', 'Pen', function () { setTool(sh.tool === 'pen' ? null : 'pen'); }, 'pen');
    hb('▮', 'Highlighter', function () { setTool(sh.tool === 'hl' ? null : 'hl'); }, 'hl');
    hb('◉', 'Laser Pointer', function () { setTool(sh.tool === 'laser' ? null : 'laser'); }, 'laser');
    hb('⌫', 'Eraser', function () { setTool(sh.tool === 'eraser' ? null : 'eraser'); }, 'eraser');
    hb('🗑', 'Erase all ink on this slide', clearInk);
    hb('▦', 'See all slides', navOpen);
    hb('■', 'Black screen', function () { blank('b'); });
    hb('⧉', 'Presenter View', togglePresenter);
    $('presPause').onclick = function (e) { e.stopPropagation(); if (!sh) return; if (sh.pauseAt) { sh.paused += Date.now() - sh.pauseAt; sh.pauseAt = 0; this.textContent = '❚❚'; } else { sh.pauseAt = Date.now(); this.textContent = '▶'; } };
    $('presReset').onclick = function (e) { e.stopPropagation(); if (!sh) return; sh.t0 = Date.now(); sh.paused = 0; sh.pauseAt = sh.pauseAt ? Date.now() : 0; };
    $('nzIn').onclick = function (e) { e.stopPropagation(); notesZoom(2); }; $('nzOut').onclick = function (e) { e.stopPropagation(); notesZoom(-2); };
  })();
  $('showNext').onclick = function (e) { e.stopPropagation(); go(1); hud(); }; $('showPrev').onclick = function (e) { e.stopPropagation(); go(-1); hud(); }; $('showEnd').onclick = function (e) { e.stopPropagation(); endShow(); };
  var sx = 0, sy = 0, inkingNow = false;
  $('show').addEventListener('pointerdown', function (e) { sx = e.clientX; sy = e.clientY; inkingNow = inkDown(e); });
  $('show').addEventListener('pointermove', function (e) { if (sh && sh.tool) { inkMove(e); return; } if (sh && e.pointerType === 'mouse') hud(); });
  $('show').addEventListener('pointerup', function (e) {
    if (!sh) return; if (inkingNow) { inkUp(); inkingNow = false; return; }
    if (e.target.closest('#showHud') || e.target.closest('.mediaEl') || e.target.closest('#presPanel') || e.target.closest('#showNav')) return;
    if (sh.blank) { unblank(); return; }
    var dx = e.clientX - sx, dy = e.clientY - sy;
    var lk = Math.abs(dx) < 12 && Math.abs(dy) < 12 && e.target.closest && e.target.closest('[data-hlink],[data-hact]'); if (lk && followLink(lk)) return;
    if (sh.ended) { endShow(); return; }
    var t = tOf(sh.vis[sh.pos]);
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) { go(dx < 0 ? 1 : -1); return; }
    if (Math.abs(dx) < 12 && Math.abs(dy) < 12) { if (e.clientY > innerHeight - 90 && !sh.presenter) { hud(); return; } if (t.click === false && !sh.setup.kiosk) { hud(); return; } if (sh.setup.kiosk) { hud(); return; } var r = slideRect(), b = $('showStage').getBoundingClientRect(); if (r && e.clientX < b.left + r.x + r.w * 0.22) go(-1); else go(1); }
  });
  $('show').addEventListener('pointercancel', function () { if (inkingNow) inkUp(); inkingNow = false; });
  var typed = '';
  document.addEventListener('keydown', function (e) {
    if (!sh) return; var k = e.key, stop = function () { e.preventDefault(); e.stopPropagation(); };
    if (k === 'Escape') { if (!$('showNav').hidden) $('showNav').hidden = true; else if (sh.tool) setTool(null); else if (sh.blank) unblank(); else endShow(); stop(); return; }
    if (/^\d$/.test(k)) { typed += k; stop(); return; }
    if (k === 'Enter' && typed) { goTo(sh.vis.indexOf(+typed - 1) >= 0 ? sh.vis.indexOf(+typed - 1) : sh.pos); typed = ''; stop(); return; }
    typed = '';
    if (k === 'b' || k === 'B' || k === '.') { if (sh.blank) unblank(); else blank('b'); stop(); return; }
    if (k === 'w' || k === 'W' || k === ',') { if (sh.blank) unblank(); else blank('w'); stop(); return; }
    if (k === 'g' || k === 'G' || k === '-') { navOpen(); stop(); return; }
    if ((e.ctrlKey || e.metaKey) && (k === 'p' || k === 'P')) { setTool('pen'); stop(); return; }
    if ((e.ctrlKey || e.metaKey) && (k === 'l' || k === 'L')) { setTool('laser'); stop(); return; }
    if ((e.ctrlKey || e.metaKey) && (k === 'i' || k === 'I')) { setTool('hl'); stop(); return; }
    if ((e.ctrlKey || e.metaKey) && (k === 'e' || k === 'E')) { setTool('eraser'); stop(); return; }
    if ((e.ctrlKey || e.metaKey) && (k === 'a' || k === 'A')) { setTool(null); stop(); return; }
    if (k === 'e' || k === 'E') { clearInk(); stop(); return; }
    if (/^(ArrowRight|ArrowDown|PageDown| |Enter|n|N)$/.test(k)) { go(1); stop(); } else if (/^(ArrowLeft|ArrowUp|PageUp|Backspace|p|P)$/.test(k)) { go(-1); stop(); } else if (k === 'Home') { goTo(0); stop(); } else if (k === 'End') { goTo(sh.vis.length - 1); stop(); }
  }, true);
  // tautan saat pertunjukan: ke slide lain, slide berikut atau sebelumnya, akhir, atau alamat web
  function followLink(el) {
    var act = el.dataset.hact || '', rid = el.dataset.hlink || '', path = E.slidePaths(S.pkg)[sh.vis[sh.pos]], rel = rid ? S.pkg.relBy(path, rid) : null;
    if (/jump=nextslide/.test(act)) { go(1); return true; } if (/jump=previousslide/.test(act)) { go(-1); return true; }
    if (/jump=firstslide/.test(act)) { goTo(0); return true; } if (/jump=lastslide/.test(act)) { goTo(sh.vis.length - 1); return true; }
    if (/jump=endshow/.test(act)) { endShow(); return true; }
    if (/hlinksldjump/.test(act) && rel) { var idx = E.slidePaths(S.pkg).indexOf(rel.target), k = sh.vis.indexOf(idx); if (k >= 0) { goTo(k); return true; } return false; }
    if (rel && rel.ext) { Native.openUrl(rel.target); return true; }
    if (rel && /^https?:|^mailto:/i.test(rel.target)) { Native.openUrl(rel.target); return true; }
    return false;
  }
  App.showOpen = function () { return !!sh; }; App.endShow = endShow;
  App.showApi = function () { return sh && { go: go, goTo: goTo, setTool: setTool, blank: blank, unblank: unblank, navOpen: navOpen, togglePresenter: togglePresenter, state: sh, clearInk: clearInk }; };
  App.rehearse = function () { App.present(visible()[0], false, false, { rehearse: true, presenter: false }); };
  addEventListener('resize', function () { if (sh) { relayout(); updPanel(); } });

  // pratinjau transisi di penyunting
  App.previewTransition = function () {
    if (!S.pkg) return; var t = E.getTransition(S.pkg, App.curPath()); if (t.type === 'none') { U.toast('Choose a transition first'); return; }
    var vis = visible(), me = S.cur, prev = null; for (var i = vis.length - 1; i >= 0; i--) if (vis[i] < me) { prev = vis[i]; break; }
    var el = $('show'), st = $('showStage'); st.innerHTML = ''; el.hidden = false;
    sh = { vis: [prev != null ? prev : me, me], pos: 0, cur: null, tr: null, timer: 0, ended: false, preview: true, setup: { loop: false, useTimings: true }, ink: {}, times: {}, slideT0: Date.now(), t0: Date.now(), paused: 0 };
    sh.cur = mkWrap(sh.vis[0]); if (prev == null) { sh.cur.style.opacity = 0; }
    setTimeout(function () { if (!sh) return; go(1); setTimeout(function () { if (sh && sh.preview) endShow(); }, (t.dur || 0.7) * 1000 + 700); }, 350);
  };

  // cetak ke PDF lewat dialog cetak Android
  App.printAll = function () {
    if (S.editing) App.commitEdit(); var area = document.getElementById('printArea'); if (!area) { area = U.el('div'); area.id = 'printArea'; document.body.appendChild(area); } area.innerHTML = '';
    E.slidePaths(S.pkg).forEach(function (p, i) { var r = X.renderSlide(S.pkg, p, { slideNo: i + 1 }), k = 1000 / r.w, pg = U.el('div', 'pg'); pg.style.cssText = 'width:1000px;height:' + Math.round(r.h * k) + 'px'; r.root.style.transform = 'scale(' + k + ')'; pg.appendChild(r.root); X.hydrate(r.root, S.pkg); area.appendChild(pg); });
    setTimeout(function () { Native.print(S.name); }, 600);
  };
})(window);
