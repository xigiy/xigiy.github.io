/* 梵星剧场 3D · Service Worker
   缓存策略：
   - 本站文件（3d/fanxing/ 下）：cache-first，命中即秒开
   - CDN 资源（gsap/three/字体）：stale-while-revalidate，先用缓存后台更新
   安装时预缓存 three.js / gsap / 字体 CSS 本体，首次访问后即永久缓存 */
const C="fx3d-v2";
const PRE=[
  "https://cdn.jsdelivr.net/npm/three@0.149.0/build/three.min.js",
  "https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/gsap.min.js",
  "https://fontsapi.zeoseven.com/296/main/result.css",
  "./index.html"
];
self.addEventListener("install",e=>{
  e.waitUntil(caches.open(C).then(c=>Promise.allSettled(PRE.map(u=>c.add(u)))));
  self.skipWaiting();
});
self.addEventListener("activate",e=>{
  e.waitUntil(caches.keys().then(ks=>
    Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))
  ).then(()=>self.clients.claim()));
});
self.addEventListener("fetch",e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=="GET")return;
  /* 本站：cache-first */
  if(u.origin===location.origin){
    e.respondWith(caches.match(e.request).then(r=>r||
      fetch(e.request).then(n=>{
        const cp=n.clone();caches.open(C).then(c=>c.put(e.request,cp));
        return n;
      }).catch(()=>caches.match("./index.html"))
    ));
    return;
  }
  /* CDN（jsdelivr / zeoseven 字体）：SWR */
  if(/jsdelivr\.net$|zeoseven\.com$|gstatic\.com$/.test(u.hostname)){
    e.respondWith(caches.match(e.request).then(r=>{
      const net=fetch(e.request).then(n=>{
        const cp=n.clone();caches.open(C).then(c=>c.put(e.request,cp));
        return n;
      }).catch(()=>r);
      return r||net;
    }));
  }
});
