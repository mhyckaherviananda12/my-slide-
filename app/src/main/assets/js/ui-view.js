// Selection Pane, Outline View, Section slide, gaya bullet dan penomoran, simpan skala autofit.
(function (g) {
  'use strict';
  var U = g.UI, $ = U.$, App = g.App, S = App.S, E = g.OXE, X = g.OX, C = g.OXC, RB = App.RB, kid = C.kid, kids = C.kids, at = C.at, atn = C.atn, esc = U.esc;
  var btn = RB.btn, grp = RB.grp, row = RB.row, col = RB.col;
  var NS14 = 'http://schemas.microsoft.com/office/powerpoint/2010/main', SEC_URI = '{521415D9-36F7-43E2-AB2F-B90AF26B5E84}';

  // ================= Selection Pane =================
  function cnvOf(n) { var nv = X.nvOf(n); return nv && kid(nv, 'cNvPr'); }
  function typeName(n) { var l = n.localName; if (l === 'pic') return n.getElementsByTagNameNS('*', 'videoFile').length ? 'Video' : n.getElementsByTagNameNS('*', 'audioFile').length ? 'Audio' : 'Picture'; if (l === 'graphicFrame') return n.getElementsByTagNameNS(C.NSMAP.a, 'tbl').length ? 'Table' : 'Chart'; if (l === 'grpSp') return 'Group'; if (l === 'cxnSp') return 'Line'; var ph = X.phOf ? X.phOf(n) : null; return ph ? 'Placeholder' : 'Shape'; }
  var pane = null;
  function paneEl() {
    if (pane) return pane;
    pane = U.el('aside', 'selpane'); pane.id = 'selPane'; pane.hidden = true;
    pane.innerHTML = '<div class="sphd"><b>Selection</b><button class="spx" title="Close">✕</button></div><div class="spbar"><button data-a="show">Show All</button><button data-a="hide">Hide All</button><button data-a="up" title="Bring Forward">▲</button><button data-a="down" title="Send Backward">▼</button></div><div class="splist"></div>';
    $('work').appendChild(pane);
    pane.querySelector('.spx').onclick = function () { pane.hidden = true; if (S.fit) App.fitStage(); };
    pane.querySelector('.spbar').onclick = function (e) { var a = e.target.dataset.a; if (!a) return; if (a === 'up' || a === 'down') { if (S.sel.length) App.reorder(a); fill(); return; } var list = App.shapes(); App.mutate(function () { list.forEach(function (n) { var c = cnvOf(n); if (!c) return; if (a === 'hide') c.setAttribute('hidden', '1'); else c.removeAttribute('hidden'); S.pkg.touch(n); }); }); App.select([]); App.renderStage(); App.refreshThumb(); fill(); };
    return pane;
  }
  function fill() {
    if (!pane || pane.hidden || !S.pkg) return;
    var box = pane.querySelector('.splist'); box.innerHTML = '';
    var list = App.shapes().slice().reverse();
    if (!list.length) { box.appendChild(U.el('div', 'spempty', 'No objects on this slide.')); return; }
    list.forEach(function (n) {
      var c = cnvOf(n), hid = c && at(c, 'hidden') === '1', r = U.el('div', 'sprow' + (S.sel.indexOf(n) >= 0 ? ' on' : '') + (hid ? ' hid' : ''));
      var nm = U.el('span', 'spname', esc(at(c, 'name', typeName(n)))); nm.title = typeName(n);
      var eye = U.el('button', 'speye', hid ? '◌' : '👁'); eye.title = hid ? 'Show' : 'Hide';
      var ren = U.el('button', 'spren', '✎'); ren.title = 'Rename';
      r.appendChild(nm); r.appendChild(ren); r.appendChild(eye);
      nm.onclick = function () { if (hid) { U.toast('Show the object first to select it'); return; } App.select([n]); fill(); };
      eye.onclick = function () { App.mutate(function () { if (hid) c.removeAttribute('hidden'); else c.setAttribute('hidden', '1'); S.pkg.touch(n); }); if (!hid) App.select(S.sel.filter(function (x) { return x !== n; })); App.renderStage(); App.refreshThumb(); fill(); };
      ren.onclick = function () {
        var inp = U.el('input'); inp.value = at(c, 'name', ''); inp.className = 'spedit'; r.replaceChild(inp, nm); inp.focus(); inp.select();
        var done = function () { var v = inp.value.trim(); if (v && v !== at(c, 'name', '')) App.mutate(function () { c.setAttribute('name', v); S.pkg.touch(n); }); fill(); };
        inp.onblur = done; inp.onkeydown = function (e) { if (e.key === 'Enter') inp.blur(); if (e.key === 'Escape') { inp.value = at(c, 'name', ''); inp.blur(); } };
      };
      box.appendChild(r);
    });
  }
  App.selectionPane = function () { var p = paneEl(); p.hidden = !p.hidden; fill(); if (S.fit) setTimeout(App.fitStage, 30); };
  ['sel', 'slide', 'mut', 'doc'].forEach(function (ev) { App.on(ev, fill); });

  // ================= mutate: event 'mut' dan normalisasi section =================
  var oMut = App.mutate;
  App.mutate = function (fn, o) { var r = oMut(function () { var x = fn(); if (x !== false) { try { normSections(); } catch (e) { console.error(e); } } return x; }, o); if (r) App.emit('mut'); return r; };
  ['undo', 'redo'].forEach(function (k) { var f = App[k]; App[k] = function () { f(); App.emit('mut'); }; });

  // ================= Sections =================
  function presDoc() { return S.pkg.xml('ppt/presentation.xml'); }
  function secLst(create) {
    var d = presDoc(), root = d.documentElement, ext = null;
    kids(kid(root, 'extLst'), 'ext').forEach(function (e) { if (at(e, 'uri') === SEC_URI) ext = e; });
    var l = ext && kid(ext, 'sectionLst'); if (l || !create) return l;
    var el = kid(root, 'extLst'); if (!el) { el = C.fromXml(d, '<p:extLst/>'); root.appendChild(el); }
    ext = C.fromXml(d, '<p:ext uri="' + SEC_URI + '"><p14:sectionLst xmlns:p14="' + NS14 + '"/></p:ext>'); el.insertBefore(ext, el.firstChild);
    return kid(ext, 'sectionLst');
  }
  function slideIds() { return kids(kid(presDoc().documentElement, 'sldIdLst'), 'sldId').map(function (e) { return at(e, 'id'); }); }
  function guid() { var h = '0123456789ABCDEF', s = ''; for (var i = 0; i < 32; i++) s += h[Math.floor(Math.random() * 16)]; return '{' + s.slice(0, 8) + '-' + s.slice(8, 12) + '-' + s.slice(12, 16) + '-' + s.slice(16, 20) + '-' + s.slice(20) + '}'; }
  function readSecs() { var l = secLst(false); if (!l) return null; return kids(l, 'section').map(function (s) { return { el: s, name: at(s, 'name', 'Section'), ids: kids(kid(s, 'sldIdLst'), 'sldId').map(function (e) { return at(e, 'id'); }) }; }); }
  function normSections() {
    var l = secLst(false); if (!l || !S.pkg) return; var d = presDoc(), ids = slideIds(), secs = readSecs(); if (!secs.length) return;
    var key = -1;
    secs.forEach(function (s) { var ex = s.ids.filter(function (i) { return ids.indexOf(i) >= 0; }).sort(function (a, b) { return ids.indexOf(a) - ids.indexOf(b); }); s.start = ex[0] || null; s.key = s.start ? ids.indexOf(s.start) : key + 0.001; key = s.key; });
    secs.sort(function (a, b) { return a.key - b.key; });
    var cur = secs[0]; secs.forEach(function (s) { s.out = []; });
    ids.forEach(function (id) { var st = secs.filter(function (s) { return s.start === id; })[0]; if (st) cur = st; cur.out.push(id); });
    var changed = false;
    secs.forEach(function (s) { if (s.out.join() !== s.ids.join()) changed = true; });
    if (!changed && kids(l, 'section').every(function (e, i) { return e === secs[i].el; })) return;
    secs.forEach(function (s) { var sl = kid(s.el, 'sldIdLst'); if (!sl) { sl = C.fromXml(d, '<p14:sldIdLst xmlns:p14="' + NS14 + '"/>'); s.el.appendChild(sl); } kids(sl).forEach(function (k) { sl.removeChild(k); }); s.out.forEach(function (id) { sl.appendChild(C.fromXml(d, '<p14:sldId xmlns:p14="' + NS14 + '" id="' + id + '"/>')); }); l.appendChild(s.el); });
    S.pkg.touch(d);
  }
  App.sections = function () { if (!S.pkg) return null; var ss = readSecs(); if (!ss) return null; var ids = slideIds(); return ss.map(function (s) { return { name: s.name, slides: s.ids.map(function (i) { return ids.indexOf(i); }).filter(function (i) { return i >= 0; }) }; }); };
  function secOfSlide(i) { var ss = App.sections(); if (!ss) return -1; for (var k = 0; k < ss.length; k++) if (ss[k].slides.indexOf(i) >= 0) return k; return -1; }
  function addSection(name) {
    var i = S.cur, ids = slideIds(), sid = ids[i], d = presDoc();
    App.mutate(function () {
      var l = secLst(false);
      if (!l) { l = secLst(true); l.appendChild(C.fromXml(d, '<p14:section xmlns:p14="' + NS14 + '" name="Default Section" id="' + guid() + '"><p14:sldIdLst>' + ids.map(function (x) { return '<p14:sldId id="' + x + '"/>'; }).join('') + '</p14:sldIdLst></p14:section>')); if (i === 0) { kids(l, 'section')[0].setAttribute('name', name); S.pkg.touch(d); return; } }
      var secs = readSecs(), k = secOfSlide(i), host = secs[k];
      if (host && host.ids[0] === sid) { U.toast('A section already starts at this slide'); return false; }
      var moved = host ? host.ids.slice(host.ids.indexOf(sid)) : [];
      var ns = C.fromXml(d, '<p14:section xmlns:p14="' + NS14 + '" name="' + esc(name) + '" id="' + guid() + '"><p14:sldIdLst>' + moved.map(function (x) { return '<p14:sldId id="' + x + '"/>'; }).join('') + '</p14:sldIdLst></p14:section>');
      if (host) { kids(kid(host.el, 'sldIdLst'), 'sldId').forEach(function (e) { if (moved.indexOf(at(e, 'id')) >= 0) e.parentNode.removeChild(e); }); l.insertBefore(ns, host.el.nextSibling); } else l.appendChild(ns);
      S.pkg.touch(d);
    });
    App.rebuildThumbs();
  }
  function renameSection(k, name) { var secs = readSecs(); if (!secs || !secs[k]) return; App.mutate(function () { secs[k].el.setAttribute('name', name); S.pkg.touch(presDoc()); }); App.rebuildThumbs(); }
  function removeSection(k) {
    var secs = readSecs(); if (!secs || !secs[k]) return;
    App.mutate(function () {
      var l = secLst(false); if (secs.length === 1) { removeAllRaw(); return; }
      var into = secs[k - 1] || secs[k + 1], sl = kid(into.el, 'sldIdLst');
      secs[k].ids.forEach(function (id) { var e = C.fromXml(presDoc(), '<p14:sldId xmlns:p14="' + NS14 + '" id="' + id + '"/>'); if (into === secs[k - 1]) sl.appendChild(e); else sl.insertBefore(e, sl.firstChild); });
      l.removeChild(secs[k].el); S.pkg.touch(presDoc());
    });
    App.rebuildThumbs();
  }
  function removeAllRaw() { var d = presDoc(), el = kid(d.documentElement, 'extLst'); kids(el, 'ext').forEach(function (e) { if (at(e, 'uri') === SEC_URI) el.removeChild(e); }); if (el && !kids(el).length) el.parentNode.removeChild(el); S.pkg.touch(d); }
  App.sectionFx = { add: addSection, rename: renameSection, remove: removeSection, removeAll: function () { App.mutate(removeAllRaw); App.rebuildThumbs(); } };
  function askName(title, val, cb) {
    U.modal(function (b, close) {
      b.appendChild(U.el('h3', null, esc(title))); var i = U.el('input'); i.value = val; i.style.cssText = 'width:100%;box-sizing:border-box'; b.appendChild(i);
      var bt = U.el('div', 'btns'), c = U.el('button', 'btn', 'Cancel'), o = U.el('button', 'btn pri', title === 'Rename Section' ? 'Rename' : 'Add');
      c.onclick = close; o.onclick = function () { var v = i.value.trim(); close(); if (v) cb(v); }; i.onkeydown = function (e) { if (e.key === 'Enter') o.click(); };
      bt.appendChild(c); bt.appendChild(o); b.appendChild(bt); setTimeout(function () { i.focus(); i.select(); }, 50);
    });
  }
  function sectionMenu(anchor) {
    var k = secOfSlide(S.cur), ss = App.sections();
    U.menu(anchor, [{ t: 'Add Section…', fn: function () { askName('Add Section', 'Untitled Section', addSection); } }].concat(k >= 0 ? [{ t: 'Rename Section…', fn: function () { askName('Rename Section', ss[k].name, function (v) { renameSection(k, v); }); } }, { t: 'Remove Section', fn: function () { removeSection(k); } }, { t: 'Remove All Sections', fn: App.sectionFx.removeAll }] : []));
  }
  var collapsed = {};
  var oThumbs = App.rebuildThumbs;
  App.rebuildThumbs = function () {
    oThumbs(); if (S.masterView) return;
    var ss = App.sections(); if (!ss) return; var box = $('thumbs'), ths = box.querySelectorAll('.th');
    ss.forEach(function (s, k) {
      var first = s.slides.length ? ths[Math.min.apply(null, s.slides)] : null, hd = U.el('div', 'sechd' + (collapsed[s.name] ? ' col' : ''), '<span class="car">▾</span><span class="nm">' + esc(s.name) + '</span><span class="cnt">' + s.slides.length + '</span>');
      if (first) box.insertBefore(hd, first); else { var nxt = null; for (var j = k + 1; j < ss.length && !nxt; j++) if (ss[j].slides.length) nxt = ths[Math.min.apply(null, ss[j].slides)]; box.insertBefore(hd, nxt); }
      if (collapsed[s.name]) s.slides.forEach(function (i) { if (ths[i]) ths[i].classList.add('seccol'); });
      hd.querySelector('.car').onclick = function (e) { e.stopPropagation(); collapsed[s.name] = !collapsed[s.name]; App.rebuildThumbs(); };
      hd.querySelector('.nm').onclick = function (e) { e.stopPropagation(); U.menu(hd, [{ h: s.name }, { t: 'Rename Section…', fn: function () { askName('Rename Section', s.name, function (v) { renameSection(k, v); }); } }, { t: 'Remove Section', fn: function () { removeSection(k); } }, { t: collapsed[s.name] ? 'Expand' : 'Collapse', fn: function () { collapsed[s.name] = !collapsed[s.name]; App.rebuildThumbs(); } }]); };
    });
  };

  // ================= Outline View =================
  function phSp(path, kind) {
    var d = S.pkg.xml(path), found = null;
    kids(E.tree(d)).some(function (sp) { if (sp.localName !== 'sp') return false; var ph = X.phOf(sp); if (!ph) return false; var t = at(ph, 'type', 'obj'); if (kind === 'title' ? /^(title|ctrTitle)$/.test(t) : /^(body|obj|subTitle)$/.test(t)) { found = sp; return true; } return false; });
    return found;
  }
  function ensurePh(path, kind) {
    var sp = phSp(path, kind); if (sp) return sp;
    var lr = S.pkg.relOfType(path, 'slideLayout')[0], ld = lr && S.pkg.xml(lr.target), lsp = null;
    if (ld) kids(E.tree(ld)).some(function (x) { if (x.localName !== 'sp') return false; var ph = X.phOf(x); if (!ph) return false; var t = at(ph, 'type', 'obj'); if (kind === 'title' ? /^(title|ctrTitle)$/.test(t) : /^(body|obj|subTitle)$/.test(t)) { lsp = x; return true; } return false; });
    if (!lsp) return null;
    var ph = X.phOf(lsp), d = S.pkg.xml(path), id = E.nextShapeId(d), t = at(ph, 'type', 'obj');
    return E.addNode(S.pkg, path, '<p:sp><p:nvSpPr><p:cNvPr id="' + id + '" name="' + (kind === 'title' ? 'Title' : 'Content Placeholder') + ' ' + id + '"/><p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr><p:nvPr><p:ph' + (t !== 'obj' ? ' type="' + t + '"' : '') + (at(ph, 'idx') != null ? ' idx="' + at(ph, 'idx') + '"' : '') + '/></p:nvPr></p:nvSpPr><p:spPr/><p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:endParaRPr lang="en-US"/></a:p></p:txBody></p:sp>');
  }
  function phLines(path, kind) { var sp = phSp(path, kind); if (!sp) return null; return E.paragraphsOf(sp).map(function (p) { var pp = kid(p, 'pPr'), lv = pp ? atn(pp, 'lvl', 0) : 0; return new Array(lv + 1).join('\t') + X.textOf(p); }); }
  function setPhLines(path, kind, lines) {
    var sp = ensurePh(path, kind); if (!sp) return false;
    var tb = kid(sp, 'txBody'), d = sp.ownerDocument, old = E.paragraphsOf(sp), rp0 = null;
    old.some(function (p) { var r = kid(p, 'r'); if (r && kid(r, 'rPr')) { rp0 = kid(r, 'rPr').cloneNode(true); return true; } return false; });
    var oldPPr = old.map(function (p) { return kid(p, 'pPr'); });
    old.forEach(function (p) { tb.removeChild(p); });
    lines.forEach(function (ln, i) {
      var m = /^(\t*)(.*)$/.exec(ln), lv = Math.min(8, m[1].length), text = m[2];
      var p = C.fromXml(d, '<a:p/>'), pp = oldPPr[i] ? oldPPr[i].cloneNode(true) : null;
      if (pp) { if (lv) pp.setAttribute('lvl', lv); else pp.removeAttribute('lvl'); p.appendChild(pp); } else if (lv) p.appendChild(C.fromXml(d, '<a:pPr lvl="' + lv + '"/>'));
      if (text) { var r = C.fromXml(d, '<a:r><a:t></a:t></a:r>'); var rp = rp0 ? rp0.cloneNode(true) : C.fromXml(d, '<a:rPr lang="en-US" dirty="0"/>'); r.insertBefore(rp, r.firstChild); kid(r, 't').textContent = text; p.appendChild(r); }
      else p.appendChild(C.fromXml(d, '<a:endParaRPr lang="en-US" dirty="0"/>'));
      tb.appendChild(p);
    });
    S.pkg.touch(sp); return true;
  }
  App.outlineText = { get: phLines, set: setPhLines };
  var ol = null;
  function outlineEl() {
    if (ol) return ol; ol = U.el('div', 'outline'); ol.id = 'outline'; ol.hidden = true; $('stageWrap').appendChild(ol); return ol;
  }
  function buildOutline() {
    var box = outlineEl(); box.innerHTML = ''; var ps = E.slidePaths(S.pkg);
    box.appendChild(U.el('p', 'olhint', 'Outline View. Type the title and points of each slide. Start a point with Tab to indent it. Changes are saved when you leave a field.'));
    ps.forEach(function (p, i) {
      var it = U.el('div', 'olitem' + (i === S.cur ? ' on' : '')), num = U.el('button', 'olnum', String(i + 1)); num.title = 'Open slide ' + (i + 1);
      var tt = U.el('input', 'oltitle'); tt.value = (phLines(p, 'title') || []).join(' '); tt.placeholder = 'Slide title';
      var bl = phLines(p, 'body'), body = null;
      it.appendChild(num); var right = U.el('div', 'olright'); right.appendChild(tt); it.appendChild(right);
      if (bl !== null || phSp(p, 'title') && S.pkg.relOfType(p, 'slideLayout').length) {
        body = U.el('textarea', 'olbody'); body.value = (bl || []).join('\n'); body.placeholder = 'Points (one per line)'; body.rows = Math.max(2, (bl || []).length + 1); right.appendChild(body);
        body.onkeydown = function (e) { if (e.key === 'Tab') { e.preventDefault(); var s0 = body.selectionStart, v = body.value, ls = v.lastIndexOf('\n', s0 - 1) + 1; if (e.shiftKey) { if (v[ls] === '\t') { body.value = v.slice(0, ls) + v.slice(ls + 1); body.selectionStart = body.selectionEnd = Math.max(ls, s0 - 1); } } else { body.value = v.slice(0, ls) + '\t' + v.slice(ls); body.selectionStart = body.selectionEnd = s0 + 1; } } };
        body.oninput = function () { body.rows = Math.max(2, body.value.split('\n').length + 1); };
        body.onchange = function () { var lines = body.value.replace(/\s+$/, '').split('\n'); App.mutate(function () { return setPhLines(p, 'body', lines); }); App.refreshThumb && refreshThumbAt(i); };
      }
      tt.onchange = function () { App.mutate(function () { return setPhLines(p, 'title', [tt.value.replace(/\n/g, ' ')]); }); refreshThumbAt(i); };
      tt.onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); if (body) body.focus(); else tt.blur(); } };
      num.onclick = function () { App.setView('normal'); App.showSlide(i); };
      box.appendChild(it);
    });
    var add = U.el('button', 'btn oladd', '+ New Slide'); add.onclick = function () { App.showSlide(ps.length - 1); App.newSlide(); buildOutline(); var t = box.querySelectorAll('.oltitle'); var last = t[t.length - 1]; if (last) { last.focus(); last.scrollIntoView({ block: 'center' }); } }; box.appendChild(add);
  }
  function refreshThumbAt(i) { var t = $('thumbs').querySelectorAll('.th')[i]; if (t) try { App.drawPreview(t.querySelector('.pv'), E.slidePaths(S.pkg)[i], 150, i + 1); } catch (e) { } if (i === S.cur) App.renderStage(); }
  var oSet = App.setView;
  App.setView = function (v) {
    if (v === 'outline') { if (S.editing) App.commitEdit(); oSet('normal'); S.view = 'outline'; outlineEl().hidden = false; buildOutline(); document.querySelectorAll('.status .view').forEach(function (b) { b.classList.remove('on'); }); return; }
    if (ol) ol.hidden = true; oSet(v);
  };
  document.querySelectorAll('.status .view').forEach(function (b) { b.addEventListener('click', function () { if (ol) ol.hidden = true; }); });
  App.on('doc', function () { if (ol) ol.hidden = true; if (pane) pane.hidden = true; });

  // ================= gaya bullet dan penomoran =================
  var BUL = [['none', 'None', ''], ['•|Arial', 'Filled Round', '•'], ['o|Courier New', 'Hollow Round', '○'], ['§|Wingdings', 'Filled Square', '▪'], ['q|Wingdings', 'Hollow Square', '❑'], ['v|Wingdings', 'Star', '❖'], ['Ø|Wingdings', 'Arrow', '➢'], ['ü|Wingdings', 'Check Mark', '✓'], ['–|Arial', 'Dash', '–']];
  var NUM = [['none', 'None', ''], ['arabicPeriod', '1. 2. 3.', '1.'], ['arabicParenR', '1) 2) 3)', '1)'], ['romanUcPeriod', 'I. II. III.', 'I.'], ['romanLcPeriod', 'i. ii. iii.', 'i.'], ['alphaUcPeriod', 'A. B. C.', 'A.'], ['alphaLcParenR', 'a) b) c)', 'a)'], ['alphaLcPeriod', 'a. b. c.', 'a.']];
  function bulletMenu(anchor, num) {
    var L = num ? NUM : BUL;
    U.openPop(anchor, function (p, close) {
      p.appendChild(U.el('h4', null, num ? 'Numbering Library' : 'Bullet Library'));
      var gr = U.el('div'); gr.style.cssText = 'display:grid;grid-template-columns:repeat(3,72px);gap:6px;padding:4px 8px';
      L.forEach(function (b) { var x = U.el('button', 'bulcell', b[0] === 'none' ? '<span style="font-size:12px">None</span>' : '<span style="font-size:22px">' + esc(b[2]) + '</span>' + (num ? '' : '') + '<i></i>'); x.title = b[1]; x.style.cssText = 'height:56px;background:#f7f7f7;color:#222;border-radius:4px;display:flex;align-items:center;justify-content:center;gap:4px'; x.onclick = function () { close(); applyBullet(b[0], num); }; gr.appendChild(x); });
      p.appendChild(gr);
    });
  }
  function applyBullet(v, num) {
    if (v === 'none') return App.format(null, { bu: 'none' });
    if (num) return App.format(null, { bu: 'num', buNum: v });
    var a = v.split('|'); App.format(null, { bu: 'char', buChar: a[0], buFont: a[1] });
  }
  App.applyBullet = applyBullet;

  // ================= simpan skala autofit (fontScale) agar PowerPoint menampilkan ukuran yang sama =================
  var afT = 0;
  function persistFit() {
    clearTimeout(afT);
    afT = setTimeout(function () {
      if (!S.pkg || !S.r || S.editing) return;
      Array.prototype.forEach.call(document.querySelectorAll('#stage .tx[data-autofit]'), function (box) {
        if (box.__fit == null || box.__prompt) return; var sp = box.__sp; if (!sp || sp.localName !== 'sp') return;
        var bp = C.pth(sp, 'txBody/bodyPr'), af = bp && kid(bp, 'normAutofit'); if (!af) return;
        var want = box.__fit >= 0.999 ? 100000 : Math.max(25000, Math.floor(box.__fit * 40) * 2500), cur = atn(af, 'fontScale', 100000);
        var ok2 = cur / 1e5 <= box.__fit + 0.001 && cur / 1e5 >= box.__fit - 0.1; // nilai tersimpan masih muat dan tidak terlalu kecil
        if (want !== cur && !ok2) { if (want === 100000) af.removeAttribute('fontScale'); else af.setAttribute('fontScale', want); S.pkg.touch(sp); S.dirty = true; }
      });
    }, 120);
  }
  App.on('mut', persistFit);

  // ================= pemasangan ke ribbon =================
  var oHome = RB.tabs.home;
  RB.tabs.home = function () {
    var gs = oHome();
    gs.forEach(function (gr) {
      var lbl = gr.querySelector && gr.querySelector('.gl'); if (!lbl) return;
      if (lbl.textContent === 'Slide') { var c = gr.querySelector('.items > div:last-child') || gr.querySelector('.items'); c.appendChild(btn('Section', null, sectionMenu, { sm: true, car: true, glyph: '§', title: 'Section' })); }
      if (lbl.textContent === 'Paragraph') {
        Array.prototype.forEach.call(gr.querySelectorAll('button'), function (b) {
          if (b.title === 'Bullets' || b.title === 'Numbering') { var nb = b.title === 'Numbering', car = btn('', null, function (x) { bulletMenu(x, nb); }, { sm: true, car: true, title: nb ? 'Numbering Library' : 'Bullet Library' }); car.style.minWidth = '16px'; b.parentNode.insertBefore(car, b.nextSibling); }
        });
      }
    });
    return gs;
  };
  var oView = RB.tabs.view;
  RB.tabs.view = function () {
    var gs = oView();
    var pv = gs[0] && gs[0].querySelector('.items'); if (pv) { pv.appendChild(btn('Outline View', null, function () { App.setView(S.view === 'outline' ? 'normal' : 'outline'); }, { big: true, glyph: '☰', on: function () { return S.view === 'outline'; } })); }
    gs.push(grp('Panes', [btn('Selection Pane', null, App.selectionPane, { big: true, glyph: '⧉', on: function () { return pane && !pane.hidden; } })]));
    return gs;
  };
})(window);
