// Mesin OOXML bagian inti: paket zip, XML, relasi, tema, warna. Tanpa pustaka luar selain JSZip.
(function (g) {
  'use strict';
  var NSMAP = {
    a: 'http://schemas.openxmlformats.org/drawingml/2006/main',
    p: 'http://schemas.openxmlformats.org/presentationml/2006/main',
    r: 'http://schemas.openxmlformats.org/officeDocument/2006/relationships',
    c: 'http://schemas.openxmlformats.org/drawingml/2006/chart',
    mc: 'http://schemas.openxmlformats.org/markup-compatibility/2006',
    rel: 'http://schemas.openxmlformats.org/package/2006/relationships',
    ct: 'http://schemas.openxmlformats.org/package/2006/content-types'
  };
  var RT = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/';

  // ---------- pembantu XML ----------
  function parse(s) { return new DOMParser().parseFromString(s, 'application/xml'); }
  function ser(d) { return new XMLSerializer().serializeToString(d); }
  function kid(el, n) { if (!el) return null; for (var c = el.firstElementChild; c; c = c.nextElementSibling) if (c.localName === n) return c; return null; }
  function kids(el, n) { var r = []; if (!el) return r; for (var c = el.firstElementChild; c; c = c.nextElementSibling) if (!n || c.localName === n) r.push(c); return r; }
  function pth(el, p) { var a = p.split('/'); for (var i = 0; i < a.length && el; i++) el = kid(el, a[i]); return el || null; }
  function at(el, n, d) { var v = el && el.getAttribute(n); return v == null ? d : v; }
  function atn(el, n, d) { var v = el && el.getAttribute(n); return v == null || v === '' || isNaN(+v) ? d : +v; }
  function mk(doc, qn, attrs, children) {
    var i = qn.indexOf(':'), pre = qn.slice(0, i);
    var e = doc.createElementNS(NSMAP[pre], qn);
    if (attrs) for (var k in attrs) if (attrs[k] != null) e.setAttribute(k, attrs[k]);
    if (children) children.forEach(function (c) { if (c) e.appendChild(c); });
    return e;
  }
  function fromXml(doc, xml, rootNs) {
    // cipta elemen dari potongan XML yang memakai awalan a, p, r
    var w = '<x xmlns:a="' + NSMAP.a + '" xmlns:p="' + NSMAP.p + '" xmlns:r="' + NSMAP.r + '" xmlns:c="' + NSMAP.c + '">' + xml + '</x>';
    var d = parse(w), out = [];
    for (var c = d.documentElement.firstElementChild; c; c = c.nextElementSibling) out.push(doc.importNode(c, true));
    return out.length === 1 ? out[0] : out;
  }
  function dirname(p) { var i = p.lastIndexOf('/'); return i < 0 ? '' : p.slice(0, i); }
  function resolve(base, t) {
    if (/^[a-z]+:/i.test(t)) return t;
    var parts = t.charAt(0) === '/' ? t.slice(1).split('/') : (dirname(base) ? dirname(base).split('/') : []).concat(t.split('/'));
    var o = [];
    parts.forEach(function (s) { if (s === '..') o.pop(); else if (s !== '.' && s !== '') o.push(s); });
    return o.join('/');
  }
  function relPathOf(part) { var i = part.lastIndexOf('/'); return part.slice(0, i + 1) + '_rels/' + part.slice(i + 1) + '.rels'; }
  var MIME = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', bmp: 'image/bmp', svg: 'image/svg+xml', webp: 'image/webp', tif: 'image/tiff', tiff: 'image/tiff', emf: 'image/x-emf', wmf: 'image/x-wmf' };

  // ---------- paket ----------
  function Pkg(zip) { this.zip = zip; this.text = {}; this.docs = {}; this.dirty = {}; this.trash = {}; this.urls = {}; this.themes = {}; this.name = 'Presentation'; }
  Pkg.load = function (bytes) {
    return JSZip.loadAsync(bytes).then(function (zip) {
      var p = new Pkg(zip), jobs = [];
      zip.forEach(function (path, f) {
        if (f.dir) return;
        if (/\.(xml|rels)$/i.test(path)) jobs.push(f.async('string').then(function (s) { p.text[path] = s; }));
      });
      return Promise.all(jobs).then(function () { if (!p.text['[Content_Types].xml'] || !p.text['ppt/presentation.xml']) throw new Error('not a pptx file'); return p; });
    });
  };
  Pkg.prototype.has = function (path) { return !!this.zip.file(path) || !!this.docs[path]; };
  Pkg.prototype.xml = function (path) {
    if (this.docs[path]) return this.docs[path];
    var s = this.text[path]; if (s == null) return null;
    var d = parse(s); if (d.getElementsByTagName('parsererror').length) return null;
    d._path = path; this.docs[path] = d;
    if (g.OXMATH && s.indexOf('oMath') >= 0 && g.OXMATH.RX.test(path) && g.OXMATH.unwrap(d)) this.dirty[path] = true;
    return d;
  };
  Pkg.prototype.touch = function (nodeOrDoc) { var d = nodeOrDoc.ownerDocument || nodeOrDoc; d._ver = (d._ver || 0) + 1; if (d._path) this.dirty[d._path] = true; };
  Pkg.prototype.setXml = function (path, doc) { doc._path = path; this.docs[path] = doc; this.dirty[path] = true; delete this.text[path]; };
  Pkg.prototype.rels = function (part) {
    var d = this.xml(relPathOf(part)), out = [];
    if (!d) return out;
    kids(d.documentElement, 'Relationship').forEach(function (r) {
      var mode = at(r, 'TargetMode', 'Internal');
      out.push({ id: at(r, 'Id'), type: at(r, 'Type').replace(RT, '').replace(/^.*\//, ''), target: mode === 'External' ? at(r, 'Target') : resolve(part, at(r, 'Target')), ext: mode === 'External', el: r });
    });
    return out;
  };
  Pkg.prototype.relBy = function (part, id) { var r = this.rels(part); for (var i = 0; i < r.length; i++) if (r[i].id === id) return r[i]; return null; };
  Pkg.prototype.relOfType = function (part, type) { return this.rels(part).filter(function (r) { return r.type === type; }); };
  Pkg.prototype.addRel = function (part, type, target, ext) {
    var rp = relPathOf(part), d = this.xml(rp);
    if (!d) { d = parse('<Relationships xmlns="' + NSMAP.rel + '"/>'); this.setXml(rp, d); }
    var ids = kids(d.documentElement).map(function (r) { return +(at(r, 'Id', 'rId0').replace(/\D/g, '')) || 0; });
    var id = 'rId' + (Math.max.apply(null, ids.concat([0])) + 1);
    var rel = d.createElementNS(NSMAP.rel, 'Relationship');
    rel.setAttribute('Id', id); rel.setAttribute('Type', type === 'media' ? 'http://schemas.microsoft.com/office/2007/relationships/media' : RT + type);
    var rt = ext ? target : relativeTo(part, target);
    rel.setAttribute('Target', rt); if (ext) rel.setAttribute('TargetMode', 'External');
    d.documentElement.appendChild(rel); this.touch(d);
    return id;
  };
  function relativeTo(from, to) {
    var a = dirname(from) ? dirname(from).split('/') : [], b = to.split('/'), i = 0;
    while (i < a.length && i < b.length - 1 && a[i] === b[i]) i++;
    var up = []; for (var j = i; j < a.length; j++) up.push('..');
    return up.concat(b.slice(i)).join('/');
  }
  Pkg.prototype.removeRel = function (part, id) {
    var d = this.xml(relPathOf(part)); if (!d) return;
    kids(d.documentElement, 'Relationship').forEach(function (r) { if (at(r, 'Id') === id) r.parentNode.removeChild(r); });
    this.touch(d);
  };
  Pkg.prototype.addPart = function (path, data, contentType) {
    this.zip.file(path, data); delete this.text[path];
    if (typeof data === 'string') this.text[path] = data;
    if (contentType) this.setOverride(path, contentType);
  };
  Pkg.prototype.setOverride = function (path, ct) {
    var d = this.xml('[Content_Types].xml'), root = d.documentElement, found = false;
    kids(root, 'Override').forEach(function (o) { if (at(o, 'PartName') === '/' + path) { o.setAttribute('ContentType', ct); found = true; } });
    if (!found) { var o = d.createElementNS(NSMAP.ct, 'Override'); o.setAttribute('PartName', '/' + path); o.setAttribute('ContentType', ct); root.appendChild(o); }
    this.touch(d);
  };
  Pkg.prototype.removeOverride = function (path) {
    var d = this.xml('[Content_Types].xml');
    kids(d.documentElement, 'Override').forEach(function (o) { if (at(o, 'PartName') === '/' + path) o.parentNode.removeChild(o); });
    this.touch(d);
  };
  Pkg.prototype.ensureDefault = function (ext, ct) {
    var d = this.xml('[Content_Types].xml'), root = d.documentElement, f = false;
    kids(root, 'Default').forEach(function (o) { if (at(o, 'Extension').toLowerCase() === ext) f = true; });
    if (!f) { var o = d.createElementNS(NSMAP.ct, 'Default'); o.setAttribute('Extension', ext); o.setAttribute('ContentType', ct); root.insertBefore(o, root.firstChild); this.touch(d); }
  };
  Pkg.prototype.removePart = function (path) {
    var self = this, f = this.zip.file(path);
    if (f || this.docs[path] || this.text[path] != null) {
      this.trash[path] = { text: this.text[path], doc: this.docs[path] ? ser(this.docs[path]) : null, file: f };
      this.zip.remove(path); delete this.text[path]; delete this.docs[path]; delete this.dirty[path];
    }
    this.removeOverride(path);
    var rp = relPathOf(path); if (this.has(rp)) this.removePart(rp);
  };
  // gambar dari paket menjadi URL blob (tak serempak, hasilnya ditaruh lewat callback)
  function imgDpi(u) { // resolusi gambar (PNG pHYs atau JPEG JFIF), bawaan 96
    try {
      if (u[0] === 0x89 && u[1] === 0x50) { for (var i = 8; i + 12 < u.length && i < 4096;) { var ln = (u[i] << 24 | u[i + 1] << 16 | u[i + 2] << 8 | u[i + 3]) >>> 0, ty = String.fromCharCode(u[i + 4], u[i + 5], u[i + 6], u[i + 7]); if (ty === 'pHYs') { var ppm = (u[i + 8] << 24 | u[i + 9] << 16 | u[i + 10] << 8 | u[i + 11]) >>> 0; return u[i + 16] === 1 && ppm > 0 ? Math.round(ppm * 0.0254) : 96; } if (ty === 'IDAT') break; i += 12 + ln; } }
      else if (u[0] === 0xff && u[1] === 0xd8 && u[2] === 0xff && u[3] === 0xe0 && u[6] === 0x4a && u[7] === 0x46) { var un = u[13], xd = u[14] << 8 | u[15]; if (un === 1 && xd > 1) return xd; if (un === 2 && xd > 1) return Math.round(xd * 2.54); }
    } catch (e) { }
    return 96;
  }
  Pkg.prototype.mediaUrl = function (path, cb) {
    var self = this;
    if (self.urls[path]) return cb(self.urls[path]);
    var f = self.zip.file(path); if (!f) return;
    if (!self._mq) self._mq = {};
    if (self._mq[path]) { self._mq[path].push(cb); return; }
    self._mq[path] = [cb];
    f.async('uint8array').then(function (u8) {
      var ext = path.split('.').pop().toLowerCase();
      var url = null; if (!self.dpis) self.dpis = {}; self.dpis[path] = imgDpi(u8);
      if ((ext === 'emf' || ext === 'wmf') && g.OXMF) { url = g.OXMF.toDataUrl(u8, ext); }
      if (!url) url = URL.createObjectURL(new Blob([u8], { type: MIME[ext] || 'application/octet-stream' }));
      self.urls[path] = url; var q = self._mq[path]; delete self._mq[path]; q.forEach(function (c) { c(url); });
    });
  };
  Pkg.prototype.toBytes = function () {
    var self = this, ex = self.exportOverride; self.exportOverride = null;
    Object.keys(self.docs).forEach(function (p) {
      if (self.dirty[p]) { var dc = self.docs[p], s = ser(g.OXMATH && g.OXMATH.RX.test(p) && g.OXMATH.hasMath(dc) ? g.OXMATH.wrapDoc(dc) : dc); if (s.indexOf('<?xml') !== 0) s = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' + s; self.zip.file(p, s, { createFolders: false }); }
    });
    // zip baru tanpa entri folder (entri folder membuat berkas gagal dibuka layanan awan) dan [Content_Types].xml di depan
    var nz = new JSZip(), ctx = ex ? (ex.ct.indexOf('<?xml') !== 0 ? '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' + ex.ct : ex.ct) : null, skip = ex ? ex.skip : {};
    var ctf = self.zip.file('[Content_Types].xml');
    nz.file('[Content_Types].xml', ctx || ctf.async('uint8array'), { createFolders: false });
    var rep = ex && ex.replace || {};
    self.zip.forEach(function (p, f) { if (f.dir || p === '[Content_Types].xml' || skip[p]) return; nz.file(p, rep[p] ? (rep[p].indexOf('<?xml') !== 0 ? '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' + rep[p] : rep[p]) : f.async('uint8array'), { createFolders: false, date: f.date, compression: /\.(jpe?g|png|gif|mp4|m4v|mov|mp3|m4a|webm|wdp|xlsx|docx|zip)$/i.test(p) ? 'STORE' : 'DEFLATE' }); });
    return nz.generateAsync({ type: 'uint8array', compression: 'DEFLATE', compressionOptions: { level: 6 }, mimeType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' });
  };

  // ---------- tema dan warna ----------
  function themeOf(pkg, masterPath) {
    if (pkg.themes[masterPath] && pkg.themes[masterPath]._v === pkg.themeVer) return pkg.themes[masterPath];
    var tr = pkg.relOfType(masterPath, 'theme')[0], t = { colors: {}, major: 'Calibri Light', minor: 'Calibri', fill: [], ln: [], bgFill: [], effect: [], path: tr && tr.target, _v: pkg.themeVer };
    var d = tr && pkg.xml(tr.target);
    if (d) {
      var cs = pth(d.documentElement, 'themeElements/clrScheme');
      kids(cs).forEach(function (c) {
        var v = kids(c)[0]; if (!v) return;
        t.colors[c.localName] = v.localName === 'sysClr' ? at(v, 'lastClr', '000000') : at(v, 'val', '000000');
      });
      var fs = pth(d.documentElement, 'themeElements/fontScheme');
      if (fs) { t.major = at(pth(fs, 'majorFont/latin'), 'typeface', t.major); t.minor = at(pth(fs, 'minorFont/latin'), 'typeface', t.minor); }
      var fm = pth(d.documentElement, 'themeElements/fmtScheme');
      if (fm) { t.fill = kids(kid(fm, 'fillStyleLst')); t.ln = kids(kid(fm, 'lnStyleLst')); t.bgFill = kids(kid(fm, 'bgFillStyleLst')); t.effect = kids(kid(fm, 'effectStyleLst')); }
    }
    pkg.themes[masterPath] = t; return t;
  }
  function hex2rgb(h) { h = String(h).replace('#', ''); if (h.length === 3) h = h.replace(/./g, '$&$&'); return [parseInt(h.substr(0, 2), 16) || 0, parseInt(h.substr(2, 2), 16) || 0, parseInt(h.substr(4, 2), 16) || 0]; }
  function rgb2hsl(r, g, b) {
    r /= 255; g /= 255; b /= 255; var mx = Math.max(r, g, b), mn = Math.min(r, g, b), h = 0, s = 0, l = (mx + mn) / 2;
    if (mx !== mn) { var d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); if (mx === r) h = (g - b) / d + (g < b ? 6 : 0); else if (mx === g) h = (b - r) / d + 2; else h = (r - g) / d + 4; h /= 6; }
    return [h, s, l];
  }
  function hsl2rgb(h, s, l) {
    function f(p, q, t) { if (t < 0) t += 1; if (t > 1) t -= 1; if (t < 1 / 6) return p + (q - p) * 6 * t; if (t < 1 / 2) return q; if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6; return p; }
    if (s === 0) return [l * 255, l * 255, l * 255];
    var q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
    return [f(p, q, h + 1 / 3) * 255, f(p, q, h) * 255, f(p, q, h - 1 / 3) * 255];
  }
  var PRST = { black: '000000', white: 'FFFFFF', red: 'FF0000', green: '008000', blue: '0000FF', yellow: 'FFFF00', gray: '808080', grey: '808080', orange: 'FFA500', purple: '800080', cyan: '00FFFF', magenta: 'FF00FF', lime: '00FF00', navy: '000080', teal: '008080', silver: 'C0C0C0', maroon: '800000', olive: '808000', brown: 'A52A2A', pink: 'FFC0CB', darkBlue: '00008B', darkRed: '8B0000', darkGreen: '006400', lightGray: 'D3D3D3', dkGray: 'A9A9A9', ltGray: 'D3D3D3' };
  // ctx berisi theme, clrMap, phClr (rgb string)
  function colorOf(el, ctx) {
    // el adalah elemen pilihan warna (srgbClr, schemeClr, sysClr, prstClr, hslClr, scrgbClr). Hasil {rgb:[r,g,b],a}
    var rgb = null, n = el.localName, v = at(el, 'val');
    if (n === 'srgbClr') rgb = hex2rgb(v);
    else if (n === 'sysClr') rgb = hex2rgb(at(el, 'lastClr', v === 'window' ? 'FFFFFF' : '000000'));
    else if (n === 'prstClr') rgb = hex2rgb(PRST[v] || '000000');
    else if (n === 'scrgbClr') rgb = [atn(el, 'r', 0) / 1000 * 2.55, atn(el, 'g', 0) / 1000 * 2.55, atn(el, 'b', 0) / 1000 * 2.55];
    else if (n === 'hslClr') rgb = hsl2rgb(atn(el, 'hue', 0) / 21600000, atn(el, 'sat', 0) / 100000, atn(el, 'lum', 0) / 100000);
    else if (n === 'schemeClr') {
      if (v === 'phClr') rgb = ctx.phClr ? ctx.phClr.slice() : [0, 0, 0];
      else {
        var m = (ctx.clrMap && ctx.clrMap[v]) || v, hx = ctx.theme && ctx.theme.colors[m];
        if (!hx && ctx.theme) hx = ctx.theme.colors[v];
        rgb = hex2rgb(hx || '000000');
      }
    } else return null;
    var a = 1;
    kids(el).forEach(function (t) {
      var x = atn(t, 'val', 0) / 100000, k = t.localName;
      if (k === 'alpha') a = x;
      else if (k === 'lumMod' || k === 'lumOff' || k === 'satMod' || k === 'satOff' || k === 'hueMod' || k === 'hueOff') {
        var h = rgb2hsl(rgb[0], rgb[1], rgb[2]);
        if (k === 'lumMod') h[2] *= x; else if (k === 'lumOff') h[2] += x; else if (k === 'satMod') h[1] *= x; else if (k === 'satOff') h[1] += x;
        else if (k === 'hueMod') h[0] *= x; else h[0] += atn(t, 'val', 0) / 21600000;
        h[0] = ((h[0] % 1) + 1) % 1; h[1] = Math.max(0, Math.min(1, h[1])); h[2] = Math.max(0, Math.min(1, h[2]));
        rgb = hsl2rgb(h[0], h[1], h[2]);
      } else if (k === 'tint') rgb = rgb.map(function (c) { return toS(toL(c) * x + (1 - x)); });
      else if (k === 'shade') rgb = rgb.map(function (c) { return toS(toL(c) * x); });
      else if (k === 'lum' || k === 'sat') { }
      else if (k === 'inv') rgb = rgb.map(function (c) { return 255 - c; });
      else if (k === 'gray') { var gy = 0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2]; rgb = [gy, gy, gy]; }
    });
    return { rgb: rgb.map(function (c) { return Math.max(0, Math.min(255, Math.round(c))); }), a: a };
  }
  function css(c) { if (!c) return 'transparent'; return c.a >= 1 ? 'rgb(' + c.rgb.join(',') + ')' : 'rgba(' + c.rgb.join(',') + ',' + (+c.a.toFixed(3)) + ')'; }
  function toL(c) { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
  function toS(l) { var v = l <= 0.0031308 ? l * 12.92 : 1.055 * Math.pow(l, 1 / 2.4) - 0.055; return Math.round(Math.max(0, Math.min(1, v)) * 255); }
  function colorChild(el, ctx) { // cari anak yang merupakan warna
    var c = el && kids(el).filter(function (k) { return /^(srgbClr|schemeClr|sysClr|prstClr|hslClr|scrgbClr)$/.test(k.localName); })[0];
    return c ? colorOf(c, ctx) : null;
  }

  g.OXC = { NSMAP: NSMAP, RT: RT, parse: parse, ser: ser, kid: kid, kids: kids, pth: pth, at: at, atn: atn, mk: mk, fromXml: fromXml, resolve: resolve, dirname: dirname, relPathOf: relPathOf, Pkg: Pkg, themeOf: themeOf, colorOf: colorOf, colorChild: colorChild, css: css, hex2rgb: hex2rgb, rgb2hsl: rgb2hsl, hsl2rgb: hsl2rgb, MIME: MIME, relativeTo: relativeTo };
})(window);
