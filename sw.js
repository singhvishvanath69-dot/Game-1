const C='psb-v11',ASSETS=['./','./index.html','./style.css','./firebase-config.js','./game.js','./netdb.js','./ranks.webp','./manifest.json','./icon-192.png','./icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>clients.claim())));
// पहले network (नया version मिले), न मिले तो cache (offline)
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||!(u.origin===location.origin||u.host==='cdnjs.cloudflare.com'))return;
  e.respondWith(fetch(r).then(res=>{const cp=res.clone();if(res.ok||res.type==='opaque')caches.open(C).then(c=>c.put(r,cp));return res}).catch(()=>caches.match(r)))});
