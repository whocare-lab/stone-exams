// 介面檔先抓最新版，沒網路才用快取；下載過的題庫優先用快取
const CORE='stone-core-20261227h',STORE='stone-exams-v3',FILES=['./','index.html','style.css','app.js','parse.js','catalog.js','app.webmanifest','icon192.png','icon512.png','art/avatar.webp',...['cap','gsat','business'].flatMap(k=>[`art/${k}.webp`,`art/${k}-p.webp`])];
self.addEventListener('install',e=>e.waitUntil(caches.open(CORE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'no-cache'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k==='stone-exams-v1'||k==='stone-exams-v2'||k.startsWith('stone-core-')&&k!==CORE)await caches.delete(k);const o=await caches.open(STORE);for(const f of['./','index.html','cover.svg','catalog.js','style.css','app.js'])await o.delete(f);await self.clients.claim()})()));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||!u.href.startsWith(self.registration.scope)||/\.(mp4|zip)$/.test(u.pathname))return;
 const p=u.href.slice(self.registration.scope.length).split(/[?#]/)[0];
 if(/^(cap|gsat|business)\//.test(p))e.respondWith(caches.open(STORE).then(c=>c.match(e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request)));
 else e.respondWith((async()=>{const c=await caches.open(CORE);try{const r=await fetch(e.request.url,{cache:'no-cache'});if(r.ok)c.put(e.request.mode==='navigate'?'./':e.request,r.clone());return r}catch{return await c.match(e.request.mode==='navigate'?'./':e.request,{ignoreSearch:true})||Response.error()}})())});
