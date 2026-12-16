// Speurlogboek offline-ondersteuning. Verhoog VERSION bij elke nieuwe versie van de app.
const VERSION='speuren-v1';
const APP=['./','./index.html','./manifest.json','./apple-touch-icon.png','./icon-192.png','./icon-512.png',
 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css',
 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js'];
const TILES='speuren-tiles', MAX_TILES=3000;
self.addEventListener('install',e=>{e.waitUntil(caches.open(VERSION).then(c=>c.addAll(APP)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n!==VERSION&&n!==TILES).map(n=>caches.delete(n)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET')return;
  // kaarttegels: eerst uit cache, anders ophalen en bewaren (zo werkt een eerder bekeken gebied ook zonder bereik)
  if(/tile\.openstreetmap\.org|arcgisonline\.com/.test(u.host)){
    e.respondWith(caches.open(TILES).then(async c=>{const hit=await c.match(e.request);if(hit)return hit;
      try{const r=await fetch(e.request);if(r.ok||r.type==='opaque'){c.put(e.request,r.clone());trim(c)}return r}catch(err){return new Response('',{status:504})}}));
    return;
  }
  // app zelf: eerst netwerk (voor updates), bij geen bereik uit cache
  e.respondWith(fetch(e.request).then(r=>{if(r.ok&&(u.origin===location.origin||u.host==='cdnjs.cloudflare.com')){const c=r.clone();caches.open(VERSION).then(x=>x.put(e.request,c))}return r})
    .catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match('./index.html'))));
});
let trimming=false;
async function trim(c){if(trimming)return;trimming=true;try{const k=await c.keys();for(let i=0;i<k.length-MAX_TILES;i++)await c.delete(k[i])}finally{trimming=false}}
