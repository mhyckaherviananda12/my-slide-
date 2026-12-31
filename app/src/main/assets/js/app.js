// Layar awal, berkas terbaru, pembuatan of templat, pembukaan berkas, tombol kembali.
(function (g) {
  'use strict';
  var U = g.UI, $ = U.$, App = g.App, S = App.S, E = g.OXE, C = g.OXC;
  var MIME = 'application/vnd.openxmlformats-officedocument.presentationml.presentation,application/vnd.ms-powerpoint,application/octet-stream';
  var TPLS = [
    { n: 'Blank presentation', scheme: 'Office', bg: 'light1', col: '#ffffff', tx: '#222', ac: '#4472C4' },
    { n: 'Blue', scheme: 'Blue', bg: 'light1', col: '#ffffff', tx: '#17406D', ac: '#0F6FC6' },
    { n: 'Green', scheme: 'Green', bg: 'light2', col: '#E3DED1', tx: '#455F51', ac: '#549E39' },
    { n: 'Dark', scheme: 'Dark', bg: 'dark1', col: '#2F2F2F', tx: '#ffffff', ac: '#1C9FE2' },
    { n: 'Purple', scheme: 'Purple', bg: 'dark2', col: '#632E62', tx: '#ffffff', ac: '#9B57D3' },
    { n: 'Red', scheme: 'Red', bg: 'light1', col: '#ffffff', tx: '#505046', ac: '#E84C22' }
  ];
  var tab = 'recent', filter = '';

  function busy(on, t) { U.busy(on, t); }
  function fixTemplateType(pkg) {
    var d = pkg.xml('[Content_Types].xml'); if (!d) return;
    C.kids(d.documentElement, 'Override').forEach(function (o) { if (o.getAttribute('PartName') === '/ppt/presentation.xml' && /template\.main|macroEnabled/.test(o.getAttribute('ContentType'))) { o.setAttribute('ContentType', 'application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml'); pkg.touch(d); } });
  }
  function openBytes(bytes, name, id, fav, uri) {
    busy(true, 'Opening ' + (name || 'file') + '…');
    var head = bytes && bytes.length > 3 ? String.fromCharCode(bytes[0], bytes[1]) : '';
    if (head !== 'PK') { busy(false); U.modal(function (b, close) { b.appendChild(U.el('h3', null, 'Unsupported format')); b.appendChild(U.el('p', null, /\.ppt$/i.test(name || '') || head === '\xD0\xCF' ? 'Legacy .ppt files (PowerPoint 97–2003) cannot be opened yet. Open it in PowerPoint, choose Save As .pptx, then open it here again.' : 'This file is not a valid .pptx presentation.')); var bt = U.el('div', 'btns'), o = U.el('button', 'btn pri', 'OK'); o.onclick = close; bt.appendChild(o); b.appendChild(bt); }); return Promise.resolve(); }
    return C.Pkg.load(bytes).then(function (pkg) {
      if (!pkg.has('ppt/presentation.xml')) throw new Error('presentation.xml not found');
      fixTemplateType(pkg);
      if (!E.slidePaths(pkg).length && !E.layouts(pkg).length) throw new Error('The presentation contains no slides');
      name = String(name || 'Presentation').replace(/\.(pptx|ppsx|potx|pptm)$/i, '');
      var rec = id ? Promise.resolve() : (id = U.uid(), U.Store.put({ id: id, name: name, bytes: bytes, mod: Date.now(), fav: !!fav, size: bytes.length, uri: uri || null }).catch(function () { }));
      return rec.then(function () { return new Promise(function (res) { setTimeout(function () { App.openPackage(pkg, name, id, fav); S.uri = uri || null; busy(false); res(); }, 30); }); });
    }).catch(function (e) { busy(false); console.error(e); U.modal(function (b, close) { b.appendChild(U.el('h3', null, 'The file could not be opened')); b.appendChild(U.el('p', null, 'The file is damaged or is not a valid .pptx presentation (' + U.esc(e.message || e) + ').')); var bt = U.el('div', 'btns'), o = U.el('button', 'btn pri', 'OK'); o.onclick = close; bt.appendChild(o); b.appendChild(bt); }); });
  }
  function openFile() { Native.openFile(MIME).then(function (f) { if (f) openBytes(f.bytes, f.name, null, false, f.uri); }); }
  function newFromTemplate(t) {
    busy(true, 'Creating presentation…');
    return E.newDeck().then(function (pkg) {
      E.setThemeColors(pkg, t.scheme); if (t.bg !== 'light1') E.setBackgroundStyle(pkg, t.bg);
      var ls = E.layouts(pkg), ts = ls.filter(function (l) { return l.name === 'Title Slide'; })[0] || ls[0];
      E.addSlide(pkg, ts.path, -1);
      App.openPackage(pkg, 'Presentation1', null); S.dirty = true; busy(false); App.saveNow();
    }).catch(function (e) { busy(false); U.toast('Could not create: ' + e.message); });
  }

  // ---------- tampilan ----------
  function greeting() { var h = new Date().getHours(); return h < 11 ? 'Good morning' : h < 15 ? 'Good afternoon' : h < 18 ? 'Good evening' : 'Good night'; }
  function renderTpls() {
    var box = $('tpls'); box.innerHTML = '';
    TPLS.forEach(function (t) {
      var b = U.el('button', 'tpl', '<div class="pv" style="background:' + t.col + '"><div style="position:absolute;left:0;top:0;bottom:0;width:8px;background:' + t.ac + '"></div><div style="position:absolute;left:20px;top:22px;font:700 30px Carlito,sans-serif;color:' + t.tx + '">Aa</div><div style="position:absolute;left:20px;top:66px;width:70px;height:5px;background:' + t.ac + ';border-radius:3px"></div><div style="position:absolute;left:20px;top:78px;width:100px;height:4px;background:' + t.tx + ';opacity:.35;border-radius:2px"></div></div><span>' + U.esc(t.n) + '</span>');
      b.onclick = function () { newFromTemplate(t); }; box.appendChild(b);
    });
    var o = U.el('button', 'tpl', '<div class="pv" style="background:#262626;display:grid;place-items:center;color:#aaa">' + U.ic('folder') + '</div><span>Open file…</span>'); o.onclick = openFile; box.appendChild(o); U.paintIcons(box);
  }
  function renderFiles() {
    U.Store.all().then(function (all) {
      all = (all || []).sort(function (a, b) { return b.mod - a.mod; });
      var q = filter.toLowerCase(); all = all.filter(function (r) { return (tab !== 'fav' || r.fav) && (!q || r.name.toLowerCase().indexOf(q) >= 0); });
      var box = $('fileList'); box.innerHTML = ''; $('fileEmpty').hidden = !!all.length;
      $('fileEmpty').textContent = tab === 'fav' ? 'No favorite files yet. Tap the star on a file to add it.' : (filter ? 'No matching files.' : 'No files yet. Pick a template above or tap Open to choose a .pptx file from your device.');
      all.forEach(function (r) {
        var row = U.el('div', 'frow', '<span class="fname"><span class="fi">P</span><b>' + U.esc(r.name) + '.pptx</b></span><span class="fdate">' + U.fmtDate(r.mod) + '</span><span class="fact"><button class="fav' + (r.fav ? ' on' : '') + '" title="Favorites">' + U.ic(r.fav ? 'starf' : 'star') + '</button><button class="del" title="Remove from list">' + U.ic('trash') + '</button></span>');
        row.onclick = function (e) {
          if (e.target.closest('.fav')) { r.fav = !r.fav; U.Store.put(r).then(renderFiles); return; }
          if (e.target.closest('.del')) { U.confirmBox('Remove from list', '"' + r.name + '" will be removed from app storage. Files you already saved to your device are not affected.', 'Delete', function () { U.Store.del(r.id).then(renderFiles); }); return; }
          U.Store.get(r.id).then(function (rec) { openBytes(rec.bytes, rec.name, rec.id, rec.fav, rec.uri); });
        };
        box.appendChild(row);
      }); U.paintIcons(box);
    }).catch(function () { $('fileEmpty').hidden = false; });
  }
  function showHome() { $('greet').textContent = greeting(); renderFiles(); }
  App.on('home', showHome);
  document.querySelectorAll('#homeTabs button').forEach(function (b) { b.onclick = function () { tab = b.dataset.t; document.querySelectorAll('#homeTabs button').forEach(function (x) { x.classList.toggle('on', x === b); }); renderFiles(); }; });
  $('homeSearch').oninput = function () { filter = this.value; renderFiles(); };
  document.querySelectorAll('#rail button').forEach(function (b) {
    b.onclick = function () {
      var go = b.dataset.go;
      if (go === 'open') return openFile();
      if (go === 'about') return U.modal(function (bx, close) { bx.appendChild(U.el('h3', null, 'My Slide')); bx.appendChild(U.el('p', null, 'Offline presentation editor. Opens, edits and saves .pptx files directly, including files from other apps. Version ' + Native.version() + '.')); bx.appendChild(U.el('p', null, 'Not supported yet: editing SmartArt made in PowerPoint (it is shown but cannot be edited), 3-D models and macros.')); bx.appendChild(U.el('p', null, 'Open source parts: JSZip, polygon-clipping and mp4-muxer (MIT), Lucide icons (ISC), Carlito and STIX Two Math fonts (SIL OFL), Arimo, Tinos and Cousine fonts (Apache 2.0).')); var bt = U.el('div', 'btns'), o = U.el('button', 'btn pri', 'OK'); o.onclick = close; bt.appendChild(o); bx.appendChild(bt); });
      document.querySelectorAll('#rail button').forEach(function (x) { x.classList.toggle('on', x === b); });
      var t = go === 'new' ? document.querySelector('.homemain h2') : document.querySelector('.homemain h1'); t && t.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
  });
  g.Home = { openFile: openFile, openBytes: openBytes, go: function (w) { var b = document.querySelector('#rail [data-go=' + w + ']'); b && b.click(); } };

  // ---------- berkas masuk of aplikasi lain ----------
  window.onAndroidIncoming = function () { var f = Native.takeIncoming(); if (f) { var go = function () { openBytes(f.bytes, f.name, null, false, f.uri); }; if (S.pkg) App.closeDoc().then(go); else go(); } };

  // ---------- tombol kembali ----------
  window.onAndroidBack = function () {
    if (!$('modal').hidden) { $('modal').hidden = true; return true; }
    if (!$('pop').hidden) { U.closePop(); return true; }
    if (App.showOpen && App.showOpen()) { App.endShow(); return true; }
    if ($('editor').hidden) return false;
    if (S.editing) { App.commitEdit(); return true; }
    if (S.sel.length) { App.select([]); return true; }
    if (S.view === 'sorter') { App.setView('normal'); return true; }
    if (innerWidth <= 820 && $('thumbs').classList.contains('open')) { $('thumbs').classList.remove('open'); return true; }
    if (S.masterView) { App.closeMaster(); return true; }
    App.closeDoc(); return true;
  };

  // ---------- pindahan of versi lama (data lokal berbasis JSON) ----------
  function migrate() {
    var flag = 'myslide.migrated'; try { if (localStorage.getItem(flag)) return Promise.resolve(); } catch (e) { return Promise.resolve(); }
    var db; try { db = JSON.parse(localStorage.getItem('myslide.v1') || 'null'); } catch (e) { db = null; }
    if (!db || !db.decks || !db.decks.length) { try { localStorage.setItem(flag, '1'); } catch (e) { } return Promise.resolve(); }
    var chain = Promise.resolve(), n = 0;
    db.decks.forEach(function (d) {
      chain = chain.then(function () { return E.newDeck(); }).then(function (pkg) {
        var ls = E.layouts(pkg), blank = ls.filter(function (l) { return l.name === 'Blank'; })[0] || ls[ls.length - 1], K = 12700;
        (d.slides || []).forEach(function (sl, si) {
          var p = E.addSlide(pkg, blank.path, si - 1 < 0 ? -1 : si - 1); if (sl.bg) E.setBackground(pkg, p, String(sl.bg).replace('#', ''));
          (sl.els || []).forEach(function (e) {
            var x = (e.x || 0) * K, y = (e.y || 0) * K, w = (e.w || 100) * K, h = (e.h || 50) * K, hex = function (c) { return c ? String(c).replace('#', '').toUpperCase() : null; }, nd;
            if (e.t === 'text') {
              nd = E.addTextBox(pkg, p, x, y, w, h, ''); var tb = C.kid(nd, 'txBody'), doc = nd.ownerDocument; C.kids(tb, 'p').forEach(function (q) { tb.removeChild(q); });
              String(e.text || '').split('\n').forEach(function (line) { tb.appendChild(C.fromXml(doc, line ? '<a:p><a:pPr algn="' + (e.align === 'center' ? 'ctr' : e.align === 'right' ? 'r' : 'l') + '"/><a:r><a:rPr lang="en-US" sz="' + Math.round((e.size || 18) * 100) + '"' + (e.bold ? ' b="1"' : '') + (e.italic ? ' i="1"' : '') + '>' + (hex(e.color) ? '<a:solidFill><a:srgbClr val="' + hex(e.color) + '"/></a:solidFill>' : '') + '</a:rPr><a:t>' + U.esc(line) + '</a:t></a:r></a:p>' : '<a:p><a:endParaRPr lang="en-US" sz="' + Math.round((e.size || 18) * 100) + '"/></a:p>')); });
              var bp = C.kid(tb, 'bodyPr'); C.kids(bp).forEach(function (c) { bp.removeChild(c); }); bp.setAttribute('wrap', 'square'); if (hex(e.fill)) E.setFill(pkg, nd, hex(e.fill));
            } else if (e.t === 'shape') { var m = { rect: 'rect', ellipse: 'ellipse', round: 'roundRect', triangle: 'triangle', arrow: 'rightArrow', star: 'star5' }; nd = E.addShape(pkg, p, m[e.shape] || 'rect', x, y, w, h); if (hex(e.fill)) E.setFill(pkg, nd, hex(e.fill)); var ln = C.kid(nd, 'spPr'); E.setLine(pkg, nd, { color: null }); }
            else if (e.t === 'image' && e.src && /^data:image\/(png|jpe?g|gif)/.test(e.src)) { var mm = /^data:image\/(\w+);base64,(.*)$/.exec(e.src); if (mm) { var bin = atob(mm[2]), u8 = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i); E.addPicture(pkg, p, u8, mm[1], w, h, x, y); } }
          });
          if (sl.notes) E.setNotes(pkg, p, sl.notes);
        });
        return E.exportBytes(pkg).then(function (bytes) { n++; return U.Store.put({ id: U.uid(), name: d.name || 'Old presentation', bytes: bytes, mod: d.upd || Date.now(), fav: false, size: bytes.length }); });
      }).catch(function (e) { console.error('migrasi', e); });
    });
    return chain.then(function () { try { localStorage.setItem(flag, '1'); } catch (e) { } if (n) setTimeout(function () { U.toast(n + ' presentations from the old version were moved to Recent'); }, 600); });
  }

  // ---------- mulai ----------
  U.paintIcons(document); renderTpls();
  var lm = $('logoMark'); if (lm) lm.style.backgroundImage = 'url(img/logo.png)';
  showHome();
  var inc = Native.takeIncoming(); if (inc) openBytes(inc.bytes, inc.name, null, false, inc.uri); else migrate().then(renderFiles);
})(window);
