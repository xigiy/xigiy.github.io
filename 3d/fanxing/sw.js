/* 梵星剧场 3D · Service Worker v4
   职责收窄（规避一切缓存引入的 bug）：
   - 只缓存外部库（three/gsap/字体，URL固定内容不变）→ cache-first 秒开
   - 本站所有请求（页面/sw.js/其他）一律不拦截，交给浏览器原生缓存 */
const C="fx3d-v5";
const PRE=[
  "https://cdn.jsdelivr.net/npm/three@0.149.0/build/three.min.js",
  "https://cdnjs.cloudflare.com/ajax/libs/three.js/0.149.0/three.min.js",
  "https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/gsap.min.js",
  "https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js",
  "https://fontsapi.zeoseven.com/296/main/result.css"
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
  /* 只处理外部库；本站请求完全不碰 */
  if(e.request.method!=="GET")return;
  if(!/jsdelivr\.net$|cdnjs\.cloudflare\.com$|zeoseven\.com$|gstatic\.com$/.test(u.hostname))return;
  e.respondWith(caches.match(e.request).then(r=>r||
    fetch(e.request).then(n=>{
      const cp=n.clone();caches.open(C).then(c=>c.put(e.request,cp));
      return n;
    }).catch(()=>r)
  ));
});
