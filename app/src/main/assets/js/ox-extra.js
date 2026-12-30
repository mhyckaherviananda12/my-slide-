// Extra OOXML features: video and audio, legacy comments, replace across runs, 3-D settings.
(function (g) {
  'use strict';
  var C = g.OXC, E = g.OXE, X = g.OX, kid = C.kid, kids = C.kids, at = C.at, atn = C.atn;
  var NS_P = 'http://schemas.openxmlformats.org/presentationml/2006/main';
  var CT = 'application/vnd.openxmlformats-officedocument.presentationml.';
  var MIME = { mp4: 'video/mp4', m4v: 'video/mp4', mov: 'video/quicktime', webm: 'video/webm', mp3: 'audio/mpeg', wav: 'audio/wav', m4a: 'audio/mp4', ogg: 'audio/ogg', aac: 'audio/aac' };
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function freePath(pkg, dir, base, ext) { var i = 1, p; do { p = dir + '/' + base + i + '.' + ext; i++; } while (pkg.has(p)); return p; }

  // ---------- video and audio ----------
  // kind is 'video' or 'audio'; poster is PNG bytes shown when the media is not playing
  function addMedia(pkg, slidePath, kind, bytes, ext, poster, x, y, cx, cy) {
    ext = (ext || (kind === 'video' ? 'mp4' : 'mp3')).toLowerCase();
    var mp = freePath(pkg, 'ppt/media', 'media', ext), pp = freePath(pkg, 'ppt/media', 'image', 'png');
    pkg.zip.file(mp, bytes); pkg.ensureDefault(ext, MIME[ext] || (kind === 'video' ? 'video/mp4' : 'audio/mpeg'));
    pkg.zip.file(pp, poster); pkg.ensureDefault('png', 'image/png');
    var rl = pkg.addRel(slidePath, kind, mp), rm = pkg.addRel(slidePath, 'media', mp), ri = pkg.addRel(slidePath, 'image', pp);
    var d = pkg.xml(slidePath), id = E.nextShapeId(d), nm = (kind === 'video' ? 'Video ' : 'Audio ') + (id - 1);
    var xml = '<p:pic><p:nvPicPr><p:cNvPr id="' + id + '" name="' + nm + '"><a:hlinkClick r:id="" action="ppaction://media"/></p:cNvPr><p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr><p:nvPr><a:' + kind + 'File r:link="' + rl + '"/>' +
      '<p:extLst><p:ext uri="{DAA4B4D4-6D71-4841-9C94-3DE7FCFB9230}"><p14:media xmlns:p14="http://schemas.microsoft.com/office/powerpoint/2010/main" r:embed="' + rm + '"/></p:ext></p:extLst></p:nvPr></p:nvPicPr>' +
      '<p:blipFill><a:blip r:embed="' + ri + '"/><a:stretch><a:fillRect/></a:stretch></p:blipFill><p:spPr><a:xfrm><a:off x="' + Math.round(x) + '" y="' + Math.round(y) + '"/><a:ext cx="' + Math.round(cx) + '" cy="' + Math.round(cy) + '"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr></p:pic>';
    return E.addNode(pkg, slidePath, xml);
  }
  // blob URL of the media of a rendered .shp element, calls back with (url)
  function mountMedia(root, pkg) {
    var els = root.querySelectorAll('[data-av]');
    Array.prototype.forEach.call(els, function (el) {
      var kind = el.getAttribute('data-av'), path = el.getAttribute('data-avpath'); if (!path || el.querySelector('video,audio')) return;
      var m = document.createElement(kind); m.className = 'mediaEl'; m.controls = true; m.setAttribute('playsinline', ''); m.preload = 'metadata';
      m.style.cssText = kind === 'video' ? 'position:absolute;left:0;top:0;width:100%;height:100%;background:#000;object-fit:contain' : 'position:absolute;left:0;right:0;bottom:0;width:100%;height:32px';
      ['pointerdown', 'pointerup', 'click'].forEach(function (ev) { m.addEventListener(ev, function (e) { e.stopPropagation(); }); });
      var tr = (el.getAttribute('data-trim') || '').split(',').map(Number); if (tr.length === 2 && (tr[0] || tr[1])) {
        m.dataset.trimSt = tr[0] / 1000; m.dataset.trimEnd = tr[1] / 1000;
        m.addEventListener('loadedmetadata', function () { if (tr[0]) try { m.currentTime = tr[0] / 1000; } catch (e) { } });
        m.addEventListener('timeupdate', function () { if (tr[1] && m.currentTime >= tr[1] / 1000) { if (!m.loop) m.pause(); try { m.currentTime = tr[0] / 1000; } catch (e) { } } });
      }
      el.appendChild(m); pkg.mediaUrl(path, function (u) { m.src = u; });
    });
  }

  // ---------- comments (legacy format, read by every PowerPoint version) ----------
  var AUTH = 'ppt/commentAuthors.xml';
  function commentAuthors(pkg, name, initials, create) {
    var d = pkg.xml(AUTH);
    if (!d) {
      if (!create) return null;
      pkg.addPart(AUTH, '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<p:cmAuthorLst xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="' + NS_P + '"/>', CT + 'commentAuthors+xml');
      pkg.addRel('ppt/presentation.xml', 'commentAuthors', AUTH); d = pkg.xml(AUTH);
    }
    var root = d.documentElement, a = kids(root, 'cmAuthor').filter(function (x) { return at(x, 'name') === name; })[0];
    if (!a && create) {
      var ids = kids(root, 'cmAuthor').map(function (x) { return atn(x, 'id', 0); }), id = ids.length ? Math.max.apply(null, ids) + 1 : 0;
      a = C.fromXml(d, '<p:cmAuthor id="' + id + '" name="' + esc(name) + '" initials="' + esc(initials) + '" lastIdx="0" clrIdx="' + (id % 8) + '"/>'); root.appendChild(a);
    }
    pkg.touch(d); return a;
  }
  function isModernRel(r) { return /2018\/10\/relationships/.test(at(r.el, 'Type', '')); }
  function commentsPath(pkg, slidePath, create) {
    var r = pkg.relOfType(slidePath, 'comments').filter(function (x) { return !isModernRel(x); })[0]; if (r) return r.target;
    if (!create) return null;
    var p = freePath(pkg, 'ppt/comments', 'comment', 'xml');
    pkg.addPart(p, '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<p:cmLst xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="' + NS_P + '"/>', CT + 'comments+xml');
    pkg.addRel(slidePath, 'comments', p); return p;
  }
  // PowerPoint 365 modern comments (p188), read only
  function modernAuthors(pkg) {
    var map = {}, r = pkg.relOfType('ppt/presentation.xml', 'authors')[0], d = r && pkg.xml(r.target);
    if (d) Array.prototype.forEach.call(d.documentElement.children, function (a) { map[a.getAttribute('id')] = { name: a.getAttribute('name') || 'Author', initials: a.getAttribute('initials') || 'A' }; });
    return map;
  }
  function modernText(tb) { if (!tb) return ''; return Array.prototype.map.call(tb.getElementsByTagNameNS(C.NSMAP.a, 'p'), function (p) { return Array.prototype.map.call(p.getElementsByTagNameNS(C.NSMAP.a, 't'), function (t) { return t.textContent; }).join(''); }).join('\n'); }
  function hasModern(pkg) { return pkg.relOfType('ppt/presentation.xml', 'authors').length > 0; }
  function getModern(pkg, slidePath) {
    var out = [], au = modernAuthors(pkg);
    pkg.relOfType(slidePath, 'comments').filter(isModernRel).forEach(function (r) {
      var d = pkg.xml(r.target); if (!d) return;
      Array.prototype.forEach.call(d.documentElement.children, function (c) {
        if (c.localName !== 'cm') return;
        var a = au[c.getAttribute('authorId')] || { name: 'Author', initials: 'A' }, tb = null, rl = null;
        Array.prototype.forEach.call(c.children, function (x) { if (x.localName === 'txBody') tb = x; else if (x.localName === 'replyLst') rl = x; });
        var text = modernText(tb);
        var reps = [], head = text;
        if (rl) Array.prototype.forEach.call(rl.children, function (rp) { var rtb = null; Array.prototype.forEach.call(rp.children, function (x) { if (x.localName === 'txBody') rtb = x; }); var ra = au[rp.getAttribute('authorId')] || { name: 'Author' }; text += '\n  \u21B3 ' + ra.name + ': ' + modernText(rtb); reps.push({ node: rp, author: ra.name, dt: rp.getAttribute('created') || '', text: modernText(rtb) }); });
        out.push({ node: c, modern: true, author: a.name, initials: a.initials, dt: c.getAttribute('created') || '', text: text, head: head, replies: reps, resolved: c.getAttribute('status') === 'resolved', x: 12 + (out.length % 8) * 22, y: 12 + (out.length % 8) * 22 });
      });
    });
    return out;
  }
  // ---------- komentar modern (PowerPoint 365), ditulis dan dibalas ----------
  var N188 = 'http://schemas.microsoft.com/office/powerpoint/2018/8/main', NPC = 'http://schemas.microsoft.com/office/powerpoint/2013/main/command', RM = 'http://schemas.microsoft.com/office/2018/10/relationships/', N14P = 'http://schemas.microsoft.com/office/powerpoint/2010/main';
  function guid() { return '{' + 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) { var r = Math.floor(Math.random() * 16); return (c === 'x' ? r : (r & 3 | 8)).toString(16); }).toUpperCase() + '}'; }
  function modRel(pkg, part, kind, target) { var id = pkg.addRel(part, kind, target), d = pkg.xml(C.relPathOf(part)); kids(d.documentElement, 'Relationship').forEach(function (r) { if (at(r, 'Id') === id) r.setAttribute('Type', RM + kind); }); pkg.touch(d); return id; }
  function ini(n) { return (n.split(/\s+/).map(function (w) { return w.charAt(0); }).join('').toUpperCase() || 'A').slice(0, 3); }
  function modAuthor(pkg, name) {
    var r = pkg.relOfType('ppt/presentation.xml', 'authors')[0], p = r && r.target;
    if (!p) { p = 'ppt/authors.xml'; pkg.addPart(p, '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<p188:authorLst xmlns:a="' + C.NSMAP.a + '" xmlns:r="' + C.NSMAP.r + '" xmlns:p188="' + N188 + '"/>', 'application/vnd.ms-powerpoint.authors+xml'); modRel(pkg, 'ppt/presentation.xml', 'authors', p); }
    var d = pkg.xml(p), a = kids(d.documentElement, 'author').filter(function (x) { return at(x, 'name') === name; })[0];
    if (!a) { a = C.fromXml(d, '<p188:author xmlns:p188="' + N188 + '" id="' + guid() + '" name="' + esc(name) + '" initials="' + esc(ini(name)) + '" userId="' + esc(name) + '" providerId="None"/>'); d.documentElement.appendChild(a); pkg.touch(d); }
    return at(a, 'id');
  }
  function creationId(pkg, slidePath) { // penanda slide yang dipakai komentar modern
    var d = pkg.xml(slidePath), cs = kid(d.documentElement, 'cSld'), el = d.getElementsByTagNameNS(N14P, 'creationId')[0]; if (el && cs.contains(el)) return at(el, 'val');
    var v = String(1 + Math.floor(Math.random() * 4294967294)), ext = kid(cs, 'extLst'); if (!ext) { ext = d.createElementNS(C.NSMAP.p, 'p:extLst'); cs.appendChild(ext); }
    ext.appendChild(C.fromXml(d, '<p:ext xmlns:p="' + C.NSMAP.p + '" uri="{BB962C8B-B14F-4D97-AF65-F5344CB8AC3E}"><p14:creationId xmlns:p14="' + N14P + '" val="' + v + '"/></p:ext>')); pkg.touch(d); return v;
  }
  function modBody(text) { return '<p188:txBody><a:bodyPr/><a:lstStyle/>' + String(text).split('\n').map(function (l) { return '<a:p>' + (l ? '<a:r><a:rPr lang="en-US"/><a:t>' + esc(l) + '</a:t></a:r>' : '<a:endParaRPr lang="en-US"/>') + '</a:p>'; }).join('') + '</p188:txBody>'; }
  var MNS = 'xmlns:p188="' + N188 + '" xmlns:a="' + C.NSMAP.a + '" xmlns:r="' + C.NSMAP.r + '"';
  function stamp(dt) { var t = dt ? new Date(dt) : new Date(); if (isNaN(t)) t = new Date(); return t.toISOString().replace('Z', ''); }
  function addModern(pkg, slidePath, text, author, dt) {
    author = author || 'Author'; var aid = modAuthor(pkg, author), cid = creationId(pkg, slidePath), e = E.slideEntries(pkg).filter(function (x) { return x.path === slidePath; })[0], sid = e ? atn(e.node, 'id', 256) : 256, r = pkg.relOfType(slidePath, 'comments').filter(isModernRel)[0], p = r && r.target;
    if (!p) { p = 'ppt/comments/modernComment_' + sid.toString(16).toUpperCase() + '_' + (+cid).toString(16).toUpperCase() + '.xml'; if (pkg.has(p) || pkg.text[p] != null) p = freePath(pkg, 'ppt/comments', 'modernComment_', 'xml'); pkg.addPart(p, '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<p188:cmLst ' + MNS + '/>', 'application/vnd.ms-powerpoint.comments+xml'); modRel(pkg, slidePath, 'comments', p); }
    var d = pkg.xml(p), c = C.fromXml(d, '<p188:cm ' + MNS + ' id="' + guid() + '" authorId="' + aid + '" created="' + stamp(dt) + '"><pc:sldMkLst xmlns:pc="' + NPC + '"><pc:docMk/><pc:sldMk cId="' + cid + '" sldId="' + sid + '"/></pc:sldMkLst>' + modBody(text) + '</p188:cm>');
    d.documentElement.appendChild(c); pkg.touch(d); return c;
  }
  function kidL(n, l) { return Array.prototype.filter.call(n.children, function (x) { return x.localName === l; })[0] || null; }
  function replyModern(pkg, cm, text, author) { var d = cm.ownerDocument, rl = kidL(cm, 'replyLst'); if (!rl) { rl = d.createElementNS(N188, 'p188:replyLst'); cm.insertBefore(rl, kidL(cm, 'txBody')); } var r = C.fromXml(d, '<p188:reply ' + MNS + ' id="' + guid() + '" authorId="' + modAuthor(pkg, author || 'Author') + '" created="' + stamp() + '">' + modBody(text) + '</p188:reply>'); rl.appendChild(r); pkg.touch(d); return r; }
  function setModernText(pkg, node, text) { var d = node.ownerDocument, n = C.fromXml(d, modBody(text).replace('<p188:txBody>', '<p188:txBody ' + MNS + '>')), o = kidL(node, 'txBody'); if (o) node.replaceChild(n, o); else node.appendChild(n); pkg.touch(d); }
  function resolveModern(pkg, node, on) { if (on) node.setAttribute('status', 'resolved'); else node.removeAttribute('status'); pkg.touch(node.ownerDocument); }
  function deleteModern(pkg, slidePath, node) { var d = node.ownerDocument, par = node.parentNode; par.removeChild(node); if (par.localName === 'replyLst' && !par.children.length) par.parentNode.removeChild(par); pkg.touch(d); if (!d.documentElement.children.length) pkg.relOfType(slidePath, 'comments').filter(isModernRel).forEach(function (r) { pkg.removeRel(slidePath, r.id); pkg.removePart(r.target); }); }
  // ubah semua komentar lama menjadi komentar modern
  function toModern(pkg) {
    var n = 0; E.slidePaths(pkg).forEach(function (p) { var l = getComments(pkg, p).filter(function (c) { return !c.modern; }); l.forEach(function (c) { addModern(pkg, p, c.text, c.author, c.dt); n++; }); if (l.length) pkg.relOfType(p, 'comments').filter(function (r) { return !isModernRel(r); }).forEach(function (r) { pkg.removeRel(p, r.id); pkg.removePart(r.target); }); });
    pkg.relOfType('ppt/presentation.xml', 'commentAuthors').forEach(function (r) { pkg.removeRel('ppt/presentation.xml', r.id); pkg.removePart(r.target); }); return n;
  }
  function authorOf(pkg, id) { var d = pkg.xml(AUTH), r = null; if (d) kids(d.documentElement, 'cmAuthor').forEach(function (a) { if (atn(a, 'id', -1) === id) r = a; }); return r; }
  function getComments(pkg, slidePath) {
    var p = commentsPath(pkg, slidePath, false), d = p && pkg.xml(p), mod = getModern(pkg, slidePath); if (!d) return mod;
    return mod.concat(kids(d.documentElement, 'cm').map(function (c) {
      var pos = kid(c, 'pos'), tx = kid(c, 'text'), au = authorOf(pkg, atn(c, 'authorId', 0));
      return { node: c, author: au ? at(au, 'name') : 'Author', initials: au ? at(au, 'initials') : 'A', dt: at(c, 'dt', ''), text: tx ? tx.textContent : '', x: pos ? atn(pos, 'x', 0) : 0, y: pos ? atn(pos, 'y', 0) : 0 };
    }));
  }
  function addComment(pkg, slidePath, text, author, x, y) {
    author = author || 'Author'; var ini = (author.split(/\s+/).map(function (w) { return w.charAt(0); }).join('').toUpperCase() || 'A').slice(0, 3);
    var a = commentAuthors(pkg, author, ini, true), p = commentsPath(pkg, slidePath, true), d = pkg.xml(p), idx = atn(a, 'lastIdx', 0) + 1;
    a.setAttribute('lastIdx', idx); pkg.touch(a);
    var dt = new Date().toISOString().replace('Z', '');
    var c = C.fromXml(d, '<p:cm authorId="' + atn(a, 'id', 0) + '" dt="' + dt + '" idx="' + idx + '"><p:pos x="' + Math.round(x) + '" y="' + Math.round(y) + '"/><p:text>' + esc(text) + '</p:text></p:cm>');
    d.documentElement.appendChild(c); pkg.touch(d); return c;
  }
  function setCommentText(pkg, node, text) { var t = kid(node, 'text'); if (t) t.textContent = text; pkg.touch(node.ownerDocument); }
  function deleteComment(pkg, slidePath, node) {
    var d = node.ownerDocument; node.parentNode.removeChild(node); pkg.touch(d);
    if (!kids(d.documentElement, 'cm').length) {
      var p = commentsPath(pkg, slidePath, false), r = pkg.relOfType(slidePath, 'comments')[0];
      if (r) pkg.removeRel(slidePath, r.id); if (p) pkg.removePart(p);
    }
  }

  // ---------- replace across runs ----------
  function replaceText(pkg, find, rep, matchCase, onlyPath) {
    if (!find) return 0; var n = 0, re = new RegExp(find.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), matchCase ? 'g' : 'gi');
    (onlyPath ? [onlyPath] : E.slidePaths(pkg)).forEach(function (path) {
      var d = pkg.xml(path), changed = false;
      Array.prototype.forEach.call(d.getElementsByTagNameNS(C.NSMAP.a, 'p'), function (p) {
        var runs = kids(p).filter(function (r) { return r.localName === 'r' && kid(r, 't'); }).map(function (r) { return kid(r, 't'); });
        if (!runs.length) return; var texts = runs.map(function (t) { return t.textContent; }), full = texts.join(''), m, ms = [];
        re.lastIndex = 0; while ((m = re.exec(full))) { if (!m[0].length) { re.lastIndex++; continue; } ms.push({ s: m.index, e: m.index + m[0].length }); }
        if (!ms.length) return;
        var starts = [], acc = 0; texts.forEach(function (t) { starts.push(acc); acc += t.length; });
        for (var k = ms.length - 1; k >= 0; k--) {
          var s = ms[k].s, e = ms[k].e, first = -1, last = -1;
          for (var i = 0; i < texts.length; i++) { var a0 = starts[i], a1 = starts[i] + texts[i].length; if (first < 0 && s < a1 && s >= a0) first = i; if (e > a0 && e <= a1) last = i; }
          if (first < 0 || last < 0) continue;
          if (first === last) texts[first] = texts[first].slice(0, s - starts[first]) + rep + texts[first].slice(e - starts[first]);
          else {
            texts[first] = texts[first].slice(0, s - starts[first]) + rep;
            for (var j = first + 1; j < last; j++) texts[j] = '';
            texts[last] = texts[last].slice(e - starts[last]);
          }
          n++; changed = true;
        }
        runs.forEach(function (t, i) { t.textContent = texts[i]; });
        runs.forEach(function (t, i) { if (texts[i] === '' && runs.length > 1) { var r = t.parentNode; if (r.parentNode) r.parentNode.removeChild(r); } });
      });
      if (changed) pkg.touch(d);
    });
    return n;
  }

  // ---------- helper to put arbitrary spPr children ----------
  function setSpEl(pkg, sp, name, xml) {
    var pr = kid(sp, 'spPr'); if (!pr) return; var d = sp.ownerDocument;
    kids(pr, name).forEach(function (c) { pr.removeChild(c); });
    if (xml) E.putOrdered(pr, C.fromXml(d, xml), E.ORD_SP);
    pkg.touch(d);
  }

  g.OXEX = { hasModernComments: hasModern, addModern: addModern, replyModern: replyModern, setModernText: setModernText, resolveModern: resolveModern, deleteModern: deleteModern, toModern: toModern, addMedia: addMedia, mountMedia: mountMedia, getComments: getComments, addComment: addComment, setCommentText: setCommentText, deleteComment: deleteComment, replaceText: replaceText, setSpEl: setSpEl, MIME: MIME };
  g.mountMedia = mountMedia;
})(window);
