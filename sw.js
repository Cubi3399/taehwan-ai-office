/* 태환 AI 오피스 service worker */
const CACHE = 'tae-office-v2';
const ASSETS = ['./index.html', './manifest.json', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e=>{
  e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting()).catch(()=>self.skipWaiting()));
});

self.addEventListener('activate', e=>{
  e.waitUntil(
    caches.keys()
      .then(keys=>Promise.all(keys.filter(k=>k !== CACHE).map(k=>caches.delete(k))))
      .then(()=>self.clients.claim())
  );
});

function isHtmlRequest(req, url){
  return req.mode === 'navigate' ||
    url.pathname.endsWith('/') ||
    url.pathname.endsWith('/index.html');
}

self.addEventListener('fetch', e=>{
  const req = e.request;
  if(req.method !== 'GET') return;
  const url = new URL(req.url);
  if(url.origin !== location.origin) return;

  /* HTML·네비게이션: network-first — 온라인이면 최신본을 받아 캐시를 갱신하고, 오프라인이면 캐시 */
  if(isHtmlRequest(req, url)){
    e.respondWith(
      fetch(req).then(res=>{
        if(res && res.status === 200){
          const copy = res.clone();
          caches.open(CACHE).then(c=>{
            c.put(req, copy.clone()).catch(()=>{});
            c.put('./index.html', copy).catch(()=>{});
          }).catch(()=>{});
        }
        return res;
      }).catch(()=>caches.match(req).then(hit=>hit || caches.match('./index.html')))
    );
    return;
  }

  /* 그 외 정적 자산: cache-first */
  e.respondWith(
    caches.match(req).then(hit=>{
      if(hit) return hit;
      return fetch(req).then(res=>{
        if(res && res.status === 200){
          const copy = res.clone();
          caches.open(CACHE).then(c=>c.put(req, copy)).catch(()=>{});
        }
        return res;
      }).catch(()=>caches.match('./index.html'));
    })
  );
});
