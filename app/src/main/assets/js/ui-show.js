// Tayangan slide dengan transisi, cetak PDF.
(function (g) {
  'use strict';
  var U = g.UI, $ = U.$, App = g.App, S = App.S, E = g.OXE, X = g.OX, C = g.OXC;
  var sh = null;
  function visible() { var out = []; E.slidePaths(S.pkg).forEach(function (p, i) { if (S.pkg.xml(p).documentElement.getAttribute('show') !== '0') out.push(i); }); return out.length ? out : [0]; }
  function mkWrap(i) {
    var st = $('showStage'), w = U.el('div', 'shwrap'), p = E.slidePaths(S.pkg)[i], r = X.renderSlide(S.pkg, p, { slideNo: i + 1 });
    var vw = innerWidth, vh = innerHeight, k = Math.min(vw / r.w, vh / r.h), W = r.w * k, H = r.h * k;
    w.style.cssText = 'left:' + (vw - W) / 2 + 'px;top:' + (vh - H) / 2 + 'px;width:' + W + 'px;height:' + H + 'px';
    r.root.style.transform = 'scale(' + k + ')'; w.appendChild(r.root); X.hydrate(r.root, S.pkg); st.appendChild(w); return w;
  }
  function anim(el, kf, dur, ease) { try { return el.animate(kf, { duration: dur * 1000, easing: ease || 'ease-in-out', fill: 'both' }); } catch (e) { return null; } }
  function runTrans(oldW, newW, t, done) {
    var dur = Math.max(0.05, t.dur || 0.7), d = t.dir, type = t.type, fin = function () { if (oldW && oldW.parentNode) oldW.remove(); newW.getAnimations && newW.getAnimations().forEach(function (a) { a.cancel(); }); newW.style.clipPath = ''; done && done(); };
    if (!oldW || type === 'none' || type === 'cut') { fin(); return { cancel: fin }; }
    var anims = [], off = { u: ['0,100%', '0,-100%'], d: ['0,-100%', '0,100%'], r: ['-100%,0', '100%,0'], l: ['100%,0', '-100%,0'] };
    function tr(x) { return 'translate(' + x + ')'; }
    if (type === 'push') { var o = off[d || 'u']; anims.push(anim(newW, [{ transform: tr(o[0]) }, { transform: tr('0,0') }], dur), anim(oldW, [{ transform: tr('0,0') }, { transform: tr(o[1]) }], dur)); }
    else if (type === 'cover') { var o2 = off[d || 'u']; anims.push(anim(newW, [{ transform: tr(o2[0]) }, { transform: tr('0,0') }], dur)); }
    else if (type === 'uncover') { var o3 = off[d || 'u']; $('showStage').insertBefore(newW, oldW); anims.push(anim(oldW, [{ transform: tr('0,0') }, { transform: tr(o3[1]) }], dur)); }
    else if (type === 'wipe') { var m = { d: ['inset(100% 0 0 0)', 'inset(0)'], u: ['inset(0 0 100% 0)', 'inset(0)'], r: ['inset(0 100% 0 0)', 'inset(0)'], l: ['inset(0 0 0 100%)', 'inset(0)'] }[d || 'd']; anims.push(anim(newW, [{ clipPath: m[0] }, { clipPath: m[1] }], dur)); }
    else if (type === 'split') anims.push(anim(newW, [{ clipPath: 'inset(0 50% 0 50%)' }, { clipPath: 'inset(0)' }], dur));
    else if (type === 'shape') anims.push(anim(newW, [{ clipPath: 'circle(0% at 50% 50%)' }, { clipPath: 'circle(75% at 50% 50%)' }], dur));
    else anims.push(anim(newW, [{ opacity: 0 }, { opacity: 1 }], dur));
    var live = anims.filter(Boolean); if (!live.length) { fin(); return { cancel: fin }; }
    var finished = false; function once() { if (finished) return; finished = true; fin(); }
    live[0].onfinish = once; return { cancel: once };
  }
  App.present = function (start, preview) {
    if (!S.pkg) return; if (S.editing) App.commitEdit();
    var vis = visible(), pos = Math.max(0, vis.indexOf(start)); if (vis.indexOf(start) < 0) { for (var k = 0; k < vis.length; k++) if (vis[k] >= start) { pos = k; break; } }
    var el = $('show'), st = $('showStage'); st.innerHTML = ''; el.hidden = false; Native.keepScreenOn(true);
    sh = { vis: vis, pos: pos, cur: null, tr: null, timer: 0, ended: false, hudT: 0 };
    sh.cur = mkWrap(vis[pos]); updNum(); armAuto();
    if (preview) { sh.preview = true; }
    hud();
  };
  function updNum() { $('showNum').textContent = (sh.pos + 1) + ' / ' + sh.vis.length; }
  function tOf(i) { return E.getTransition(S.pkg, E.slidePaths(S.pkg)[i]); }
  function go(delta) {
    if (!sh) return; if (sh.tr) { sh.tr.cancel(); sh.tr = null; }
    var np = sh.pos + delta;
    if (np < 0) return;
    if (np >= sh.vis.length) { if (sh.preview) return endShow(); if (!sh.ended) { sh.ended = true; var d = U.el('div', 'shwrap', ''); d.style.cssText = 'inset:0;background:#000;color:#888;display:grid;place-items:center;font-size:18px'; d.textContent = 'Akhir tayangan slide. Ketuk untuk keluar.'; $('showStage').appendChild(d); sh.endEl = d; clearTimeout(sh.timer); } else endShow(); return; }
    if (sh.ended) { sh.endEl && sh.endEl.remove(); sh.ended = false; }
    var oldW = sh.cur; sh.pos = np; var nw = mkWrap(sh.vis[np]); sh.cur = nw;
    var t = delta > 0 ? tOf(sh.vis[np]) : { type: 'none' };
    sh.tr = runTrans(oldW, nw, t, function () { sh && (sh.tr = null); }); updNum(); armAuto();
  }
  function armAuto() { clearTimeout(sh.timer); var t = tOf(sh.vis[sh.pos]); if (t.adv && !sh.preview) sh.timer = setTimeout(function () { go(1); }, Math.max(0.1, t.advTm) * 1000 + (t.dur || 0) * 500); }
  function endShow() { if (!sh) return; clearTimeout(sh.timer); clearTimeout(sh.hudT); var idx = sh.vis[sh.pos]; $('show').hidden = true; $('showStage').innerHTML = ''; $('show').classList.remove('hud'); Native.keepScreenOn(false); var pv = sh.preview; sh = null; if (!pv) App.showSlide(idx); }
  function hud() { var el = $('show'); el.classList.add('hud'); clearTimeout(sh.hudT); sh.hudT = setTimeout(function () { el.classList.remove('hud'); }, 2600); }
  $('showNext').onclick = function (e) { e.stopPropagation(); go(1); hud(); }; $('showPrev').onclick = function (e) { e.stopPropagation(); go(-1); hud(); }; $('showEnd').onclick = function (e) { e.stopPropagation(); endShow(); };
  var sx = 0, sy = 0, st0 = 0;
  $('show').addEventListener('pointerdown', function (e) { sx = e.clientX; sy = e.clientY; st0 = Date.now(); });
  $('show').addEventListener('pointerup', function (e) {
    if (!sh || e.target.closest('#showHud')) return; var dx = e.clientX - sx, dy = e.clientY - sy;
    if (sh.ended) { endShow(); return; }
    var t = tOf(sh.vis[sh.pos]);
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) { go(dx < 0 ? 1 : -1); return; }
    if (Math.abs(dx) < 12 && Math.abs(dy) < 12) { if (e.clientY > innerHeight - 90) { hud(); return; } if (t.click === false) { hud(); return; } if (e.clientX < innerWidth * 0.22) go(-1); else go(1); }
  });
  $('show').addEventListener('pointermove', function (e) { if (sh && e.pointerType === 'mouse') hud(); });
  document.addEventListener('keydown', function (e) {
    if (!sh) return; var k = e.key;
    if (k === 'Escape') { endShow(); e.preventDefault(); e.stopPropagation(); } else if (/^(ArrowRight|ArrowDown|PageDown| |Enter)$/.test(k)) { go(1); e.preventDefault(); e.stopPropagation(); } else if (/^(ArrowLeft|ArrowUp|PageUp|Backspace)$/.test(k)) { go(-1); e.preventDefault(); e.stopPropagation(); }
  }, true);
  App.showOpen = function () { return !!sh; }; App.endShow = endShow;
  addEventListener('resize', function () { if (sh) { var i = sh.vis[sh.pos]; $('showStage').innerHTML = ''; sh.cur = mkWrap(i); } });

  // pratinjau transisi di penyunting
  App.previewTransition = function () {
    if (!S.pkg) return; var t = E.getTransition(S.pkg, App.curPath()); if (t.type === 'none') { U.toast('Pilih transisi terlebih dahulu'); return; }
    var vis = visible(), me = S.cur, prev = null; for (var i = vis.length - 1; i >= 0; i--) if (vis[i] < me) { prev = vis[i]; break; }
    var el = $('show'), st = $('showStage'); st.innerHTML = ''; el.hidden = false;
    sh = { vis: [prev != null ? prev : me, me], pos: 0, cur: null, tr: null, timer: 0, ended: false, preview: true };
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
