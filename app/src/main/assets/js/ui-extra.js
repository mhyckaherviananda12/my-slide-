// Fitur tambahan My Slide: Reuse Slides, Photo Album, Replace Fonts, Compress Pictures,
// kolom teks, dan Animation Painter.
(function (g) {
  'use strict';
  var U = g.UI, $ = U.$, App = g.App, S = App.S, E = g.OXE, X = g.OX, C = g.OXC, RB = App.RB, kid = C.kid, kids = C.kids, at = C.at, atn = C.atn, esc = U.esc, NS = C.NSMAP;
  var btn = RB.btn, grp = RB.grp, col = RB.col;

  // ikon baru
  Object.assign(U.IC, {
    reuse: '<rect x="3" y="5" width="12" height="9" rx="1.5"/><path d="M18 9v10H8M14 17l-3 2 3 2"/>',
    album: '<rect x="3" y="6" width="14" height="12" rx="1.5"/><path d="M7 3h13v12M3 15l4-4 4 4 2-2 4 4"/><circle cx="12.5" cy="10" r="1.2"/>',
    fontrep: '<path d="M3 18l4-11 4 11M4.5 14h5M14 8h7M14 12h7M14 16h4M17 19l2 2 2-2"/>',
    compress: '<path d="M8 3v5H3M16 3v5h5M8 21v-5H3M16 21v-5h5"/>',
    columns: '<path d="M4 5h6M4 9h6M4 13h6M4 17h6M14 5h6M14 9h6M14 13h6M14 17h4"/>',
    painter: '<rect x="4" y="3" width="13" height="6" rx="1"/><path d="M17 6h3v5h-8v3M12 14v7"/><path d="M14 4l2 4" opacity=".0"/>',
    merge: '<circle cx="9" cy="10" r="6"/><circle cx="15" cy="14" r="6"/>',
    access: '<circle cx="12" cy="4.5" r="1.6"/><path d="M5 8l7 1.5L19 8M12 9.5V14l-3 6M12 14l3 6"/>',
    pipette: '<path d="M14 4l6 6-3 1-7 7-3 1 1-3 7-7z"/><path d="M4 20l3-3"/>',
    master: '<rect x="3" y="4" width="10" height="7" rx="1"/><rect x="11" y="13" width="10" height="7" rx="1"/><path d="M8 11v5h3"/>',
    film: '<rect x="3" y="5" width="18" height="14" rx="1.5"/><path d="M7 5v14M17 5v14M3 9h4M3 15h4M17 9h4M17 15h4"/>',
    spell: '<path d="M3 15l3.5-9L10 15M4.3 12h4.4M13 13l3 3 5-6"/>'
  });

  // tambahkan tombol ke grup pita yang sudah ada (atau grup baru bila belum ada)
  function addTo(tab, label, make) {
    var orig = RB.tabs[tab]; if (!orig) return;
    RB.tabs[tab] = function () {
      var gs = orig.apply(this, arguments) || [], hit = null;
      gs.forEach(function (gr) { var l = gr && gr.querySelector && gr.querySelector('.gl'); if (l && l.textContent === label) hit = gr; });
      var items = make(); if (!items || !items.length) return gs;
      if (hit) { var box = hit.querySelector('.items'); items.forEach(function (x) { if (x) box.appendChild(x); }); }
      else gs.push(grp(label, items));
      return gs;
    };
  }
  function slideDocs(withLayouts) {
    var out = E.slidePaths(S.pkg).slice();
    if (withLayouts) { var ms = {}; E.layouts(S.pkg).forEach(function (l) { out.push(l.path); ms[l.master] = 1; }); Object.keys(ms).forEach(function (m) { out.push(m); }); }
    return out;
  }
  function pickFiles(accept, multiple) {
    return new Promise(function (res) {
      var inp = document.createElement('input'); inp.type = 'file'; inp.accept = accept; inp.multiple = !!multiple;
      inp.onchange = function () { var fs = Array.prototype.slice.call(inp.files || []); Promise.all(fs.map(function (f) { return f.arrayBuffer().then(function (b) { return { name: f.name, mime: f.type, bytes: new Uint8Array(b) }; }); })).then(res); };
      inp.click();
    });
  }
  App.pickFiles = pickFiles;

  // ================= Reuse Slides =================
  function reuseDialog(src, name) {
    var ps = E.slidePaths(src); if (!ps.length) { U.toast('That presentation has no slides'); return; }
    var chosen = {}; ps.forEach(function (_, i) { chosen[i] = true; });
    U.modal(function (b, close) {
      b.parentNode.classList && $('modalBox').classList.add('wide');
      b.appendChild(U.el('h3', null, 'Reuse Slides'));
      b.appendChild(U.el('p', null, esc(name || 'Presentation') + ', ' + ps.length + ' slide' + (ps.length > 1 ? 's' : '') + '. Tap a slide to include or skip it.'));
      var grid = U.el('div', 'reuse-grid'); grid.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;max-height:46vh;overflow:auto;padding:4px';
      ps.forEach(function (p, i) {
        var cell = U.el('button', 'reuse-cell on'); cell.style.cssText = 'position:relative;padding:4px;border-radius:6px;border:2px solid var(--ac);background:#1f1f1f;color:inherit;text-align:left';
        var pv = U.el('div'); pv.style.cssText = 'position:relative;overflow:hidden;pointer-events:none;background:#fff';
        cell.appendChild(pv); cell.appendChild(U.el('div', null, '<small>' + (i + 1) + '</small>'));
        try { var r = X.renderSlide(src, p, { slideNo: i + 1 }), w = 140; r.root.style.transform = 'scale(' + (w / r.w) + ')'; r.root.style.transformOrigin = '0 0'; pv.style.width = w + 'px'; pv.style.height = Math.round(r.h * w / r.w) + 'px'; pv.appendChild(r.root); X.hydrate(r.root, src); } catch (e) { pv.textContent = 'Slide ' + (i + 1); }
        cell.onclick = function () { chosen[i] = !chosen[i]; cell.classList.toggle('on', chosen[i]); cell.style.borderColor = chosen[i] ? 'var(--ac)' : '#444'; cell.style.opacity = chosen[i] ? 1 : 0.55; };
        grid.appendChild(cell);
      });
      b.appendChild(grid);
      var keep = U.el('label', null, '<input type="checkbox" id="reuseKeep"> Keep source formatting'); keep.style.cssText = 'display:block;margin:10px 0';
      b.appendChild(keep);
      var bt = U.el('div', 'btns'), c = U.el('button', 'btn', 'Cancel'), all = U.el('button', 'btn', 'Insert All'), o = U.el('button', 'btn pri', 'Insert Selected');
      function go(idx) {
        if (!idx.length) { U.toast('No slides selected'); return; }
        var ks = $('reuseKeep').checked; close(); var n = 0;
        App.mutate(function () { n = E.importSlides(S.pkg, src, idx, { after: S.cur, keepSource: ks }); });
        App.rebuildThumbs(); App.showSlide(S.cur + 1, true); U.toast(n + ' slide' + (n > 1 ? 's' : '') + ' inserted', 'Undo', function () { App.undo(); App.rebuildThumbs(); App.showSlide(S.cur, true); });
      }
      c.onclick = close; all.onclick = function () { go(ps.map(function (_, i) { return i; })); };
      o.onclick = function () { go(ps.map(function (_, i) { return i; }).filter(function (i) { return chosen[i]; })); };
      bt.appendChild(c); bt.appendChild(all); bt.appendChild(o); b.appendChild(bt);
    });
  }
  App.reuseFromBytes = function (bytes, name) {
    return C.Pkg.load(bytes).then(function (src) { reuseDialog(src, name); return src; }, function () { U.toast('That file is not a PowerPoint presentation'); });
  };
  App.reuseSlides = function () {
    Native.openFile('application/vnd.openxmlformats-officedocument.presentationml.presentation,application/octet-stream').then(function (f) { if (f && f.bytes) App.reuseFromBytes(f.bytes, (f.name || '').replace(/\.pptx$/i, '')); });
  };

  // ================= Photo Album =================
  function imgSize(bytes, mime) {
    return new Promise(function (res) { var u = URL.createObjectURL(new Blob([bytes], { type: mime || 'image/png' })), im = new Image(); im.onload = function () { res({ w: im.naturalWidth, h: im.naturalHeight }); URL.revokeObjectURL(u); }; im.onerror = function () { res(null); URL.revokeObjectURL(u); }; im.src = u; });
  }
  function extOf(f) { var m = /\.([a-z0-9]+)$/i.exec(f.name || ''), e = m ? m[1].toLowerCase() : (f.mime || '').split('/')[1] || 'png'; return e === 'jpeg' ? 'jpg' : e; }
  App.makeAlbum = function (files, perSlide, captions, frame) {
    perSlide = perSlide || 1;
    return Promise.all(files.map(function (f) { return imgSize(f.bytes, f.mime).then(function (s) { return s ? { f: f, s: s } : null; }); })).then(function (list) {
      list = list.filter(Boolean); if (!list.length) { U.toast('No pictures could be read'); return 0; }
      var sz = X.slideSize(S.pkg), ls = E.layouts(S.pkg), blank = (ls.filter(function (l) { return /^Blank$/i.test(l.name); })[0] || ls[ls.length - 1]).path;
      var titleL = (ls.filter(function (l) { return /^Title Slide$/i.test(l.name); })[0] || ls[0]).path;
      var cells = perSlide === 1 ? [[0, 0, 1, 1]] : perSlide === 2 ? [[0, 0, 0.5, 1], [0.5, 0, 0.5, 1]] : [[0, 0, 0.5, 0.5], [0.5, 0, 0.5, 0.5], [0, 0.5, 0.5, 0.5], [0.5, 0.5, 0.5, 0.5]];
      var start = S.cur, made = 0;
      App.mutate(function () {
        var at0 = start; E.addSlide(S.pkg, titleL, at0); at0++;
        var tp = E.slidePaths(S.pkg)[at0], td = S.pkg.xml(tp);
        C.kids(X.treeOf(td), 'sp').forEach(function (sp) { var ph = X.phOf(sp), t = ph && at(ph, 'type', 'obj'); if (t === 'ctrTitle' || t === 'title') setText(td, sp, 'Photo Album'); else if (t === 'subTitle') setText(td, sp, list.length + ' pictures'); });
        S.pkg.touch(td);
        for (var i = 0; i < list.length; i += perSlide) {
          E.addSlide(S.pkg, blank, at0); at0++; made++;
          var path = E.slidePaths(S.pkg)[at0], m = sz.cx * 0.05, capH = captions ? sz.cy * 0.08 : 0, aw = sz.cx - 2 * m, ah = sz.cy - 2 * m;
          list.slice(i, i + perSlide).forEach(function (it, k) {
            var c = cells[k], gap = perSlide > 1 ? m * 0.3 : 0, cx = m + c[0] * aw + gap, cy = m + c[1] * ah + gap, cw = c[2] * aw - 2 * gap, ch = c[3] * ah - 2 * gap - capH;
            var r = Math.min(cw / it.s.w, ch / it.s.h), w = Math.round(it.s.w * r), h = Math.round(it.s.h * r), x = Math.round(cx + (cw - w) / 2), y = Math.round(cy + (ch - h) / 2);
            var pic = E.addPicture(S.pkg, path, it.f.bytes, extOf(it.f), w, h, x, y);
            if (frame && pic) { var spPr = kid(pic, 'spPr'); var ln = C.fromXml(pic.ownerDocument, '<a:ln xmlns:a="' + NS.a + '" w="76200"><a:solidFill><a:srgbClr val="FFFFFF"/></a:solidFill></a:ln>'); spPr.appendChild(ln); var ef = C.fromXml(pic.ownerDocument, '<a:effectLst xmlns:a="' + NS.a + '"><a:outerShdw blurRad="76200" dist="25400" dir="5400000" algn="t" rotWithShape="0"><a:srgbClr val="000000"><a:alpha val="40000"/></a:srgbClr></a:outerShdw></a:effectLst>'); spPr.appendChild(ef); }
            if (captions) { var tb = E.addShape(S.pkg, path, 'rect', x, y + h + Math.round(m * 0.1), w, Math.round(capH * 0.9)); var d = S.pkg.xml(path); setText(d, tb, (it.f.name || '').replace(/\.[a-z0-9]+$/i, ''), true); }
          });
        }
      });
      App.rebuildThumbs(); App.showSlide(start + 1, true); U.toast('Photo album added, ' + list.length + ' pictures');
      return made;
    });
  };
  // isi teks sederhana untuk bentuk (judul album atau keterangan foto)
  function setText(doc, sp, text, caption) {
    var tb = kid(sp, 'txBody');
    if (!tb) { tb = C.fromXml(doc, '<p:txBody xmlns:p="' + NS.p + '" xmlns:a="' + NS.a + '"><a:bodyPr/><a:lstStyle/><a:p/></p:txBody>'); sp.appendChild(tb); }
    kids(tb, 'p').forEach(function (p) { tb.removeChild(p); });
    if (caption) { var sp2 = kid(sp, 'spPr'); kids(sp2).forEach(function (k) { if (/solidFill|ln|noFill/.test(k.localName)) sp2.removeChild(k); }); sp2.appendChild(C.fromXml(doc, '<a:noFill xmlns:a="' + NS.a + '"/>')); sp2.appendChild(C.fromXml(doc, '<a:ln xmlns:a="' + NS.a + '"><a:noFill/></a:ln>')); var stl = kid(sp, 'style'); if (stl) sp.removeChild(stl); }
    var p = C.fromXml(doc, '<a:p xmlns:a="' + NS.a + '">' + (caption ? '<a:pPr algn="ctr"/>' : '') + '<a:r><a:rPr lang="en-US"' + (caption ? ' sz="1400"' : '') + ' dirty="0">' + (caption ? '<a:solidFill><a:srgbClr val="404040"/></a:solidFill>' : '') + '</a:rPr><a:t>' + esc(text) + '</a:t></a:r></a:p>');
    tb.appendChild(p);
  }
  function albumDialog() {
    pickFiles('image/*', true).then(function (files) {
      if (!files.length) return;
      U.modal(function (b, close) {
        b.appendChild(U.el('h3', null, 'Photo Album'));
        b.appendChild(U.el('p', null, files.length + ' picture' + (files.length > 1 ? 's' : '') + ' selected. Each picture is placed on a new slide after this one.'));
        var row = U.el('div'); row.style.cssText = 'display:grid;gap:8px;margin:8px 0';
        row.innerHTML = '<label>Pictures per slide <select id="albPer" class="sel2"><option value="1">1</option><option value="2">2</option><option value="4">4</option></select></label>' +
          '<label><input type="checkbox" id="albCap"> Captions below pictures</label><label><input type="checkbox" id="albFrame" checked> White frame with shadow</label>';
        b.appendChild(row);
        var bt = U.el('div', 'btns'), c = U.el('button', 'btn', 'Cancel'), o = U.el('button', 'btn pri', 'Create');
        c.onclick = close; o.onclick = function () { var per = +$('albPer').value, cap = $('albCap').checked, fr = $('albFrame').checked; close(); App.makeAlbum(files, per, cap, fr); };
        bt.appendChild(c); bt.appendChild(o); b.appendChild(bt);
      });
    });
  }

  // ================= Replace Fonts =================
  function themeDocs() { var out = []; E.layouts(S.pkg).forEach(function (l) { var r = S.pkg.relOfType(l.master, 'theme')[0]; if (r && out.indexOf(r.target) < 0) out.push(r.target); }); return out; }
  App.fontsUsed = function () {
    var set = {};
    slideDocs(true).forEach(function (p) { var d = S.pkg.xml(p); if (!d) return; ['latin', 'ea', 'cs'].forEach(function (n) { var l = d.getElementsByTagNameNS(NS.a, n); for (var i = 0; i < l.length; i++) { var t = l[i].getAttribute('typeface'); if (t && t.charAt(0) !== '+') set[t] = 1; } }); });
    themeDocs().forEach(function (p) { var d = S.pkg.xml(p); if (!d) return; ['majorFont', 'minorFont'].forEach(function (n) { var f = d.getElementsByTagNameNS(NS.a, n)[0], l = f && kid(f, 'latin'); if (l && l.getAttribute('typeface')) set[l.getAttribute('typeface')] = 1; }); });
    return Object.keys(set).sort();
  };
  App.replaceFont = function (from, to) {
    var n = 0;
    App.mutate(function () {
      slideDocs(true).forEach(function (p) { var d = S.pkg.xml(p), hit = false; if (!d) return; ['latin', 'ea', 'cs', 'sym'].forEach(function (nm) { var l = d.getElementsByTagNameNS(NS.a, nm); for (var i = 0; i < l.length; i++) if (l[i].getAttribute('typeface') === from) { l[i].setAttribute('typeface', to); n++; hit = true; } }); if (hit) S.pkg.touch(d); });
      themeDocs().forEach(function (p) { var d = S.pkg.xml(p), hit = false; ['majorFont', 'minorFont'].forEach(function (nm) { var f = d.getElementsByTagNameNS(NS.a, nm)[0], l = f && kid(f, 'latin'); if (l && l.getAttribute('typeface') === from) { l.setAttribute('typeface', to); n++; hit = true; } }); if (hit) { S.pkg.touch(d); S.pkg.themes = {}; } });
    });
    App.redrawAll(); App.rebuildThumbs(); return n;
  };
  function replaceFontsDialog() {
    var used = App.fontsUsed(); if (!used.length) { U.toast('No fonts found'); return; }
    var all = (App.FONTS || ['Calibri', 'Arial', 'Times New Roman', 'Georgia', 'Verdana', 'Tahoma', 'Trebuchet MS', 'Segoe UI', 'Cambria', 'Courier New', 'Garamond', 'Century Gothic']).slice();
    U.modal(function (b, close) {
      b.appendChild(U.el('h3', null, 'Replace Fonts'));
      var f = U.el('div'); f.style.cssText = 'display:grid;gap:10px;margin:8px 0';
      f.innerHTML = '<label>Replace<br><select id="rfFrom" class="sel2" style="width:100%">' + used.map(function (x) { return '<option>' + esc(x) + '</option>'; }).join('') + '</select></label><label>With<br><select id="rfTo" class="sel2" style="width:100%">' + all.map(function (x) { return '<option>' + esc(x) + '</option>'; }).join('') + '</select></label>';
      b.appendChild(f);
      var bt = U.el('div', 'btns'), c = U.el('button', 'btn', 'Close'), o = U.el('button', 'btn pri', 'Replace');
      c.onclick = close; o.onclick = function () { var a = $('rfFrom').value, z = $('rfTo').value; if (a === z) { U.toast('Pick a different font'); return; } var n = App.replaceFont(a, z); close(); U.toast(n ? 'Replaced ' + a + ' with ' + z : 'Nothing to replace'); };
      bt.appendChild(c); bt.appendChild(o); b.appendChild(bt);
    });
  }

  // ================= Compress Pictures =================
  function picUses(onlySel) {
    var uses = {}, paths = onlySel ? [App.curPath()] : E.slidePaths(S.pkg);
    paths.forEach(function (p) {
      var d = S.pkg.xml(p); if (!d) return;
      var bl = d.getElementsByTagNameNS(NS.a, 'blip');
      for (var i = 0; i < bl.length; i++) {
        var b = bl[i], rid = b.getAttributeNS(NS.r, 'embed'); if (!rid) continue;
        var host = b; while (host && !/^(pic|sp)$/.test(host.localName)) host = host.parentNode; if (!host) continue;
        if (onlySel && S.sel.indexOf(host) < 0) continue;
        var r = S.pkg.relBy(p, rid); if (!r || r.ext || !/\.(png|jpe?g|bmp|webp)$/i.test(r.target)) continue;
        var xf = host.getElementsByTagNameNS(NS.a, 'ext')[0], cx = xf ? +xf.getAttribute('cx') : 0, cy = xf ? +xf.getAttribute('cy') : 0;
        var sr = b.parentNode && kid(b.parentNode, 'srcRect'), fw = 1, fh = 1; if (sr) { fw = Math.max(0.05, 1 - (atn(sr, 'l', 0) + atn(sr, 'r', 0)) / 1e5); fh = Math.max(0.05, 1 - (atn(sr, 't', 0) + atn(sr, 'b', 0)) / 1e5); }
        var u = uses[r.target] || (uses[r.target] = { w: 0, h: 0 }); u.w = Math.max(u.w, cx / 914400 / fw); u.h = Math.max(u.h, cy / 914400 / fh);
      }
    });
    return uses;
  }
  App.compressPictures = function (ppi, onlySel) {
    var uses = picUses(onlySel), keys = Object.keys(uses), saved = 0, done = 0;
    if (!keys.length) { U.toast(onlySel ? 'Select a picture first' : 'No pictures to compress'); return Promise.resolve(0); }
    U.busy(true, 'Compressing pictures…');
    return keys.reduce(function (pr, path) {
      return pr.then(function () {
        var f = S.pkg.zip.file(path); if (!f) return;
        return f.async('uint8array').then(function (bytes) {
          var png = /\.png$/i.test(path), mime = png ? 'image/png' : 'image/jpeg';
          return new Promise(function (res) {
            var url = URL.createObjectURL(new Blob([bytes], { type: mime })), im = new Image();
            im.onload = function () {
              URL.revokeObjectURL(url);
              var u = uses[path], tw = Math.max(1, Math.round(u.w * ppi)), th = Math.max(1, Math.round(u.h * ppi)), sc = Math.min(1, tw / im.naturalWidth, th / im.naturalHeight);
              if (sc > 0.95 && !(!png && bytes.length > 400000)) { res(); return; }
              var cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(im.naturalWidth * sc)); cv.height = Math.max(1, Math.round(im.naturalHeight * sc));
              var c2 = cv.getContext('2d'); c2.imageSmoothingQuality = 'high'; c2.drawImage(im, 0, 0, cv.width, cv.height);
              cv.toBlob(function (bl) {
                if (!bl) { res(); return; }
                bl.arrayBuffer().then(function (ab) {
                  var nb = new Uint8Array(ab);
                  if (nb.length < bytes.length) { S.pkg.zip.file(path, nb); saved += bytes.length - nb.length; done++; if (S.pkg.urls && S.pkg.urls[path]) { try { URL.revokeObjectURL(S.pkg.urls[path]); } catch (e) { } delete S.pkg.urls[path]; } if (S.pkg.dpis) delete S.pkg.dpis[path]; }
                  res();
                });
              }, mime, 0.85);
            };
            im.onerror = function () { URL.revokeObjectURL(url); res(); };
            im.src = url;
          });
        });
      });
    }, Promise.resolve()).then(function () {
      U.busy(false);
      App.mutate(function () { S.pkg.touch(S.pkg.xml(App.curPath())); }); App.redrawAll(); App.rebuildThumbs();
      U.toast(done ? 'Compressed ' + done + ' picture' + (done > 1 ? 's' : '') + ', saved ' + Math.round(saved / 1024) + ' KB' : 'Pictures are already small enough');
      return saved;
    });
  };
  function compressDialog() {
    U.modal(function (b, close) {
      b.appendChild(U.el('h3', null, 'Compress Pictures'));
      var f = U.el('div'); f.style.cssText = 'display:grid;gap:8px;margin:8px 0';
      f.innerHTML = '<label><input type="checkbox" id="cpSel"' + (S.sel.some(function (n) { return n.localName === 'pic'; }) ? ' checked' : '') + '> Apply only to this picture</label><b>Resolution</b>' +
        '<label><input type="radio" name="cpR" value="220"> HD (220 ppi), good for printing</label><label><input type="radio" name="cpR" value="150" checked> Web (150 ppi), good for screens</label><label><input type="radio" name="cpR" value="96"> E-mail (96 ppi), smallest file</label>';
      b.appendChild(f);
      var bt = U.el('div', 'btns'), c = U.el('button', 'btn', 'Cancel'), o = U.el('button', 'btn pri', 'Compress');
      c.onclick = close; o.onclick = function () { var r = +(b.querySelector('input[name=cpR]:checked') || { value: 150 }).value, only = $('cpSel').checked; close(); App.compressPictures(r, only); };
      bt.appendChild(c); bt.appendChild(o); b.appendChild(bt);
    });
  }

  // ================= kolom teks =================
  App.setColumns = function (n, gapEmu) {
    var sps = S.sel.filter(function (s) { return kid(s, 'txBody') || s.localName === 'sp'; }); if (!sps.length) { U.toast('Select a text box or shape first'); return; }
    App.mutate(function () {
      sps.forEach(function (sp) {
        var tb = kid(sp, 'txBody'); if (!tb) return; var bp = kid(tb, 'bodyPr'); if (!bp) { bp = C.fromXml(sp.ownerDocument, '<a:bodyPr xmlns:a="' + NS.a + '"/>'); tb.insertBefore(bp, tb.firstChild); }
        if (n > 1) { bp.setAttribute('numCol', String(n)); bp.setAttribute('spcCol', String(gapEmu == null ? 228600 : gapEmu)); } else { bp.removeAttribute('numCol'); bp.removeAttribute('spcCol'); }
      });
    });
    App.redrawAll();
  };
  function columnsMenu(anchor) {
    U.menu(anchor, [{ h: 'Columns' }, { t: 'One Column', fn: function () { App.setColumns(1); } }, { t: 'Two Columns', fn: function () { App.setColumns(2); } }, { t: 'Three Columns', fn: function () { App.setColumns(3); } },
      '-', { t: 'More Columns…', fn: function () {
        U.modal(function (b, close) {
          b.appendChild(U.el('h3', null, 'Columns'));
          var f = U.el('div'); f.style.cssText = 'display:grid;gap:8px;margin:8px 0'; f.innerHTML = '<label>Number <input id="colN" class="sel2 num" type="number" min="1" max="16" value="2"></label><label>Spacing (cm) <input id="colG" class="sel2 num" type="number" min="0" step="0.1" value="0.64"></label>'; b.appendChild(f);
          var bt = U.el('div', 'btns'), c = U.el('button', 'btn', 'Cancel'), o = U.el('button', 'btn pri', 'OK'); c.onclick = close;
          o.onclick = function () { var n = Math.max(1, Math.min(16, +$('colN').value || 1)), gp = Math.max(0, +$('colG').value || 0); close(); App.setColumns(n, Math.round(gp * 360000)); };
          bt.appendChild(c); bt.appendChild(o); b.appendChild(bt);
        });
      } }]);
  }

  // ================= Animation Painter =================
  var painter = null;
  function spidOf(n) { var nv = n && X.nvOf(n), pr = nv && kid(nv, 'cNvPr'); return pr ? pr.getAttribute('id') : null; }
  App.animPainter = function () {
    var sp = S.sel.length ? spidOf(S.sel[0]) : null; if (!sp) { U.toast('Select an object with an animation first'); return; }
    var d = E.getAnims(S.pkg, App.curPath()), mine = d.list.filter(function (e) { return e.spid === sp && e.k !== 'media'; });
    if (!mine.length) { U.toast('The selected object has no animation'); return; }
    painter = { from: sp, list: mine.map(function (e) { return Object.assign({}, e); }) };
    document.body.classList.add('anim-painting'); U.toast('Tap another object to copy the animation');
  };
  App.applyPainter = function (target) {
    if (!painter) return false; var sp = spidOf(target); if (!sp || sp === painter.from) return false;
    var p = painter; painter = null; document.body.classList.remove('anim-painting');
    var d = E.getAnims(S.pkg, App.curPath()), list = d.list.filter(function (e) { return e.spid !== sp || e.k === 'media'; });
    p.list.forEach(function (e) { var ne = Object.assign({}, e, { spid: sp }); delete ne.id; list.push(ne); });
    App.mutate(function () { E.setAnims(S.pkg, App.curPath(), list); }); App.emit && App.emit('anim'); U.toast('Animation copied');
    return true;
  };
  App.on && App.on('sel', function () { if (painter && S.sel.length === 1) App.applyPainter(S.sel[0]); });
  App.on && App.on('slide', function () { if (painter) { painter = null; document.body.classList.remove('anim-painting'); } });

  // ================= tombol pita =================
  addTo('insert', 'Slide', function () { return [btn('Reuse Slides', 'reuse', App.reuseSlides, { big: true })]; });
  addTo('insert', 'Images', function () { return [btn('Photo Album', 'album', albumDialog, { big: true })]; });
  (function () {
    var oH = RB.tabs.home;
    RB.tabs.home = function () {
      var gs = oH.apply(this, arguments);
      gs.forEach(function (gr) {
        var l = gr.querySelector && gr.querySelector('.gl'); if (!l) return;
        if (l.textContent === 'Paragraph') { var j = gr.querySelector('button[title="Justify"]'); var cb = btn('', 'columns', function (b) { columnsMenu(b); }, { sm: true, title: 'Add or Remove Columns' }); if (j) j.parentNode.insertBefore(cb, j.nextSibling); else gr.querySelector('.items').appendChild(cb); }
        if (l.textContent === 'Editing') {
          var rp = Array.prototype.filter.call(gr.querySelectorAll('button'), function (x) { return /^\s*Replace\s*$/.test(x.textContent) || x.title === 'Replace'; })[0];
          var car = btn('', null, function (x) { U.menu(x, [{ t: 'Replace…', ic: 'search', fn: function () { if (rp) rp.click(); } }, { t: 'Replace Fonts…', ic: 'fontrep', fn: replaceFontsDialog }]); }, { sm: true, car: true, title: 'Replace Fonts' });
          car.style.minWidth = '16px'; if (rp) rp.parentNode.insertBefore(car, rp.nextSibling); else gr.querySelector('.items').appendChild(car);
        }
      });
      return gs;
    };
  })();
  addTo('picfmt', 'Adjust', function () { return [btn('Compress Pictures', 'compress', compressDialog, { big: true })]; });
  addTo('anim', 'Advanced Animation', function () { return [btn('Animation Painter', 'painter', App.animPainter, { big: true })]; });
  App.compressDialog = compressDialog; App.replaceFontsDialog = replaceFontsDialog; App.albumDialog = albumDialog; App.columnsMenu = columnsMenu;
})(window);
