// Tampilan Slide Master: tab kontekstual, tata letak, placeholder, dan keluar dari tampilan.
(function (g) {
  'use strict';
  var U = g.UI, $ = U.$, App = g.App, S = App.S, E = g.OXE, M = g.OXM, RB = App.RB, esc = U.esc, btn = RB.btn, grp = RB.grp;
  var base = {}, backTo = 0;
  function cur() { return App.curPath(); }
  function onMaster() { return M.isMaster(cur()); }
  App.openMaster = function () {
    if (!S.pkg || S.masterView) return; if (S.editing) App.commitEdit(); if (S.view !== 'normal') App.setView('normal');
    var lr = S.pkg.relOfType(cur(), 'slideLayout')[0], lay = lr && lr.target; backTo = S.cur; base = {};
    S.masterView = true; document.body.classList.add('mv'); S.cur = Math.max(0, App.masterPaths().indexOf(lay));
    App.rebuildThumbs(); App.showSlide(S.cur, true); RB.show('smaster'); if (S.fit) App.fitStage();
  };
  App.closeMaster = function () {
    if (!S.masterView) return; if (S.editing) App.commitEdit(); S.masterView = false; document.body.classList.remove('mv');
    S.cur = Math.min(backTo, App.paths().length - 1); App.rebuildThumbs(); App.showSlide(S.cur, true); RB.show('view'); if (S.fit) App.fitStage();
  };
  // nilai awal dicatat sebelum disunting supaya hanya perubahan baru yang dipindah ke gaya
  function note() { if (S.masterView && cur() && !base[cur()]) base[cur()] = M.baseline(S.pkg, cur()); }
  App.on('slide', note);
  App.masterHoist = function () { var p = cur(); if (!p) return; if (!base[p]) base[p] = M.baseline(S.pkg, p); if (M.hoist(S.pkg, p, base[p])) S.pkg.themes = {}; };
  function go(path) { App.rebuildThumbs(); App.showSlide(Math.max(0, App.masterPaths().indexOf(path)), true); RB.refresh(); }
  function again() { App.redrawAll(); RB.refresh(); }
  App.masterOp = function (op) {
    var p = cur(), np = null, msg = null, i = S.cur;
    if (op === 'new') { App.mutate(function () { np = M.addLayout(S.pkg, p); }); go(np); return np; }
    if (op === 'dup') { if (onMaster()) { U.toast('Select a layout to duplicate'); return null; } App.mutate(function () { np = M.dupLayout(S.pkg, p); }); go(np); return np; }
    App.mutate(function () { msg = M.delLayout(S.pkg, p); return msg ? false : true; });
    if (msg) { U.toast(msg); return false; }
    App.rebuildThumbs(); App.showSlide(Math.min(i, App.masterPaths().length - 1), true); U.toast('Layout deleted', 'Undo', App.undo); return true;
  };
  function renameDialog() {
    U.modal(function (b, close) {
      b.appendChild(U.el('h3', null, onMaster() ? 'Rename Theme' : 'Rename Layout')); var i = U.el('input'); i.id = 'mvName'; i.value = onMaster() ? '' : M.nameOf(S.pkg, cur()); i.style.cssText = 'width:100%;box-sizing:border-box'; b.appendChild(i);
      var bt = U.el('div', 'btns'), c = U.el('button', 'btn', 'Cancel'), o = U.el('button', 'btn pri', 'Rename'); c.onclick = close;
      o.onclick = function () { var v = i.value.trim(); close(); if (v) { App.mutate(function () { M.rename(S.pkg, cur(), v); }); App.showSlide(S.cur, true); } };
      i.onkeydown = function (e) { if (e.key === 'Enter') o.click(); }; bt.appendChild(c); bt.appendChild(o); b.appendChild(bt); setTimeout(function () { i.focus(); i.select(); }, 50);
    });
  }
  function phMenu(a) {
    if (onMaster()) { U.menu(a, [{ h: 'Master Layout' }].concat([['title', 'Title'], ['body', 'Text'], ['dt', 'Date'], ['sldNum', 'Slide Number'], ['ftr', 'Footer']].map(function (t) { return { t: t[1] + (M.hasPh(S.pkg, cur(), t[0]) ? ' (shown)' : ''), fn: function () { if (M.hasPh(S.pkg, cur(), t[0])) { U.toast(t[1] + ' is already on the master'); return; } App.mutate(function () { M.addPh(S.pkg, cur(), t[0]); }); again(); } }; }))); return; }
    U.menu(a, [{ h: 'Insert Placeholder' }].concat([['obj', 'Content'], ['body', 'Text'], ['pic', 'Picture'], ['chart', 'Chart'], ['tbl', 'Table'], ['media', 'Media']].map(function (t) { return { t: t[1], fn: function () { App.insertPlaceholder(t[0]); } }; })));
  }
  App.insertPlaceholder = function (type) { var n = null; App.mutate(function () { n = M.addPh(S.pkg, cur(), type); }); again(); App.select([n]); return n; };
  function tog(types) { return function () { if (onMaster()) { U.toast('Select a layout first'); return; } App.mutate(function () { M.togglePh(S.pkg, cur(), types); }); again(); }; }
  function hidBg() { return !onMaster() && S.pkg.xml(cur()).documentElement.getAttribute('showMasterSp') === '0'; }
  RB.tabs.smaster = function () {
    var de = RB.tabs.design(), pick = de.filter(function (x) { var l = x.querySelector && x.querySelector('.gl'); return l && /^(Themes|Fit)$/.test(l.textContent); });
    return [
      grp('Edit Master', [btn('Insert Layout', 'master', function () { App.masterOp('new'); }, { big: true }), btn('Duplicate', 'dup', function () { App.masterOp('dup'); }, { big: true, en: function () { return !onMaster(); } }), btn('Rename', 'textbox', renameDialog, { big: true }), btn('Delete', 'trash', function () { App.masterOp('del'); }, { big: true, en: function () { return !onMaster(); } })]),
      grp('Master Layout', [btn('Insert Placeholder', 'plus', phMenu, { big: true, car: true }), btn('Title', 'textbox', tog(['title']), { big: true, on: function () { return !!M.hasPh(S.pkg, cur(), 'title'); } }), btn('Footers', 'hash', tog(['dt', 'ftr', 'sldNum']), { big: true, on: function () { return !!M.hasPh(S.pkg, cur(), 'ftr') || !!M.hasPh(S.pkg, cur(), 'sldNum'); } }),
        btn('Hide Background Graphics', 'bg', function () { if (onMaster()) { U.toast('Select a layout first'); return; } var r = S.pkg.xml(cur()).documentElement, h = hidBg(); App.mutate(function () { if (h) r.removeAttribute('showMasterSp'); else r.setAttribute('showMasterSp', '0'); S.pkg.touch(r); }); again(); }, { big: true, on: hidBg })])
    ].concat(pick, [grp('Close', [btn('Close Master View', 'close', App.closeMaster, { big: true })])]);
  };
  RB.addContext({ id: 'smaster', label: 'Slide Master', before: 'home', test: function () { return !!S.masterView; } });
  var oV = RB.tabs.view;
  RB.tabs.view = function () { var gs = oV.apply(this, arguments); gs.splice(1, 0, grp('Master Views', [btn('Slide Master', 'master', function () { if (S.masterView) App.closeMaster(); else App.openMaster(); }, { big: true, on: function () { return !!S.masterView; } })])); return gs; };
  var oP = App.present; App.present = function () { App.closeMaster(); return oP.apply(this, arguments); };
})(window);
