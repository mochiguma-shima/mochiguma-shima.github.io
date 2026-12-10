// オフラインでも動くように、最初に全部の絵を保存しておく
const CACHE='mochiguma-e8ee25a9';
const FILES=["./", "index.html", "app.js", "assets.js", "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-512.png", "img/home_rest_blanket.jpg", "img/home_rest_bread.jpg", "img/home_rest_stretch.jpg", "img/island1_full_day.jpg", "img/island1_full_night.jpg", "img/island1_full_spring.jpg", "img/island1_full_winter.jpg", "img/island1_start_day.jpg", "img/island1_start_night.jpg", "img/island1_start_spring.jpg", "img/island1_start_winter.jpg", "img/island2_full.jpg", "img/island2_start.jpg", "img/item_bread.png", "img/item_cat.png", "img/item_letter.png", "img/room_bakery_focus.jpg", "img/room_bakery_rest.jpg", "img/room_books_focus.jpg", "img/room_books_rest.jpg", "img/room_bridge_focus.jpg", "img/room_bridge_rest.jpg", "img/room_cafe_focus.jpg", "img/room_cafe_rest.jpg", "img/room_dome_focus.jpg", "img/room_dome_rest.jpg", "img/room_flowers_focus.jpg", "img/room_flowers_rest.jpg", "img/room_green_focus.jpg", "img/room_green_rest.jpg", "img/room_home_focus_day.jpg", "img/room_home_focus_night.jpg", "img/room_home_focus_spring.jpg", "img/room_home_focus_winter.jpg", "img/room_home_rest_day.jpg", "img/room_home_rest_night.jpg", "img/room_home_rest_spring.jpg", "img/room_home_rest_winter.jpg", "img/room_houses_focus.jpg", "img/room_houses_rest.jpg", "img/room_i2pier_focus.jpg", "img/room_i2pier_rest.jpg", "img/room_inn_focus.jpg", "img/room_inn_rest.jpg", "img/room_light_focus.jpg", "img/room_light_rest.jpg", "img/room_mill_focus.jpg", "img/room_mill_rest.jpg"];
self.addEventListener('install',e=>{ e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate',e=>{ e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k))))); self.clients.claim(); });
// 絵はキャッシュ優先、ページとプログラムはネット優先（更新がすぐ届くように）。オフラインならキャッシュ。
self.addEventListener('fetch',e=>{ if(e.request.method!=='GET') return;
  const u=new URL(e.request.url);
  if(u.pathname.includes('/img/')||u.pathname.includes('/icons/')){
    e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request))); return; }
  e.respondWith(fetch(e.request).then(r=>{ const c=r.clone(); caches.open(CACHE).then(k=>k.put(e.request,c)); return r; })
    .catch(()=>caches.match(e.request,{ignoreSearch:true}))); });
