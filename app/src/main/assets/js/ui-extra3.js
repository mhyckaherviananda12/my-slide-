// Fitur tambahan gelombang 3: Equation, cetak handout dan catatan, komentar modern, export video.
(function (g) {
  'use strict';
  var U = g.UI, $ = U.$, App = g.App, S = App.S, E = g.OXE, X = g.OX, C = g.OXC, M = g.OXMATH, RB = App.RB, kid = C.kid, kids = C.kids, at = C.at, esc = U.esc, NS = C.NSMAP, btn = RB.btn, grp = RB.grp, PXE = 9525;
  Object.assign(U.IC, { sigma: '<path d="M18 5H6l6 7-6 7h12"/>', printer: '<path d="M7 9V4h10v5M7 17H4v-7h16v7h-3"/><rect x="7" y="14" width="10" height="6"/>' });
  function wrapTab(tab, fn) { var o = RB.tabs[tab]; if (!o) return; RB.tabs[tab] = function () { var gs = o.apply(this, arguments) || []; return fn(gs) || gs; }; }
  function groupOf(gs, label) { var h = null; gs.forEach(function (gr) { var l = gr && gr.querySelector && gr.querySelector('.gl'); if (l && l.textContent === label) h = gr; }); return h; }

  // ================= Equation =================
  var PAL = {
    Structures: [['\\frac{a}{b}', '\\frac{}{}'], ['x^{n}', '^{}'], ['x_{i}', '_{}'], ['\\sqrt{x}', '\\sqrt{}'], ['\\sqrt[n]{x}', '\\sqrt[]{}'], ['\\sum_{i}^{n}', '\\sum_{}^{} '], ['\\int_{a}^{b}', '\\int_{}^{} '], ['\\prod_{i}^{n}', '\\prod_{}^{} '], ['\\lim_{x\\to 0}', '\\lim_{ \\to } '], ['\\left(x\\right)', '\\left(  \\right)'], ['\\left[x\\right]', '\\left[  \\right]'], ['\\left|x\\right|', '\\left|  \\right|'], ['\\begin{bmatrix}a&b\\\\c&d\\end{bmatrix}', '\\begin{bmatrix}  &  \\\\  &  \\end{bmatrix}'], ['\\begin{cases}a\\\\b\\end{cases}', '\\begin{cases}  &  \\\\  &  \\end{cases}'], ['\\vec{v}', '\\vec{}'], ['\\hat{x}', '\\hat{}'], ['\\overline{x}', '\\overline{}'], ['\\dot{x}', '\\dot{}'], ['\\ddot{x}', '\\ddot{}'], ['\\binom{n}{k}', '\\binom{}{}']],
    Greek: 'alpha beta gamma delta epsilon zeta eta theta lambda mu nu xi pi rho sigma tau phi varphi chi psi omega Gamma Delta Theta Lambda Sigma Phi Psi Omega'.split(' ').map(function (k) { return ['\\' + k, '\\' + k + ' ']; }),
    Symbols: 'times div pm mp cdot leq geq neq approx equiv propto infty partial nabla to Rightarrow Leftrightarrow in notin subset cup cap forall exists degree angle perp parallel therefore ldots cdots hbar'.split(' ').map(function (k) { return ['\\' + k, '\\' + k + ' ']; }),
    Functions: 'sin cos tan arcsin arccos arctan sinh cosh log ln exp det max min'.split(' ').map(function (k) { return ['\\' + k, '\\' + k + ' ']; })
  };
  var READY = [['Quadratic formula', 'x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}'], ['Pythagoras', 'a^2 + b^2 = c^2'], ['Circle area', 'A = \\pi r^2'], ['Newton second law', '\\sum \\vec{F} = m\\vec{a}'], ['Ohm law', 'V = I R'], ['PID controller', 'u(t) = K_p e(t) + K_i \\int_0^t e(\\tau)\\,d\\tau + K_d \\frac{de(t)}{dt}'], ['Transfer function', 'G(s) = \\frac{\\omega_n^2}{s^2 + 2\\zeta\\omega_n s + \\omega_n^2}'], ['Fourier series', 'f(x) = a_0 + \\sum_{n=1}^{\\infty}\\left(a_n\\cos\\frac{n\\pi x}{L} + b_n\\sin\\frac{n\\pi x}{L}\\right)'], ['Taylor series', 'e^x = 1 + \\frac{x}{1!} + \\frac{x^2}{2!} + \\cdots'], ['Mean', '\\bar{x} = \\frac{1}{n}\\sum_{i=1}^{n} x_i'], ['Standard deviation', 's = \\sqrt{\\frac{\\sum_{i=1}^{n}(x_i-\\bar{x})^2}{n-1}}'], ['Rotation matrix', 'R = \\begin{bmatrix}\\cos\\theta & -\\sin\\theta \\\\ \\sin\\theta & \\cos\\theta\\end{bmatrix}'], ['Euler identity', 'e^{i\\pi} + 1 = 0'], ['Normal distribution', 'f(x) = \\frac{1}{\\sigma\\sqrt{2\\pi}} e^{-\\frac{(x-\\mu)^2}{2\\sigma^2}}']];
  App.EQREADY = READY;
  // huruf rumus dimuat lebih awal supaya ukuran kotak rumus tepat
  try { document.fonts.load("20px 'STIX Two Math'", 'x√∑'); } catch (e) { }
  function setSz(el, sz) { Array.prototype.forEach.call(el.getElementsByTagNameNS(NS.a, 'rPr'), function (r) { r.setAttribute('sz', Math.round(sz * 100)); }); return el; }
  function measure(src, sz) { var d = document.createElement('div'); d.style.cssText = 'position:fixed;left:-9999px;top:0;white-space:nowrap;font-size:' + (sz * 4 / 3) + 'px'; d.innerHTML = '<span class="mth blk" style="display:inline-block">' + M.preview(src) + '</span>'; document.body.appendChild(d); var r = d.firstChild.getBoundingClientRect(), o = { w: r.width, h: r.height }; d.remove(); return o; }
  App.insertEquation = function (src, sz) {
    M.toOmml(src); sz = sz || 28; var m = measure(src, sz), Z = X.slideSize(S.pkg), w = Math.min(Z.cx * 0.96, Math.round((m.w + 40) * PXE)), h = Math.round((m.h + 24) * PXE);
    var n = App.addNode(function () {
      var nd = E.addTextBox(S.pkg, App.curPath(), Math.round((Z.cx - w) / 2), Math.round((Z.cy - h) / 2), w, h), tb = kid(nd, 'txBody'), d = nd.ownerDocument, p = kid(tb, 'p');
      kids(p).forEach(function (c) { if (c.localName !== 'pPr') p.removeChild(c); }); p.appendChild(setSz(M.mathEl(d, src, false), sz));
      var bp = kid(tb, 'bodyPr'); bp.setAttribute('wrap', 'square'); bp.setAttribute('anchor', 'ctr'); kids(bp).forEach(function (c) { bp.removeChild(c); }); bp.appendChild(C.fromXml(d, '<a:noAutofit xmlns:a="' + NS.a + '"/>'));
      var cn = kid(X.nvOf(nd), 'cNvPr'); cn.setAttribute('name', 'Equation ' + cn.getAttribute('id')); cn.setAttribute('descr', M.linear(p)); S.pkg.touch(d); return nd;
    });
    return n;
  };
  function eqDialog(o) { // o: {src, sz, onOk, title}
    U.modal(function (b, close) {
      $('modalBox').classList.add('wide'); b.appendChild(U.el('h3', null, o.edit ? 'Edit Equation' : 'Equation'));
      var pv = U.el('div', 'eqprev'), ta = U.el('textarea'), ok = U.el('button', 'btn pri', o.edit ? 'Update' : 'Insert'); pv.id = 'eqPrev'; ta.id = 'eqSrc'; ta.rows = 2; ta.spellcheck = false; ta.autocapitalize = 'off'; ta.value = o.src || ''; ta.placeholder = 'Type here, for example  x = \\frac{-b}{2a}';
      ta.style.cssText = 'width:100%;box-sizing:border-box;margin-top:8px;background:#2b2b2b;color:#eee;border:1px solid #555;border-radius:6px;padding:10px;font:16px Cousine,monospace';
      function upd() { var s = ta.value.trim(); pv.classList.remove('bad'); if (!s) { pv.innerHTML = '<span style="font-size:14px;color:#777">The preview appears here</span>'; ok.disabled = true; return; } try { pv.innerHTML = '<span class="mth blk">' + M.preview(s) + '</span>'; ok.disabled = false; } catch (e) { pv.classList.add('bad'); pv.textContent = e.message; ok.disabled = true; } }
      ta.oninput = upd; b.appendChild(pv); b.appendChild(ta);
      function ins(t) { var st = ta.selectionStart, en = ta.selectionEnd, sel = ta.value.slice(st, en), k = t.indexOf('{}'), tx = sel && k >= 0 ? t.slice(0, k + 1) + sel + t.slice(k + 1) : t; ta.value = ta.value.slice(0, st) + tx + ta.value.slice(en); var c = sel && k >= 0 ? st + tx.length : k >= 0 ? st + k + 1 : /\\left. {2}/.test(t) ? st + t.indexOf('  ') + 1 : st + t.length; ta.focus(); ta.setSelectionRange(c, c); upd(); }
      var tabs = U.el('div', 'eqtabs'), box = U.el('div', 'eqpal');
      function showPal(n) {
        Array.prototype.forEach.call(tabs.children, function (x) { x.classList.toggle('on', x.textContent === n); }); box.innerHTML = ''; box.classList.toggle('wide', n === 'Ready made');
        (n === 'Ready made' ? READY : PAL[n]).forEach(function (r) { var q = U.el('button'); if (n === 'Ready made') { q.textContent = r[0]; q.style.fontSize = '13px'; q.onclick = function () { ta.value = r[1]; upd(); }; } else { try { q.innerHTML = M.preview(r[0]); } catch (e) { q.textContent = r[0]; } q.title = r[0]; if (/begin|binom/.test(r[0])) q.className = 'big'; q.onclick = function () { ins(r[1]); }; } box.appendChild(q); });
      }
      Object.keys(PAL).concat(['Ready made']).forEach(function (n) { var q = U.el('button', '', n); q.onclick = function () { showPal(n); }; tabs.appendChild(q); });
      b.appendChild(tabs); b.appendChild(box); showPal('Structures');
      var bt = U.el('div', 'btns'), sl = U.el('label', null, 'Size <input id="eqSz" type="number" min="8" max="200" value="' + (o.sz || 28) + '" class="sel2 num" style="width:70px">'), c = U.el('button', 'btn', 'Cancel'); sl.style.marginRight = 'auto'; c.onclick = close;
      ok.onclick = function () { var s = ta.value.trim(), z = Math.max(8, Math.min(200, +$('eqSz').value || 28)); try { M.toOmml(s); } catch (e) { upd(); return; } close(); o.onOk(s, z); };
      bt.appendChild(sl); bt.appendChild(c); bt.appendChild(ok); b.appendChild(bt); upd(); setTimeout(function () { ta.focus(); }, 60);
    });
  }
  App.equationDialog = function () {
    var ed = S.editing && S.editing.node && S.editing.node.localName === 'sp' ? S.editing : null, pos = ed ? S.savedSel : null, node = ed && ed.node;
    if (ed) App.commitEdit();
    eqDialog({ onOk: function (src, z) { if (node && node.parentNode) insertInline(node, pos, src); else App.insertEquation(src, z); } });
  };
  // rumus di tengah kalimat, pada posisi kursor
  function insertInline(node, pos, src) {
    App.mutate(function () {
      var ps = kids(kid(node, 'txBody'), 'p'), p = ps[Math.min(pos ? pos.b.pi : ps.length - 1, ps.length - 1)], off = pos ? pos.b.off : 1e9, d = node.ownerDocument, m = M.mathEl(d, src, true), ref = null, acc = 0, sz = null;
      kids(p).some(function (r) {
        if (r.localName !== 'r' && r.localName !== 'fld' && r.localName !== 'br') return false; var t = kid(r, 't'), len = r.localName === 'br' ? 1 : t ? t.textContent.length : 0, rp = kid(r, 'rPr'); if (rp && rp.hasAttribute('sz')) sz = rp.getAttribute('sz');
        if (off <= acc) { ref = r; return true; }
        if (off < acc + len && r.localName === 'r') { var r2 = r.cloneNode(true); kid(r2, 't').textContent = t.textContent.slice(off - acc); t.textContent = t.textContent.slice(0, off - acc); p.insertBefore(r2, r.nextSibling); ref = r2; return true; }
        acc += len; return false;
      });
      if (sz) setSz(m, +sz / 100); p.insertBefore(m, ref || kid(p, 'endParaRPr')); S.pkg.touch(d);
    });
    App.renderStage(); App.select([node]); App.refreshThumb();
  }
  App.insertInlineEquation = insertInline;
  // ketuk dua kali pada rumus membuka dialog Equation
  App.mathEdit = function (n, ev) {
    if (!n || n.localName !== 'sp') return false; var tb = kid(n, 'txBody'), ms = tb ? Array.prototype.filter.call(tb.getElementsByTagName('*'), M.isMath) : []; if (!ms.length) return false;
    var tg = ev && ev.target && ev.target.closest && ev.target.closest('.mth'), only = !kids(tb, 'p').some(function (p) { return X.textOf(p).trim(); }), m = tg ? tg.__mn : only ? ms[0] : null; if (!m) return false;
    var r = m.getElementsByTagNameNS(NS.a, 'rPr')[0], sz = r && r.hasAttribute('sz') ? +r.getAttribute('sz') / 100 : 28, inline = !m.getElementsByTagNameNS('http://schemas.openxmlformats.org/officeDocument/2006/math', 'oMathPara').length;
    eqDialog({ edit: true, src: M.toLatex(m), sz: sz, onOk: function (src, z) {
      App.mutate(function () { var ne = setSz(M.mathEl(m.ownerDocument, src, inline, M.justOf(m)), z); m.parentNode.replaceChild(ne, m); if (only && !inline && ms.length === 1 && !X.phOf(n)) { var q = measure(src, z), f = X.effXfrm(n, S.r.ctx); E.setXfrm(S.pkg, n, { x: f.x, y: f.y, cx: Math.max(f.cx, Math.round((q.w + 40) * PXE)), cy: Math.max(f.cy, Math.round((q.h + 24) * PXE)) }, null); } S.pkg.touch(m.ownerDocument); });
      App.renderStage(); App.select([n]); App.refreshThumb();
    } });
    return true;
  };
  wrapTab('insert', function (gs) { var b = btn('Equation', 'sigma', App.equationDialog, { big: true }), i = gs.indexOf(groupOf(gs, 'Text')); gs.splice(i < 0 ? gs.length : i + 1, 0, grp('Symbols', [b])); });

  // ================= cetak: slide penuh, halaman catatan, handout =================
  var LAY = [['full', 'Full Page Slides'], ['notes', 'Notes Pages'], ['outline', 'Outline'], ['h1', 'Handout, 1 slide per page'], ['h2', 'Handout, 2 slides per page'], ['h3', 'Handout, 3 slides with note lines'], ['h4', 'Handout, 4 slides per page'], ['h6', 'Handout, 6 slides per page'], ['h9', 'Handout, 9 slides per page']];
  function rangeOf(s, n) { var o = []; String(s || '').split(/[,;\s]+/).forEach(function (x) { var m = /^(\d+)(?:-(\d+))?$/.exec(x); if (!m) return; var a = +m[1], b = +(m[2] || m[1]); if (b < a) { var t = a; a = b; b = t; } for (var i = Math.max(1, a); i <= Math.min(n, b); i++) if (o.indexOf(i - 1) < 0) o.push(i - 1); }); return o; }
  App.parseRange = rangeOf;
  function wrapLines(cx, text, w) {
    var out = []; String(text).split('\n').forEach(function (par) { var line = ''; par.split(/(\s+)/).forEach(function (wd) { while (cx.measureText(wd).width > w && wd.length > 1) { var k = wd.length; while (k > 1 && cx.measureText(line + wd.slice(0, k)).width > w) k--; out.push(line + wd.slice(0, k)); line = ''; wd = wd.slice(k); } if (cx.measureText(line + wd).width > w && line.trim()) { out.push(line); line = /^\s+$/.test(wd) ? '' : wd; } else line += wd; }); out.push(line); }); return out;
  }
  // o: {layout, idx, paper: a4|letter, land, frame, gray, numbers}. hasil daftar kanvas halaman
  App.makePages = function (o) {
    var sz = X.slideSize(S.pkg), ar = sz.cx / sz.cy, ps = E.slidePaths(S.pkg), P = o.paper === 'letter' ? [612, 792] : [595, 842], K = 150 / 72, pages = [], chain = Promise.resolve(), land = o.layout === 'full' ? ar > 1 : !!o.land;
    var pw = land ? P[1] : P[0], ph = land ? P[0] : P[1], W = Math.round(pw * K), H = Math.round(ph * K), mg = Math.round(36 * K), FF = 'Carlito, Arimo, sans-serif';
    function newPage() { var cv = document.createElement('canvas'); cv.width = W; cv.height = H; var cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, W, H); cx.fillStyle = '#111'; cx.textBaseline = 'alphabetic'; pages.push({ cv: cv, cx: cx }); return pages[pages.length - 1]; }
    function foot() { pages.forEach(function (p, i) { p.cx.fillStyle = '#555'; p.cx.font = Math.round(10 * K) + 'px ' + FF; if (o.layout !== 'full') { p.cx.textAlign = 'left'; p.cx.fillText(S.name, mg, H - mg * 0.5); p.cx.textAlign = 'right'; p.cx.fillText(String(i + 1), W - mg, H - mg * 0.5); } }); }
    function slideAt(pg, i, x, y, w, h) { var sw = Math.min(w, h * ar), sh = sw / ar, sx = x + (w - sw) / 2, sy = y + (h - sh) / 2; return App.slideCanvas(i, Math.max(300, Math.round(sw))).then(function (c) { pg.cx.save(); if (o.gray) pg.cx.filter = 'grayscale(1)'; pg.cx.drawImage(c, sx, sy, sw, sh); pg.cx.restore(); if (o.frame !== false) { pg.cx.strokeStyle = '#333'; pg.cx.lineWidth = 1.5; pg.cx.strokeRect(sx, sy, sw, sh); } return { x: sx, y: sy, w: sw, h: sh }; }); }
    function step(fn) { chain = chain.then(fn); }
    var idx = o.idx, done = 0; function tickB() { done++; U.busy(true, 'Preparing pages… ' + done + ' of ' + idx.length); }
    step(function () { return document.fonts && document.fonts.load ? Promise.all([document.fonts.load('16px Carlito'), document.fonts.load('bold 16px Carlito')]).catch(function () { }) : null; });
    if (o.layout === 'full') idx.forEach(function (i) { step(function () { tickB(); return slideAt(newPage(), i, mg * 0.5, mg * 0.5, W - mg, H - mg); }); });
    else if (o.layout === 'notes') idx.forEach(function (i) { step(function () {
      tickB(); var pg = newPage(), h1 = (H - 2 * mg) * 0.42;
      return slideAt(pg, i, mg, mg, W - 2 * mg, h1).then(function () {
        var fs = Math.round(12 * K), lh = Math.round(fs * 1.35), y = mg + h1 + lh * 1.6, bottom = H - mg * 1.3, txt = E.getNotes(S.pkg, ps[i]) || ''; pg.cx.font = fs + 'px ' + FF; pg.cx.fillStyle = '#111'; pg.cx.textAlign = 'left';
        wrapLines(pg.cx, txt, W - 2 * mg).forEach(function (l) { if (y > bottom) { pg = newPage(); pg.cx.font = fs + 'px ' + FF; y = mg + lh; } pg.cx.fillText(l, mg, y); y += lh; });
      });
    }); });
    else if (o.layout === 'outline') step(function () {
      var pg = newPage(), y = mg, fs = Math.round(12 * K), lh = Math.round(fs * 1.35), bottom = H - mg * 1.3;
      function put(t, x, bold) { pg.cx.font = (bold ? 'bold ' : '') + fs + 'px ' + FF; wrapLines(pg.cx, t, W - mg - x).forEach(function (l) { if (y + lh > bottom) { pg = newPage(); y = mg; pg.cx.font = (bold ? 'bold ' : '') + fs + 'px ' + FF; } y += lh; pg.cx.fillText(l, x, y); }); }
      idx.forEach(function (i) { var ti = '', body = []; kids(E.tree(S.pkg.xml(ps[i])), 'sp').forEach(function (sp) { var h = X.phOf(sp), tb = kid(sp, 'txBody'); if (!h || !tb) return; var ty = at(h, 'type', 'obj'); if (ty === 'title' || ty === 'ctrTitle') ti = kids(tb, 'p').map(X.textOf).join(' '); else if (!/^(dt|ftr|sldNum)$/.test(ty)) kids(tb, 'p').forEach(function (p) { var t = X.textOf(p); if (t.trim()) body.push([C.atn(kid(p, 'pPr'), 'lvl', 0), t]); }); }); y += lh * 0.5; put((i + 1) + '   ' + (ti || 'Untitled slide'), mg, true); body.forEach(function (b) { put('• ' + b[1], mg + fs * (2 + b[0] * 1.6)); }); });
    });
    else {
      var n = +o.layout.slice(1), g3 = n === 3, cols = land ? { 1: 1, 2: 2, 4: 2, 6: 3, 9: 3 }[n] : { 1: 1, 2: 1, 4: 2, 6: 2, 9: 3 }[n], rows = g3 ? 3 : Math.ceil(n / cols), gap = mg * 0.6; if (g3) cols = 2;
      for (var q = 0; q < idx.length; q += n) (function (part) {
        var pg = null; step(function () { pg = newPage(); });
        part.forEach(function (i, k) { step(function () {
          tickB(); var cw = (W - 2 * mg - gap * (cols - 1)) / cols, ch = (H - 2.4 * mg - gap * (rows - 1)) / rows, c = g3 ? 0 : k % cols, r = g3 ? k : Math.floor(k / cols), x = mg + c * (cw + gap), y = mg + r * (ch + gap), lab = Math.round(11 * K);
          return slideAt(pg, i, x, y, cw, ch - lab * 1.5).then(function (b) {
            pg.cx.fillStyle = '#444'; pg.cx.font = Math.round(9 * K) + 'px ' + FF; pg.cx.textAlign = 'center'; pg.cx.fillText(String(i + 1), b.x + b.w / 2, b.y + b.h + lab);
            if (g3) { pg.cx.strokeStyle = '#999'; pg.cx.lineWidth = 1; for (var l = 1; l <= 7; l++) { var ly = b.y + b.h * l / 7; pg.cx.beginPath(); pg.cx.moveTo(mg + cw + gap, ly); pg.cx.lineTo(W - mg, ly); pg.cx.stroke(); } }
          });
        }); });
      })(idx.slice(q, q + n));
    }
    return chain.then(function () { foot(); return { pages: pages.map(function (p) { return p.cv; }), pw: pw, ph: ph, land: land }; });
  };
  function jpg(cv) { return new Promise(function (res) { cv.toBlob(function (b) { b.arrayBuffer().then(function (a) { res(new Uint8Array(a)); }); }, 'image/jpeg', 0.9); }); }
  App.pagesPdf = function (o) { return App.makePages(o).then(function (r) { return Promise.all(r.pages.map(jpg)).then(function (js) { return App.pdfFromJpegs(js.map(function (j, i) { return { jpg: j, w: r.pages[i].width, h: r.pages[i].height, pw: r.pw, ph: r.ph }; })); }); }); };
  function printPages(o) {
    return App.makePages(o).then(function (r) { return Promise.all(r.pages.map(jpg)).then(function (js) {
      var area = $('printArea'); if (!area) { area = U.el('div'); area.id = 'printArea'; document.body.appendChild(area); } area.innerHTML = '';
      var st = U.el('style'); st.textContent = '@page{size:' + (o.paper === 'letter' ? 'letter' : 'A4') + ' ' + (r.land ? 'landscape' : 'portrait') + ';margin:0}@media print{#printArea img{display:block;width:100%;page-break-after:always;break-after:page}#printArea img:last-child{page-break-after:auto;break-after:auto}}'; area.appendChild(st);
      return Promise.all(js.map(function (j) { return new Promise(function (res) { var im = new Image(); im.onload = im.onerror = res; im.src = URL.createObjectURL(new Blob([j], { type: 'image/jpeg' })); area.appendChild(im); }); })).then(function () { U.busy(false); Native.print(S.name); });
    }); });
  }
  App.printDialog = function () {
    if (S.editing) App.commitEdit(); if (S.masterView) App.closeMaster(); var n = E.slidePaths(S.pkg).length;
    U.modal(function (b, close) {
      b.appendChild(U.el('h3', null, 'Print')); var f = U.el('div'); f.style.cssText = 'display:grid;gap:10px;margin:8px 0';
      f.innerHTML = '<label>Layout<br><select id="prLay" class="sel2" style="width:100%">' + LAY.map(function (l) { return '<option value="' + l[0] + '">' + l[1] + '</option>'; }).join('') + '</select></label><label>Slides<br><select id="prRng" class="sel2" style="width:100%"><option value="all">All slides</option><option value="cur">Current slide</option><option value="cus">Custom range</option></select></label><label id="prCusL" hidden>Range, for example 1-3, 5<br><input id="prCus" class="sel2" style="width:100%;box-sizing:border-box" value="1-' + n + '"></label>' +
        '<div style="display:flex;gap:10px"><label style="flex:1">Paper<br><select id="prPap" class="sel2" style="width:100%"><option value="a4">A4</option><option value="letter">Letter</option></select></label><label style="flex:1">Orientation<br><select id="prOri" class="sel2" style="width:100%" disabled><option value="">Portrait</option><option value="l">Landscape</option></select></label></div><label><input type="checkbox" id="prFr" checked> Frame slides</label><label><input type="checkbox" id="prGr"> Grayscale</label><label><input type="checkbox" id="prHid"> Include hidden slides</label>';
      b.appendChild(f); $('prRng').onchange = function () { $('prCusL').hidden = this.value !== 'cus'; }; $('prLay').onchange = function () { $('prOri').disabled = this.value === 'full'; };
      function opts() { var r = $('prRng').value, ps = E.slidePaths(S.pkg), ix = r === 'cur' ? [Math.min(S.cur, n - 1)] : r === 'cus' ? rangeOf($('prCus').value, n) : ps.map(function (_, i) { return i; }); if (r === 'all' && !$('prHid').checked) ix = ix.filter(function (i) { return S.pkg.xml(ps[i]).documentElement.getAttribute('show') !== '0'; }); return { layout: $('prLay').value, idx: ix, paper: $('prPap').value, land: !!$('prOri').value, frame: $('prFr').checked, gray: $('prGr').checked }; }
      function go(fn) { return function () { var o = opts(); if (!o.idx.length) { U.toast('No slides match that range'); return; } close(); U.busy(true, 'Preparing pages…'); Promise.resolve(fn(o)).then(function () { U.busy(false); }, function (e) { U.busy(false); console.error(e); U.toast('Failed: ' + (e.message || e)); }); }; }
      var bt = U.el('div', 'btns'), c = U.el('button', 'btn', 'Cancel'), pd = U.el('button', 'btn', 'Save as PDF'), pr = U.el('button', 'btn pri', 'Print'); c.onclick = close;
      pd.onclick = go(function (o) { return App.pagesPdf(o).then(function (y) { U.busy(false); return Native.saveFile(S.name + (o.layout === 'full' ? '' : o.layout === 'notes' ? ' notes' : o.layout === 'outline' ? ' outline' : ' handout') + '.pdf', 'application/pdf', y).then(function (r) { if (r) U.toast('PDF saved'); }); }); }); pr.onclick = go(printPages);
      bt.appendChild(c); bt.appendChild(pd); bt.appendChild(pr); b.appendChild(bt);
    });
  };
  App.printAll = App.printDialog;

  // ================= export video =================
  // isConfigSupported di Android kadang bilang bisa padahal gagal, jadi tiap calon dicoba dengan tiga bingkai sungguhan
  function trial(cfg) {
    return new Promise(function (res) {
      var got = 0, desc = false, done = false, enc = null, tm = setTimeout(function () { end(false); }, 6000);
      function end(ok) { if (done) return; done = true; clearTimeout(tm); try { if (enc && enc.state !== 'closed') enc.close(); } catch (e) { } res(ok); }
      try {
        enc = new VideoEncoder({ output: function (c, m) { got++; if (m && m.decoderConfig) desc = true; }, error: function () { end(false); } }); enc.configure(cfg);
        var cv = document.createElement('canvas'); cv.width = cfg.width; cv.height = cfg.height; var cx = cv.getContext('2d');
        for (var i = 0; i < 3; i++) { cx.fillStyle = i % 2 ? '#fff' : '#36c'; cx.fillRect(0, 0, cv.width, cv.height); var f = new VideoFrame(cv, { timestamp: Math.round(i * 1e6 / cfg.framerate), duration: Math.round(1e6 / cfg.framerate) }); enc.encode(f, { keyFrame: i === 0 }); f.close(); }
        enc.flush().then(function () { end(got >= 1 && desc); }, function () { end(false); });
      } catch (e) { end(false); }
    });
  }
  function pickCodec(w, h, fps) {
    if (typeof VideoEncoder === 'undefined' || !g.Mp4Muxer) return Promise.resolve(null);
    var br = w >= 1900 ? 8e6 : w >= 1200 ? 4e6 : 2e6, w16 = Math.round(w / 16) * 16, h16 = Math.round(h / 16) * 16, list = [], i = 0;
    // banyak encoder Android hanya menerima ukuran kelipatan 16
    ['avc1.640028', 'avc1.4d0028', 'avc1.42e028', 'avc1.42001f'].forEach(function (c) { list.push([c, 'avc', w, h]); if (w16 !== w || h16 !== h) list.push([c, 'avc', w16, h16]); });
    list.push(['avc1.42e028', 'avc', w16, h16, 'prefer-software'], ['vp09.00.40.08', 'vp9', w, h], ['vp09.00.40.08', 'vp9', w, h, 'prefer-software'], ['av01.0.08M.08', 'av1', w, h]);
    return (function next() {
      if (i >= list.length) return Promise.resolve(null); var c = list[i++], cfg = { codec: c[0], width: c[2], height: c[3], bitrate: br, framerate: fps }; if (c[1] === 'avc') cfg.avc = { format: 'avc' }; if (c[4]) cfg.hardwareAcceleration = c[4];
      return Promise.resolve().then(function () { return VideoEncoder.isConfigSupported(cfg); }).then(function (r) { return r && r.supported ? trial(cfg) : false; }).then(function (ok) { return ok ? { cfg: cfg, mux: c[1] } : next(); }, next);
    })();
  }
  function ease(p) { return p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2; }
  // transisi pada kanvas. jenis yang rumit memakai pudar
  function mixFrame(cx, W, H, a, b, id, dir, p) {
    var D = { l: [-1, 0], r: [1, 0], u: [0, -1], d: [0, 1] }[(dir || 'l').charAt(0)] || [-1, 0], e = ease(p); cx.globalAlpha = 1; cx.setTransform(1, 0, 0, 1, 0, 0);
    if (id === 'push') { cx.drawImage(a, D[0] * W * e, D[1] * H * e); cx.drawImage(b, D[0] * W * (e - 1), D[1] * H * (e - 1)); }
    else if (id === 'cover') { cx.drawImage(a, 0, 0); cx.drawImage(b, D[0] * W * (e - 1), D[1] * H * (e - 1)); }
    else if (id === 'uncover' || id === 'reveal') { cx.drawImage(b, 0, 0); cx.drawImage(a, D[0] * W * e, D[1] * H * e); }
    else if (id === 'wipe') { cx.drawImage(a, 0, 0); cx.save(); cx.beginPath(); cx.rect(D[0] < 0 ? W * (1 - p) : 0, D[1] < 0 ? H * (1 - p) : 0, D[0] ? W * p : W, D[1] ? H * p : H); cx.clip(); cx.drawImage(b, 0, 0); cx.restore(); }
    else if (id === 'split') { cx.drawImage(a, 0, 0); cx.save(); cx.beginPath(); cx.rect(W / 2 * (1 - e), 0, W * e, H); cx.clip(); cx.drawImage(b, 0, 0); cx.restore(); }
    else if (id === 'zoom') { cx.drawImage(a, 0, 0); cx.globalAlpha = p; var s = 0.3 + 0.7 * e; cx.drawImage(b, W * (1 - s) / 2, H * (1 - s) / 2, W * s, H * s); }
    else if (id === 'shape' || id === 'ripple') { cx.drawImage(a, 0, 0); cx.save(); cx.beginPath(); cx.arc(W / 2, H / 2, Math.hypot(W, H) / 2 * e, 0, 7); cx.clip(); cx.drawImage(b, 0, 0); cx.restore(); }
    else { cx.drawImage(a, 0, 0); cx.globalAlpha = p; cx.drawImage(b, 0, 0); }
    cx.globalAlpha = 1;
  }
  // rencana waktu: tiap slide bisa punya beberapa keadaan mengikuti langkah animasinya
  App.videoPlan = function (o) {
    var ps = E.slidePaths(S.pkg), out = []; ps.forEach(function (p, i) {
      if (S.pkg.xml(p).documentElement.getAttribute('show') === '0') return; var t = {}, an = []; try { t = E.getTransition(S.pkg, p) || {}; } catch (e) { } if (o.anims !== false) try { an = E.getAnims(S.pkg, p).list.filter(function (e) { return e.k !== 'media'; }); } catch (e2) { }
      var steps = an.length ? g.FX.steps(an).length : 0, hold = o.timings !== false && t.adv && t.advTm > 0 ? t.advTm : o.sec || 5, sp = E.transSpec ? E.transSpec(t) : { id: t.type, a: {} };
      out.push({ i: i, hold: Math.max(0.5, hold), trans: out.length && sp.id && sp.id !== 'none' ? { id: sp.id, dir: sp.a && sp.a.dir, dur: Math.max(0.2, Math.min(3, t.dur || 0.7)) } : null, list: an, steps: steps });
    }); return out;
  };
  App.exportVideo = function (o, prog) {
    o = o || {}; var sz = X.slideSize(S.pkg), H = o.h || 720, W = Math.round(H * sz.cx / sz.cy / 2) * 2, fps = o.fps || 24, plan = App.videoPlan(o), stop = { v: false }; App.__vidStop = stop; H = Math.round(H / 2) * 2;
    if (W * H > 1920 * 1088) { var kk = Math.sqrt(1920 * 1080 / (W * H)); W = Math.floor(W * kk / 2) * 2; H = Math.floor(H * kk / 2) * 2; }
    if (!plan.length) return Promise.reject(new Error('There are no visible slides'));
    return (o.recorder ? Promise.resolve(null) : pickCodec(W, H, fps)).then(function (pc) {
      if (pc) { W = pc.cfg.width; H = pc.cfg.height; }
      var cv = document.createElement('canvas'); cv.width = W; cv.height = H; var cx = cv.getContext('2d', { alpha: false }), last = null, bad = null, fr = 0, enc = null, mux = null, rec = null, parts = [], mt = null, t0 = 0;
      cx.fillStyle = '#fff'; cx.fillRect(0, 0, W, H);
      if (pc) { mux = new Mp4Muxer.Muxer({ target: new Mp4Muxer.ArrayBufferTarget(), video: { codec: pc.mux, width: W, height: H, frameRate: fps }, fastStart: 'in-memory' }); enc = new VideoEncoder({ output: function (c, m) { mux.addVideoChunk(c, m); }, error: function (e) { bad = e; } }); enc.configure(pc.cfg); }
      else { // cadangan terakhir, merekam kanvas dengan kecepatan nyata menjadi WebM
        if (typeof MediaRecorder === 'undefined' || !cv.captureStream) throw new Error('This device cannot create videos');
        mt = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'].filter(function (x) { return MediaRecorder.isTypeSupported(x); })[0]; if (!mt) throw new Error('This device cannot create videos');
        rec = new MediaRecorder(cv.captureStream(fps), { mimeType: mt, videoBitsPerSecond: 4e6 }); rec.ondataavailable = function (e) { if (e.data && e.data.size) parts.push(e.data); }; rec.onerror = function (e) { bad = e.error || new Error('Recording failed'); }; rec.start(500); rec.pause();
      }
      function chk() { if (bad) throw bad; if (stop.v) throw new Error('Cancelled'); }
      function live(sec, draw) { return new Promise(function (res, rej) { rec.resume(); var s0 = performance.now(); (function st() { try { chk(); var p = Math.min(1, (performance.now() - s0) / (sec * 1000)); draw(p); if (p >= 1) { rec.pause(); t0 += sec; res(); } else setTimeout(st, 1000 / fps); } catch (e) { rej(e); } })(); }); }
      function frame() { chk(); var f = new VideoFrame(cv, { timestamp: Math.round(fr * 1e6 / fps), duration: Math.round(1e6 / fps) }); enc.encode(f, { keyFrame: fr % (fps * 2) === 0 }); f.close(); fr++; }
      function breathe() { return new Promise(function (r) { (function w() { if (bad || enc.encodeQueueSize < 12) setTimeout(r, 0); else setTimeout(w, 8); })(); }); }
      function plainDraw() { cx.setTransform(1, 0, 0, 1, 0, 0); cx.globalAlpha = 1; cx.drawImage(last, 0, 0, W, H); }
      function hold(sec) { if (rec) return live(sec, plainDraw); var n = Math.max(1, Math.round(sec * fps)), k = 0; plainDraw(); return (function go() { for (var q = 0; q < 12 && k < n; q++, k++) frame(); return k < n ? breathe().then(go) : breathe(); })(); }
      function blend(a, b, id, dir, sec) { if (rec) return live(sec, function (p) { mixFrame(cx, W, H, a, b, id, dir, p); }); var n = Math.max(2, Math.round(sec * fps)), k = 0; return (function go() { for (var q = 0; q < 6 && k < n; q++) { k++; mixFrame(cx, W, H, a, b, id, dir, k / n); frame(); } return k < n ? breathe().then(go) : breathe(); })(); }
      function shot(sl, k) { return App.slideCanvas(sl.i, W, sl.steps ? function (root) { var fx = g.FX.prepare(root, sl.list); g.FX.applyState(fx, k); } : null).then(function (c) { if (c.width === W && c.height === H) return c; var z = document.createElement('canvas'); z.width = W; z.height = H; z.getContext('2d').drawImage(c, 0, 0, W, H); return z; }); }
      var chain = Promise.resolve();
      plan.forEach(function (sl, q) {
        chain = chain.then(function () { prog && prog(q, plan.length); return shot(sl, 0); }).then(function (c) { var pv = last; last = c; return pv && sl.trans ? blend(pv, c, sl.trans.id, sl.trans.dir, sl.trans.dur) : null; });
        if (!sl.steps) chain = chain.then(function () { return hold(sl.hold); });
        else { chain = chain.then(function () { return hold(0.8); }); for (var k = 1; k <= sl.steps; k++) (function (k) { chain = chain.then(function () { return shot(sl, k); }).then(function (c) { var pv = last; last = c; return blend(pv, c, 'fade', '', 0.5); }).then(function () { return hold(Math.max(k === sl.steps ? 1.5 : 0.8, (sl.hold - 0.8) / sl.steps - 0.5)); }); })(k); }
      });
      if (rec) return chain.then(function () { return new Promise(function (r) { rec.onstop = r; rec.stop(); }); }).then(function () { return new Blob(parts, { type: 'video/webm' }).arrayBuffer(); }).then(function (ab) { if (bad) throw bad; return { bytes: new Uint8Array(ab), w: W, h: H, sec: t0, codec: mt, ext: 'webm', mime: 'video/webm' }; }, function (e) { try { rec.stop(); } catch (x) { } throw e; });
      return chain.then(function () { return enc.flush(); }).then(function () { if (bad) throw bad; enc.close(); mux.finalize(); return { bytes: new Uint8Array(mux.target.buffer), w: W, h: H, frames: fr, sec: fr / fps, codec: pc.mux, ext: 'mp4', mime: 'video/mp4' }; }).catch(function (e) { try { enc.close(); } catch (x) { } if (o.recorder === undefined && e.message !== 'Cancelled') return App.exportVideo(Object.assign({}, o, { recorder: true }), prog); throw e; });
    });
  };
  App.videoDialog = function () {
    if (S.editing) App.commitEdit(); if (S.masterView) App.closeMaster();
    U.modal(function (b, close) {
      b.appendChild(U.el('h3', null, 'Export a Video')); var f = U.el('div'); f.style.cssText = 'display:grid;gap:10px;margin:8px 0';
      f.innerHTML = '<label>Quality<br><select id="vdQ" class="sel2" style="width:100%"><option value="1080">Full HD (1080p)</option><option value="720" selected>HD (720p)</option><option value="480">Standard (480p), smallest file</option></select></label><label>Seconds on each slide <input id="vdS" type="number" min="1" max="120" step="0.5" value="5" class="sel2 num" style="width:80px"></label><label><input type="checkbox" id="vdT" checked> Use recorded timings where a slide has one</label><label><input type="checkbox" id="vdA" checked> Include animations</label><p style="font-size:13px;color:#aaa;margin:0">The video has no sound. Animations appear as a fade, and complex transitions are replaced with a fade.</p>'; b.appendChild(f);
      var bt = U.el('div', 'btns'), c = U.el('button', 'btn', 'Cancel'), o = U.el('button', 'btn pri', 'Create Video'); c.onclick = close;
      o.onclick = function () {
        var op = { h: +$('vdQ').value, sec: Math.max(1, +$('vdS').value || 5), timings: $('vdT').checked, anims: $('vdA').checked }; close(); U.busy(true, 'Creating video…'); Native.keepScreenOn(true);
        App.exportVideo(op, function (i, n) { U.busy(true, 'Creating video… slide ' + (i + 1) + ' of ' + n); }).then(function (r) { U.busy(false); Native.keepScreenOn(false); return Native.saveFile(S.name + '.' + r.ext, r.mime, r.bytes).then(function (ok) { if (ok) U.toast('Video saved, ' + Math.round(r.sec) + ' seconds'); }); }).catch(function (e) { U.busy(false); Native.keepScreenOn(false); console.error(e); U.toast('Video failed: ' + (e.message || e)); });
      };
      bt.appendChild(c); bt.appendChild(o); b.appendChild(bt);
    });
  };
})(window);
