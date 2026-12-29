const CACHE='sakura-v1210';
const ASSETS=['todo-ui.js?v=1210','notification-ui.js?v=1210','notification-status.svg','plan-import.js?v=1210','plan-import-ui.js?v=1210','plan-import.css?v=1210','sakura-plans.schema.json','sakura-plans.v1.schema.json','SAKURA-IMPORT-GUIDE.md','PROMPT-FOR-GPT.md',...['minimal-date-only','minimal-date-time','mixed-plans','before-at-after','reminder-modes','every-sound','no-recurrence','hourly','daily','weekly','monthly','yearly','finite','unlimited','escalation','reimport-identical','review-changed',"v2-date-only","v2-date-time","v2-timer-duration","v2-timer-target","v2-repetitive-weekly","v2-repetitive-dates","v2-repetitive-interval","v2-birthday","mixed-all-types"].map(n=>'import-examples/'+n+'.sakura.json'),'theme-icons.js?v=1210','widget-model.js?v=1210','widget-ui.js?v=1210',...['sakura','graphite','moss','cats','forest','ocean'].flatMap(id=>['themes/widgets/'+id+'.jpg','themes/icons/'+id+'.svg']),'alert-modes.js?v=1210','alarm-styles.js?v=1210','alarm-settings.js?v=1210','alarm-settings.css?v=1210','themes/alarms/catalog.json','themes/alarms/midnight-background.png','themes/alarms/cozy-background.png','themes/alarms/midnight-preview.png','themes/alarms/cozy-preview.png','./','index.html','style.css?v=1210','theme.css?v=1210','themes.js?v=1210','theme-ui.js?v=1210','themes/catalog.json','themes/cozy-cats.png','themes/forest-friends.png','themes/ocean-buddies.png','themes/fonts/BarlowCondensed-SemiBold.ttf','themes/fonts/Fredoka.ttf','engine.js?v=1210','app.js?v=1210','timer-ui.js?v=1210','features-ui.js?v=1210','ui-v13.js?v=1210','ui-v15.js?v=1210','clock-target.js?v=1210','stopwatch.js?v=1210','icon.svg',...['blossom','aurora','marimba','starlight','sunrise','pulse'].map(id=>'sounds/'+id+'.wav'),'manifest.webmanifest'];
const assetPaths=new Set(ASSETS.map(p=>new URL(p,self.location.href).pathname));
async function cacheable(response,url){
 if(!response.ok||response.redirected||new URL(response.url||url).origin!==self.location.origin)return false;
 const type=response.headers.get('Content-Type')||'',path=new URL(url).pathname;
 if(path.endsWith('.js'))return /javascript/.test(type);
 if(path.endsWith('.css'))return /text\/css/.test(type);
 if(path.endsWith('/')||path.endsWith('index.html'))return /text\/html/.test(type)&&(await response.clone().text()).includes('id="add-chooser"');
 return !/text\/html/.test(type);
}
self.addEventListener('install',event=>{event.waitUntil((async()=>{const cache=await caches.open(CACHE);for(const asset of ASSETS){const url=new URL(asset,self.location.href).href,response=await fetch(url,{cache:'reload'});if(await cacheable(response,url))await cache.put(url,response);}await self.skipWaiting();})());});
self.addEventListener('activate',event=>{event.waitUntil((async()=>{for(const key of await caches.keys())if(key.startsWith('sakura-')&&key!==CACHE)await caches.delete(key);await self.clients.claim();})());});
self.addEventListener('fetch',event=>{
 const url=new URL(event.request.url);
 // Authentication and downloads belong to the host. Never cache sign-in pages or callbacks.
 if(event.request.method!=='GET'||url.origin!==self.location.origin||!assetPaths.has(url.pathname))return;
 event.respondWith(fetch(event.request).then(async response=>{if(await cacheable(response,event.request.url)){const copy=response.clone();event.waitUntil(caches.open(CACHE).then(cache=>cache.put(event.request,copy)));}return response;}).catch(async()=>{const cached=await caches.match(event.request);if(cached)return cached;throw Error('This page is not available offline yet.');}));
});
