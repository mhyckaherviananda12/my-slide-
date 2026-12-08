// Transitions and Animations tabs, animation pane and numbered badges.
(function (g) {
  'use strict';
  var U = g.UI, $ = U.$, App = g.App, S = App.S, E = g.OXE, X = g.OX, C = g.OXC, FX = g.OXFX, RB = App.RB, kid = C.kid, esc = U.esc;
  var GL = { none: '⊘', morph: '◐', fade: '◑', push: '⇆', wipe: '▤', split: '◫', reveal: '◧', randomBar: '▥', shape: '◯', uncover: '⇱', cover: '⇲', flash: '✦', fallOver: '◣', drape: '▦', curtains: '▯▯', wind: '≋', prestige: '✧', fracture: '❖', crush: '▩', peelOff: '◢', pageCurl: '◥', airplane: '➤', origami: '◭', dissolve: '⁘', checker: '▚', blinds: '☰', wheel: '◔', ripple: '◎', honeycomb: '⬡', glitter: '✶', vortex: '❂', shred: '⫴', switch: '⇄', flip: '⟲', gallery: '▭▭', cube: '⬛', doors: '◨', box: '▣', zoom: '⊕', random: '✱', pan: '↔', ferris: '☸', conveyor: '▬▬', rotate: '↻', window: '▢', orbit: '⊙', flythrough: '➶' };
  var AGL = { appear: '★', fade: '◑', flyIn: '➤', floatIn: '⇡', wipeIn: '▤', splitIn: '◫', wheelIn: '◔', barsIn: '▥', zoomIn: '⊕', pulse: '◉', grow: '⤢', spin: '↻', teeter: '⇌', disappear: '☆', fadeOut: '◐', flyOut: '➤', floatOut: '⇣', wipeOut: '▤', splitOut: '◫', wheelOut: '◔', barsOut: '▥', zoomOut: '⊖' };
  var CLR = { entr: '#6bbf59', emph: '#f0b429', exit: '#d9534f' };

  // ---------- transitions ----------
  function cur() { return E.getTransition(S.pkg, App.curPath()); }
  function entry() { var t = cur(); return FX.BYID[t.type] || null; }
  function setTrans(patch, all, preview) {
    var t = Object.assign(cur(), patch), paths = all ? E.slidePaths(S.pkg) : [App.curPath()];
    if (patch.type && patch.type !== t.type) { }
    App.mutate(function () { paths.forEach(function (p) { E.setTransition(S.pkg, p, t); }); });
    App.emit('trans'); if (preview && t.type !== 'none') App.previewTransition();
  }
  function pickTrans(id) { var e = FX.BYID[id]; var opt = 0; var t = cur(); var dur = t.dur; if (id !== 'none' && (t.type === 'none')) dur = id === 'morph' || /^(fade|push|wipe|cut)$/.test(id) ? 0.7 : 1; setTrans({ type: id, opt: opt, dur: dur }, false, true); }
  function transGallery(anchor) {
    U.openPop(anchor, function (p, close) {
      p.style.maxHeight = Math.min(innerHeight - 40, 560) + 'px'; p.style.overflow = 'auto';
      ['Subtle', 'Exciting', 'Dynamic Content'].forEach(function (grp) {
        p.appendChild(U.el('h4', null, grp)); var gal = U.el('div', 'gal'); gal.style.gridTemplateColumns = 'repeat(' + (innerWidth < 500 ? 3 : 5) + ',76px)';
        FX.T.filter(function (t) { return t.grp === grp; }).forEach(function (t) {
          var b = U.el('button', null, '<div class="pvb tg" style="width:64px;height:40px;display:grid;place-items:center;font-size:20px;color:#555;background:#f2f2f2;border-radius:4px">' + (GL[t.id] || '▣') + '</div><span style="font-size:11px">' + esc(t.label) + '</span>'); b.title = t.label;
          if (cur().type === t.id) b.style.outline = '2px solid #d6562b'; b.onclick = function () { close(); pickTrans(t.id); }; gal.appendChild(b);
        }); p.appendChild(gal);
      });
    });
  }
  RB.tabs.trans = function () {
    var gal = RB.btn('None', null, transGallery, { big: true, car: true }); gal.insertAdjacentHTML('afterbegin', '<b class="gl2" style="font-size:24px;line-height:28px">⊘</b>');
    RB.onState(function () { var t = cur(), e = FX.BYID[t.type]; gal.querySelector('span').textContent = e ? e.label : t.type === 'other' ? 'Custom' : 'None'; gal.querySelector('.gl2').textContent = GL[t.type] || '▣'; });
    var eo = RB.btn('Effect Options', 'trans', function (b) {
      var e = entry(); if (!e || !e.opts || e.opts.length < 2) return; var t = cur();
      U.menu(b, e.opts.map(function (o, i) { return { t: o[0], on: i === t.opt, fn: function () { setTrans({ opt: i }, false, true); } }; }));
    }, { big: true, car: true, en: function () { var e = entry(); return e && e.opts && e.opts.length > 1; } });
    var dur = U.el('input', 'sel2 num'); dur.type = 'number'; dur.min = 0.1; dur.max = 60; dur.step = 0.25; dur.style.width = '70px'; dur.onchange = function () { setTrans({ dur: Math.max(0.1, +dur.value || 0.7) }); }; RB.onState(function () { dur.value = cur().dur.toFixed(2); dur.disabled = cur().type === 'none'; });
    var clk = U.el('input'); clk.type = 'checkbox'; clk.onchange = function () { setTrans({ click: clk.checked }); }; RB.onState(function () { clk.checked = cur().click !== false; });
    var adv = U.el('input'); adv.type = 'checkbox'; adv.onchange = function () { setTrans({ adv: adv.checked }); }; RB.onState(function () { adv.checked = !!cur().adv; });
    var tm = U.el('input', 'sel2 num'); tm.type = 'number'; tm.min = 0; tm.step = 1; tm.style.width = '70px'; tm.onchange = function () { setTrans({ advTm: Math.max(0, +tm.value || 0), adv: true }); }; RB.onState(function () { tm.value = cur().advTm.toFixed(2); });
    return [
      RB.grp('Preview', [RB.btn('Preview', 'play', function () { App.previewTransition(); }, { big: true })]),
      RB.grp('Transition to This Slide', [gal, eo]),
      RB.grp('Timing', [RB.col([RB.row([U.el('span', null, 'Duration:'), dur]), RB.row([U.el('label', null, '<span style="margin-right:6px">On Mouse Click</span>'), clk]), RB.row([U.el('label', null, '<span style="margin-right:6px">After (sec)</span>'), adv, tm])]), RB.btn('Apply To All', 'dup', function () { setTrans({}, true); U.toast('Transition applied to all slides'); }, { big: true })])
    ];
  };

  // ---------- animations ----------
  function spidOf(n) { var nv = n && X.nvOf(n), pr = nv && kid(nv, 'cNvPr'); return pr ? pr.getAttribute('id') : null; }
  function nameOf(spid) { var tree = X.treeOf(S.pkg.xml(App.curPath())), out = spid, all = tree ? tree.getElementsByTagName('*') : []; Array.prototype.forEach.call(all, function (e) { if (e.localName === 'cNvPr' && e.getAttribute('id') === spid) out = e.getAttribute('name'); }); return out; }
  function data() { return E.getAnims(S.pkg, App.curPath()); }
  function selSpid() { return S.sel.length ? spidOf(S.sel[0]) : null; }
  function save(list, msg) { App.mutate(function () { E.setAnims(S.pkg, App.curPath(), list); }); App.emit('anim'); if (msg) U.toast(msg); }
  function guard(fn) { var d = data(); if (d.other && !S.__animWarned) { U.confirmBox('Unsupported animations', 'This slide has ' + d.other + ' animation(s) that My Slide cannot edit. Editing animations here will replace them. Continue?', 'Continue', function () { S.__animWarned = true; fn(d.list); }); } else fn(d.list); }
  function applyAnim(k, add) {
    var sp = selSpid(); if (!sp) { U.toast('Select an object first'); return; }
    guard(function (list) {
      var a = FX.ABY[k], mine = list.filter(function (e) { return e.spid === sp && e.k !== 'media'; });
      if (k === 'none') { save(list.filter(function (e) { return e.spid !== sp; })); return; }
      var ne = { spid: sp, k: k, sub: a.subs ? a.subs[0][1] : 0, node: 'click', dur: a.k === 'appear' || a.k === 'disappear' ? 1 : 500, delay: 0 };
      if (!add && mine.length) { var f = mine[mine.length - 1]; ne.node = f.node; ne.dur = f.dur > 1 ? f.dur : ne.dur; ne.delay = f.delay; list[list.indexOf(f)] = ne; } else list.push(ne);
      save(list); App.previewAnim && App.previewAnim();
    });
  }
  function myEffect() { var sp = selSpid(); if (!sp) return null; var l = data().list.filter(function (e) { return e.spid === sp && e.k !== 'media'; }); return l.length ? l[l.length - 1] : null; }
  function animGallery(anchor, add) {
    U.openPop(anchor, function (p, close) {
      p.style.maxHeight = Math.min(innerHeight - 40, 520) + 'px'; p.style.overflow = 'auto';
      if (!add) { var nb = U.el('button', 'mi', '<span>None</span>'); nb.onclick = function () { close(); applyAnim('none'); }; p.appendChild(nb); }
      [['entr', 'Entrance'], ['emph', 'Emphasis'], ['exit', 'Exit']].forEach(function (c) {
        p.appendChild(U.el('h4', null, c[1])); var gal = U.el('div', 'gal'); gal.style.gridTemplateColumns = 'repeat(' + (innerWidth < 500 ? 3 : 5) + ',76px)';
        FX.A.filter(function (a) { return a.cls === c[0]; }).forEach(function (a) {
          var b = U.el('button', null, '<div style="width:64px;height:40px;display:grid;place-items:center;font-size:22px;color:' + CLR[a.cls] + ';background:#f2f2f2;border-radius:4px">' + (AGL[a.k] || '★') + '</div><span style="font-size:11px">' + esc(a.label) + '</span>');
          b.onclick = function () { close(); applyAnim(a.k, add); }; gal.appendChild(b);
        }); p.appendChild(gal);
      });
    });
  }
  function editEffect(patch) { var sp = selSpid(), cur2 = myEffect(); if (!cur2) { U.toast('Add an animation to the selected object first'); return; } guard(function (list) { var f = list.filter(function (e) { return e.spid === sp; }).pop(); Object.assign(f, patch); save(list); }); }
  function move(idx, d) { guard(function (list) { var j = idx + d; if (j < 0 || j >= list.length) return; var t = list[idx]; list[idx] = list[j]; list[j] = t; if (list[0].node !== 'click' && !list[0].keep) { } save(list); }); }
  App.previewAnim = function () { if (S.pkg) App.present(S.cur, false, true); };

  RB.tabs.anim = function () {
    var gal = RB.btn('None', null, function (b) { animGallery(b, false); }, { big: true, car: true }); gal.insertAdjacentHTML('afterbegin', '<b class="gl2" style="font-size:24px;line-height:28px;color:#aaa">⊘</b>');
    RB.onState(function () { var e = myEffect(), a = e && FX.ABY[e.k]; gal.querySelector('span').textContent = a ? a.label : 'None'; var gl = gal.querySelector('.gl2'); gl.textContent = a ? (AGL[a.k] || '★') : '⊘'; gl.style.color = a ? CLR[a.cls] : '#aaa'; });
    var eo = RB.btn('Effect Options', 'trans', function (b) { var e = myEffect(), a = e && FX.ABY[e.k]; if (!a || !a.subs) return; U.menu(b, a.subs.map(function (s) { return { t: s[0], on: s[1] === e.sub, fn: function () { editEffect({ sub: s[1] }); App.previewAnim(); } }; })); }, { big: true, car: true, en: function () { var e = myEffect(), a = e && FX.ABY[e.k]; return !!(a && a.subs); } });
    var add = RB.btn('Add Animation', 'plus', function (b) { animGallery(b, true); }, { big: true, car: true, en: function () { return !!selSpid(); } });
    var pane = RB.btn('Animation Pane', 'panel', function (b) { animPane(b); }, { big: true });
    var st = RB.sel([['click', 'On Click'], ['with', 'With Previous'], ['after', 'After Previous']], 'click', function (v) { editEffect({ node: v }); }); RB.onState(function () { var e = myEffect(); st.disabled = !e; if (e) st.value = e.node; });
    var dur = U.el('input', 'sel2 num'); dur.type = 'number'; dur.min = 0.1; dur.max = 60; dur.step = 0.25; dur.style.width = '70px'; dur.onchange = function () { editEffect({ dur: Math.round(Math.max(0.1, +dur.value || 0.5) * 1000) }); }; RB.onState(function () { var e = myEffect(); dur.disabled = !e; dur.value = e ? (e.dur / 1000).toFixed(2) : ''; });
    var del = U.el('input', 'sel2 num'); del.type = 'number'; del.min = 0; del.max = 60; del.step = 0.25; del.style.width = '70px'; del.onchange = function () { editEffect({ delay: Math.round(Math.max(0, +del.value || 0) * 1000) }); }; RB.onState(function () { var e = myEffect(); del.disabled = !e; del.value = e ? (e.delay / 1000).toFixed(2) : ''; });
    function idxOfMine() { var sp = selSpid(), l = data().list, r = -1; l.forEach(function (e, i) { if (e.spid === sp) r = i; }); return r; }
    return [
      RB.grp('Preview', [RB.btn('Preview', 'play', function () { App.previewAnim(); }, { big: true, en: function () { return data().list.length > 0; } })]),
      RB.grp('Animation', [gal, eo]),
      RB.grp('Advanced Animation', [add, pane]),
      RB.grp('Timing', [RB.col([RB.row([U.el('span', null, 'Start:'), st]), RB.row([U.el('span', null, 'Duration:'), dur]), RB.row([U.el('span', null, 'Delay:'), del])]), RB.col([RB.btn('Move Earlier', null, function () { var i = idxOfMine(); if (i > 0) move(i, -1); }, { glyph: '▲', big: true }), RB.btn('Move Later', null, function () { var i = idxOfMine(); if (i >= 0) move(i, 1); }, { glyph: '▼', big: true })])])
    ];
  };

  function animPane(anchor) {
    U.openPop(anchor, function (p, close) {
      p.style.minWidth = Math.min(340, innerWidth - 24) + 'px'; p.style.maxHeight = Math.min(innerHeight - 60, 460) + 'px'; p.style.overflow = 'auto';
      function draw() {
        p.innerHTML = ''; var d = data(), head = U.el('div', null, '<b>Animation Pane</b>'); head.style.cssText = 'display:flex;justify-content:space-between;align-items:center;padding:4px 8px'; var pl = U.el('button', 'btn pri', 'Play All'); pl.onclick = function () { close(); App.previewAnim(); }; head.appendChild(pl); p.appendChild(head);
        if (!d.list.length) { p.appendChild(U.el('div', null, 'No animations on this slide. Select an object and choose an animation on the ribbon.')).style.cssText = 'padding:10px;color:#aaa;font-size:13px'; return; }
        var n = 0;
        d.list.forEach(function (e, i) {
          var a = FX.ABY[e.k] || { label: e.k, cls: 'entr' }; if (e.node === 'click') n++;
          var r = U.el('div', null, '<span style="min-width:24px;text-align:center;color:' + CLR[a.cls] + ';font-weight:700">' + (e.node === 'click' ? n : '') + '</span><span style="width:22px;color:' + CLR[a.cls] + '">' + (AGL[e.k] || '★') + '</span><span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(nameOf(e.spid)) + ' <small style="color:#999">' + esc(a.label) + ' · ' + (e.node === 'click' ? 'On Click' : e.node === 'with' ? 'With Prev' : 'After Prev') + '</small></span>');
          r.style.cssText = 'display:flex;align-items:center;gap:6px;padding:6px 8px;border-radius:6px;cursor:pointer;font-size:13px;' + (e.spid === selSpid() ? 'background:#3b3b3b' : '');
          r.onclick = function () { var el = null; S.els && S.els.forEach(function (v, k) { if (spidOf(k) === e.spid) el = k; }); if (el) { App.select([el]); App.RB.refresh(); draw(); } };
          [['▲', -1], ['▼', 1], ['✕', 0]].forEach(function (b) { var x = U.el('button', null, b[0]); x.style.cssText = 'padding:2px 7px;color:#bbb'; x.onclick = function (ev) { ev.stopPropagation(); if (b[1] === 0) guard(function (l) { l.splice(i, 1); save(l); draw(); }); else { move(i, b[1]); setTimeout(draw, 30); } }; r.appendChild(x); });
          p.appendChild(r);
        });
      }
      draw();
    });
  }

  // ---------- numbered badges on animated objects ----------
  function badges() {
    var box = $('stageBox'), old = box.querySelectorAll('.abadge'); old.forEach(function (b) { b.remove(); });
    if (!S.pkg || $('editor').hidden || S.view !== 'normal') return; var d = data(), br = box.getBoundingClientRect(), n = 0, map = {};
    $('stage').querySelectorAll('.shp').forEach(function (e) { var s = e.__node && spidOf(e.__node); if (s) map[s] = e; });
    d.list.forEach(function (e) {
      if (e.node === 'click') n++; var el = map[e.spid]; if (!el) return; var r = el.getBoundingClientRect(), a = FX.ABY[e.k] || { cls: 'entr' };
      var b = U.el('div', 'abadge', String(Math.max(1, n))); b.style.cssText = 'position:absolute;z-index:6;left:' + (r.left - br.left - 22) + 'px;top:' + (r.top - br.top) + 'px;min-width:20px;height:20px;border-radius:5px;background:#fff;color:' + CLR[a.cls] + ';border:2px solid ' + CLR[a.cls] + ';font:700 12px/16px Carlito,sans-serif;text-align:center;pointer-events:none'; box.appendChild(b);
    });
  }
  ['slide', 'anim', 'doc', 'sel', 'view', 'zoom'].forEach(function (ev) { App.on(ev, function () { if (S.pkg) setTimeout(badges, 20); }); });
  App.on('anim', function () { RB.refresh(); });

  // ---------- Playback tab for video and audio ----------
  function mediaEntry(create) {
    var sp = selSpid(); if (!sp) return null; var d = data(), e = d.list.filter(function (x) { return x.spid === sp && x.k === 'media'; })[0];
    if (!e && create) { e = { spid: sp, k: 'media', sub: 0, node: 'click', dur: 1, delay: 0, mo: { loop: false, hide: false, vol: 80, rewind: false } }; d.list.push(e); }
    return { d: d, e: e };
  }
  function mediaSet(patch, mo) {
    var r = mediaEntry(true); if (!r) return; Object.assign(r.e, patch || {}); r.e.mo = Object.assign({}, r.e.mo, mo || {});
    App.mutate(function () { E.setAnims(S.pkg, App.curPath(), r.d.list); }); App.emit('anim');
  }
  function mediaTrim() {
    var sel = App.curMedia && App.curMedia(); if (!sel) return;
    var ext = sel.getElementsByTagNameNS('*', 'media')[0], tr = ext && ext.getElementsByTagNameNS('*', 'trim')[0];
    var st0 = tr ? (+tr.getAttribute('st') || 0) / 1000 : 0, en0 = tr ? (+tr.getAttribute('end') || 0) / 1000 : 0;
    U.modal(function (b, close) {
      b.appendChild(U.el('h3', null, 'Trim'));
      b.appendChild(U.el('div', 'row', '<label>Start (seconds)<input type="number" id="trS" min="0" step="0.1" value="' + st0 + '"></label>'));
      b.appendChild(U.el('div', 'row', '<label>End (seconds, 0 for the end of the file)<input type="number" id="trE" min="0" step="0.1" value="' + en0 + '"></label>'));
      var bar = U.el('div', 'mbar'), ok = U.el('button', 'pri', 'OK'), cn = U.el('button', null, 'Cancel');
      ok.onclick = function () {
        var s0 = Math.max(0, +document.getElementById('trS').value || 0), e0 = Math.max(0, +document.getElementById('trE').value || 0); close();
        App.mutate(function () {
          var m = sel.getElementsByTagNameNS('*', 'media')[0]; if (!m) return false;
          var old = m.getElementsByTagNameNS('*', 'trim')[0]; if (old) old.parentNode.removeChild(old);
          if (s0 || e0) { var t = m.ownerDocument.createElementNS('http://schemas.microsoft.com/office/powerpoint/2010/main', 'p14:trim'); if (s0) t.setAttribute('st', Math.round(s0 * 1000)); if (e0) t.setAttribute('end', Math.round(e0 * 1000)); m.appendChild(t); }
          S.pkg.touch(m.ownerDocument);
        });
        App.redrawAll(); App.select([sel]);
      };
      cn.onclick = close; bar.appendChild(ok); bar.appendChild(cn); b.appendChild(bar);
    });
  }
  RB.tabs.playback = function () {
    var cur = function () { var r = mediaEntry(false); return r && r.e; };
    var isVid = function () { var n = App.curMedia && App.curMedia(); return !!(n && n.getElementsByTagNameNS('*', 'videoFile').length); };
    var play = RB.btn('Play', null, function () { var el = S.sel[0] && document.querySelector('#stage .shp.av video, #stage .shp.av audio'); var n = S.sel[0], sp = n && spidOf(n); var all = $('stage').querySelectorAll('.shp'); for (var i = 0; i < all.length; i++) { if (all[i].__node === n) { var m = all[i].querySelector('video,audio'); if (m) { if (m.paused) m.play(); else m.pause(); } } } }, { big: true, glyph: '\u25B6' });
    var trim = RB.btn('Trim', null, mediaTrim, { big: true, glyph: '\u2702' });
    var vol = RB.btn('Volume', null, function (b) { var e = cur(); U.menu(b, [['Mute', 0], ['Low', 25], ['Medium', 50], ['High', 100]].map(function (v) { return { t: v[0], on: e ? (e.mo.vol === v[1]) : v[1] === 100, fn: function () { mediaSet(null, { vol: v[1] }); applyVol(v[1]); } }; })); }, { big: true, car: true, glyph: '\u266A' });
    function applyVol(v) { var n = S.sel[0], all = $('stage').querySelectorAll('.shp'); for (var i = 0; i < all.length; i++) if (all[i].__node === n) { var m = all[i].querySelector('video,audio'); if (m) m.volume = v / 100; } }
    var st = RB.sel([['click', 'On Click'], ['after', 'Automatically'], ['with', 'With Previous']], 'click', function (v) { mediaSet({ node: v }); });
    RB.onState(function () { var e = cur(); st.value = e ? e.node : 'click'; });
    var loop = RB.btn('Loop until Stopped', null, function () { var e = cur(); mediaSet(null, { loop: !(e && e.mo.loop) }); }, { glyph: '\u21BB', on: function () { var e = cur(); return !!(e && e.mo.loop); } });
    var hide = RB.btn('Hide While Not Playing', null, function () { var e = cur(); mediaSet(null, { hide: !(e && e.mo.hide) }); }, { glyph: '\u25CC', on: function () { var e = cur(); return !!(e && e.mo.hide); }, en: isVid });
    var rew = RB.btn('Rewind after Playing', null, function () { var e = cur(); mediaSet(null, { rewind: !(e && e.mo.rewind) }); }, { glyph: '\u21A9', on: function () { var e = cur(); return !!(e && e.mo.rewind); } });
    return [RB.grp('Preview', [play]), RB.grp('Editing', [trim]), RB.grp('Options', [vol, RB.col([RB.row([RB.lab ? RB.lab('Start') : U.el('span', null, 'Start'), st]), loop, hide, rew])])];
  };
})(window);
