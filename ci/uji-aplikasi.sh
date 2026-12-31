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
# video sungguhan di WebView Android
VB=$(base64 -w0 ci/data/t.mp4)
js "(function(){var b=atob('$VB'),u=new Uint8Array(b.length);for(var i=0;i<b.length;i++)u[i]=b.charCodeAt(i);var pb=atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=='),pu=new Uint8Array(pb.length);for(var j=0;j<pb.length;j++)pu[j]=pb.charCodeAt(j);var S=App.S;App.mutate(function(){OXEX.addMedia(S.pkg,OXE.slidePaths(S.pkg)[0],'video',u,'mp4',pu,914400,914400,3000000,2000000)});App.redrawAll();App.present(0);return 'ok'})()" >/dev/null
sleep 4
periksa "video dimuat di WebView Android" "(function(){var v=document.querySelector('#showStage video');return !!v&&v.readyState>=1&&v.videoWidth>0})()" "true"
js "(function(){var v=document.querySelector('#showStage video');v.play();return 'ok'})()" >/dev/null
sleep 2
periksa "video benar benar diputar" "(function(){var v=document.querySelector('#showStage video');return !v.paused&&v.currentTime>0})()" "true"
layar 14_video
js "window.onAndroidBack()" >/dev/null
sleep 1
js "document.getElementById('btnPresent').click(); 'ok'" >/dev/null
sleep 2
periksa "mode presentasi tampil" "!document.getElementById('show').hidden" "true"
layar 12_presentasi
js "window.onAndroidBack()" >/dev/null
sleep 1
periksa "tombol kembali menutup presentasi" "document.getElementById('show').hidden" "true"
# ---------- fitur baru di WebView 109 ----------
js "App.showSlide(1,true); App.insertChart('col',{noEdit:true}).then(function(){document.getElementById('modal').hidden=true; window.__ch=!!document.querySelector('#stage .frame svg')}); 'ok'" >/dev/null
sleep 3
periksa "bagan dengan Excel tertanam tergambar" "window.__ch===true && App.S.pkg.rels(App.curPath()).some(function(r){return r.type==='package'||r.type==='chart'})" "true"
js "App.insertIcons(['rocket','cpu'],'#4472C4').then(function(m){window.__ic=m.length}).catch(function(e){window.__ic='ERR '+e}); 'ok'" >/dev/null
sleep 4
periksa "pustaka ikon dimuat dan dua ikon disisipkan" "window.__ic" "^2$"
js "App.showSlide(0,true); window.__dg=App.insertDiagram('cycle','Plan\\nDo\\nCheck\\nAct').getElementsByTagNameNS('*','sp').length; 'ok'" >/dev/null
sleep 1
periksa "diagram SmartArt tersisip" "window.__dg>=4" "true"
layar 16_fitur
# rumus memakai MathML, harus benar benar bersusun di WebView Android
js "App.showSlide(0,true); App.insertEquation(App.EQREADY[0][1],40); 'ok'" >/dev/null
sleep 2
periksa "rumus Equation bersusun di WebView" "(function(){var m=document.querySelector('#stage .mth math'),f=m&&m.querySelector('mfrac');if(!f)return 'tidak ada';var a=f.children[0].getBoundingClientRect(),b=f.children[1].getBoundingClientRect();return a.bottom<=b.top+4&&document.fonts.check('20px \"STIX Two Math\"','x')})()" "true"
layar 17_rumus
js "App.openMaster(); 'ok'" >/dev/null
sleep 2
periksa "Slide Master terbuka" "App.S.masterView && document.querySelectorAll('#thumbs .th').length===App.masterPaths().length" "true"
layar 18_master
js "App.closeMaster(); 'ok'" >/dev/null
sleep 1
js "window.__ho=''; App.pagesPdf({layout:'h3',idx:[0,1],paper:'a4'}).then(function(b){window.__ho=String.fromCharCode(b[0],b[1],b[2],b[3])+':'+b.length}).catch(function(e){window.__ho='ERR '+e.message}); 'ok'" >/dev/null
tunggu_js "window.__ho!==''" 40
periksa "PDF handout tiga slide per halaman" "window.__ho" "^%PDF:[0-9]{4,}"
js "window.__vd=''; App.exportVideo({h:360,sec:1}).then(function(r){var v=document.createElement('video');v.muted=true;v.onloadedmetadata=function(){window.__vd='ok '+r.codec+' '+v.videoWidth+'x'+v.videoHeight+' '+v.duration.toFixed(1)};v.onerror=function(){window.__vd='ERR tidak bisa diputar'};window.__v=v;v.src=URL.createObjectURL(new Blob([r.bytes],{type:r.mime}))}).catch(function(e){window.__vd='ERR '+e.message}); 'ok'" >/dev/null
tunggu_js "window.__vd!==''" 90
periksa "export video di Android dan bisa diputar" "window.__vd" "^ok "
# papan ketik tidak boleh menutupi catatan
js "UI.busy(false); App.select([]); 'ok'" >/dev/null
adb shell settings put secure show_ime_with_hard_keyboard 1 >/dev/null 2>&1
T0=$(js "innerHeight")
POS=$(js "(function(){if(!App.S.notesOn)document.getElementById('stNotes').click();var r=document.getElementById('notesText').getBoundingClientRect(),d=devicePixelRatio;return Math.round((r.left+60)*d)+' '+Math.round((r.top+r.height/2)*d)})()")
adb shell input tap $(echo "$POS" | tr -d '"') >/dev/null 2>&1
sleep 4
layar 19_papan_ketik
if adb shell dumpsys input_method 2>/dev/null | grep -q "mInputShown=true"; then
  periksa "papan ketik mengangkat halaman, catatan tetap terlihat (tinggi awal $T0)" "innerHeight<$T0 && document.getElementById('notesText').getBoundingClientRect().bottom<=innerHeight+2" "true"
  sleep 3; layar 20_papan_ketik_terangkat
  adb shell input keyevent 4; sleep 2
  periksa "halaman penuh lagi setelah papan ketik ditutup" "innerHeight===$T0" "true"
else catat "CATATAN papan ketik tidak muncul di emulator, uji ini dilewati"; fi
ke_aplikasi
js "window.__pdf=''; App.exportPdfBytes(false).then(function(b){window.__pdf=String.fromCharCode(b[0],b[1],b[2],b[3])+':'+b.length}).catch(function(e){window.__pdf='ERR '+e.message}); 'ok'" >/dev/null
tunggu_js "window.__pdf!==''" 40
periksa "ekspor PDF dari gambar slide berjalan di WebView" "window.__pdf" "^%PDF:[0-9]{4,}"
js "window.__png=0; App.slidePng(0,800).then(function(b){window.__png=b.length}).catch(function(e){window.__png='ERR '+e.message}); 'ok'" >/dev/null
tunggu_js "window.__png!==0" 20
periksa "slide menjadi gambar PNG di WebView" "window.__png>3000" "true"
js "window.__w=null; OXE.exportBytes(App.S.pkg).then(function(b){return Native.writeUri('file:///data/user/0/app.myslide/cache/uji-save.pptx',b)}).then(function(ok){window.__w=ok}); 'ok'" >/dev/null
tunggu_js "window.__w!==null" 20
periksa "Save menulis balik ke berkas lewat jembatan Android" "window.__w" "true"
js "localStorage.setItem('myslide.presenter','1'); OXE.setNotes(App.S.pkg,App.curPath(),'Catatan presenter'); App.present(0); 'ok'" >/dev/null
sleep 3
periksa "Presenter View tampil dengan catatan" "document.getElementById('show').classList.contains('presenter') && document.getElementById('presNotes').textContent" "Catatan presenter"
layar 15_presenter
js "App.showApi().setTool('pen'); 'ok'" >/dev/null
periksa "alat pena presentasi aktif" "document.getElementById('show').classList.contains('inking')" "true"
js "App.showApi().setTool(null); App.endShow(); localStorage.setItem('myslide.presenter','0'); 'ok'" >/dev/null
sleep 1
js "App.sharePptx(); 'ok'" >/dev/null
sleep 4
if adb shell dumpsys activity activities 2>/dev/null | grep -E "mResumedActivity|topResumedActivity" | grep -qiE "chooser|resolver|intentresolver"; then lulus "Share membuka pemilih aplikasi Android"; else gagal "Share membuka pemilih aplikasi Android ($(adb shell dumpsys activity activities 2>/dev/null | grep -E 'topResumedActivity' | head -1 | tr -d '\r'))"; fi
layar 17_share
ke_aplikasi
sleep 1
js "window.onAndroidPause(); 'ok'" >/dev/null
js "App.closeDoc(); 'ok'" >/dev/null
sleep 4
anr
periksa "berkas tersimpan di daftar terbaru" "document.querySelectorAll('#fileList .frow').length>=1" "true"
layar 13_daftar
