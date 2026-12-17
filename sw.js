const version="duolingen-4";
const files=["./","index.html","style.css?v=2","learn.css?v=4","motion.js","words.js","app.js?v=4","learn.js?v=4","language.js","activities.js","friends.js","peerjs.min.js","words.json","mark.svg","fox.svg?v=2","app.webmanifest","icon-180.png","icon-192.png","icon-512.png"];
self.addEventListener("install",e=>e.waitUntil(caches.open(version).then(c=>c.addAll(files)).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(self.clients.claim()));
self.addEventListener("fetch",e=>{
 const url=new URL(e.request.url);
 if(!url.href.startsWith(self.registration.scope)||e.request.method!=="GET")return;
 e.respondWith(caches.open(version).then(async cache=>{
   const key=e.request.mode==="navigate"?"./":e.request;
   try{
     const response=await fetch(e.request);
     if(response.ok)await cache.put(key,response.clone());
     return response;
   }catch{return await cache.match(key)||Response.error()}
 }));
});

