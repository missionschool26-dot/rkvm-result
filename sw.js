/* RKVM Apps — Service Worker: GitHub-এর ছোট ফাইলগুলো জমিয়ে রাখে, যাতে নেট ছাড়াও অ্যাপ খোলে */
const CACHE='rkvm-result-v7';
const FILES=['./','./index.html','./shim.js','./shim.js?v=5','./manifest.json','./icon-192.png','./icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES).catch(()=>{})).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('rkvm-result-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==self.location.origin||u.pathname.indexOf('/__offl/')>=0)return;
  /* আগে নেট থেকে নতুনটা, না পেলে জমা থেকে */
  e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{if(r&&r.ok){const cp=r.clone();caches.open(CACHE).then(c=>c.put(e.request,cp));}return r;})
    .catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match('./index.html'))));
});

/* 🔔 Result-এর খবর (Firebase Cloud Messaging) — Notification দেখানো, চাপলে অ্যাপ খোলা */
self.addEventListener('push',e=>{
  let j={};try{j=e.data?e.data.json():{};}catch(x){try{j={notification:{body:e.data.text()}};}catch(y){}}
  const n=j.notification||{},d=j.data||{},fo=(j.fcmOptions||j.fcm_options||{});
  const title=n.title||d.title||'RKVM Result',body=n.body||d.body||'Result প্রকাশিত হয়েছে';
  try{if(self.navigator&&self.navigator.setAppBadge)self.navigator.setAppBadge(1);}catch(x){}   /* অ্যাপের আইকনে লাল দাগ — অ্যাপ না খোলা পর্যন্ত */
  e.waitUntil(self.registration.showNotification(title,{body:body,icon:'icon-192.png',badge:'icon-192.png',tag:'rkvm-result',renotify:true,requireInteraction:true,data:{link:d.link||fo.link||n.click_action||self.registration.scope}}));
});
self.addEventListener('notificationclick',e=>{
  e.notification.close();
  const link=(e.notification.data&&e.notification.data.link)||self.registration.scope;
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{
    for(const c of cs){if(c.url.indexOf(self.registration.scope)===0&&'focus' in c)return c.focus();}
    return self.clients.openWindow(link);
  }));
});
