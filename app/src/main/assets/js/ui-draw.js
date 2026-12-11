// Tab Draw (pena, stabilo, penghapus tinta), Insert: Icons, SmartArt sederhana, rekam audio,
// tautan ke slide lain atau email, dan sunting teks bentuk di dalam grup.
(function (g) {
  'use strict';
  var U = g.UI, $ = U.$, App = g.App, S = App.S, E = g.OXE, X = g.OX, C = g.OXC, RB = App.RB, kid = C.kid, kids = C.kids, at = C.at, esc = U.esc;
  var btn = RB.btn, grp = RB.grp, row = RB.row, col = RB.col;
  var PXE = 9525;

  // ================= Draw =================
  var PENS = [{ id: 'p1', c: '#000000', w: 2.5, a: 1, n: 'Pen: Black' }, { id: 'p2', c: '#E81224', w: 2.5, a: 1, n: 'Pen: Red' }, { id: 'p3', c: '#0078D4', w: 2.5, a: 1, n: 'Pen: Blue' }, { id: 'p4', c: '#16A34A', w: 2.5, a: 1, n: 'Pen: Green' }, { id: 'hl', c: '#FFF100', w: 14, a: 0.5, n: 'Highlighter' }];
  var draw = { tool: null, touch: true };
  function cv() {
    var c = $('drawLayer'); if (c) return c;
    c = document.createElement('canvas'); c.id = 'drawLayer'; c.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;z-index:5'; $('stageBox').appendChild(c); return c;
  }
  function sizeCv() { var c = cv(), b = $('stageBox'), dpr = devicePixelRatio || 1; c.width = b.clientWidth * dpr; c.height = b.clientHeight * dpr; c.style.width = b.clientWidth + 'px'; c.style.height = b.clientHeight + 'px'; c.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0); }
  function setDraw(t) {
    draw.tool = t; document.body.classList.toggle('drawing', !!t); $('stageScroll').dataset.tool = t || '';
    if (t) { App.select([]); sizeCv(); }
    RB.refresh();
  }
  App.setDrawTool = setDraw;
  function penOf(id) { return PENS.filter(function (p) { return p.id === id; })[0]; }
  var cur = null;
  function slidePt(e) { var r = $('stageBox').getBoundingClientRect(); return [(e.clientX - r.left) / S.zoom, (e.clientY - r.top) / S.zoom]; }
  function wants(e) { return draw.tool && S.pkg && S.view === 'normal' && (draw.touch || e.pointerType !== 'touch') && !e.target.closest('#ctx'); }
  $('stageScroll').addEventListener('pointerdown', function (e) {
    if (!wants(e)) return; e.stopPropagation(); e.preventDefault();
    if (draw.tool === 'eraser') { cur = { erase: true, based: false }; eraseAt(e); return; }
    var p = penOf(draw.tool); cur = { pts: [slidePt(e)], c: p.c, w: p.w, a: p.a, pid: e.pointerId };
    try { $('stageScroll').setPointerCapture(e.pointerId); } catch (x) { }
  }, true);
  $('stageScroll').addEventListener('pointermove', function (e) {
    if (!cur || !draw.tool) return; e.stopPropagation(); e.preventDefault();
    if (cur.erase) { eraseAt(e); return; }
    var q = slidePt(e), l = cur.pts[cur.pts.length - 1]; if (Math.hypot(q[0] - l[0], q[1] - l[1]) * S.zoom < 1.2) return; cur.pts.push(q);
    var c = cv().getContext('2d'), z = S.zoom; c.clearRect(0, 0, c.canvas.width, c.canvas.height); c.save(); c.globalAlpha = cur.a; c.strokeStyle = cur.c; c.lineWidth = cur.w * S.r.w / 1280 * z; c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath(); cur.pts.forEach(function (p, i) { if (i) c.lineTo(p[0] * z, p[1] * z); else c.moveTo(p[0] * z, p[1] * z); }); c.stroke(); c.restore();
  }, true);
  function finish(e) {
    if (!cur) return; e && e.stopPropagation(); var s = cur; cur = null; cv().getContext('2d').clearRect(0, 0, cv().width, cv().height);
    if (s.erase) { if (s.based) App.endLive(); return; }
    var W = S.r.w, H = S.r.h, stroke = { pts: s.pts.map(function (p) { return [p[0] / W, p[1] / H]; }), c: s.c, w: s.w, a: s.a };
    var path = App.curPath(), size = X.slideSize(S.pkg);
    App.mutate(function () { var d = S.pkg.xml(path); E.addNode(S.pkg, path, App.inkXml(d, E.nextShapeId(d), stroke, size)); });
    App.renderStage(); App.refreshThumb();
  }
  $('stageScroll').addEventListener('pointerup', function (e) { if (cur) finish(e); }, true);
  $('stageScroll').addEventListener('pointercancel', function (e) { if (cur) finish(e); }, true);
  function eraseAt(e) {
    var hit = null; document.elementsFromPoint(e.clientX, e.clientY).some(function (el) { var sp = el.closest && el.closest('.shp'); if (sp && sp.__node && /^Ink/.test(at(kid(X.nvOf(sp.__node), 'cNvPr'), 'name', ''))) { hit = sp.__node; return true; } return false; });
    if (!hit) return; if (!cur.based) { App.beginLive(); cur.based = true; } E.removeNode(S.pkg, hit); S.dirty = true; App.renderStage();
  }
  document.addEventListener('keydown', function (e) { if (draw.tool && e.key === 'Escape') { setDraw(null); e.preventDefault(); } });
  App.on('slide', function () { if (draw.tool) sizeCv(); });
  addEventListener('resize', function () { if (draw.tool) sizeCv(); });
  var oZoom = App.setZoom; App.setZoom = function (z) { oZoom(z); if (draw.tool) sizeCv(); };
  RB.tabs.draw = function () {
    function pb(p) { return btn('', null, function () { setDraw(draw.tool === p.id ? null : p.id); }, { big: true, title: p.n, glyph: '<span style="display:inline-block;width:12px;height:30px;border-radius:2px 2px 6px 6px;background:' + p.c + ';' + (p.id === 'hl' ? 'width:18px;opacity:.85' : '') + '"></span>', on: function () { return draw.tool === p.id; } }); }
    return [
      grp('Drawing Tools', [btn('Select', 'sel', function () { setDraw(null); }, { big: true, on: function () { return !draw.tool; } })].concat(PENS.map(pb)).concat([btn('Eraser', null, function () { setDraw(draw.tool === 'eraser' ? null : 'eraser'); }, { big: true, glyph: '⌫', on: function () { return draw.tool === 'eraser'; } })])),
      grp('Pen Options', [col([btn('Thickness', null, function (b) { U.menu(b, [{ h: 'Thickness' }].concat([1, 2.5, 4, 6, 10, 16].map(function (w) { return { t: w + ' px', fn: function () { var p = penOf(draw.tool) || PENS[0]; p.w = w; if (!draw.tool) setDraw(p.id); } }; }))); }, { sm: true, car: true, glyph: '≡', title: 'Thickness' }), btn('Color', null, function (b) { U.colorMenu(b, {}, function (h) { if (!h) return; var p = penOf(draw.tool) || PENS[0]; p.c = '#' + h; if (!draw.tool) setDraw(p.id); RB.refresh(); RB.show('draw'); }); }, { sm: true, car: true, glyph: '🎨', title: 'Pen Color' })]),
        btn('Draw with Touch', null, function () { draw.touch = !draw.touch; U.toast(draw.touch ? 'Finger drawing is on' : 'Only a stylus draws now. Fingers select and scroll.'); RB.refresh(); }, { big: true, glyph: '☝', on: function () { return draw.touch; } })]),
      grp('Ink', [btn('Erase All Ink', null, function () { var path = App.curPath(), d = S.pkg.xml(path), list = kids(E.tree(d)).filter(function (n) { var nv = X.nvOf(n), cn = nv && kid(nv, 'cNvPr'); return cn && /^Ink/.test(at(cn, 'name', '')); }); if (!list.length) { U.toast('No ink on this slide'); return; } App.mutate(function () { list.forEach(function (n) { E.removeNode(S.pkg, n); }); }); App.renderStage(); App.refreshThumb(); U.toast('Ink removed'); }, { big: true, glyph: '🗑' })])
    ];
  };
  // keluar dari mode gambar saat pindah tab
  App.on('sel', function () { if (draw.tool && S.sel.length) setDraw(null); });
  $('tabRow').addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('button'); if (b && b.dataset.t !== 'draw' && draw.tool) setDraw(null); });

  // ================= sunting teks bentuk di dalam grup =================
  var gdn = { x: 0, y: 0 };
  $('stageScroll').addEventListener('pointerdown', function (e) { gdn = { x: e.clientX, y: e.clientY }; });
  $('stageScroll').addEventListener('pointerup', function (e) {
    if (Math.hypot(e.clientX - gdn.x, e.clientY - gdn.y) > 8) return;
    if (draw.tool || S.editing || S.sel.length !== 1 || S.sel[0].localName !== 'grpSp' || S.drag) return;
    var el = e.target.closest && e.target.closest('.shp'); if (!el || !el.__node || el.__node === S.sel[0] || el.__node.localName !== 'sp') return;
    if (!S.sel[0].contains(el.__node)) return;
    if (S._grpTap && S._grpTap.node === S.sel[0] && Date.now() - S._grpTap.t < 1500) { var n = el.__node; S._grpTap = null; setTimeout(function () { App.enterEdit(n, e); }, 0); }
    else S._grpTap = { node: S.sel[0], t: Date.now() };
  });

  // ================= Icons =================
  function loadIcons() {
    if (g.ICONS) return Promise.resolve(g.ICONS);
    return new Promise(function (res, rej) { var s = document.createElement('script'); s.src = 'js/icons.js'; s.onload = function () { res(g.ICONS); }; s.onerror = rej; document.head.appendChild(s); });
  }
  function svgOf(body, color, px) { return '<svg xmlns="http://www.w3.org/2000/svg"' + (px ? ' width="' + px + '" height="' + px + '"' : '') + ' viewBox="0 0 24 24" fill="none" stroke="' + color + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + body + '</svg>'; }
  function pngOf(svg, px) {
    return new Promise(function (res, rej) {
      var im = new Image(); im.onload = function () { var c = document.createElement('canvas'); c.width = c.height = px; c.getContext('2d').drawImage(im, 0, 0, px, px); c.toBlob(function (b) { b.arrayBuffer().then(function (ab) { res(new Uint8Array(ab)); }); }, 'image/png'); };
      im.onerror = rej; im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    });
  }
  function insertIcons(list, color) {
    var W = App.slideSize(), sz = 914400, gap = 228600, tw = list.length * sz + (list.length - 1) * gap, x0 = Math.max(0, (W.cx - tw) / 2), y0 = (W.cy - sz) / 2, made = [];
    return Promise.all(list.map(function (ic) { return pngOf(svgOf(ic.b, color, 512), 512).then(function (png) { return { ic: ic, png: png }; }); })).then(function (rs) {
      App.mutate(function () {
        var path = App.curPath();
        rs.forEach(function (r, i) {
          var pic = E.addPicture(S.pkg, path, r.png, 'png', sz, sz, x0 + i * (sz + gap), y0);
          var svgBytes = new TextEncoder().encode('<?xml version="1.0" encoding="UTF-8"?>' + svgOf(r.ic.b, color, 96));
          var k = 1; while (S.pkg.zip.file('ppt/media/image' + k + '.svg')) k++; var mp = 'ppt/media/image' + k + '.svg';
          S.pkg.zip.file(mp, svgBytes, { createFolders: false }); S.pkg.ensureDefault('svg', 'image/svg+xml');
          var rid = S.pkg.addRel(path, 'image', mp), blip = C.pth(pic, 'blipFill/blip');
          blip.appendChild(C.fromXml(pic.ownerDocument, '<a:extLst><a:ext uri="{96DAC541-7B7A-43D3-8B79-37D633B846F1}"><asvg:svgBlip xmlns:asvg="http://schemas.microsoft.com/office/drawing/2016/SVG/main" r:embed="' + rid + '"/></a:ext></a:extLst>'));
          var cn = kid(X.nvOf(pic), 'cNvPr'); cn.setAttribute('name', 'Graphic ' + cn.getAttribute('id')); cn.setAttribute('descr', r.ic.n.replace(/-/g, ' '));
          made.push(pic);
        });
      });
      App.renderStage(); App.refreshThumb(); App.select(made.filter(function (n) { return App.stageEl(n); })); U.toast(made.length > 1 ? made.length + ' icons inserted' : 'Icon inserted');
      return made;
    });
  }
  App.insertIcons = function (names, color) { return loadIcons().then(function (I) { return insertIcons(names.map(function (n) { var i = I.n.indexOf(n); return { n: n, b: I.b[i] }; }).filter(function (x) { return x.b; }), color || '#262626'); }); };
  function iconsDialog() {
    U.busy(true, 'Loading icons…');
    loadIcons().then(function (I) {
      U.busy(false);
      var picked = [], color = '#262626', cat = 'People', q = '';
      U.modal(function (b, close) {
        b.classList.add('wide');
        b.appendChild(U.el('h3', null, 'Insert Icons'));
        var srch = U.el('input'); srch.placeholder = 'Search ' + I.n.length + ' icons (English, for example "school" or "robot")'; srch.style.cssText = 'width:100%;box-sizing:border-box;margin-bottom:8px'; b.appendChild(srch);
        var cats = U.el('div'); cats.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px'; b.appendChild(cats);
        var gridEl = U.el('div', 'icgrid'); b.appendChild(gridEl);
        var foot = U.el('div'); foot.style.cssText = 'display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-top:8px'; b.appendChild(foot);
        foot.appendChild(U.el('span', null, 'Color'));
        ['#262626', '#FFFFFF', '#4472C4', '#ED7D31', '#70AD47', '#C00000', '#7030A0', '#FFC000'].forEach(function (c) { var s = U.el('button', 'swatch' + (c === color ? ' on' : '')); s.style.cssText = 'width:26px;height:26px;border-radius:50%;border:2px solid #666;background:' + c; s.onclick = function () { color = c; Array.prototype.forEach.call(foot.querySelectorAll('.swatch'), function (x) { x.classList.toggle('on', x === s); }); draw(); }; foot.appendChild(s); });
        var cnt = U.el('span'); cnt.style.marginLeft = 'auto'; foot.appendChild(cnt);
        Object.keys(I.c).concat(['All']).forEach(function (k) { var c = U.el('button', 'chip' + (k === cat ? ' on' : ''), esc(k)); c.onclick = function () { cat = k; q = ''; srch.value = ''; Array.prototype.forEach.call(cats.children, function (x) { x.classList.toggle('on', x === c); }); draw(); }; cats.appendChild(c); });
        function list() {
          if (q) { var t = q.toLowerCase(); var out = []; for (var i = 0; i < I.n.length && out.length < 240; i++) if (I.n[i].indexOf(t) >= 0 || I.t[i].indexOf(t) >= 0) out.push(i); return out; }
          if (cat === 'All') return I.n.map(function (_, i) { return i; }).slice(0, 400);
          return I.c[cat].map(function (n) { return I.n.indexOf(n); }).filter(function (i) { return i >= 0; });
        }
        function draw() {
          gridEl.innerHTML = '';
          list().forEach(function (i) {
            var bt = U.el('button', 'icbtn' + (picked.indexOf(i) >= 0 ? ' on' : '') + (color === '#FFFFFF' ? ' dark' : ''), svgOf(I.b[i], color, 36)); bt.title = I.n[i].replace(/-/g, ' ');
            bt.onclick = function () { var k = picked.indexOf(i); if (k >= 0) picked.splice(k, 1); else picked.push(i); bt.classList.toggle('on', k < 0); upd(); };
            gridEl.appendChild(bt);
          });
          upd();
        }
        var bt = U.el('div', 'btns'), c = U.el('button', 'btn', 'Cancel'), ok = U.el('button', 'btn pri', 'Insert');
        function upd() { cnt.textContent = picked.length ? picked.length + ' selected' : ''; ok.disabled = !picked.length; ok.textContent = picked.length > 1 ? 'Insert (' + picked.length + ')' : 'Insert'; }
        var tmo = 0; srch.oninput = function () { clearTimeout(tmo); tmo = setTimeout(function () { q = srch.value.trim(); draw(); }, 200); };
        c.onclick = close; ok.onclick = function () { var sel = picked.map(function (i) { return { n: I.n[i], b: I.b[i] }; }); close(); insertIcons(sel, color); };
        bt.appendChild(c); bt.appendChild(ok); b.appendChild(bt);
        b.appendChild(U.el('p', 'credit', 'Icons by Lucide (lucide.dev), ISC License.'));
        draw();
      });
    }).catch(function () { U.busy(false); U.toast('Icons could not be loaded'); });
  }
  App.iconsDialog = iconsDialog;

  // ================= SmartArt sederhana =================
  var SA = [
    ['process', 'Basic Process', 'Step 1\nStep 2\nStep 3'], ['cycle', 'Basic Cycle', 'Plan\nDo\nCheck\nAct'], ['hierarchy', 'Hierarchy', 'Director\n- Manager A\n- Manager B\n- Manager C'],
    ['list', 'Vertical List', 'First point\nSecond point\nThird point'], ['pyramid', 'Pyramid', 'Vision\nStrategy\nOperations'], ['timeline', 'Timeline', '2023 Idea\n2024 Prototype\n2025 Testing\n2026 Launch'],
    ['venn', 'Venn', 'People\nProcess\nTechnology'], ['matrix', 'Matrix', 'Strengths\nWeaknesses\nOpportunities\nThreats']
  ];
  function saIcon(k) {
    var a = '#4472c4', s = '<svg width="64" height="40" viewBox="0 0 64 40">';
    if (k === 'process') s += '<rect x="2" y="12" width="16" height="16" rx="3" fill="' + a + '"/><path d="M20 20h4" stroke="#999" stroke-width="2"/><rect x="24" y="12" width="16" height="16" rx="3" fill="' + a + '"/><path d="M42 20h4" stroke="#999" stroke-width="2"/><rect x="46" y="12" width="16" height="16" rx="3" fill="' + a + '"/>';
    else if (k === 'cycle') s += '<circle cx="32" cy="20" r="14" fill="none" stroke="#999" stroke-width="2"/><circle cx="32" cy="6" r="6" fill="' + a + '"/><circle cx="46" cy="20" r="6" fill="' + a + '"/><circle cx="32" cy="34" r="6" fill="' + a + '"/><circle cx="18" cy="20" r="6" fill="' + a + '"/>';
    else if (k === 'hierarchy') s += '<rect x="24" y="2" width="16" height="10" rx="2" fill="' + a + '"/><path d="M32 12v6M10 18h44M10 18v6M32 18v6M54 18v6" stroke="#999" stroke-width="1.5" fill="none"/><rect x="2" y="24" width="16" height="10" rx="2" fill="' + a + '"/><rect x="24" y="24" width="16" height="10" rx="2" fill="' + a + '"/><rect x="46" y="24" width="16" height="10" rx="2" fill="' + a + '"/>';
    else if (k === 'list') s += '<rect x="8" y="2" width="48" height="10" rx="2" fill="' + a + '"/><rect x="8" y="15" width="48" height="10" rx="2" fill="' + a + '"/><rect x="8" y="28" width="48" height="10" rx="2" fill="' + a + '"/>';
    else if (k === 'pyramid') s += '<path d="M32 2L40 14H24Z" fill="' + a + '"/><path d="M23 16h18l7 10H16Z" fill="' + a + '" opacity=".8"/><path d="M15 28h34l7 10H8Z" fill="' + a + '" opacity=".6"/>';
    else if (k === 'timeline') s += '<path d="M2 20h60" stroke="#999" stroke-width="2"/><circle cx="10" cy="20" r="4" fill="' + a + '"/><circle cx="25" cy="20" r="4" fill="' + a + '"/><circle cx="40" cy="20" r="4" fill="' + a + '"/><circle cx="55" cy="20" r="4" fill="' + a + '"/>';
    else if (k === 'venn') s += '<circle cx="25" cy="16" r="12" fill="' + a + '" opacity=".6"/><circle cx="39" cy="16" r="12" fill="#ed7d31" opacity=".6"/><circle cx="32" cy="27" r="12" fill="#a5a5a5" opacity=".6"/>';
    else s += '<rect x="12" y="2" width="19" height="17" rx="2" fill="' + a + '"/><rect x="33" y="2" width="19" height="17" rx="2" fill="#ed7d31"/><rect x="12" y="21" width="19" height="17" rx="2" fill="#a5a5a5"/><rect x="33" y="21" width="19" height="17" rx="2" fill="#ffc000"/>';
    return s + '</svg>';
  }
  function boxXml(id, prst, x, y, w, h, text, fill, o) {
    o = o || {}; var sz = o.sz || Math.max(1000, Math.min(2400, Math.round(h / 12700 * 0.32) * 100));
    var fillX = fill === 'none' ? '<a:noFill/>' : '<a:solidFill>' + fill + '</a:solidFill>', lnX = o.ln || '<a:ln w="12700"><a:solidFill><a:schemeClr val="lt1"/></a:solidFill></a:ln>';
    var font = o.font || 'lt1', rot = o.rot ? ' rot="' + Math.round(o.rot * 60000) + '"' : '';
    var ins = o.ins || { l: 45720, t: 45720, r: 45720, b: 45720, a: 'ctr' };
    var body = text == null ? '' : '<p:txBody><a:bodyPr spcFirstLastPara="0" vert="horz" wrap="square" lIns="' + Math.round(ins.l) + '" tIns="' + Math.round(ins.t) + '" rIns="' + Math.round(ins.r) + '" bIns="' + Math.round(ins.b) + '" numCol="1" anchor="' + ins.a + '" anchorCtr="0"><a:normAutofit/></a:bodyPr><a:lstStyle/><a:p><a:pPr algn="ctr"/><a:r><a:rPr lang="en-US" sz="' + sz + '" dirty="0"/><a:t>' + esc(text) + '</a:t></a:r></a:p></p:txBody>';
    return '<p:sp><p:nvSpPr><p:cNvPr id="' + id + '" name="' + (o.name || 'Diagram Shape ' + id) + '"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm' + rot + '><a:off x="' + Math.round(x) + '" y="' + Math.round(y) + '"/><a:ext cx="' + Math.round(w) + '" cy="' + Math.round(h) + '"/></a:xfrm><a:prstGeom prst="' + prst + '"><a:avLst/></a:prstGeom>' + fillX + lnX + '</p:spPr><p:style><a:lnRef idx="2"><a:schemeClr val="lt1"/></a:lnRef><a:fillRef idx="1"><a:schemeClr val="accent1"/></a:fillRef><a:effectRef idx="0"><a:schemeClr val="accent1"/></a:effectRef><a:fontRef idx="minor"><a:schemeClr val="' + font + '"/></a:fontRef></p:style>' + body + '</p:sp>';
  }
  function lineXml(id, x1, y1, x2, y2) {
    var x = Math.min(x1, x2), y = Math.min(y1, y2), fh = x2 < x1 ? ' flipH="1"' : '', fv = y2 < y1 ? ' flipV="1"' : '';
    return '<p:cxnSp><p:nvCxnSpPr><p:cNvPr id="' + id + '" name="Connector ' + id + '"/><p:cNvCxnSpPr/><p:nvPr/></p:nvCxnSpPr><p:spPr><a:xfrm' + fh + fv + '><a:off x="' + Math.round(x) + '" y="' + Math.round(y) + '"/><a:ext cx="' + Math.round(Math.abs(x2 - x1)) + '" cy="' + Math.round(Math.abs(y2 - y1)) + '"/></a:xfrm><a:prstGeom prst="line"><a:avLst/></a:prstGeom><a:ln w="19050"><a:solidFill><a:schemeClr val="accent1"><a:shade val="60000"/></a:schemeClr></a:solidFill></a:ln></p:spPr></p:cxnSp>';
  }
  var ACC = ['accent1', 'accent2', 'accent3', 'accent4', 'accent5', 'accent6'];
  function clr(i, mono) { return '<a:schemeClr val="' + (mono ? 'accent1' : ACC[i % 6]) + '"' + (mono && i ? '><a:lumMod val="' + Math.max(40, 100 - i * 15) + '000"/><a:lumOff val="' + Math.min(60, i * 15) + '000"/></a:schemeClr>' : '/>'); }
  function buildDiagram(kind, lines, area) {
    var X0 = area.x, Y0 = area.y, W = area.w, H = area.h, parts = [], id = area.id;
    var items = lines.map(function (l) { var m = /^(\s+|-+\s*|•\s*)/.exec(l); return { t: l.replace(/^[\s\-•]+/, '').trim(), lvl: m ? 1 : 0 }; }).filter(function (i) { return i.t; });
    var n = Math.max(1, items.length);
    if (kind === 'process') {
      var aw = W * 0.06, bw = (W - aw * (n - 1) * 1.6) / n, bh = Math.min(H, bw * 0.75), y = Y0 + (H - bh) / 2;
      items.forEach(function (it, i) { var x = X0 + i * (bw + aw * 1.6); parts.push(boxXml(id++, 'roundRect', x, y, bw, bh, it.t, clr(0, true))); if (i < n - 1) parts.push(boxXml(id++, 'rightArrow', x + bw + aw * 0.3, y + bh / 2 - aw * 0.6, aw, aw * 1.2, null, '<a:schemeClr val="accent1"><a:tint val="60000"/></a:schemeClr>', { ln: '<a:ln><a:noFill/></a:ln>' })); });
    } else if (kind === 'cycle') {
      var R = Math.min(W, H) / 2 * 0.72, cx = X0 + W / 2, cy = Y0 + H / 2, d = Math.min(R * 1.05, 2 * Math.PI * R / n * 0.62);
      items.forEach(function (it, i) { var a = -Math.PI / 2 + i * 2 * Math.PI / n; parts.push(boxXml(id++, 'ellipse', cx + R * Math.cos(a) - d / 2, cy + R * Math.sin(a) - d / 2, d, d, it.t, clr(i))); var a2 = a + Math.PI / n, s = d * 0.32; parts.push(boxXml(id++, 'rightArrow', cx + R * Math.cos(a2) - s / 2, cy + R * Math.sin(a2) - s * 0.35, s, s * 0.7, null, '<a:schemeClr val="accent1"><a:tint val="60000"/></a:schemeClr>', { ln: '<a:ln><a:noFill/></a:ln>', rot: (a2 * 180 / Math.PI + 90 + 360) % 360 })); });
    } else if (kind === 'hierarchy') {
      var root = items.filter(function (i) { return !i.lvl; })[0] || items[0], kidsL = items.filter(function (i) { return i !== root; }), k = Math.max(1, kidsL.length);
      var bw2 = Math.min(W * 0.3, (W - (k - 1) * W * 0.03) / k), bh2 = Math.min(H * 0.3, bw2 * 0.55), rx = X0 + (W - bw2) / 2, ry = Y0 + H * 0.08, cyk = Y0 + H * 0.6;
      parts.push(boxXml(id++, 'roundRect', rx, ry, bw2, bh2, root.t, clr(0, true)));
      var gapk = k > 1 ? (W - k * bw2) / (k - 1) : 0, mid = ry + bh2 + (cyk - ry - bh2) / 2;
      if (kidsL.length) { parts.push(lineXml(id++, rx + bw2 / 2, ry + bh2, rx + bw2 / 2, mid)); var xs = kidsL.map(function (_, i) { return (k > 1 ? X0 + i * (bw2 + gapk) : X0 + (W - bw2) / 2) + bw2 / 2; }); if (k > 1) parts.push(lineXml(id++, xs[0], mid, xs[xs.length - 1], mid)); }
      kidsL.forEach(function (it, i) { var x = k > 1 ? X0 + i * (bw2 + gapk) : X0 + (W - bw2) / 2; parts.push(lineXml(id++, x + bw2 / 2, mid, x + bw2 / 2, cyk)); parts.push(boxXml(id++, 'roundRect', x, cyk, bw2, bh2, it.t, clr(1, true))); });
    } else if (kind === 'list') {
      var gh = H * 0.04, bh3 = (H - gh * (n - 1)) / n;
      items.forEach(function (it, i) { var y = Y0 + i * (bh3 + gh); parts.push(boxXml(id++, 'rect', X0, y, W * 0.06, bh3, null, clr(i), { ln: '<a:ln><a:noFill/></a:ln>' })); parts.push(boxXml(id++, 'rect', X0 + W * 0.07, y, W * 0.93, bh3, it.t, '<a:schemeClr val="' + ACC[i % 6] + '"><a:lumMod val="20000"/><a:lumOff val="80000"/></a:schemeClr>', { font: 'tx1', ln: '<a:ln><a:noFill/></a:ln>' })); });
    } else if (kind === 'pyramid') {
      var lh = H / n, PW = Math.min(W, H * 1.4), px = X0 + (W - PW) / 2;
      items.forEach(function (it, i) { var top = PW * i / n, bot = PW * (i + 1) / n, y = Y0 + i * lh; if (i === 0) parts.push(boxXml(id++, 'triangle', px + (PW - bot) / 2, y, bot, lh, it.t, clr(i, true))); else { parts.push(boxXml(id++, 'trapezoid', px + (PW - bot) / 2, y, bot, lh, it.t, clr(i, true)).replace('<a:avLst/>', '<a:avLst><a:gd name="adj" fmla="val ' + Math.max(0, Math.round((bot - top) / 2 / lh * 100000 * lh / Math.min(bot, lh))) + '"/></a:avLst>')); } });
    } else if (kind === 'timeline') {
      var ly = Y0 + H / 2, dW = W / n, dd = Math.min(H * 0.12, dW * 0.25);
      parts.push(boxXml(id++, 'rightArrow', X0, ly - H * 0.04, W, H * 0.08, null, '<a:schemeClr val="accent1"><a:tint val="50000"/></a:schemeClr>', { ln: '<a:ln><a:noFill/></a:ln>' }));
      items.forEach(function (it, i) { var cx2 = X0 + dW * (i + 0.5); parts.push(boxXml(id++, 'ellipse', cx2 - dd / 2, ly - dd / 2, dd, dd, null, clr(i))); var up = i % 2 === 0, th = H * 0.32; parts.push(boxXml(id++, 'rect', cx2 - dW * 0.48, up ? ly - dd - th : ly + dd, dW * 0.96, th, it.t, 'none', { font: 'tx1', ln: '<a:ln><a:noFill/></a:ln>' })); });
    } else if (kind === 'venn') {
      var r = Math.min(W, H) * 0.32, cx3 = X0 + W / 2, cy3 = Y0 + H / 2, off = r * 0.62;
      items.slice(0, 4).forEach(function (it, i, arr) { var a = -Math.PI / 2 + i * 2 * Math.PI / arr.length; var ca = Math.cos(a), sa = Math.sin(a), k2 = r * 0.9, ins = { l: 45720 + Math.max(0, ca) * k2, r: 45720 + Math.max(0, -ca) * k2, t: 45720 + Math.max(0, sa) * k2, b: 45720 + Math.max(0, -sa) * k2, a: 'ctr' }; parts.push(boxXml(id++, 'ellipse', cx3 + off * ca - r, cy3 + off * sa - r, r * 2, r * 2, it.t, '<a:schemeClr val="' + ACC[i % 6] + '"><a:alpha val="50000"/></a:schemeClr>', { font: 'tx1', sz: 1800, ins: ins })); });
    } else {
      var cw = W / 2, ch = H / 2, gg = Math.min(W, H) * 0.02;
      items.slice(0, 4).forEach(function (it, i) { parts.push(boxXml(id++, 'roundRect', X0 + (i % 2) * cw + gg / 2, Y0 + Math.floor(i / 2) * ch + gg / 2, cw - gg, ch - gg, it.t, clr(i))); });
    }
    return { xml: parts.join(''), next: id };
  }
  function insertDiagram(kind, text) {
    var Wd = App.slideSize(), area = { x: Wd.cx * 0.1, y: Wd.cy * 0.2, w: Wd.cx * 0.8, h: Wd.cy * 0.68 }, grpEl;
    App.mutate(function () {
      var path = App.curPath(), d = S.pkg.xml(path), id = E.nextShapeId(d); area.id = id + 1;
      var b = buildDiagram(kind, text.split(/\r?\n/), area), name = (SA.filter(function (s) { return s[0] === kind; })[0] || [0, 'Diagram'])[1];
      grpEl = E.addNode(S.pkg, path, '<p:grpSp><p:nvGrpSpPr><p:cNvPr id="' + id + '" name="Diagram ' + id + ' (' + esc(name) + ')"/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="' + Math.round(area.x) + '" y="' + Math.round(area.y) + '"/><a:ext cx="' + Math.round(area.w) + '" cy="' + Math.round(area.h) + '"/><a:chOff x="' + Math.round(area.x) + '" y="' + Math.round(area.y) + '"/><a:chExt cx="' + Math.round(area.w) + '" cy="' + Math.round(area.h) + '"/></a:xfrm></p:grpSpPr>' + b.xml + '</p:grpSp>');
    });
    App.renderStage(); App.refreshThumb(); App.select([grpEl]); U.toast('Diagram inserted. Tap a box twice to edit its text.');
    return grpEl;
  }
  App.insertDiagram = insertDiagram;
  function smartArtDialog(anchor) {
    U.openPop(anchor, function (p, close) {
      p.appendChild(U.el('h4', null, 'Choose a SmartArt Graphic'));
      var gr = U.el('div'); gr.style.cssText = 'display:grid;grid-template-columns:repeat(4,92px);gap:6px;padding:4px 8px';
      SA.forEach(function (s) { var b = U.el('button', 'mi', saIcon(s[0]) + '<span style="font-size:11px">' + esc(s[1]) + '</span>'); b.style.cssText = 'display:flex;flex-direction:column;align-items:center;gap:2px;padding:6px 2px'; b.onclick = function () { close(); textDialog(s); }; gr.appendChild(b); });
      p.appendChild(gr);
    });
    function textDialog(s) {
      U.modal(function (b, close) {
        b.appendChild(U.el('h3', null, s[1]));
        b.appendChild(U.el('p', null, s[0] === 'hierarchy' ? 'Type one item per line. The first line is the top box. Start a line with a dash for the boxes below it.' : 'Type one item per line.'));
        var ta = U.el('textarea'); ta.rows = 7; ta.style.cssText = 'width:100%;box-sizing:border-box'; ta.value = s[2]; b.appendChild(ta);
        var bt = U.el('div', 'btns'), c = U.el('button', 'btn', 'Cancel'), o = U.el('button', 'btn pri', 'Insert');
        c.onclick = close; o.onclick = function () { var v = ta.value.trim(); close(); if (v) insertDiagram(s[0], v); };
        bt.appendChild(c); bt.appendChild(o); b.appendChild(bt); setTimeout(function () { ta.focus(); ta.select(); }, 60);
      });
    }
  }

  // ================= rekam audio =================
  function wavBytes(chunks, rate, outRate) {
    var len = chunks.reduce(function (a, c) { return a + c.length; }, 0), all = new Float32Array(len), o = 0; chunks.forEach(function (c) { all.set(c, o); o += c.length; });
    var ratio = rate / outRate, n = Math.floor(len / ratio), buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
    function str(off, s) { for (var i = 0; i < s.length; i++) v.setUint8(off + i, s.charCodeAt(i)); }
    str(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); str(8, 'WAVE'); str(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, outRate, true); v.setUint32(28, outRate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); str(36, 'data'); v.setUint32(40, n * 2, true);
    for (var i = 0; i < n; i++) { var a = Math.floor(i * ratio), b = Math.min(len, Math.floor((i + 1) * ratio)), s = 0; for (var j = a; j < b; j++) s += all[j]; s = b > a ? s / (b - a) : all[a] || 0; s = Math.max(-1, Math.min(1, s)); v.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true); }
    return new Uint8Array(buf);
  }
  App.wavBytes = wavBytes;
  function recordDialog() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { U.toast('Recording is not available on this device'); return; }
    var rec = null, bytes = null, t0 = 0, tim = 0, url = null;
    U.modal(function (b, close0) {
      function close() { stop(true); if (url) URL.revokeObjectURL(url); close0(); }
      b.appendChild(U.el('h3', null, 'Record Sound'));
      var nm = U.el('input'); nm.value = 'Recorded Sound'; nm.style.cssText = 'width:100%;box-sizing:border-box'; b.appendChild(U.el('label', null, 'Name')); b.appendChild(nm);
      var st = U.el('div', 'recst', 'Tap Record to start.'); st.style.cssText = 'margin:12px 0;font-size:15px'; b.appendChild(st);
      var meter = U.el('div'); meter.style.cssText = 'height:8px;background:#333;border-radius:4px;overflow:hidden;margin-bottom:10px'; var bar = U.el('div'); bar.style.cssText = 'height:100%;width:0;background:#e81224;transition:width .1s'; meter.appendChild(bar); b.appendChild(meter);
      var au = document.createElement('audio'); au.controls = true; au.style.cssText = 'width:100%;display:none'; b.appendChild(au);
      var ctl = U.el('div'); ctl.style.cssText = 'display:flex;gap:8px;margin:10px 0'; var rb = U.el('button', 'btn', '● Record'), sb = U.el('button', 'btn', '■ Stop'); sb.disabled = true; ctl.appendChild(rb); ctl.appendChild(sb); b.appendChild(ctl);
      var bt = U.el('div', 'btns'), c = U.el('button', 'btn', 'Cancel'), ok = U.el('button', 'btn pri', 'Insert'); ok.disabled = true;
      rb.onclick = function () {
        navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
          var AC = g.AudioContext || g.webkitAudioContext, ctx = new AC(), src = ctx.createMediaStreamSource(stream), proc = ctx.createScriptProcessor(4096, 1, 1), chunks = [];
          proc.onaudioprocess = function (e) { var d = e.inputBuffer.getChannelData(0); chunks.push(new Float32Array(d)); var m = 0; for (var i = 0; i < d.length; i += 16) m = Math.max(m, Math.abs(d[i])); bar.style.width = Math.min(100, m * 160) + '%'; };
          src.connect(proc); proc.connect(ctx.destination);
          rec = { stream: stream, ctx: ctx, src: src, proc: proc, chunks: chunks }; t0 = Date.now(); rb.disabled = true; sb.disabled = false; ok.disabled = true; au.style.display = 'none';
          tim = setInterval(function () { var s = Math.floor((Date.now() - t0) / 1000); st.textContent = 'Recording… ' + Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }, 250);
        }).catch(function () { U.toast('Microphone permission was not given'); });
      };
      function stop(silent) {
        if (!rec) return; clearInterval(tim); var r = rec; rec = null;
        try { r.src.disconnect(); r.proc.disconnect(); } catch (e) { } r.stream.getTracks().forEach(function (t) { t.stop(); }); var rate = r.ctx.sampleRate; r.ctx.close();
        if (silent) return; bytes = wavBytes(r.chunks, rate, 22050); var secs = (bytes.length - 44) / 44100;
        st.textContent = 'Recorded ' + secs.toFixed(1) + ' seconds. Listen, record again, or insert.'; bar.style.width = '0';
        if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(new Blob([bytes], { type: 'audio/wav' })); au.src = url; au.style.display = ''; rb.disabled = false; sb.disabled = true; ok.disabled = secs < 0.2;
      }
      sb.onclick = function () { stop(false); };
      c.onclick = close; ok.onclick = function () { var nmv = (nm.value.trim() || 'Recorded Sound').replace(/[\\/:*?"<>|]/g, ''); var by = bytes; close(); App.insertMediaFile('audio', { name: nmv + '.wav', mime: 'audio/wav', bytes: by }); };
      bt.appendChild(c); bt.appendChild(ok); b.appendChild(bt);
    });
  }
  App.recordDialog = recordDialog;

  // ================= tautan =================
  function slideTitle(p) { var d = S.pkg.xml(p), t = ''; Array.prototype.some.call(d.getElementsByTagNameNS(C.NSMAP.p, 'sp'), function (sp) { var ph = C.pth(sp, 'nvSpPr/nvPr/ph'); if (ph && /title|ctrTitle/i.test(at(ph, 'type', ''))) { t = Array.prototype.map.call(sp.getElementsByTagNameNS(C.NSMAP.a, 't'), function (x) { return x.textContent; }).join(' '); return true; } return false; }); return t.trim(); }
  function applyLink(target) { // target: {url} atau {slide: path} atau {jump: 'nextslide'} atau {remove:true}
    var path = App.curPath(), objs = S.sel.filter(function (n) { return /^(sp|pic|grpSp|cxnSp|graphicFrame)$/.test(n.localName); });
    var hasText = function (n) { return n.localName === 'sp' && Array.prototype.some.call(n.getElementsByTagNameNS(C.NSMAP.a, 't'), function (t) { return t.textContent.trim(); }); };
    var rid = '', action = '';
    if (target.url) rid = S.pkg.addRel(path, 'hyperlink', target.url, true);
    else if (target.slide) { rid = S.pkg.addRel(path, 'slide', target.slide); action = 'ppaction://hlinksldjump'; }
    else if (target.jump) action = 'ppaction://hlinkshowjump?jump=' + target.jump;
    if (S.editing || objs.length && objs.every(hasText)) {
      if (target.remove) { App.format({ link: false }); return; }
      App.format({ link: rid || '-', linkAction: action || undefined, u: !!target.url });
      return;
    }
    if (!objs.length) { U.toast('Select text or an object first'); return; }
    App.mutate(function () {
      objs.forEach(function (n) { var cn = kid(X.nvOf(n), 'cNvPr'); kids(cn, 'hlinkClick').forEach(function (h) { cn.removeChild(h); }); if (target.remove) return; cn.insertBefore(C.fromXml(n.ownerDocument, '<a:hlinkClick r:id="' + rid + '"' + (action ? ' action="' + action + '"' : '') + '/>'), cn.firstChild); S.pkg.touch(n); });
    });
    App.renderStage(); App.refreshThumb(); App.select(objs); U.toast(target.remove ? 'Link removed' : 'Link added. It works in Slide Show.');
  }
  App.applyLink = applyLink;
  function linkDialog() {
    if (!S.sel.length && !S.editing) { U.toast('Select text or an object first'); return; }
    var saved = S.editing ? S.savedSel : null, mode = 'web';
    U.modal(function (b, close) {
      b.appendChild(U.el('h3', null, 'Insert Link'));
      var tabs = U.el('div'); tabs.style.cssText = 'display:flex;gap:6px;margin-bottom:10px'; b.appendChild(tabs);
      var body = U.el('div'); b.appendChild(body);
      var sel = null;
      function show(m) {
        mode = m; Array.prototype.forEach.call(tabs.children, function (x) { x.classList.toggle('on', x.dataset.m === m); }); body.innerHTML = ''; sel = null;
        if (m === 'web') body.appendChild(U.el('label', null, 'Web address<input type="text" id="lkU" placeholder="https://" value="https://" style="width:100%;box-sizing:border-box">'));
        else if (m === 'mail') body.appendChild(U.el('label', null, 'Email address<input type="email" id="lkM" style="width:100%;box-sizing:border-box">'));
        else {
          var list = U.el('div'); list.style.cssText = 'max-height:42vh;overflow:auto;border:1px solid #555;border-radius:4px'; body.appendChild(list);
          var opts = [['jump:firstslide', 'First Slide'], ['jump:lastslide', 'Last Slide'], ['jump:nextslide', 'Next Slide'], ['jump:previousslide', 'Previous Slide']].concat(E.slidePaths(S.pkg).map(function (p, i) { return ['slide:' + p, (i + 1) + '. ' + (slideTitle(p) || 'Slide ' + (i + 1))]; }));
          opts.forEach(function (o) { var it = U.el('button', 'mi', '<span>' + esc(o[1]) + '</span>'); it.style.width = '100%'; it.onclick = function () { sel = o[0]; Array.prototype.forEach.call(list.children, function (x) { x.classList.toggle('on', x === it); }); }; list.appendChild(it); });
        }
      }
      [['web', 'Web Page'], ['doc', 'Slide in This Presentation'], ['mail', 'Email Address']].forEach(function (t) { var x = U.el('button', 'chip', t[1]); x.dataset.m = t[0]; x.onclick = function () { show(t[0]); }; tabs.appendChild(x); });
      show('web');
      var bt = U.el('div', 'btns'), rm = U.el('button', 'btn', 'Remove Link'), c = U.el('button', 'btn', 'Cancel'), o = U.el('button', 'btn pri', 'OK');
      rm.onclick = function () { close(); if (saved) S.savedSel = saved; applyLink({ remove: true }); };
      c.onclick = close;
      o.onclick = function () {
        var t = null;
        if (mode === 'web') { var u = $('lkU').value.trim(); if (u && u !== 'https://') t = { url: /^[a-z]+:/i.test(u) ? u : 'https://' + u }; }
        else if (mode === 'mail') { var m = $('lkM').value.trim(); if (m) t = { url: 'mailto:' + m }; }
        else if (sel) t = /^jump:/.test(sel) ? { jump: sel.slice(5) } : { slide: sel.slice(6) };
        close(); if (!t) return; if (saved) S.savedSel = saved; applyLink(t);
      };
      bt.appendChild(rm); bt.appendChild(c); bt.appendChild(o); b.appendChild(bt);
    });
  }
  App.linkDialog = linkDialog;

  // ================= pemasangan ke ribbon =================
  var oIns = RB.tabs.insert;
  RB.tabs.insert = function () {
    var gs = oIns();
    gs.forEach(function (gr) {
      Array.prototype.forEach.call(gr.querySelectorAll ? gr.querySelectorAll('button.rb') : [], function (b) {
        var t = b.textContent.trim();
        if (t === 'Links') b.onclick = function () { linkDialog(); };
        if (t === 'Audio') b.onclick = function () { U.menu(b, [{ t: 'Audio on My Device…', fn: function () { App.insertMedia('audio'); } }, { t: 'Record Audio…', fn: recordDialog }]); };
      });
      var lbl = gr.querySelector && gr.querySelector('.gl');
      if (lbl && lbl.textContent === 'Illustration') { var it = gr.querySelector('.items'); it.appendChild(btn('Icons', null, iconsDialog, { big: true, glyph: '☺' })); it.appendChild(btn('SmartArt', null, smartArtDialog, { big: true, car: true, glyph: '⧉' })); U.paintIcons(gr); }
    });
    return gs;
  };
})(window);
