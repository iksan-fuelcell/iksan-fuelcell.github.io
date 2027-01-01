/* 퓨얼셀팀 앱 설치용 서비스 워커
   - 화면 파일(이 사이트)만 저장해 두고, 항상 최신 파일을 먼저 받아옵니다.
   - 데이터(구글 Apps Script)는 절대 저장하지 않습니다. (연락처 등 개인정보 보호) */
var CACHE='fuelcell-v115';
var SHELL=['./','index.html','work.html','app.css?v=115','app.js?v=115','config.js','logo.svg','mark.svg','icon-192.png','icon-512.png','manifest.webmanifest','field-192.png','manifest-field.webmanifest'];
self.addEventListener('install',function(e){ e.waitUntil(caches.open(CACHE).then(function(c){return c.addAll(SHELL);}).then(function(){return self.skipWaiting();})); });
self.addEventListener('activate',function(e){ e.waitUntil(caches.keys().then(function(ks){return Promise.all(ks.filter(function(k){return k!==CACHE;}).map(function(k){return caches.delete(k);}));}).then(function(){return self.clients.claim();})); });
self.addEventListener('fetch',function(e){
  var u=new URL(e.request.url);
  // 안드로이드 갤러리에서 '공유 → 퓨얼셀팀'으로 보낸 사진: 잠시 보관 후 사진 전달 화면으로 이동
  if(e.request.method==='POST'&&u.origin===self.location.origin&&/\/(share-target|work\.html-share)\/?$/.test(u.pathname)){
    e.respondWith(e.request.formData().then(function(fd){
      var files=fd.getAll('photos').filter(function(f){ return f&&f.size; });
      return caches.open('share-inbox').then(function(c){
        return c.keys().then(function(ks){ return Promise.all(ks.map(function(k){ return c.delete(k); })); }).then(function(){
          return Promise.all(files.map(function(f,i){ return c.put('/__shared/'+Date.now()+'_'+i,new Response(f,{headers:{'Content-Type':f.type||'application/octet-stream','X-Name':encodeURIComponent(f.name||('사진'+(i+1)+'.jpg'))}})); }));
        });
      });
    }).then(function(){ return Response.redirect('./work.html?shared=1#transfer',303); }).catch(function(){ return Response.redirect('./work.html#transfer',303); }));
    return;
  }
  if(e.request.method!=='GET'||u.origin!==self.location.origin) return;   // 같은 사이트 화면 파일만
  e.respondWith(fetch(e.request).then(function(r){ if(r&&r.ok){ var cp=r.clone(); caches.open(CACHE).then(function(c){c.put(e.request,cp);}); } return r; })
    .catch(function(){ return caches.match(e.request,{ignoreSearch:e.request.mode==='navigate'}).then(function(m){ return m||(e.request.mode==='navigate'?caches.match(/work\.html$/.test(u.pathname)?'work.html':'index.html'):Response.error()); }); }));
});
