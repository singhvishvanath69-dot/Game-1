// PSB Arena service worker: पहले internet से नई फ़ाइल, internet न हो तो save की हुई
const CACHE='psb-arena-v1';
const FILES=['./','index.html','style.css','game.js','netdb.js','firebase-config.js','manifest.json','ranks.webp','icon-192.png','icon-512.png','music.mp3'];
self.addEventListener('install',e=>{self.skipWaiting();
 // कोई फ़ाइल न मिले तो भी install न रुके
 e.waitUntil(caches.open(CACHE).then(c=>Promise.allSettled(FILES.map(f=>c.add(new Request(f,{cache:'reload'}))))))});
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 // एक ही github.io पर दूसरे apps भी हो सकते हैं, इसलिए सिर्फ़ अपने पुराने cache हटाएँ
 for(const k of await caches.keys())if(k.startsWith('psb-arena-')&&k!==CACHE)await caches.delete(k);
 await self.clients.claim()})()));
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);
 // ads, Firebase, admin और बाहर की चीज़ें सीधे internet से
 if(r.method!=='GET'||u.origin!==location.origin||r.headers.has('range')||u.pathname.endsWith('admin.html'))return;
 e.respondWith((async()=>{const c=await caches.open(CACHE);
  try{const res=await fetch(r,{cache:'no-cache'});if(res.status===200)e.waitUntil(c.put(r,res.clone()).catch(()=>{}));return res}
  catch(err){const hit=await c.match(r,{ignoreSearch:true})||(r.mode==='navigate'&&await c.match('index.html'));if(hit)return hit;throw err}})())});
