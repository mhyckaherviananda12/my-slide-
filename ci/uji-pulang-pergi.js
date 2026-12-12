const puppeteer=require('puppeteer-core'),fs=require('fs');const w=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--allow-file-access-from-files'],headless:'new'});
for(const f of process.argv.slice(2)){const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.split('\n')[0]));
 await p.setViewport({width:1280,height:800});await p.goto('file:///home/claude/my-slide-/app/src/main/assets/index.html');await w(500);
 const b64=fs.readFileSync(f).toString('base64');
 const r=await p.evaluate(async b64=>{await Home.openBytes(Uint8Array.from(atob(b64),c=>c.charCodeAt(0)),'rt');await new Promise(r=>setTimeout(r,600));
   const n=App.paths().length;
   // sunting: kotak teks baru di slide pertama, geser bentuk pertama, slide baru, hapus satu slide bila >2
   App.showSlide(0,true);const tb=App.addNode(()=>OXE.addShape(App.S.pkg,App.curPath(),'rect',500000,500000,3000000,800000));
   App.mutate(()=>{const t=tb.getElementsByTagNameNS('*','txBody')[0];});
   App.newSlide&&App.newSlide(OXE.layouts(App.S.pkg)[1]?OXE.layouts(App.S.pkg)[1].path:OXE.layouts(App.S.pkg)[0].path);
   const u=await App.S.pkg.toBytes();let s='';for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return {n:n,n2:App.paths().length,b64:btoa(s)};},b64);
 const out='/tmp/rt/out/'+f.split('/').pop();fs.writeFileSync(out,Buffer.from(r.b64,'base64'));console.log(f.split('/').pop(),r.n,'->',r.n2,'errs',errs.length,errs.slice(0,2).join(' | '));await p.close();}
await b.close()})();
