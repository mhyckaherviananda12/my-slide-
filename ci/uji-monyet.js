// Uji monyet: klik acak tombol pita, tab, gambar mini, kanvas, tombol keyboard. Catat galat JS.
const puppeteer=require('puppeteer-core'),fs=require('fs');const w=ms=>new Promise(r=>setTimeout(r,ms));
const files=process.argv.slice(3), STEPS=+process.argv[2]||300;
let seed=12345;const rnd=()=>{seed=(seed*1103515245+12345)&0x7fffffff;return seed/0x7fffffff};
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--allow-file-access-from-files'],headless:'new'});
let total=0;const closers=new Set();const allErr=[];
for(const f of files){
 const p=await b.newPage();const errs=[];let last='';p.on('pageerror',e=>errs.push(last+' => '+e.message.split('\n')[0]));p.on('dialog',d=>d.dismiss());
 await p.setViewport({width:1280,height:800,hasTouch:false});
 await p.goto('file:///home/claude/my-slide-/app/src/main/assets/index.html');await w(600);
 const b64=fs.readFileSync(f).toString('base64');
 await p.evaluate(async b64=>{window.__noNative=1;await Home.openBytes(Uint8Array.from(atob(b64),c=>c.charCodeAt(0)),'monkey')},b64);await w(800);
 for(let i=0;i<STEPS;i++){
  const r=rnd();
  await p.evaluate(()=>{if(!window.__wrapped&&App.closeDoc){const o=App.closeDoc;App.closeDoc=function(){window.__closedBy=window.__last+' | '+new Error().stack.split('\n').slice(2,4).join(' ').replace(/file:\S+\//g,'');return o.apply(this,arguments)};window.__wrapped=1;}});
  try{
  if(r<0.55){ // tombol acak yang terlihat
    const info=await p.evaluate((k)=>{const bs=[...document.querySelectorAll('#tabRow [data-t]:not([hidden]),#ribbon button,#ribbon select,.pop button,.pop .mi,.dlg button,#thumbs .th,#statusBar button,.titlebar button')].filter(e=>{const r=e.getBoundingClientRect();if(!r.width||!r.height)return false;const t=(e.title||e.textContent||'').trim();return !/Home|Close|Share|Print|Export|Save|Open|Slide Show|From Beginning|From Current|Presenter|Rehearse|Record|Video|Audio|Pictures|Icons…|Reuse|Photo|Insert from/i.test(t)&&!e.closest('#home')});if(!bs.length)return null;const e=bs[Math.floor(k*bs.length)];const rr=e.getBoundingClientRect();return {x:rr.x+rr.width/2,y:rr.y+rr.height/2,t:(e.title||e.textContent||e.dataset.t||'').trim().slice(0,30)}},rnd());
    if(info){last='klik '+info.t;await p.evaluate(l=>window.__last=l,last);await p.mouse.click(info.x,info.y);}
  } else if(r<0.75){ // ketuk kanvas
    const st=await p.evaluate(()=>{const s=document.querySelector('#stage').getBoundingClientRect();return {x:s.x,y:s.y,w:s.width,h:s.height}});
    const x=st.x+rnd()*st.w,y=st.y+rnd()*st.h;last='ketuk kanvas';
    if(rnd()<0.3){await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+(rnd()-0.5)*200,y+(rnd()-0.5)*200,{steps:3});await p.mouse.up();last='seret kanvas';}
    else if(rnd()<0.2){await p.mouse.click(x,y,{clickCount:2});last='ketuk ganda kanvas';}
    else await p.mouse.click(x,y);
  } else if(r<0.85){ const keys=['Escape','Delete','ArrowLeft','ArrowRight','Enter','a','Tab'];const k=keys[Math.floor(rnd()*keys.length)];last='tombol '+k;await p.keyboard.press(k);
  } else if(r<0.92){ last='urungkan';await p.evaluate(()=>App.undo&&App.undo()); } else { last='ulangi';await p.evaluate(()=>App.redo&&App.redo()); }
  }catch(e){errs.push(last+' => puppeteer '+e.message.slice(0,80));}
  await w(40);
  if(await p.evaluate(()=>!App.S.pkg)){closers.add(await p.evaluate(()=>window.__closedBy||('?'+window.__last)));await p.evaluate(async b64=>{await Home.openBytes(Uint8Array.from(atob(b64),c=>c.charCodeAt(0)),'monkey')},b64);await w(500);}
  // jika keluar ke beranda atau masuk presentasi, kembali ke penyunting
  await p.evaluate(()=>{if(document.querySelector('#show')&&!document.querySelector('#show').hidden&&window.Show&&Show.end)Show.end();});
 }
 // akhir: dokumen masih bisa diekspor menjadi zip yang sah
 const ok=await p.evaluate(async()=>{try{if(!App.S.pkg)return 'tanpa dokumen';const u=await App.S.pkg.toBytes();const z=await JSZip.loadAsync(u);return 'ekspor '+u.length+' bagian '+Object.keys(z.files).length}catch(e){return 'EKSPOR GAGAL '+e.message}});
 console.log(f.split('/').pop(),'galat',errs.length,ok);[...new Set(errs)].slice(0,8).forEach(e=>console.log('   ',e));total+=errs.length;allErr.push(...errs);
 await p.close();}
console.log('TOTAL galat',total,'penutup',[...closers].join(' ; '));await b.close()})();
