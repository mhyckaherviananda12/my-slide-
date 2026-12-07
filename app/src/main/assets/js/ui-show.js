// Slide Show dengan transisi, cetak PDF.
(function (g) {
  'use strict';
  var U = g.UI, $ = U.$, App = g.App, S = App.S, E = g.OXE, X = g.OX, C = g.OXC;
  var sh = null;
  function visible() { var out = []; E.slidePaths(S.pkg).forEach(function (p, i) { if (S.pkg.xml(p).documentElement.getAttribute('show') !== '0') out.push(i); }); return out.length ? out : [0]; }
  function mkWrap(i, restore) {
    var st = $('showStage'), w = U.el('div', 'shwrap'), p = E.slidePaths(S.pkg)[i], r = X.renderSlide(S.pkg, p, { slideNo: i + 1 });
    var vw = innerWidth, vh = innerHeight, k = Math.min(vw / r.w, vh / r.h), W = r.w * k, H = r.h * k;
    w.style.cssText = 'left:' + (vw - W) / 2 + 'px;top:' + (vh - H) / 2 + 'px;width:' + W + 'px;height:' + H + 'px';
    r.root.style.transform = 'scale(' + k + ')'; w.appendChild(r.root); X.hydrate(r.root, S.pkg); st.appendChild(w); if (g.mountMedia) g.mountMedia(w, S.pkg);
    if (sh && !sh.preview) { var al = E.getAnims(S.pkg, p).list; if (al.length) { w.__fx = g.FX.prepare(w, al); if (restore) g.FX.applyState(w.__fx, restore); } }
    return w;
  }
  function runTrans(o, n, t, d) { return g.FX.run(o, n, t, d); }
  App.present = function (start, preview, single) {
    if (!S.pkg) return; if (S.editing) App.commitEdit();
    var vis = visible(), pos = Math.max(0, vis.indexOf(start)); if (vis.indexOf(start) < 0) { for (var k = 0; k < vis.length; k++) if (vis[k] >= start) { pos = k; break; } }
    var el = $('show'), st = $('showStage'); st.innerHTML = ''; el.hidden = false; Native.keepScreenOn(true);
    sh = { vis: vis, pos: pos, cur: null, tr: null, timer: 0, ended: false, hudT: 0, single: !!single };
    sh.cur = mkWrap(vis[pos]); autoFx(sh.cur); updNum(); armAuto();
    if (preview) { sh.preview = true; }
    hud();
  };
  function updNum() { $('showNum').textContent = (sh.pos + 1) + ' / ' + sh.vis.length; }
  function tOf(i) { return E.getTransition(S.pkg, E.slidePaths(S.pkg)[i]); }
  function go(delta) {
    if (!sh) return; if (sh.tr) { sh.tr.cancel(); sh.tr = null; }
    var fx = sh.cur && sh.cur.__fx;
    if (fx && !sh.ended) {
      if (delta > 0 && fx.i < fx.steps.length) { g.FX.playStep(fx, sh.cur); return; }
      if (delta < 0 && fx.i > 0) { var keep = fx.i - 1, idx0 = sh.vis[sh.pos]; g.FX.cancel(fx); sh.cur.remove(); sh.cur = mkWrap(idx0, keep); return; }
    }
    if (sh.single && delta > 0) return endShow();
    var np = sh.pos + delta;
    if (np < 0) return;
    if (np >= sh.vis.length) { if (sh.preview) return endShow(); if (!sh.ended) { sh.ended = true; var d = U.el('div', 'shwrap', ''); d.style.cssText = 'inset:0;background:#000;color:#888;display:grid;place-items:center;font-size:18px'; d.textContent = 'End of slide show. Tap to exit.'; $('showStage').appendChild(d); sh.endEl = d; clearTimeout(sh.timer); } else endShow(); return; }
    if (sh.ended) { sh.endEl && sh.endEl.remove(); sh.ended = false; }
    var oldW = sh.cur; sh.pos = np; var nw = mkWrap(sh.vis[np]); sh.cur = nw;
    var t = delta > 0 ? tOf(sh.vis[np]) : { type: 'none' };
    sh.tr = runTrans(oldW, nw, t, function () { sh && (sh.tr = null); autoFx(nw); }); updNum(); armAuto();
  }
  function autoFx(w) { var fx = w && w.__fx; if (fx && fx.steps[0] && !fx.steps[0].click && fx.i === 0) { var tot = g.FX.playStep(fx, w); chainAuto(w, tot); } }
  function chainAuto(w, tot) { var fx = w.__fx; if (fx && fx.steps[fx.i] && !fx.steps[fx.i].click) setTimeout(function () { if (sh && sh.cur === w) chainAuto(w, g.FX.playStep(fx, w)); }, tot); }
  function armAuto() { clearTimeout(sh.timer); var t = tOf(sh.vis[sh.pos]); if (t.adv && !sh.preview) sh.timer = setTimeout(function () { go(1); }, Math.max(0.1, t.advTm) * 1000 + (t.dur || 0) * 500); }
  function endShow() { if (!sh) return; clearTimeout(sh.timer); clearTimeout(sh.hudT); var idx = sh.vis[sh.pos]; $('show').hidden = true; $('showStage').innerHTML = ''; $('show').classList.remove('hud'); Native.keepScreenOn(false); var pv = sh.preview; sh = null; if (!pv) App.showSlide(idx); }
  function hud() { var el = $('show'); el.classList.add('hud'); clearTimeout(sh.hudT); sh.hudT = setTimeout(function () { el.classList.remove('hud'); }, 2600); }
  $('showNext').onclick = function (e) { e.stopPropagation(); go(1); hud(); }; $('showPrev').onclick = function (e) { e.stopPropagation(); go(-1); hud(); }; $('showEnd').onclick = function (e) { e.stopPropagation(); endShow(); };
  var sx = 0, sy = 0, st0 = 0;
  $('show').addEventListener('pointerdown', function (e) { sx = e.clientX; sy = e.clientY; st0 = Date.now(); });
  $('show').addEventListener('pointerup', function (e) {
    if (!sh || e.target.closest('#showHud') || e.target.closest('.mediaEl')) return; var dx = e.clientX - sx, dy = e.clientY - sy;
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
    if (!S.pkg) return; var t = E.getTransition(S.pkg, App.curPath()); if (t.type === 'none') { U.toast('Choose a transition first'); return; }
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
