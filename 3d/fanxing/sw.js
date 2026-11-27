/* 梵星剧场 3D · Service Worker v3
   策略修正：
   - HTML（本站页面）：NETWORK-FIRST —— 永远优先拿最新版，断网才用缓存
     （v2 的 cache-first 导致改版后手机一直拿旧页面）
   - CDN 静态资源（three/gsap/字体，URL不变内容不变）：cache-first 秒开
   - 本站其他静态文件（sw.js 由浏览器自身绕缓存更新，无需处理） */
const C="fx3d-v3";
const PRE=[
  "https://cdn.jsdelivr.net/npm/three@0.149.0/build/three.min.js",
  "https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/gsap.min.js",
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
  if(e.request.method!=="GET")return;
  /* HTML 页面：network-first（修版必达），离线兜底缓存 */
  if(u.origin===location.origin&&
     (e.request.mode==="navigate"||/\.html?$/.test(u.pathname))){
    e.respondWith(fetch(e.request).then(n=>{
      const cp=n.clone();caches.open(C).then(c=>c.put(e.request,cp));
      return n;
    }).catch(()=>caches.match(e.request).then(r=>r||caches.match("./index.html"))));
    return;
  }
  /* 本站非HTML：cache-first */
  if(u.origin===location.origin){
    e.respondWith(caches.match(e.request).then(r=>r||
      fetch(e.request).then(n=>{
        const cp=n.clone();caches.open(C).then(c=>c.put(e.request,cp));
        return n;
      })
    ));
    return;
  }
  /* CDN（内容固定不变）：cache-first */
  if(/jsdelivr\.net$|zeoseven\.com$|gstatic\.com$/.test(u.hostname)){
    e.respondWith(caches.match(e.request).then(r=>r||
      fetch(e.request).then(n=>{
        const cp=n.clone();caches.open(C).then(c=>c.put(e.request,cp));
        return n;
      }).catch(()=>r)
    ));
  }
});
