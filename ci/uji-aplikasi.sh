# Uji khusus My Slide di emulator.
periksa "beranda tampil dengan enam tema" "document.querySelectorAll('#themes .card').length" "^6$"
layar 10_beranda
js "document.querySelector('#themes .card').click(); 'ok'" >/dev/null
sleep 2
periksa "penyunting terbuka dengan dua slide" "document.querySelectorAll('#thumbs .th').length" "^2$"
js "document.querySelector('[data-ins=shape]').click(); 'ok'" >/dev/null
sleep 1
js "document.querySelectorAll('#sheet .item')[3].click(); 'ok'" >/dev/null
sleep 1
periksa "bentuk panah tersimpan" "window.__myslide.deck.slides[0].els.some(function(e){return e.shape==='arrow'})" "true"
js "document.querySelector('#btnAddSlide').click(); 'ok'" >/dev/null
sleep 1
js "document.querySelectorAll('#sheet .lay button')[1].click(); 'ok'" >/dev/null
sleep 1
periksa "slide ketiga ditambahkan" "document.querySelectorAll('#thumbs .th').length" "^3$"
layar 11_penyunting
js "document.querySelector('#btnPresent').click(); 'ok'" >/dev/null
sleep 1
periksa "mode presentasi tampil" "!document.getElementById('present').classList.contains('hidden')" "true"
layar 12_presentasi
js "window.onAndroidBack()" >/dev/null
sleep 1
periksa "tombol kembali menutup presentasi" "document.getElementById('present').classList.contains('hidden')" "true"
js "window.onAndroidPause(); 'ok'" >/dev/null
periksa "data tersimpan di penyimpanan lokal" "JSON.parse(localStorage.getItem('myslide.v1')).decks[0].slides.length" "^3$"
periksa "ekspor pptx berjalan di WebView" "typeof PptxGenJS === 'function'" "true"
