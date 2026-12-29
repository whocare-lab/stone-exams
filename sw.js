// 介面檔先抓最新版，沒網路才用快取；題庫與排版檔連線更新，圖片優先用快取
const CORE='stone-core-20261229c',STORE='stone-exams-v3',FILES=['./','index.html','style.css','app.js','parse.js','catalog.js','app.webmanifest','icon192.png','icon512.png','art/avatar.webp',...['cap','gsat','business'].flatMap(k=>[`art/${k}.webp`,`art/${k}-p.webp`])];
self.addEventListener('install',e=>e.waitUntil(caches.open(CORE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'no-cache'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k==='stone-exams-v1'||k==='stone-exams-v2'||k.startsWith('stone-core-')&&k!==CORE)await caches.delete(k);const o=await caches.open(STORE);for(const f of['./','index.html','cover.svg','catalog.js','style.css','app.js'])await o.delete(f);await self.clients.claim()})()));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||!u.href.startsWith(self.registration.scope)||/\.(mp4|zip)$/.test(u.pathname)||u.href.startsWith(self.registration.scope+'promo/'))return; // 介紹頁不進離線快取，免得蓋掉首頁
 const p=u.href.slice(self.registration.scope.length).split(/[?#]/)[0];
 const paperUpdate=/^(cap|gsat|business)\/(?:\d+[a-z]|.+\.flow)\.js$/.test(p);
 if(paperUpdate)e.respondWith((async()=>{
  const c=await caches.open(STORE),key=new URL(p,self.registration.scope).href;
  const old=await c.match(key,{ignoreSearch:true});
  try{
   const r=await fetch(e.request,{cache:'no-cache'});
   if(!r.ok)return old||r;
   // 舊版離線包只有舊圖，先補齊更名的圖片再換題庫，避免斷線後缺圖。
   if(p==='gsat/114c.js'&&await c.match('gsat/complete')){
    const missing=[];
    for(const file of ['6-text','7-text','8-card']){
     const path='gsat/img/gsat-114-'+file+'.webp';
     if(!await c.match(path))missing.push(path);
    }
    if(missing.length)await c.addAll(missing);
   }
   await c.put(key,r.clone()).catch(()=>{});
   return r;
  }catch{return old||Response.error()}
 })());
 else if(/^(cap|gsat|business)\//.test(p))e.respondWith(caches.open(STORE).then(c=>c.match(e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request)));
 else e.respondWith((async()=>{const c=await caches.open(CORE);try{const r=await fetch(e.request.url,{cache:'no-cache'});if(r.ok)c.put(e.request.mode==='navigate'?'./':e.request,r.clone());return r}catch{return await c.match(e.request.mode==='navigate'?'./':e.request,{ignoreSearch:true})||Response.error()}})())});
