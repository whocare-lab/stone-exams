const key='stone-exams-v1'
self.addEventListener('install',e=>e.waitUntil((async()=>{const c=await caches.open(key);await c.addAll(['./','index.html','cover.svg','catalog.js','style.css','app.js','icon192.png','icon512.png','app.webmanifest']);await self.skipWaiting()})()))
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return
 e.respondWith((async()=>{let c=await caches.open(key),hit=await c.match(e.request,{ignoreSearch:true});if(hit)return hit;return fetch(e.request)})())
})
