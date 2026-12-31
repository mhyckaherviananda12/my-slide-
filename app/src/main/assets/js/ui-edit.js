// Inti penyunting: dokumen terbuka, panggung slide, seleksi, teks, riwayat, simpan otomatis.
(function (g) {
  'use strict';
  var U = g.UI, $ = U.$, C = g.OXC, X = g.OX, E = g.OXE, kid = C.kid, kids = C.kids, at = C.at, atn = C.atn;
  var PXE = 9525;
  var S = { pkg: null, name: 'Presentation1', id: null, cur: 0, sel: [], editing: null, undo: [], redo: [], curSnap: null, zoom: 0, fit: true, view: 'normal', fav: false, clip: null, dirty: false, r: null, els: null, savedSel: null, notesOn: true };
  var App = { S: S };
  g.App = App;
  var listeners = {};
  App.on = function (ev, fn) { (listeners[ev] = listeners[ev] || []).push(fn); };
  function emit(ev, a) { (listeners[ev] || []).forEach(function (f) { try { f(a); } catch (e) { console.error(e); } }); }
  App.emit = emit;

  // tampilan Slide Master: daftar master diikuti tata letaknya
  function masterPaths() { var out = [], seen = {}; E.layouts(S.pkg).forEach(function (l) { if (!seen[l.master]) { seen[l.master] = 1; out.push(l.master); } out.push(l.path); }); return out; }
  App.masterPaths = masterPaths;
  function paths() { return S.masterView ? masterPaths() : E.slidePaths(S.pkg); }
  function curPath() { return paths()[S.cur]; }
  function slideDoc() { return S.pkg.xml(curPath()); }
  App.curPath = curPath; App.paths = paths;
  App.theme = function () { if (!S.pkg) return null; if (S.masterView) { var cm = X.chain(S.pkg, curPath()); return cm.masterPath ? C.themeOf(S.pkg, cm.masterPath) : null; } var p = curPath(), lr = p && S.pkg.relOfType(p, 'slideLayout')[0], mr = lr && S.pkg.relOfType(lr.target, 'slideMaster')[0]; return mr ? C.themeOf(S.pkg, mr.target) : null; };

  // ---------- membuka dokumen ----------
  App.openPackage = function (pkg, name, id, fav) {
    closeEditing(true); flushNotes(); if (S.masterView) { S.masterView = false; document.body.classList.remove('mv'); }
    // berkas tanpa slide (mis. templat kosong) diberi satu slide supaya bisa disunting
    var addedFirst = false;
    try { if (!E.slidePaths(pkg).length) { var ls0 = E.layouts(pkg); if (ls0.length) { var l0 = ls0.filter(function (l) { return /^Title Slide$/i.test(l.name); })[0] || ls0[0]; E.addSlide(pkg, l0.path, -1); addedFirst = true; } } } catch (e0) { }
    S.pkg = pkg; S.name = (name || 'Presentation1').replace(/\.(pptx|ppt|potx)$/i, ''); S.id = id || U.uid(); S.fav = !!fav; S.cur = 0; S.sel = []; S.undo = []; S.redo = []; S.dirty = false;
    S.curSnap = E.snapshot(pkg); S.fileSnap = S.curSnap; S.uri = null; S.view = 'normal'; if (addedFirst) S.dirty = true;
    $('docName').value = S.name; $('home').hidden = true; $('editor').hidden = false;
    setView('normal'); App.rebuildThumbs(); App.showSlide(0, true); App.fitStage(); emit('doc'); requestAnimationFrame(function () { App.fitStage(); setTimeout(function () { if (S.fit) App.fitStage(); }, 120); });
    history.pushState && 0;
  };
  App.closeDoc = function () {
    closeEditing(); flushNotes(); return App.saveNow().then(function () { S.pkg = null; $('editor').hidden = true; $('home').hidden = false; emit('home'); });
  };

  // ---------- riwayat ----------
  function updUndoBtns() { $('btnUndo').disabled = !S.undo.length; $('btnRedo').disabled = !S.redo.length; }
  App.mutate = function (fn, o) {
    o = o || {};
    if (S.editing && !o.keepEdit) commitEdit();
    var r = fn(); if (r === false) return false;
    if (S.masterView && App.masterHoist) App.masterHoist();
    S.undo.push(S.curSnap); if (S.undo.length > 60) S.undo.shift(); S.redo = []; S.curSnap = E.snapshot(S.pkg); S.dirty = true; updUndoBtns(); scheduleSave();
    return true;
  };
  function live(fn) { fn(); S.dirty = true; } // perubahan sementara saat seret; riwayat ditutup oleh endLive
  App.beginLive = function () { S.liveBase = S.curSnap; };
  App.endLive = function () { if (S.liveBase) { var snap = E.snapshot(S.pkg); S.undo.push(S.liveBase); S.redo = []; S.curSnap = snap; S.liveBase = null; S.dirty = true; updUndoBtns(); scheduleSave(); } };
  App.undo = function () { flushNotes(); if (!S.pkg || !S.undo.length) return; closeEditing(true); S.redo.push(S.curSnap); var s = S.undo.pop(); E.restore(S.pkg, s); S.curSnap = s; afterHistory(); };
  App.redo = function () { if (!S.pkg || !S.redo.length) return; closeEditing(true); S.undo.push(S.curSnap); var s = S.redo.pop(); E.restore(S.pkg, s); S.curSnap = s; afterHistory(); };
  function afterHistory() { var n = paths().length; if (S.cur >= n) S.cur = n - 1; S.sel = []; App.rebuildThumbs(); App.showSlide(S.cur, true); updUndoBtns(); S.dirty = true; scheduleSave(); }

  // ---------- simpan ----------
  var saveTimer = null;
  function scheduleSave() { clearTimeout(saveTimer); if ($('autoSave').checked) saveTimer = setTimeout(App.saveNow, 1500); }
  App.saveNow = function () {
    clearTimeout(saveTimer); flushNotes(); clearTimeout(saveTimer);
    if (!S.pkg || !S.dirty || !$('autoSave').checked) return Promise.resolve();
    if (S.editing) commitEdit();
    return E.exportBytes(S.pkg).then(function (bytes) { S.dirty = false; return U.Store.put({ id: S.id, name: S.name, bytes: bytes, mod: Date.now(), fav: S.fav, size: bytes.length, uri: S.uri || null }); }).catch(function (e) { console.error('simpan', e); });
  };
  App.exportFile = function () {
    if (S.editing) commitEdit();
    U.busy(true, 'Preparing file…');
    return E.exportBytes(S.pkg).then(function (bytes) {
      U.busy(false);
      return Native.saveFile(S.name + '.pptx', 'application/vnd.openxmlformats-officedocument.presentationml.presentation', bytes).then(function (r) { if (r) U.toast('Saved ' + (typeof r === 'string' ? r : S.name + '.pptx')); return r; });
    }).catch(function (e) { U.busy(false); U.toast('Could not save: ' + e.message); });
  };

  // ---------- panggung ----------
  App.fitStage = function () {
    var sc = $('stageScroll'), W = S.r ? S.r.w : 1280, H = S.r ? S.r.h : 720, pad = innerWidth < 600 ? 10 : 28;
    var z = Math.min((sc.clientWidth - pad * 2) / W, (sc.clientHeight - pad * 2) / H); z = Math.max(0.1, z);
    S.zoom = z; S.fit = true; layoutStage();
  };
  App.setZoom = function (z) { S.zoom = Math.max(0.2, Math.min(3, z)); S.fit = false; layoutStage(); };
  function layoutStage() {
    if (!S.r) return;
    var W = S.r.w, H = S.r.h, z = S.zoom, box = $('stageBox'), st = $('stage'), sl = $('selLayer');
    box.style.width = Math.round(W * z) + 'px'; box.style.height = Math.round(H * z) + 'px';
    [st, sl].forEach(function (e) { e.style.width = W + 'px'; e.style.height = H + 'px'; e.style.transform = 'scale(' + z + ')'; });
    $('zRange').value = Math.round(z * 100); $('zVal').textContent = Math.round(z * 100) + '%';
    drawSel();
  }
  var rq = 0;
  App.renderStage = function () { cancelAnimationFrame(rq); renderNow(); };
  function renderNow() {
    var st = $('stage'); st.innerHTML = '';
    var p = curPath(); if (!p) return;
    var r = X.renderSlide(S.pkg, p, { edit: true, editAny: !!S.masterView, slideNo: S.cur + 1 });
    S.r = r; st.appendChild(r.root); X.hydrate(r.root, S.pkg);
    S.els = new Map(); r.root.querySelectorAll('.shp').forEach(function (e) { if (e.__node) S.els.set(e.__node, e); });
    if ($('stageBox').dataset.w !== String(r.w)) { $('stageBox').dataset.w = r.w; if (S.fit) App.fitStage(); }
    layoutStage();
  }
  function renderSoon() { cancelAnimationFrame(rq); rq = requestAnimationFrame(renderNow); }
  App.showSlide = function (i, force) {
    var n = paths().length; if (!n) { S.cur = 0; S.sel = []; $('stSlide').textContent = 'No slides'; return; } if (i < 0) i = 0; if (i >= n) i = n - 1;
    if (S.editing) commitEdit(); flushNotes();
    var ch = i !== S.cur || force; S.cur = i; if (ch) S.sel = [];
    renderNow(); markThumb(); updStatus(); loadNotes(); emit('slide');
  };
  function updStatus() { if (S.masterView) { var mp = curPath() || '', nm = /slideMasters/.test(mp) ? 'Slide Master' : (function () { var d = S.pkg.xml(mp), c = d && d.documentElement.getElementsByTagNameNS('*', 'cSld')[0]; return (c && c.getAttribute('name')) || 'Layout'; })(); $('stSlide').textContent = 'Slide Master view, ' + nm; return; } $('stSlide').textContent = 'Slide ' + (S.cur + 1) + ' of ' + paths().length; }

  // ---------- thumbnail ----------
  function drawPreview(pv, path, w, slideNo) {
    pv.innerHTML = ''; var r = X.renderSlide(S.pkg, path, { slideNo: slideNo }); r.root.style.transform = 'scale(' + (w / r.w) + ')'; pv.style.width = w + 'px'; pv.style.height = Math.round(r.h * w / r.w) + 'px';
    pv.appendChild(r.root); X.hydrate(r.root, S.pkg);
  }
  App.drawPreview = drawPreview;
  var thumbIO = g.IntersectionObserver ? new IntersectionObserver(function (ents) {
    ents.forEach(function (en) { var t = en.target; if (!en.isIntersecting || t.__done || !S.pkg) return; t.__done = 1; thumbIO.unobserve(t); try { drawPreview(t.querySelector('.pv'), t.__p, 150, t.__n); } catch (e) { console.error(e); } });
  }, { root: null, rootMargin: '600px 0px' }) : null;
  App.rebuildThumbs = function () {
    if (thumbIO) thumbIO.disconnect();
    var box = $('thumbs'); box.innerHTML = ''; var ps = paths(), sz = X.slideSize(S.pkg);
    ps.forEach(function (p, i) {
      var t = U.el('div', 'th' + (i === S.cur ? ' on' : ''), '<span class="n">' + (i + 1) + '</span><div class="pv"></div>'); t.dataset.i = i;
      var pv0 = t.querySelector('.pv'); pv0.style.width = '150px'; pv0.style.height = Math.round(150 * sz.cy / sz.cx) + 'px';
      box.appendChild(t);
      // gambar mini dirender saat terlihat supaya dek besar cepat terbuka
      if (thumbIO && ps.length > 12) { t.__p = p; t.__n = i + 1; thumbIO.observe(t); }
      else try { drawPreview(pv0, p, 150, i + 1); t.__done = 1; } catch (e) { console.error(e); }
    });
    sortable(box, '.th', function (from, to) { if (S.masterView) { U.toast('Layouts cannot be reordered here'); return; } closeEditing(); App.mutate(function () { E.moveSlide(S.pkg, from, to); }); S.cur = to > from ? to : to; App.rebuildThumbs(); App.showSlide(to, true); });
    if (!$('sorter').hidden) buildSorter();
  };
  var thTimer = 0;
  App.refreshThumb = function () { clearTimeout(thTimer); thTimer = setTimeout(function () { var t = $('thumbs').children[S.cur]; if (t) try { drawPreview(t.querySelector('.pv'), curPath(), 150, S.cur + 1); } catch (e) { } }, 250); };
  function markThumb() { Array.prototype.forEach.call($('thumbs').children, function (t, i) { t.classList.toggle('on', i === S.cur); }); var t = $('thumbs').children[S.cur]; if (t && t.scrollIntoView) { var b = $('thumbs'), r = t.getBoundingClientRect(), br = b.getBoundingClientRect(); if (r.top < br.top || r.bottom > br.bottom) t.scrollIntoView({ block: 'nearest' }); } }
  $('thumbs').addEventListener('click', function (e) { var t = e.target.closest('.th'); if (t && !sorting) { App.showSlide(+t.dataset.i); if (innerWidth <= 820) $('thumbs').classList.remove('open'); } });
  function buildSorter() {
    var box = $('sorter'); box.innerHTML = ''; paths().forEach(function (p, i) { var t = U.el('div', 'th' + (i === S.cur ? ' on' : ''), '<div class="pv"></div><span class="n">' + (i + 1) + '</span>'); t.dataset.i = i; box.appendChild(t); drawPreview(t.querySelector('.pv'), p, 196, i + 1); });
    sortable(box, '.th', function (from, to) { App.mutate(function () { E.moveSlide(S.pkg, from, to); }); S.cur = to; App.rebuildThumbs(); });
  }
  $('sorter').addEventListener('click', function (e) { var t = e.target.closest('.th'); if (t && !sorting) { setView('normal'); App.showSlide(+t.dataset.i); } });
  var sorting = false;
  function sortable(box, sel, onMove) {
    var down = null;
    box.onpointerdown = function (e) {
      var t = e.target.closest(sel); if (!t || e.button > 0) return;
      down = { t: t, x: e.clientX, y: e.clientY, from: +t.dataset.i, on: false, timer: null, pid: e.pointerId };
      if (e.pointerType !== 'mouse') down.timer = setTimeout(function () { if (down) { down.on = true; sorting = true; t.classList.add('drag'); navigator.vibrate && navigator.vibrate(15); } }, 350);
    };
    box.onpointermove = function (e) {
      if (!down) return; var d = Math.hypot(e.clientX - down.x, e.clientY - down.y);
      if (!down.on && e.pointerType === 'mouse' && d > 6) { down.on = true; sorting = true; down.t.classList.add('drag'); }
      if (!down.on) { if (d > 10) { clearTimeout(down.timer); down = null; } return; }
      e.preventDefault(); var items = Array.prototype.slice.call(box.querySelectorAll(sel)), over = null;
      items.forEach(function (it) { it.classList.remove('ins', 'insend'); });
      for (var i = 0; i < items.length; i++) { var r = items[i].getBoundingClientRect(); if (e.clientY >= r.top && e.clientY <= r.bottom && e.clientX >= r.left && e.clientX <= r.right) { over = items[i]; down.after = e.clientY > r.top + r.height / 2 && box.id === 'thumbs' || (box.id === 'sorter' && e.clientX > r.left + r.width / 2); break; } }
      if (over) { down.to = +over.dataset.i + (down.after ? 1 : 0); if (down.after) over.classList.add('insend'); else over.classList.add('ins'); }
    };
    var end = function (e) {
      if (!down) return; clearTimeout(down.timer); var d = down; down = null;
      Array.prototype.forEach.call(box.querySelectorAll(sel), function (it) { it.classList.remove('ins', 'insend', 'drag'); });
      if (d.on) { var to = d.to; setTimeout(function () { sorting = false; }, 50); if (to != null) { if (to > d.from) to--; if (to !== d.from) onMove(d.from, to); } }
    };
    box.onpointerup = end; box.onpointercancel = end;
  }
  // geser untuk menyusun ulang hanya di panel tersusun; cegah gulir saat menyeret
  $('thumbs').addEventListener('touchmove', function (e) { if (sorting) e.preventDefault(); }, { passive: false });

  // ---------- catatan ----------
  var noteTimer = 0;
  function loadNotes() { var t = $('notesText'); if (S.masterView) { t.value = ''; t.__path = null; t.disabled = true; return; } t.disabled = false; t.value = E.getNotes(S.pkg, curPath()); t.__path = curPath(); }
  // catatan yang baru diketik ditulis sebelum pindah slide, menyimpan, atau menutup
  var notePend = null;
  function flushNotes() {
    clearTimeout(noteTimer); var n = notePend; notePend = null; if (!n || n.pkg !== S.pkg || !S.pkg) return;
    if (E.getNotes(S.pkg, n.path) !== n.text) App.mutate(function () { E.setNotes(S.pkg, n.path, n.text); }, { keepEdit: true });
  }
  App.flushNotes = flushNotes;
  $('notesText').addEventListener('input', function () {
    var path = this.__path; clearTimeout(noteTimer); if (!path || S.masterView || !S.pkg) return;
    notePend = { path: path, text: this.value, pkg: S.pkg }; noteTimer = setTimeout(flushNotes, 700);
  });
  $('notesText').addEventListener('blur', flushNotes);
  (function () { var rz = $('nresize'), y0 = 0, h0 = 0; rz.addEventListener('pointerdown', function (e) { y0 = e.clientY; h0 = $('notesPane').offsetHeight; rz.setPointerCapture(e.pointerId); }); rz.addEventListener('pointermove', function (e) { if (!rz.hasPointerCapture(e.pointerId)) return; var h = Math.max(40, Math.min(300, h0 + (y0 - e.clientY))); $('notesPane').style.height = h + 'px'; if (S.fit) App.fitStage(); }); })();

  // ---------- seleksi ----------
  function topLevel(el) {
    var root = S.r && S.r.root; while (el && el.parentNode !== root) { var p = el.parentNode; el = p && p.closest ? p.closest('.shp') : null; } return el;
  }
  function xfOfNode(n) { return X.effXfrm(n, S.r.ctx); }
  App.select = function (nodes) { S.sel = nodes || []; drawSel(); emit('sel'); };
  function selBounds(nodes) {
    var x1 = 1e18, y1 = 1e18, x2 = -1e18, y2 = -1e18;
    nodes.forEach(function (n) { var f = xfOfNode(n); if (!f) return; var cx = f.x + f.cx / 2, cy = f.y + f.cy / 2, a = (f.rot || 0) * Math.PI / 180, c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a)), w = f.cx * c + f.cy * s, h = f.cx * s + f.cy * c; x1 = Math.min(x1, cx - w / 2); x2 = Math.max(x2, cx + w / 2); y1 = Math.min(y1, cy - h / 2); y2 = Math.max(y2, cy + h / 2); });
    return { x: x1 / PXE, y: y1 / PXE, w: (x2 - x1) / PXE, h: (y2 - y1) / PXE };
  }
  var HANDLES = [[-1, -1, 'nwse'], [0, -1, 'ns'], [1, -1, 'nesw'], [1, 0, 'ew'], [1, 1, 'nwse'], [0, 1, 'ns'], [-1, 1, 'nesw'], [-1, 0, 'ew']];
  function drawSel() { drawSel0(); var L = $('selLayer'); (App.selHooks || []).forEach(function (f) { try { f(L); } catch (e) { console.error(e); } }); }
  function drawSel0() {
    var L = $('selLayer'); L.innerHTML = ''; hideCtx();
    if (!S.r) return;
    if (gridOn) L.appendChild(U.el('div', 'grid', '', { style: 'background-image:linear-gradient(#0000001a 1px,transparent 1px),linear-gradient(90deg,#0000001a 1px,transparent 1px);background-size:' + (S.r.w / 20) + 'px ' + (S.r.w / 20) + 'px' }));
    if (!S.sel.length || S.editing && false) return;
    var z = S.zoom;
    if (S.sel.length === 1) {
      var f = xfOfNode(S.sel[0]); if (!f) return; var w = f.cx / PXE, h = f.cy / PXE, x = f.x / PXE, y = f.y / PXE;
      var b = U.el('div', 'box'); b.style.cssText = 'left:' + x + 'px;top:' + y + 'px;width:' + w + 'px;height:' + h + 'px;transform:rotate(' + (f.rot || 0) + 'deg);transform-origin:50% 50%;border-width:' + (1.5 / z) + 'px';
      L.appendChild(b);
      if (S.editing) return;
      var inv = 1 / z, hs = (innerWidth < 700 ? 16 : 12) / z;
      var wrap = U.el('div'); wrap.style.cssText = 'position:absolute;left:' + x + 'px;top:' + y + 'px;width:' + w + 'px;height:' + h + 'px;transform:rotate(' + (f.rot || 0) + 'deg);transform-origin:50% 50%;pointer-events:none';
      HANDLES.forEach(function (hd, i) {
        var d = U.el('div', 'hd'); d.dataset.h = i; d.style.cssText = 'left:' + ((hd[0] + 1) * 50) + '%;top:' + ((hd[1] + 1) * 50) + '%;width:' + hs + 'px;height:' + hs + 'px;margin:' + (-hs / 2) + 'px 0 0 ' + (-hs / 2) + 'px;border-width:' + (1.5 * inv) + 'px;cursor:' + hd[2] + '-resize';
        wrap.appendChild(d);
      });
      var rl = U.el('div', 'rl'); rl.style.cssText = 'left:50%;top:' + (-26 * inv) + 'px;height:' + (26 * inv) + 'px;width:' + (1.5 * inv) + 'px'; wrap.appendChild(rl);
      var rt = U.el('div', 'rot'); rt.style.cssText = 'left:50%;top:' + (-26 * inv) + 'px;width:' + (hs + 2 * inv) + 'px;height:' + (hs + 2 * inv) + 'px;margin:' + (-(hs + 2 * inv) / 2) + 'px 0 0 ' + (-(hs + 2 * inv) / 2) + 'px;cursor:grab'; wrap.appendChild(rt);
      L.appendChild(wrap);
    } else {
      S.sel.forEach(function (n) { var f = xfOfNode(n); if (!f) return; var b2 = U.el('div', 'box'); b2.style.cssText = 'left:' + f.x / PXE + 'px;top:' + f.y / PXE + 'px;width:' + f.cx / PXE + 'px;height:' + f.cy / PXE + 'px;transform:rotate(' + (f.rot || 0) + 'deg);border-width:' + (1.5 / z) + 'px'; L.appendChild(b2); });
    }
    showCtx();
  }
  App.drawSel = drawSel;
  var gridOn = false; App.toggleGrid = function () { gridOn = !gridOn; drawSel(); return gridOn; };

  // bilah kecil di dekat objek terpilih
  function hideCtx() { $('ctx').hidden = true; }
  function showCtx() {
    var c = $('ctx'); if (!S.sel.length || S.editing || S.drag) { c.hidden = true; return; }
    var bb = selBounds(S.sel), r = $('stageBox').getBoundingClientRect(), z = S.zoom;
    var items = [['Copy', 'copy', App.copy], ['Duplicate', 'dup', App.duplicate], ['Delete', 'trash', App.del]];
    if (canEditText(S.sel[0])) items.unshift(['Text', 'textbox', function () { enterEdit(S.sel[0]); }]);
    c.innerHTML = ''; items.forEach(function (it) { var b = U.el('button', null, U.ic(it[1]), { title: it[0] }); b.onpointerdown = function (e) { e.preventDefault(); }; b.onclick = function () { it[2](); }; c.appendChild(b); }); U.paintIcons(c);
    c.hidden = false; var cw = c.offsetWidth, ch = c.offsetHeight;
    var x = r.left + (bb.x + bb.w / 2) * z - cw / 2, y = r.top + bb.y * z - ch - 34;
    if (y < 4) y = r.top + (bb.y + bb.h) * z + 12;
    x = Math.max(4, Math.min(innerWidth - cw - 4, x)); y = Math.max(4, Math.min(innerHeight - ch - 40, y)); c.style.left = x + 'px'; c.style.top = y + 'px';
  }
  $('stageScroll').addEventListener('scroll', function () { if (S.sel.length && !S.editing) showCtx(); });

  // ---------- interaksi pointer ----------
  function pt(e) { var r = $('stageBox').getBoundingClientRect(); return { x: (e.clientX - r.left) / S.zoom, y: (e.clientY - r.top) / S.zoom }; }
  function inSlide(n) { return n.ownerDocument === slideDoc(); }
  function canEditText(n) { return n && (n.localName === 'sp' || (n.localName === 'graphicFrame' && n.getElementsByTagNameNS(C.NSMAP.a, 'tbl').length)); }
  var last = { tap: 0, node: null };
  $('stageScroll').addEventListener('pointerdown', function (e) {
    if (S.view !== 'normal' || e.button > 0) return;
    var tg = e.target;
    if (S.editing && S.editing.box.contains(tg)) return; // biarkan peramban mengatur kursor
    if (tg.classList && (tg.classList.contains('hd') || tg.classList.contains('rot'))) return startHandle(e, tg);
    var se = tg.closest && tg.closest('.shp'), top = se ? topLevel(se) : null, node = top && top.__node;
    if (S.editing) commitEdit();
    if (!node || !inSlide(node)) { if (e.target.closest('#stage') || e.target.closest('#stageBox') || e.target === $('stageScroll')) { if (S.sel.length) App.select([]); } return; }
    var was = S.sel.indexOf(node) >= 0 && S.sel.length === 1, add = e.shiftKey || e.ctrlKey || e.metaKey;
    if (add) { var i = S.sel.indexOf(node); if (i >= 0) S.sel.splice(i, 1); else S.sel.push(node); App.select(S.sel.slice()); }
    else if (!was) App.select([node]);
    var p0 = pt(e), starts = S.sel.map(function (n) { var f = xfOfNode(n); return { n: n, x: f.x, y: f.y }; });
    S.drag = { p0: p0, starts: starts, moved: false, was: was, node: node, tg: tg, e0: e, pid: e.pointerId, based: false };
    try { $('stageScroll').setPointerCapture(e.pointerId); } catch (x) { }
  });
  $('stageScroll').addEventListener('pointermove', function (e) {
    var d = S.drag; if (!d || d.pid !== e.pointerId) return;
    var p = pt(e), dx = p.x - d.p0.x, dy = p.y - d.p0.y;
    if (!d.moved) { if (Math.hypot(dx, dy) * S.zoom < 5) return; d.moved = true; if (!d.based) { App.beginLive(); d.based = true; } hideCtx(); }
    e.preventDefault();
    var sdx = dx, sdy = dy;
    if (e.shiftKey) { if (Math.abs(dx) > Math.abs(dy)) sdy = 0; else sdx = 0; }
    var gs = guideSnap(d, sdx, sdy, e.altKey); sdx = gs.dx; sdy = gs.dy; showGuides(gs.lines);
    d.starts.forEach(function (s) { E.setXfrm(S.pkg, s.n, { x: s.x + sdx * PXE, y: s.y + sdy * PXE, cx: null }, null); });
    // setXfrm tanpa ukuran harus mempertahankan ukuran yang ada
    S.dirty = true; renderSoon(); drawSelSoon();
  });
  // ---------- panduan pintar (garis bantu saat menggeser) dan jepret ke kisi ----------
  App.smartGuides = true;
  function guideSnap(d, dx, dy, off) {
    var lines = [];
    if (!d.bb) {
      var bb = selBounds(d.starts.map(function (s) { return s.n; })); d.bb = { x: bb.x, y: bb.y, w: bb.w, h: bb.h };
      var sel = d.starts.map(function (s) { return s.n; }), sz = X.slideSize(S.pkg), W = sz.cx / PXE, H = sz.cy / PXE;
      d.tg = [{ x: 0, y: 0, w: W, h: H, slide: true }];
      App.shapes().forEach(function (n) { if (sel.indexOf(n) >= 0) return; var b2 = selBounds([n]); if (b2.w > 0 || b2.h > 0) d.tg.push(b2); });
    }
    var b = d.bb, thr = 6 / S.zoom, nx = b.x + dx, ny = b.y + dy;
    if (App.smartGuides && !off) {
      var bx = null, by = null;
      [[nx, 0], [nx + b.w / 2, 1], [nx + b.w, 2]].forEach(function (m) { d.tg.forEach(function (t) { [t.x, t.x + t.w / 2, t.x + t.w].forEach(function (v) { var df = v - m[0]; if (Math.abs(df) < thr && (!bx || Math.abs(df) < Math.abs(bx.df) - 0.01)) bx = { df: df, v: v, t: t }; }); }); });
      [[ny, 0], [ny + b.h / 2, 1], [ny + b.h, 2]].forEach(function (m) { d.tg.forEach(function (t) { [t.y, t.y + t.h / 2, t.y + t.h].forEach(function (v) { var df = v - m[0]; if (Math.abs(df) < thr && (!by || Math.abs(df) < Math.abs(by.df) - 0.01)) by = { df: df, v: v, t: t }; }); }); });
      if (bx) { dx += bx.df; nx += bx.df; lines.push({ v: true, x: bx.v, y1: Math.min(ny, bx.t.y), y2: Math.max(ny + b.h, bx.t.y + bx.t.h) }); }
      if (by) { dy += by.df; ny += by.df; lines.push({ v: false, y: by.v, x1: Math.min(nx, by.t.x), x2: Math.max(nx + b.w, by.t.x + by.t.w) }); }
      if (bx || by) return { dx: dx, dy: dy, lines: lines };
    }
    if (gridOn && !off) { var gsz = S.r.w / 20; dx += Math.round(nx / gsz) * gsz - nx; dy += Math.round(ny / gsz) * gsz - ny; }
    return { dx: dx, dy: dy, lines: lines };
  }
  App.guideSnap = guideSnap;
  function showGuides(lines) {
    var gl = $('guideLayer');
    if (!gl) { gl = document.createElement('div'); gl.id = 'guideLayer'; gl.style.cssText = 'position:absolute;left:0;top:0;right:0;bottom:0;pointer-events:none;z-index:6;overflow:visible'; $('stageBox').appendChild(gl); }
    var z = S.zoom; gl.innerHTML = (lines || []).map(function (l) { return l.v ? '<div class="sg" style="position:absolute;left:' + (l.x * z - 0.5) + 'px;top:' + (l.y1 * z) + 'px;width:0;height:' + ((l.y2 - l.y1) * z) + 'px;border-left:1px dashed #e8463a"></div>' : '<div class="sg" style="position:absolute;top:' + (l.y * z - 0.5) + 'px;left:' + (l.x1 * z) + 'px;height:0;width:' + ((l.x2 - l.x1) * z) + 'px;border-top:1px dashed #e8463a"></div>'; }).join('');
  }
  App.showGuides = showGuides;
  var dsq = 0; function drawSelSoon() { cancelAnimationFrame(dsq); dsq = requestAnimationFrame(function () { rqDone(); }); }
  function rqDone() { cancelAnimationFrame(rq); renderNow(); }
  $('stageScroll').addEventListener('pointerup', function (e) {
    var d = S.drag; if (!d) return; S.drag = null; showGuides([]);
    if (d.moved) { App.endLive(); renderNow(); App.refreshThumb(); showCtx(); return; }
    // ketukan tanpa geser pada objek yang sudah terpilih membuka sunting teks
    if (d.was && canEditText(d.node) && !(e.shiftKey || e.ctrlKey)) enterEdit(d.node, e);
  });
  $('stageScroll').addEventListener('pointercancel', function () { if (S.drag && S.drag.moved) App.endLive(); S.drag = null; showGuides([]); });
  $('stageScroll').addEventListener('dblclick', function (e) { var se = e.target.closest && e.target.closest('.shp'), top = se && topLevel(se), n = top && top.__node; if (n && inSlide(n) && canEditText(n) && !S.editing) { if (S.sel.indexOf(n) < 0) App.select([n]); enterEdit(n, e); } });

  function startHandle(e, tg) {
    e.preventDefault(); var n = S.sel[0], f = xfOfNode(n); if (!f) return;
    var isRot = tg.classList.contains('rot'), hd = isRot ? null : HANDLES[+tg.dataset.h], p0 = pt(e), pid = e.pointerId;
    var cx = f.x + f.cx / 2, cy = f.y + f.cy / 2, rotR = (f.rot || 0) * Math.PI / 180, based = false;
    var isPic = n.localName === 'pic', isTbl = n.localName === 'graphicFrame' && n.getElementsByTagNameNS(C.NSMAP.a, 'tbl').length, tbl = isTbl && n.getElementsByTagNameNS(C.NSMAP.a, 'tbl')[0];
    var tbl0 = tbl && E.tableSize(tbl), grid0 = tbl && kids(kid(tbl, 'tblGrid'), 'gridCol').map(function (c) { return atn(c, 'w', 0); }), rows0 = tbl && kids(tbl, 'tr').map(function (r) { return atn(r, 'h', 0); });
    S.drag = { handle: true };
    var el = $('stageScroll');
    function mv(ev) {
      if (ev.pointerId !== pid) return; ev.preventDefault(); if (!based) { App.beginLive(); based = true; }
      var p = pt(ev);
      if (isRot) {
        var a = Math.atan2(p.y * PXE - cy, p.x * PXE - cx) * 180 / Math.PI + 90; a = ((a % 360) + 360) % 360; if (ev.shiftKey) a = Math.round(a / 15) * 15; else { var nr = Math.round(a / 15) * 15; if (Math.abs(a - nr) < 3) a = nr; }
        E.setXfrm(S.pkg, n, { rot: Math.round(a * 10) / 10 }, null);
      } else {
        var dx = (p.x - p0.x) * PXE, dy = (p.y - p0.y) * PXE, c = Math.cos(-rotR), s = Math.sin(-rotR), lx = dx * c - dy * s, ly = dx * s + dy * c;
        var w = f.cx + hd[0] * lx, h = f.cy + hd[1] * ly, keep = (isPic && hd[0] && hd[1]) || ev.shiftKey && hd[0] && hd[1];
        if (keep) { var k = Math.max(w / f.cx, h / f.cy); w = f.cx * k; h = f.cy * k; }
        w = Math.max(95250, w); h = Math.max(95250, h);
        var sx = hd[0] * (w - f.cx) / 2, sy = hd[1] * (h - f.cy) / 2, c2 = Math.cos(rotR), s2 = Math.sin(rotR), ncx = cx + sx * c2 - sy * s2, ncy = cy + sx * s2 + sy * c2;
        E.setXfrm(S.pkg, n, { x: ncx - w / 2, y: ncy - h / 2, cx: w, cy: h }, null);
        if (tbl) { var kx = w / tbl0.w, ky = h / tbl0.h; kids(kid(tbl, 'tblGrid'), 'gridCol').forEach(function (g2, i) { g2.setAttribute('w', Math.round(grid0[i] * kx)); }); kids(tbl, 'tr').forEach(function (r, i) { r.setAttribute('h', Math.round(rows0[i] * ky)); }); }
      }
      S.dirty = true; renderSoon();
    }
    function up(ev) { if (ev.pointerId !== pid) return; el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); S.drag = null; if (based) { App.endLive(); renderNow(); App.refreshThumb(); } }
    el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    try { el.setPointerCapture(pid); } catch (x) { }
  }
  // setXfrm tanpa ukuran: bungkus agar ukuran lama dipertahankan
  var _set = E.setXfrm;
  E.setXfrm = function (pkg, sp, v, ctx) {
    if (v.x != null && v.cx == null) { var f = X.effXfrm(sp, S.r ? S.r.ctx : null); if (f) { v = Object.assign({}, v, { cx: f.cx, cy: f.cy }); } }
    else if (v.rot != null && v.x == null && !E.xfOf(sp, false)) { var f2 = X.effXfrm(sp, S.r.ctx); if (f2) v = Object.assign({}, v, { x: f2.x, y: f2.y, cx: f2.cx, cy: f2.cy }); }
    return _set(pkg, sp, v, ctx);
  };

  // ---------- sunting teks ----------
  function closeEditing(discard) { if (S.editing) { if (discard) { S.editing.box.contentEditable = 'false'; S.editing = null; } else commitEdit(); } }
  App.closeEditing = closeEditing;
  function ensureTx(n) {
    if (n.localName !== 'sp') return;
    if (kid(n, 'txBody')) return;
    n.appendChild(C.fromXml(n.ownerDocument, '<p:txBody><a:bodyPr rtlCol="0" anchor="ctr"/><a:lstStyle/><a:p><a:endParaRPr lang="en-US"/></a:p></p:txBody>')); S.pkg.touch(n);
  }
  function enterEdit(n, ev) {
    if (App.mathEdit && App.mathEdit(n, ev)) return;
    if (S.editing) commitEdit();
    var cell = null;
    if (n.localName === 'graphicFrame') {
      var td = ev && ev.target && ev.target.closest && ev.target.closest('td');
      if (!td) { var f0 = S.els.get(n); td = f0 && f0.querySelector('td'); }
      if (!td) return; cell = td;
    } else { ensureTx(n); renderNow(); }
    var el = S.els.get(n); if (!el) return;
    var box = cell ? cell.querySelector('.tx') : el.querySelector(':scope > .tx');
    if (!box) { renderNow(); el = S.els.get(n); box = el && el.querySelector(':scope > .tx'); }
    if (!box) return;
    var wasPrompt = box.__prompt;
    if (wasPrompt) { box.classList.remove('prompt'); box.querySelectorAll('.ep').forEach(function (s) { s.textContent = '​'; }); box.__prompt = false; fixPromptColor(box, n); }
    box.contentEditable = 'true'; box.spellcheck = !!App.spellOn; box.lang = App.spellLang || 'en';
    S.editing = { box: box, node: n, cell: cell }; $('ctx').hidden = true;
    box.focus({ preventScroll: true });
    var r = document.createRange(), sel = getSelection();
    var hasPt = ev && ev.clientX != null && document.caretRangeFromPoint && !wasPrompt;
    var cr = hasPt ? document.caretRangeFromPoint(ev.clientX, ev.clientY) : null;
    if (cr && box.contains(cr.startContainer)) r = cr; else { r.selectNodeContents(box); r.collapse(false); if (box.lastChild) { var lc = box.lastChild; r.selectNodeContents(lc); r.collapse(false); } }
    sel.removeAllRanges(); sel.addRange(r);
    drawSel(); emit('edit');
  }
  function fixPromptColor(box, n) { // warna teks awal untuk placeholder kosong mengikuti gaya
    box.querySelectorAll('.ep').forEach(function (s) { s.style.color = s.dataset.col || getComputedStyle(s.parentNode).color; });
  }
  App.enterEdit = enterEdit;
  function plainPaste(e) { e.preventDefault(); var t = (e.clipboardData || window.clipboardData).getData('text/plain'); document.execCommand('insertText', false, t); }
  document.addEventListener('paste', function (e) { if (S.editing && S.editing.box.contains(e.target)) plainPaste(e); }, true);
  document.addEventListener('keydown', function (e) {
    if (!S.pkg || $('editor').hidden) return;
    var tg = e.target, typing = tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA' || tg.tagName === 'SELECT');
    var ctrl = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
    if (S.editing && S.editing.box.contains(tg)) {
      if (k === 'escape') { e.preventDefault(); commitEdit(); return; }
      if (ctrl && (k === 'b' || k === 'i' || k === 'u')) { e.preventDefault(); App.toggle(k); return; }
      if (ctrl && k === 'z' || ctrl && k === 'y') { e.preventDefault(); k === 'z' && !e.shiftKey ? App.undo() : App.redo(); }
      return;
    }
    if (typing) return;
    if (ctrl && k === 'z') { e.preventDefault(); e.shiftKey ? App.redo() : App.undo(); }
    else if (ctrl && k === 'y') { e.preventDefault(); App.redo(); }
    else if (ctrl && k === 'c') { App.copy(); } else if (ctrl && k === 'x') { App.cut(); } else if (ctrl && k === 'v') { App.paste(); } else if (ctrl && k === 'd') { e.preventDefault(); App.duplicate(); }
    else if (ctrl && k === 's') { e.preventDefault(); (App.save || App.exportFile)(); } else if (ctrl && k === 'a') { e.preventDefault(); App.select(shapesOf(slideDoc())); }
    else if (ctrl && (k === 'b' || k === 'i' || k === 'u') && S.sel.length) { e.preventDefault(); App.toggle(k); }
    else if (k === 'delete' || k === 'backspace') { if (S.sel.length) { e.preventDefault(); App.del(); } }
    else if (k === 'escape') { App.select([]); }
    else if (k === 'enter' && S.sel.length === 1 && canEditText(S.sel[0])) { e.preventDefault(); enterEdit(S.sel[0]); }
    else if (k.indexOf('arrow') === 0 && S.sel.length) { e.preventDefault(); var st = (e.shiftKey ? 5 : 1) * 12700 * 2, dx = k === 'arrowleft' ? -st : k === 'arrowright' ? st : 0, dy = k === 'arrowup' ? -st : k === 'arrowdown' ? st : 0; App.mutate(function () { S.sel.forEach(function (n) { var f = xfOfNode(n); E.setXfrm(S.pkg, n, { x: f.x + dx, y: f.y + dy }, null); }); }); renderNow(); App.refreshThumb(); }
    else if (k === 'pagedown' || (k === 'arrowdown' && !S.sel.length)) App.showSlide(S.cur + 1); else if (k === 'pageup' || (k === 'arrowup' && !S.sel.length)) App.showSlide(S.cur - 1);
    else if (k === 'f5') { e.preventDefault(); App.present(e.shiftKey ? S.cur : 0); }
  });
  function shapesOf(doc) { return kids(E.tree(doc)).filter(function (c) { return /^(sp|pic|grpSp|graphicFrame|cxnSp)$/.test(c.localName); }); }
  App.shapes = function () { return shapesOf(slideDoc()); };

  // tinggi kotak otomatis mengikuti isi (spAutoFit)
  function autoGrow(box, n) {
    if (n.localName !== 'sp') return;
    var bp = kid(kid(n, 'txBody'), 'bodyPr'); if (!bp || !kid(bp, 'spAutoFit')) return;
    var f = xfOfNode(n); if (!f) return; var prevH = box.style.height; box.style.height = 'auto';
    var need = box.offsetHeight + (parseFloat(box.style.top) || 0) * 2; box.style.height = prevH;
    var anchor = at(bp, 'anchor', 't'); if (!need || Math.abs(need * PXE - f.cy) < 20000) return;
    var ncy = need * PXE, ny = anchor === 'b' ? f.y + f.cy - ncy : anchor === 'ctr' ? f.y + (f.cy - ncy) / 2 : f.y;
    E.setXfrm(S.pkg, n, { x: f.x, y: ny, cx: f.cx, cy: ncy }, null);
  }
  function commitEdit() {
    var ed = S.editing; if (!ed) return; S.editing = null;
    ed.box.contentEditable = 'false';
    var did = App.mutate(function () { var ch = E.commitBox(S.pkg, ed.box); if (ch) autoGrow(ed.box, ed.node); return ch ? true : false; }, { keepEdit: true });
    renderNow(); if (did) App.refreshThumb(); showCtx(); emit('edit');
  }
  App.commitEdit = commitEdit;
  document.addEventListener('selectionchange', function () { if (S.editing) { var sel = getSelection(); if (sel.rangeCount && S.editing.box.contains(sel.anchorNode)) { S.savedSel = readSel(S.editing.box); emit('selchange'); } } });

  // ---------- posisi pilihan teks ----------
  function textCount(n) { // jumlah karakter terhitung pada simpul
    if (n.nodeType === 3) return n.nodeValue.replace(/​/g, '').length;
    if (n.nodeType !== 1) return 0; if (n.classList && (n.classList.contains('bu') || n.classList.contains('mth'))) return 0; if (n.tagName === 'BR') return 1;
    var t = 0; n.childNodes.forEach(function (c) { t += textCount(c); }); return t;
  }
  function paraOf(box, node) { var p = node; while (p && p.parentNode !== box) p = p.parentNode; return p; }
  function domPos(box, node, off) {
    var divs = Array.prototype.filter.call(box.children, function (c) { return c.tagName === 'DIV'; });
    if (node === box) { var i = Math.min(off, divs.length - 1); return { pi: Math.max(0, i), off: off >= divs.length ? textCount(divs[divs.length - 1] || box) : 0 }; }
    var p = paraOf(box, node), pi = Math.max(0, divs.indexOf(p)), cnt = 0, done = false;
    (function walk(n) {
      if (done) return;
      if (n === node) { if (n.nodeType === 3) { cnt += n.nodeValue.slice(0, off).replace(/​/g, '').length; } else { for (var i2 = 0; i2 < off; i2++) cnt += textCount(n.childNodes[i2]); } done = true; return; }
      if (n.nodeType === 3) { cnt += textCount(n); return; }
      if (n.nodeType !== 1 || (n.classList && (n.classList.contains('bu') || n.classList.contains('mth')))) return;
      if (n.tagName === 'BR') { cnt += 1; return; }
      for (var c = n.firstChild; c && !done; c = c.nextSibling) walk(c);
    })(p);
    return { pi: pi, off: cnt };
  }
  function readSel(box) { var s = getSelection(); if (!s.rangeCount) return null; var r = s.getRangeAt(0); var a = domPos(box, r.startContainer, r.startOffset), b = domPos(box, r.endContainer, r.endOffset); return { a: a, b: b, collapsed: r.collapsed }; }
  function posToDom(box, pos) {
    var divs = Array.prototype.filter.call(box.children, function (c) { return c.tagName === 'DIV'; }), p = divs[Math.min(pos.pi, divs.length - 1)] || box, left = pos.off, res = null;
    (function walk(n) {
      if (res) return;
      if (n.nodeType === 3) { var s = n.nodeValue, c = 0; for (var i = 0; i <= s.length; i++) { if (c === left) { res = { n: n, o: i }; return; } if (i < s.length && s[i] !== '​') c++; } left -= c; return; }
      if (n.nodeType !== 1 || (n.classList && (n.classList.contains('bu') || n.classList.contains('mth')))) return;
      if (n.tagName === 'BR') { if (left === 0) { res = { n: n.parentNode, o: Array.prototype.indexOf.call(n.parentNode.childNodes, n) }; return; } left -= 1; return; }
      for (var ch = n.firstChild; ch && !res; ch = ch.nextSibling) walk(ch);
    })(p);
    return res || { n: p, o: p.childNodes.length };
  }
  function writeSel(box, sel) { var a = posToDom(box, sel.a), b = posToDom(box, sel.b), r = document.createRange(); r.setStart(a.n, a.o); r.setEnd(b.n, b.o); var s = getSelection(); s.removeAllRanges(); s.addRange(r); }
  App.readSel = readSel;

  function locate(p, off, isEnd) {
    var pos = 0, ri = -1, last = null, res = null;
    kids(p).forEach(function (r) {
      if (r.localName === 'br') { pos += 1; return; }
      if (r.localName !== 'r' && r.localName !== 'fld') return; ri++; var len = kid(r, 't') ? kid(r, 't').textContent.length : 0;
      last = { ri: ri, off: len, len: len };
      if (!res && (isEnd ? (off > pos && off <= pos + len) : (off >= pos && off < pos + len))) res = { ri: ri, off: off - pos };
      pos += len;
    });
    return res || last || { ri: 0, off: 0 };
  }
  // terapkan format ke pilihan teks, ke paragraf aktif, atau ke seluruh objek terpilih
  App.format = function (runProps, paraProps) {
    if (!S.pkg) return;
    if (S.editing) {
      var ed = S.editing, box = ed.box, s0 = getSelection(), inBox = s0.rangeCount && box.contains(s0.anchorNode), sel = inBox ? readSel(box) : S.savedSel; if (!sel) return;
      var nodeSp = ed.cell ? ed.cell.__node : ed.node;
      var a = sel.a, b = sel.b; if (a.pi > b.pi || (a.pi === b.pi && a.off > b.off)) { var t = a; a = b; b = t; }
      App.mutate(function () {
        E.commitBox(S.pkg, box); var ps = E.paragraphsOf(nodeSp);
        if (paraProps) for (var pi = a.pi; pi <= b.pi; pi++) if (ps[pi]) E.fmtPara(ps[pi], paraProps);
        if (runProps) {
          var collapsed = a.pi === b.pi && a.off === b.off;
          for (var q = a.pi; q <= b.pi; q++) {
            var p = ps[q]; if (!p) continue; var len = X.textOf(p).length;
            var from = collapsed || q > a.pi ? 0 : a.off, to = collapsed || q < b.pi ? len : b.off;
            var st = locate(p, from, false), en = locate(p, to, true);
            if (len === 0 || from === 0 && to === len && collapsed) { }
            var runs = E.runsInRange(S.pkg, nodeSp, { pi: q, ri: st.ri, off: st.off }, { pi: q, ri: en.ri, off: en.off });
            runs.forEach(function (r) { E.fmtRun(r, runProps); });
            var ep = kid(p, 'endParaRPr'); if (ep && (collapsed || to === len)) E.fmtRun(ep, runProps);
          }
        }
        return true;
      }, { keepEdit: true });
      var keep = { a: a, b: b };
      var node = ed.node, cellIdx = ed.cell ? Array.prototype.indexOf.call(ed.cell.parentNode.parentNode.querySelectorAll('td'), ed.cell) : -1;
      var rows = ed.cell ? Array.prototype.indexOf.call(ed.cell.closest('table').querySelectorAll('td'), ed.cell) : -1;
      S.editing = null; renderNow();
      var el = S.els.get(node), nb;
      if (rows >= 0) { var tds = el.querySelectorAll('td'); nb = tds[rows] && tds[rows].querySelector('.tx'); ed = { box: nb, node: node, cell: tds[rows] }; }
      else { nb = el && el.querySelector(':scope > .tx'); ed = { box: nb, node: node, cell: null }; }
      if (nb) { nb.contentEditable = 'true'; S.editing = ed; nb.focus({ preventScroll: true }); try { writeSel(nb, keep); } catch (x) { } drawSel(); }
      App.refreshThumb(); emit('fmt'); return;
    }
    if (!S.sel.length) { U.toast('Select text or an object first'); return; }
    App.mutate(function () {
      S.sel.forEach(function (n) {
        if (n.localName === 'graphicFrame') { n.getElementsByTagNameNS(C.NSMAP.a, 'tc').length && Array.prototype.forEach.call(n.getElementsByTagNameNS(C.NSMAP.a, 'tc'), function (tc) { E.formatShape(S.pkg, tc, runProps, paraProps); }); }
        else if (n.localName === 'grpSp') { n.getElementsByTagNameNS(C.NSMAP.p, 'sp').length && Array.prototype.forEach.call(n.getElementsByTagNameNS(C.NSMAP.p, 'sp'), function (s) { E.formatShape(S.pkg, s, runProps, paraProps); }); }
        else { if (n.localName === 'sp') ensureTx(n); E.formatShape(S.pkg, n, runProps, paraProps); }
      });
    }); renderNow(); App.refreshThumb(); emit('fmt');
  };
  // keadaan format saat ini (untuk status tombol)
  App.curFormat = function () {
    var span = null, par = null;
    if (S.editing) { var s = getSelection(); if (s.rangeCount) { var n = s.getRangeAt(0).startContainer; n = n.nodeType === 3 ? n.parentNode : n; span = n.closest && n.closest('span:not(.bu)'); par = n.closest && n.closest('.p'); } if (!span) span = S.editing.box.querySelector('span:not(.bu)'); if (!par) par = S.editing.box.querySelector('.p'); }
    else if (S.sel.length) { var el = S.els.get(S.sel[0]); if (el) { span = el.querySelector('.tx span:not(.bu)') || el.querySelector('.ep'); par = el.querySelector('.tx .p'); } }
    if (!span) return null; var cs = getComputedStyle(span), ps = par ? getComputedStyle(par) : cs, sc = (span.closest('.tx') && span.closest('.tx').__scale) || 1;
    var rgb = (cs.color.match(/\d+/g) || [0, 0, 0]).slice(0, 3).map(function (v) { return ('0' + (+v).toString(16)).slice(-2); }).join('').toUpperCase();
    return { b: +cs.fontWeight >= 600, i: cs.fontStyle === 'italic', u: /underline/.test(cs.textDecorationLine), s: /line-through/.test(cs.textDecorationLine), sz: Math.round(parseFloat(cs.fontSize) * 0.75 / sc * 2) / 2, color: rgb, align: ps.textAlign === 'center' ? 'ctr' : ps.textAlign === 'right' || ps.textAlign === 'end' ? 'r' : ps.textAlign === 'justify' ? 'just' : 'l', bu: par ? (par.querySelector('.bu') ? (/^\d|^[a-z]\.|^[ivx]+\./i.test(par.querySelector('.bu').textContent) ? 'num' : 'char') : 'none') : 'none', font: cs.fontFamily.replace(/["']/g, '').split(',')[0] };
  };
  App.toggle = function (k) {
    var f = App.curFormat() || {}, p = {};
    if (k === 'b') p.b = !f.b; else if (k === 'i') p.i = !f.i; else if (k === 'u') p.u = !f.u; else if (k === 's') p.strike = !f.s;
    App.format(p);
  };

  // ---------- operasi objek ----------
  App.del = function () {
    if (S.editing) return; if (!S.sel.length) return; var n = S.sel.slice();
    App.mutate(function () { n.forEach(function (x) { E.removeNode(S.pkg, x); }); }); S.sel = []; renderNow(); App.refreshThumb(); emit('sel');
    U.toast(n.length > 1 ? n.length + ' objects deleted' : 'Object deleted', 'Undo', App.undo);
  };
  App.copy = function () { if (!S.sel.length) return; S.clip = { xml: S.sel.map(function (n) { return C.ser(n); }), src: curPath() }; U.toast('Copied'); };
  App.cut = function () { if (!S.sel.length) return; App.copy(); App.del(); };
  App.pasteXml = function (xmls, srcPath, off) {
    var created = [];
    App.mutate(function () {
      var d = slideDoc(), t = E.tree(d), rels = srcPath ? S.pkg.rels(srcPath) : [];
      xmls.forEach(function (x) {
        var node = C.fromXml(d, x), id = E.nextShapeId(d), nv = X.nvOf(node), cn = nv && kid(nv, 'cNvPr'); if (cn) cn.setAttribute('id', id);
        var all = node.getElementsByTagName('*'), els = [node].concat(Array.prototype.slice.call(all));
        els.forEach(function (e) { for (var k = 0; k < e.attributes.length; k++) { var a = e.attributes[k]; if (a.namespaceURI === C.NSMAP.r) { var rel = rels.filter(function (r) { return r.id === a.value; })[0]; if (rel && srcPath !== curPath()) { a.value = rel.ext ? S.pkg.addRel(curPath(), rel.type, rel.target, true) : S.pkg.addRel(curPath(), rel.type, rel.target); } } } });
        var xf = E.xfOf(node, false); if (xf && off) { var o = kid(xf, 'off'); o.setAttribute('x', atn(o, 'x', 0) + off); o.setAttribute('y', atn(o, 'y', 0) + off); }
        var ph = X.phOf(node); if (ph && node.localName === 'sp') { var nv2 = X.nvOf(node), pr = nv2 && kid(nv2, 'nvPr'); if (pr) { var pe = kid(pr, 'ph'); if (pe) pr.removeChild(pe); } }
        t.appendChild(node); created.push(node);
      }); S.pkg.touch(d);
    });
    renderNow(); App.select(created.filter(function (n) { return S.els.has(n); })); App.refreshThumb();
  };
  App.paste = function () { if (!S.clip) { U.toast('Nothing has been copied yet'); return; } App.pasteXml(S.clip.xml, S.clip.src, S.clip.src === curPath() ? 228600 : 0); };
  App.duplicate = function () {
    if (!S.sel.length) return; var made = [];
    App.mutate(function () { S.sel.forEach(function (n) { made.push(E.duplicateNode(S.pkg, n, 228600, 228600)); }); }); renderNow(); App.select(made); App.refreshThumb();
  };
  App.reorder = function (how) { if (!S.sel.length) return; App.mutate(function () { S.sel.forEach(function (n) { E.reorder(S.pkg, n, how); }); }); renderNow(); App.refreshThumb(); };
  App.align = function (how) {
    if (!S.sel.length) return; var W = S.r.ctx.size.cx, H = S.r.ctx.size.cy;
    App.mutate(function () {
      var b = S.sel.length > 1 ? selBounds(S.sel) : { x: 0, y: 0, w: W / PXE, h: H / PXE };
      S.sel.forEach(function (n) { var f = xfOfNode(n); var x = f.x, y = f.y; var bx = b.x * PXE, by = b.y * PXE, bw = b.w * PXE, bh = b.h * PXE;
        if (how === 'l') x = bx; else if (how === 'c') x = bx + (bw - f.cx) / 2; else if (how === 'r') x = bx + bw - f.cx; else if (how === 't') y = by; else if (how === 'm') y = by + (bh - f.cy) / 2; else if (how === 'b') y = by + bh - f.cy;
        E.setXfrm(S.pkg, n, { x: x, y: y, cx: f.cx, cy: f.cy }, null); });
    }); renderNow(); App.refreshThumb();
  };
  App.addNode = function (fn) { // fn mengembalikan node baru
    var node; App.mutate(function () { node = fn(); }); renderNow(); if (node && S.els.has(node)) App.select([node]); App.refreshThumb(); return node;
  };
  // slide
  App.newSlide = function (layoutPath) {
    if (S.masterView && App.masterOp) return App.masterOp('new');
    var lay = layoutPath;
    if (!lay) {
      var ls = E.layouts(S.pkg), cp = curPath(), lr = cp && S.pkg.relOfType(cp, 'slideLayout')[0], tc = ls.filter(function (l) { return l.name === 'Title and Content'; })[0];
      var curName = lr ? (ls.filter(function (l) { return l.path === lr.target; })[0] || {}).name : '';
      lay = lr && curName !== 'Title Slide' ? lr.target : (tc ? tc.path : ls[0].path);
    }
    App.mutate(function () { E.addSlide(S.pkg, lay, S.cur); }); App.rebuildThumbs(); App.showSlide(S.cur + 1, true);
  };
  App.dupSlide = function () { if (S.masterView && App.masterOp) return App.masterOp('dup'); App.mutate(function () { E.duplicateSlide(S.pkg, S.cur); }); App.rebuildThumbs(); App.showSlide(S.cur + 1, true); };
  App.delSlide = function () {
    if (S.masterView && App.masterOp) return App.masterOp('del');
    if (paths().length < 2) { U.toast('A presentation must have at least one slide'); return; }
    var i = S.cur; App.mutate(function () { E.deleteSlide(S.pkg, i); }); App.rebuildThumbs(); App.showSlide(Math.min(i, paths().length - 1), true); U.toast('Slide deleted', 'Undo', App.undo);
  };

  // ---------- tampilan ----------
  function setView(v) {
    if (S.masterView && App.closeMaster && v !== 'normal') App.closeMaster();
    S.view = v; document.querySelectorAll('.status .view').forEach(function (b) { b.classList.toggle('on', b.dataset.view === v); });
    $('sorter').hidden = v !== 'sorter'; if (v === 'sorter') { closeEditing(); buildSorter(); }
    if (v === 'present') { S.view = 'normal'; document.querySelectorAll('.status .view').forEach(function (b) { b.classList.toggle('on', b.dataset.view === 'normal'); }); App.present(S.cur); }
  }
  App.setView = setView;
  document.querySelectorAll('.status .view').forEach(function (b) { b.onclick = function () { setView(b.dataset.view); }; });
  $('stThumbs').onclick = function () { var t = $('thumbs'); if (innerWidth <= 820) t.classList.toggle('open'); else t.style.display = t.style.display === 'none' ? '' : 'none'; setTimeout(function () { if (S.fit) App.fitStage(); }, 30); };
  $('stNotes').onclick = function () { S.notesOn = !S.notesOn; $('notesPane').classList.toggle('off', !S.notesOn); this.classList.toggle('on', S.notesOn); if (S.fit) App.fitStage(); };
  $('stNotes').classList.add('on');
  $('zIn').onclick = function () { App.setZoom(S.zoom * 1.15); }; $('zOut').onclick = function () { App.setZoom(S.zoom / 1.15); };
  $('zRange').oninput = function () { App.setZoom(this.value / 100); }; $('zFit').onclick = App.fitStage;
  addEventListener('resize', function () { if (S.pkg && S.fit) App.fitStage(); });
  $('stageScroll').addEventListener('wheel', function (e) { if (e.ctrlKey) { e.preventDefault(); App.setZoom(S.zoom * (e.deltaY < 0 ? 1.1 : 0.9)); } }, { passive: false });
  // cubit untuk zoom
  (function () { var pts = {}, d0 = 0, z0 = 1; var el = $('stageScroll');
    el.addEventListener('pointerdown', function (e) { pts[e.pointerId] = e; if (Object.keys(pts).length === 2) { var a = Object.values(pts); d0 = Math.hypot(a[0].clientX - a[1].clientX, a[0].clientY - a[1].clientY); z0 = S.zoom; S.drag = null; } }, true);
    el.addEventListener('pointermove', function (e) { if (!pts[e.pointerId]) return; pts[e.pointerId] = e; if (Object.keys(pts).length === 2 && d0) { var a = Object.values(pts); App.setZoom(z0 * Math.hypot(a[0].clientX - a[1].clientX, a[0].clientY - a[1].clientY) / d0); } }, true);
    var up = function (e) { delete pts[e.pointerId]; if (Object.keys(pts).length < 2) d0 = 0; }; el.addEventListener('pointerup', up, true); el.addEventListener('pointercancel', up, true); })();

  // ---------- bilah judul ----------
  $('btnUndo').onclick = App.undo; $('btnRedo').onclick = App.redo; $('btnSave').onclick = App.exportFile;
  $('btnBack').onclick = function () { App.closeDoc(); };
  $('btnPresent').onclick = function () { App.present(S.cur); };
  $('autoSave').onchange = function () { if (this.checked) { S.dirty = true; scheduleSave(); U.toast('AutoSave is on'); } else U.toast('AutoSave is off. Changes are not saved to your device until you tap Save.'); };
  $('docName').oninput = function () { S.name = this.value.trim() || 'Presentation1'; S.dirty = true; scheduleSave(); };
  $('docName').onkeydown = function (e) { if (e.key === 'Enter') this.blur(); };
  window.onAndroidPause = function () { if (S.editing) commitEdit(); App.saveNow(); };
  addEventListener('pagehide', function () { App.saveNow(); });

  // ---------- cari ----------
  var finds = { q: '', list: [], i: -1 };
  $('findBox').addEventListener('keydown', function (e) {
    if (e.key !== 'Enter') return; var q = this.value.trim().toLowerCase(); if (!q) return;
    if (q !== finds.q) {
      finds = { q: q, list: [], i: -1 };
      paths().forEach(function (p, si) { var d = S.pkg.xml(p); Array.prototype.forEach.call(d.getElementsByTagNameNS(C.NSMAP.p, 'sp'), function (sp) { var tb = kid(sp, 'txBody'); if (tb && kids(tb, 'p').map(X.textOf).join('\n').toLowerCase().indexOf(q) >= 0) finds.list.push({ si: si, node: sp }); }); Array.prototype.forEach.call(d.getElementsByTagNameNS(C.NSMAP.a, 'tbl'), function (t) { if (t.textContent.toLowerCase().indexOf(q) >= 0) finds.list.push({ si: si, node: t.parentNode.parentNode.parentNode }); }); });
    }
    if (!finds.list.length) { U.toast('Not found'); return; }
    finds.i = (finds.i + 1) % finds.list.length; var f = finds.list[finds.i]; App.showSlide(f.si); if (S.els.has(f.node)) App.select([f.node]); U.toast((finds.i + 1) + ' of ' + finds.list.length + ' results');
  });

  // ---------- gambar ----------
  App.insertImage = function () {
    Native.openFile('image/*').then(function (f) {
      if (!f) return; var ext = (f.name.split('.').pop() || 'png').toLowerCase(); if (!/^(png|jpe?g|gif|bmp|svg|webp)$/.test(ext)) ext = /png/.test(f.mime) ? 'png' : 'jpg';
      var url = URL.createObjectURL(new Blob([f.bytes], { type: f.mime || 'image/png' })), im = new Image();
      im.onload = function () {
        var W = S.r.ctx.size.cx, H = S.r.ctx.size.cy, k = Math.min(W * 0.7 / im.naturalWidth, H * 0.7 / im.naturalHeight, 12700 * 4), cx = im.naturalWidth * k, cy = im.naturalHeight * k;
        App.addNode(function () { return E.addPicture(S.pkg, curPath(), f.bytes, ext, cx, cy, (W - cx) / 2, (H - cy) / 2); }); URL.revokeObjectURL(url);
      };
      im.onerror = function () { U.toast('The picture could not be read'); }; im.src = url;
    });
  };

  App.slideSize = function () { return S.r ? S.r.ctx.size : { cx: 12192000, cy: 6858000 }; };
  App.stageEl = function (n) { return S.els && S.els.get(n); };
  App.setFav = function (v) { S.fav = v; S.dirty = true; scheduleSave(); };
  App.redrawAll = function () { App.rebuildThumbs(); App.showSlide(S.cur, true); };
})(window);
