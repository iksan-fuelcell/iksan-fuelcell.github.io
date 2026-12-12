/* 퓨얼셀팀 앱 설치용 서비스 워커
   - 화면 파일(이 사이트)만 저장해 두고, 항상 최신 파일을 먼저 받아옵니다.
   - 데이터(구글 Apps Script)는 절대 저장하지 않습니다. (연락처 등 개인정보 보호) */
var CACHE='fuelcell-v1';
var SHELL=['./','index.html','config.js','logo.png','icon-192.png','icon-512.png','manifest.webmanifest'];
self.addEventListener('install',function(e){ e.waitUntil(caches.open(CACHE).then(function(c){return c.addAll(SHELL);}).then(function(){return self.skipWaiting();})); });
self.addEventListener('activate',function(e){ e.waitUntil(caches.keys().then(function(ks){return Promise.all(ks.filter(function(k){return k!==CACHE;}).map(function(k){return caches.delete(k);}));}).then(function(){return self.clients.claim();})); });
self.addEventListener('fetch',function(e){
  var u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==self.location.origin) return;   // 같은 사이트 화면 파일만
  e.respondWith(fetch(e.request).then(function(r){ if(r&&r.ok){ var cp=r.clone(); caches.open(CACHE).then(function(c){c.put(e.request,cp);}); } return r; })
    .catch(function(){ return caches.match(e.request).then(function(m){ return m||caches.match('index.html'); }); }));
});
