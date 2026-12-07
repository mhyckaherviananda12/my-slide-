# Uji khusus My Slide di emulator.
periksa "beranda tampil dengan enam templat dan tombol buka" "document.querySelectorAll('#tpls .tpl').length" "^7$"
layar 10_beranda
js "document.querySelectorAll('#tpls .tpl')[0].click(); 'ok'" >/dev/null
sleep 3
periksa "penyunting terbuka dengan satu slide" "OXE.slidePaths(App.S.pkg).length" "^1$"
js "App.newSlide(); 'ok'" >/dev/null
sleep 1
js "(function(){var S=App.S;App.mutate(function(){var sp=OXE.slidePaths(S.pkg)[1];OXE.addShape(S.pkg,sp,'rightArrow',3000000,2000000,3000000,1500000);OXE.addTable(S.pkg,sp,3,4,1000000,4200000,8000000,1500000)});App.redrawAll();return 'ok'})()" >/dev/null
sleep 1
periksa "slide kedua berisi tabel dan bentuk" "document.querySelectorAll('#stage table').length===1&&document.querySelectorAll('#stage svg path').length>0" "true"
layar 11_penyunting
js "OXE.exportBytes(App.S.pkg).then(function(b){window.__b=b;window.__n=b.length})" >/dev/null
sleep 2
periksa "ekspor pptx berjalan di WebView" "window.__n>10000" "true"
js "Home.openBytes(window.__b,'balik').then(function(){window.__ok=OXE.slidePaths(App.S.pkg).length})" >/dev/null
sleep 3
periksa "berkas ekspor terbuka lagi dengan dua slide" "window.__ok" "^2$"
js "document.getElementById('btnPresent').click(); 'ok'" >/dev/null
sleep 2
periksa "mode presentasi tampil" "!document.getElementById('show').hidden" "true"
layar 12_presentasi
js "window.onAndroidBack()" >/dev/null
sleep 1
periksa "tombol kembali menutup presentasi" "document.getElementById('show').hidden" "true"
js "window.onAndroidPause(); 'ok'" >/dev/null
js "App.closeDoc(); 'ok'" >/dev/null
sleep 4
anr
periksa "berkas tersimpan di daftar terbaru" "document.querySelectorAll('#fileList .frow').length>=1" "true"
layar 13_daftar
