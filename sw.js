// Service worker: permite instalar la página como app y mostrar avisos. Guarda la app para abrirla con mala señal.
const APP='app-v1';
const LIB='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.57.4/dist/umd/supabase.min.js';
const BASE=['./','manifest.webmanifest','icon-192.png',LIB];
self.addEventListener('install',e=>{self.skipWaiting();
  e.waitUntil(caches.open(APP).then(c=>Promise.all(BASE.map(u=>c.add(u).catch(()=>{})))))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys()
  .then(l=>Promise.all(l.filter(k=>k.startsWith('app-')&&k!==APP).map(k=>caches.delete(k))))
  .then(()=>self.clients.claim())));
const save=(k,r)=>{if(r.ok||r.type==='opaque'){const x=r.clone();caches.open(APP).then(c=>c.put(k,x))}return r};
self.addEventListener('fetch',e=>{
  const q=e.request,u=new URL(q.url);
  if(q.method!=='GET'||q.headers.has('range'))return;
  if(q.mode==='navigate'){
    // la página: primero internet (para recibir actualizaciones); sin señal o muy lenta, la guardada
    const net=fetch(q).then(r=>save('./',r));
    e.respondWith(caches.match('./').then(old=>old?Promise.race([net,new Promise(ok=>setTimeout(()=>ok(old),4000))]).catch(()=>old):net));
    e.waitUntil(net.catch(()=>{}));return;
  }
  // librería, letras e iconos: se usa lo guardado y se renueva por detrás. Supabase nunca se guarda aquí.
  if(q.url===LIB||/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)||(u.origin===location.origin&&/\.(png|jpg|webp|webmanifest|woff2?)$/.test(u.pathname))){
    const net=fetch(q).then(r=>save(q,r));
    e.respondWith(caches.match(q).then(old=>old||net));
    e.waitUntil(net.catch(()=>{}));
  }
});
self.addEventListener('push',e=>{
  let d={};try{d=e.data?e.data.json():{}}catch(_){}
  e.waitUntil(self.registration.showNotification(d.title||'Nuestro espacio',{
    body:d.body||'Tienes algo nuevo 💗',icon:'icon-192.png',badge:'icon-192.png',
    tag:d.tag||'nuestro-espacio',renotify:true,data:{url:d.url||'./'}
  }));
});
self.addEventListener('notificationclick',e=>{
  e.notification.close();
  const url=(e.notification.data&&e.notification.data.url)||'./';
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>{
    for(const c of l){if('focus' in c)return c.focus()}
    return self.clients.openWindow(url);
  }));
});
