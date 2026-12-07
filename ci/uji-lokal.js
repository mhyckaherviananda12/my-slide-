// Alur pengguna sungguhan untuk My Slide di Chrome headless.
module.exports = async (page, catat, out) => {
  const ok = (c, m) => catat(!!c, m);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const nDecks = () => page.evaluate(() => document.querySelectorAll('#decks .card').length);
  const nSlides = () => page.evaluate(() => document.querySelectorAll('#thumbs .th').length);
  const sel = (s) => page.$(s);

  ok((await nDecks()) === 0, 'beranda awal kosong dengan petunjuk');
  await page.screenshot({ path: out + '/01-beranda.png' });

  // buat presentasi dari tema
  await (await page.$$('#themes .card'))[0].click();
  await sleep(300);
  ok(await page.$eval('#editor', (e) => !e.classList.contains('hidden')), 'penyunting terbuka');
  ok((await nSlides()) === 2, 'dua slide awal');
  await page.screenshot({ path: out + '/02-penyunting.png' });

  // ubah judul presentasi
  await page.click('#deckTitle'); await page.keyboard.down('Control'); await page.keyboard.press('a'); await page.keyboard.up('Control');
  await page.keyboard.type('Rapat Proyek');

  // sisip teks lalu sunting dengan ketuk dua kali
  await page.click('[data-ins=text]'); await sleep(200);
  ok(await page.$eval('#rowProps', (e) => !e.classList.contains('hidden')), 'bilah properti muncul setelah sisip teks');
  const box = await (await sel('.sl-el.text:last-of-type')).boundingBox().catch(() => null);
  const tb = await page.evaluate(() => { const l = document.querySelectorAll('#slide .sl-el.text'); const r = l[l.length - 1].getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  await page.mouse.click(tb.x, tb.y); await sleep(100); await page.mouse.click(tb.x, tb.y); await sleep(200);
  ok(await page.evaluate(() => !!document.querySelector('#slide [contenteditable=true]')), 'ketuk dua kali masuk mode sunting teks');
  await page.keyboard.down('Control'); await page.keyboard.press('a'); await page.keyboard.up('Control');
  await page.keyboard.type('Halo dari My Slide');
  await page.mouse.click(5, 5); await sleep(300); // keluar sunting
  ok(await page.evaluate(() => window.__myslide.deck.slides[0].els.some((e) => e.text === 'Halo dari My Slide')), 'teks tersimpan di model');

  // geser objek
  await page.evaluate(() => { const d = window.__myslide.deck; window.__x0 = d.slides[0].els[d.slides[0].els.length - 1].x; });
  const p2 = await page.evaluate(() => { const l = document.querySelectorAll('#slide .sl-el.text'); const r = l[l.length - 1].getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  await page.mouse.move(p2.x, p2.y); await page.mouse.down(); await page.mouse.move(p2.x + 60, p2.y + 20, { steps: 6 }); await page.mouse.up(); await sleep(200);
  ok(await page.evaluate(() => { const d = window.__myslide.deck; return d.slides[0].els[d.slides[0].els.length - 1].x > window.__x0 + 20; }), 'objek bisa digeser');

  // ukuran huruf dan tebal
  await page.click('#pBig'); await page.click('#pBold'); await sleep(100);
  ok(await page.evaluate(() => { const d = window.__myslide.deck; const e = d.slides[0].els[d.slides[0].els.length - 1]; return e.size === 34 && e.bold; }), 'ukuran dan tebal berubah');

  // bentuk
  await page.click('#pDone'); await page.click('[data-ins=shape]'); await sleep(150);
  await (await page.$$('#sheet .item'))[1].click(); await sleep(200);
  ok(await page.evaluate(() => window.__myslide.deck.slides[0].els.some((e) => e.shape === 'ellipse')), 'bentuk lingkaran ditambahkan');
  await page.click('#pDone');

  // slide baru dari tata letak
  await page.click('#btnAddSlide'); await sleep(150);
  await (await page.$$('#sheet .lay button'))[2].click(); await sleep(250);
  ok((await nSlides()) === 3, 'slide baru ditambahkan');
  await page.screenshot({ path: out + '/03-slide-baru.png' });

  // urungkan dan ulangi
  await page.click('#btnUndo'); await sleep(200);
  ok((await nSlides()) === 2, 'urungkan menghapus slide baru');
  await page.click('#btnRedo'); await sleep(200);
  ok((await nSlides()) === 3, 'ulangi mengembalikan slide');

  // gandakan dan hapus slide lewat menu
  await page.click('#btnMenu'); await sleep(100); await (await page.$$('#sheet .item'))[0].click(); await sleep(200);
  ok((await nSlides()) === 4, 'slide digandakan');
  await page.click('#btnMenu'); await sleep(100); await (await page.$$('#sheet .item'))[1].click(); await sleep(200);
  ok((await nSlides()) === 3, 'slide dihapus');

  // catatan
  await page.click('#btnNotes'); await sleep(100);
  await page.type('#sheet textarea', 'Ingat bahas anggaran');
  await (await page.$('#sheet .acts .btn')).click(); await sleep(200);
  ok(await page.evaluate(() => window.__myslide.deck.slides[window.__myslide.deck.slides.length > 0 ? 3 - 1 : 0].notes.length > 0 || window.__myslide.deck.slides.some((s) => s.notes)), 'catatan pembicara tersimpan');

  // gambar lewat pemilih berkas
  const png = 'iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFUlEQVR42mP8z8BQz0AEYBxVSF+FAP5FDvcfRYWgAAAAAElFTkSuQmCC';
  await page.evaluate((b) => {
    window.Native.openFile = () => Promise.resolve({ name: 'a.png', mime: 'image/png', bytes: Uint8Array.from(atob(b), (c) => c.charCodeAt(0)) });
  }, png);
  await page.click('[data-ins=image]'); await sleep(500);
  ok(await page.evaluate(() => window.__myslide.deck.slides.some((s) => s.els.some((e) => e.t === 'image'))), 'gambar disisipkan');
  await page.click('#pDone');

  // muat ulang, data harus tetap ada
  await page.evaluate(() => window.onAndroidPause());
  await page.reload({ waitUntil: 'load' }); await sleep(400);
  ok((await nDecks()) === 1, 'setelah muat ulang presentasi masih ada');
  const nm = await page.$eval('#decks .nm', (e) => e.textContent);
  ok(nm === 'Rapat Proyek', 'nama presentasi tersimpan');
  await page.screenshot({ path: out + '/04-beranda-isi.png' });

  // buka lagi, mode presentasi
  await page.click('#decks .card'); await sleep(300);
  await page.screenshot({ path: out + '/05-editor-isi.png' });
  await page.click('#btnPresent'); await sleep(300);
  ok(await page.$eval('#present', (e) => !e.classList.contains('hidden')), 'mode presentasi terbuka');
  await page.keyboard.press('ArrowRight'); await sleep(300);
  ok((await page.$eval('#pinfo', (e) => e.textContent)).indexOf('2 dari') === 0, 'panah kanan pindah slide');
  await page.screenshot({ path: out + '/06-presentasi.png' });
  ok(await page.evaluate(() => window.onAndroidBack()), 'tombol kembali menutup presentasi');
  ok(await page.$eval('#present', (e) => e.classList.contains('hidden')), 'presentasi tertutup');

  // ekspor pptx
  const cap = await page.evaluate(() => new Promise((res) => {
    window.Native.saveFile = (n, m, d) => { res({ n: n, len: d.length, sig: String.fromCharCode(d[0], d[1]) }); return Promise.resolve(n); };
    window.__myslide.exportPptx();
    setTimeout(() => res(null), 8000);
  }));
  ok(cap && cap.sig === 'PK' && cap.len > 5000, 'ekspor .pptx menghasilkan berkas zip ' + (cap ? cap.len + ' bita' : ''));
  // simpan pptx untuk pemeriksaan luar
  await page.evaluate(() => new Promise((res) => {
    window.Native.saveFile = (n, m, d) => { window.__pptxB64 = btoa(String.fromCharCode.apply(null, d.subarray(0, d.length))); res(); return Promise.resolve(n); };
    window.__myslide.exportPptx(); setTimeout(res, 6000);
  }));
  const b64 = await page.evaluate(() => window.__pptxB64);
  if (b64) require('fs').writeFileSync(out + '/hasil.pptx', Buffer.from(b64, 'base64'));

  // cadangan JSON, hapus, impor
  await page.evaluate(() => window.onAndroidBack()); await sleep(200); // kembali ke beranda
  const bk = await page.evaluate(() => new Promise((res) => {
    window.Native.saveFile = (n, m, d) => { res(d); return Promise.resolve(n); };
    document.querySelector('#decks .more').click();
    setTimeout(() => { document.querySelectorAll('#sheet .item')[2].click(); }, 100);
  }));
  ok(typeof bk === 'string' && bk.indexOf('myslide') > 0, 'cadangan JSON dibuat');
  await page.evaluate(() => { document.querySelector('#decks .more').click(); setTimeout(() => document.querySelectorAll('#sheet .item')[3].click(), 100); });
  await sleep(400);
  ok((await nDecks()) === 0, 'presentasi dihapus');
  await page.evaluate((s) => { window.Native.openFile = () => Promise.resolve({ name: 'c.json', mime: 'application/json', bytes: new TextEncoder().encode(s) }); document.getElementById('btnImport').click(); }, bk);
  await sleep(500);
  ok((await nDecks()) === 1, 'impor cadangan memulihkan presentasi');
};
