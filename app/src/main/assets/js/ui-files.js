// Simpan ke berkas asal, Save As, bagikan, ekspor gambar dan PDF.
(function (g) {
  'use strict';
  var U = g.UI, $ = U.$, App = g.App, S = App.S, E = g.OXE, X = g.OX;
  var PPTX = 'application/vnd.openxmlformats-officedocument.presentationml.presentation';

  // ---------- simpan ----------
  function fileDirty() { return !!S.uri && S.fileSnap !== S.curSnap; }
  App.fileDirty = fileDirty;
  App.markFileSaved = function () { S.fileSnap = S.curSnap; };
  App.save = function () {
    if (!S.pkg) return Promise.resolve(false);
    if (S.editing) App.commitEdit();
    if (!S.uri || !Native.isAndroid) return App.saveAs();
    U.busy(true, 'Saving…');
    return E.exportBytes(S.pkg).then(function (bytes) {
      return Native.writeUri(S.uri, bytes).then(function (ok) {
        U.busy(false);
        if (ok) { App.markFileSaved(); App.saveNow(); U.toast('Saved to ' + S.name + '.pptx'); return true; }
        U.toast('This file cannot be overwritten here. Choose where to save it.');
        return App.saveAs();
      });
    }).catch(function (e) { U.busy(false); U.toast('Could not save: ' + e.message); return false; });
  };
  App.saveAs = function () {
    Native.lastSaveUri = null;
    return App.exportFile().then(function (r) {
      if (!r) return false;
      if (Native.lastSaveUri) { S.uri = Native.lastSaveUri; if (typeof r === 'string') { var nm = r.replace(/\.(pptx|ppsx)$/i, ''); if (nm && nm !== S.name) { S.name = nm; $('docName').value = nm; } } S.dirty = true; App.saveNow(); }
      App.markFileSaved(); return true;
    });
  };
  // tanya simpan saat menutup berkas yang dibuka dari perangkat dan sudah berubah
  var oClose = App.closeDoc;
  App.closeDoc = function () {
    if (S.editing) App.commitEdit();
    if (!fileDirty() || !Native.isAndroid) return oClose();
    return new Promise(function (res) {
      U.modal(function (b, close) {
        b.appendChild(U.el('h3', null, 'Save changes?'));
        b.appendChild(U.el('p', null, 'Do you want to save your changes to ' + U.esc(S.name) + '.pptx on your device? A copy is always kept in Recent.'));
        var bt = U.el('div', 'btns'), no = U.el('button', 'btn', "Don't Save"), ca = U.el('button', 'btn', 'Cancel'), yes = U.el('button', 'btn pri', 'Save');
        no.onclick = function () { close(); App.markFileSaved(); oClose().then(res); };
        ca.onclick = function () { close(); };
        yes.onclick = function () { close(); App.save().then(function () { return oClose(); }).then(res); };
        bt.appendChild(ca); bt.appendChild(no); bt.appendChild(yes); b.appendChild(bt);
      });
    });
  };

  // ---------- slide menjadi gambar ----------
  var cssCache = null, dataCache = {};
  function toDataUrl(u) {
    if (!u || /^data:/.test(u)) return Promise.resolve(u);
    if (dataCache[u]) return Promise.resolve(dataCache[u]);
    return fetch(u).then(function (r) { return r.blob(); }).then(function (b) {
      return new Promise(function (res) { var fr = new FileReader(); fr.onload = function () { dataCache[u] = fr.result; res(fr.result); }; fr.onerror = function () { res(u); }; fr.readAsDataURL(b); });
    }).catch(function () { return u; });
  }
  function fontCss() {
    if (cssCache) return Promise.resolve(cssCache);
    return fetch('css/app.css').then(function (r) { return r.text(); }).then(function (t) {
      var faces = t.match(/@font-face\{[^}]*\}/g) || [], rest = t.replace(/@font-face\{[^}]*\}/g, '');
      return Promise.all(faces.map(function (f) {
        var m = /url\('?([^')]+)'?\)/.exec(f); if (!m) return f;
        var u = new URL(m[1], new URL('css/app.css', location.href)).href;
        return toDataUrl(u).then(function (d) { return f.replace(m[0], 'url(' + d + ')'); });
      })).then(function (fs) { cssCache = fs.join('\n') + '\n' + rest.replace(/@media[^{]*\{([^{}]*\{[^}]*\})*\s*\}/g, ''); return cssCache; });
    }).catch(function () { cssCache = ''; return ''; });
  }
  function waitMedia(root) {
    return new Promise(function (res) {
      var t0 = Date.now();
      (function chk() {
        var pend = Array.prototype.some.call(root.querySelectorAll('[data-media]'), function (el) { return !(el.getAttribute('href') || el.getAttribute('src')); });
        var bg = Array.prototype.some.call(root.querySelectorAll('[data-bgmedia]'), function (el) { return !el.style.backgroundImage; });
        if ((!pend && !bg) || Date.now() - t0 > 4000) return setTimeout(res, 60);
        setTimeout(chk, 40);
      })();
    });
  }
  function inline(root) {
    var jobs = [];
    Array.prototype.forEach.call(root.querySelectorAll('*'), function (el) {
      ['href', 'src', 'xlink:href', 'poster'].forEach(function (a) { var v = el.getAttribute(a); if (v && /^blob:/.test(v)) jobs.push(toDataUrl(v).then(function (d) { el.setAttribute(a, d); })); });
      var bi = el.style && el.style.backgroundImage; if (bi && /blob:/.test(bi)) { var m = /url\("?(blob:[^")]+)"?\)/.exec(bi); if (m) jobs.push(toDataUrl(m[1]).then(function (d) { el.style.backgroundImage = 'url("' + d + '")'; })); }
    });
    Array.prototype.forEach.call(root.querySelectorAll('video,audio'), function (v) { var im = document.createElement('div'); im.style.cssText = v.style.cssText + ';background:#000'; v.parentNode.replaceChild(im, v); });
    return Promise.all(jobs);
  }
  // hasil kanvas lebar W piksel dari slide ke-idx
  function slideCanvas(idx, W, prep) {
    var p = E.slidePaths(S.pkg)[idx], r = X.renderSlide(S.pkg, p, { slideNo: idx + 1 });
    var host = U.el('div'); host.style.cssText = 'position:fixed;left:-30000px;top:0;width:' + r.w + 'px;height:' + r.h + 'px;overflow:hidden;pointer-events:none';
    host.appendChild(r.root); document.body.appendChild(host); X.hydrate(r.root, S.pkg);
    if (prep) prep(r.root);
    return waitMedia(r.root).then(function () { return inline(r.root); }).then(fontCss).then(function (css) {
      if (!r.root.querySelector('.omath')) css = css.replace(/@font-face\{font-family:'STIX Two Math'[^}]*\}/, ''); // huruf rumus besar, hanya bila dipakai
      var html = new XMLSerializer().serializeToString(r.root);
      var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + r.w + '" height="' + r.h + '" viewBox="0 0 ' + r.w + ' ' + r.h + '"><foreignObject x="0" y="0" width="' + r.w + '" height="' + r.h + '"><div xmlns="http://www.w3.org/1999/xhtml" style="position:relative;width:' + r.w + 'px;height:' + r.h + 'px;overflow:hidden"><style>' + css.replace(/<\/style/gi, '') + '</style>' + html + '</div></foreignObject></svg>';
      host.remove();
      return new Promise(function (res, rej) {
        var im = new Image(); im.onload = function () {
          var k = W / r.w, cv = document.createElement('canvas'); cv.width = Math.round(W); cv.height = Math.round(r.h * k);
          var cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height); cx.drawImage(im, 0, 0, cv.width, cv.height); res(cv);
        };
        im.onerror = function () { rej(new Error('render failed')); };
        im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
      });
    }).catch(function (e) { host.remove(); throw e; });
  }
  function canvasBytes(cv, type, q) {
    return new Promise(function (res) { cv.toBlob(function (b) { b.arrayBuffer().then(function (ab) { res(new Uint8Array(ab)); }); }, type, q); });
  }
  App.slideCanvas = slideCanvas;
  App.slidePng = function (idx, W) { return slideCanvas(idx, W || 1920).then(function (cv) { return canvasBytes(cv, 'image/png'); }); };

  // ---------- PDF dari gambar slide ----------
  function pdfFromJpegs(pages) { // pages: [{jpg: Uint8Array, w, h, pw, ph}]
    var enc = new TextEncoder(), chunks = [], off = 0, offs = [];
    function put(x) { var b = typeof x === 'string' ? enc.encode(x) : x; chunks.push(b); off += b.length; }
    function obj(n, body) { offs[n] = off; put(n + ' 0 obj\n'); body(); put('\nendobj\n'); }
    put('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
    var n = pages.length, kidsRef = [];
    for (var i = 0; i < n; i++) kidsRef.push((3 + i * 3) + ' 0 R');
    obj(1, function () { put('<< /Type /Catalog /Pages 2 0 R >>'); });
    obj(2, function () { put('<< /Type /Pages /Count ' + n + ' /Kids [' + kidsRef.join(' ') + '] >>'); });
    pages.forEach(function (pg, i) {
      var po = 3 + i * 3, co = po + 1, io = po + 2, cs = 'q ' + pg.pw + ' 0 0 ' + pg.ph + ' 0 0 cm /Im' + i + ' Do Q';
      obj(po, function () { put('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + pg.pw + ' ' + pg.ph + '] /Resources << /XObject << /Im' + i + ' ' + io + ' 0 R >> >> /Contents ' + co + ' 0 R >>'); });
      obj(co, function () { put('<< /Length ' + cs.length + ' >>\nstream\n' + cs + '\nendstream'); });
      obj(io, function () { put('<< /Type /XObject /Subtype /Image /Width ' + pg.w + ' /Height ' + pg.h + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + pg.jpg.length + ' >>\nstream\n'); put(pg.jpg); put('\nendstream'); });
    });
    var xref = off, total = 3 + n * 3;
    put('xref\n0 ' + total + '\n0000000000 65535 f \n');
    for (var k = 1; k < total; k++) put(('0000000000' + offs[k]).slice(-10) + ' 00000 n \n');
    put('trailer\n<< /Size ' + total + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF\n');
    var out = new Uint8Array(off), p = 0; chunks.forEach(function (c) { out.set(c, p); p += c.length; }); return out;
  }
  App.exportPdfBytes = function (onlyVisible) {
    var ps = E.slidePaths(S.pkg), idxs = [], sz = X.slideSize(S.pkg);
    ps.forEach(function (p, i) { if (!onlyVisible || S.pkg.xml(p).documentElement.getAttribute('show') !== '0') idxs.push(i); });
    var pw = Math.round(sz.cx / 12700), ph = Math.round(sz.cy / 12700), pages = [], chain = Promise.resolve();
    idxs.forEach(function (i, k) {
      chain = chain.then(function () { U.busy(true, 'Making PDF… ' + (k + 1) + ' of ' + idxs.length); return slideCanvas(i, 1600); }).then(function (cv) { return canvasBytes(cv, 'image/jpeg', 0.9).then(function (j) { pages.push({ jpg: j, w: cv.width, h: cv.height, pw: pw, ph: ph }); }); });
    });
    return chain.then(function () { return pdfFromJpegs(pages); });
  };
  App.pdfFromJpegs = pdfFromJpegs;

  // ---------- menu bagikan dan ekspor ----------
  function run(label, fn) { if (S.editing) App.commitEdit(); U.busy(true, label); return Promise.resolve().then(fn).then(function (r) { U.busy(false); return r; }, function (e) { U.busy(false); console.error(e); U.toast('Failed: ' + (e.message || e)); }); }
  App.sharePptx = function () { return run('Preparing file…', function () { return E.exportBytes(S.pkg).then(function (b) { return Native.shareFile(S.name + '.pptx', PPTX, b); }); }); };
  App.sharePdf = function () { return run('Making PDF…', function () { return App.exportPdfBytes(true).then(function (b) { return Native.shareFile(S.name + '.pdf', 'application/pdf', b); }); }); };
  App.shareSlidePng = function () { return run('Making picture…', function () { return App.slidePng(S.cur).then(function (b) { return Native.shareFile(S.name + ' slide ' + (S.cur + 1) + '.png', 'image/png', b); }); }); };
  App.savePdf = function () { return run('Making PDF…', function () { return App.exportPdfBytes(true).then(function (b) { U.busy(false); return Native.saveFile(S.name + '.pdf', 'application/pdf', b).then(function (r) { if (r) U.toast('PDF saved'); }); }); }); };
  App.saveSlidePng = function () { return run('Making picture…', function () { return App.slidePng(S.cur).then(function (b) { U.busy(false); return Native.saveFile(S.name + ' slide ' + (S.cur + 1) + '.png', 'image/png', b).then(function (r) { if (r) U.toast('Picture saved'); }); }); }); };
  App.saveAllPng = function () {
    return run('Making pictures…', function () {
      var z = new JSZip(), n = E.slidePaths(S.pkg).length, chain = Promise.resolve();
      for (var i = 0; i < n; i++) (function (i) { chain = chain.then(function () { U.busy(true, 'Making pictures… ' + (i + 1) + ' of ' + n); return App.slidePng(i); }).then(function (b) { z.file('Slide' + (i + 1) + '.png', b, { createFolders: false }); }); })(i);
      return chain.then(function () { return z.generateAsync({ type: 'uint8array' }); }).then(function (b) { U.busy(false); return Native.saveFile(S.name + ' slides.zip', 'application/zip', b).then(function (r) { if (r) U.toast('Pictures saved'); }); });
    });
  };
  App.shareMenu = function (anchor) {
    U.menu(anchor, [{ h: 'Share a copy' },
      { t: 'Presentation (.pptx)', ic: 'share', fn: App.sharePptx },
      { t: 'PDF', ic: 'share', fn: App.sharePdf },
      { t: 'Current slide as picture', ic: 'image', fn: App.shareSlidePng }]);
  };
  $('btnShare').onclick = function () { App.shareMenu(this); };
  $('btnSave').title = 'Save (Ctrl+S)';
  $('btnSave').onclick = function () { App.save(); };
  document.addEventListener('keydown', function (e) {
    if (!S.pkg || !(e.ctrlKey || e.metaKey) || (e.key || '').toLowerCase() !== 's') return;
    e.preventDefault(); e.stopImmediatePropagation(); if (e.shiftKey) App.saveAs(); else App.save();
  }, true);
})(window);
