const prefix='wireframe8029-offline-'
const cacheName=prefix+'__VERSION__'
const assets=__FILES__
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(assets.map(path=>new Request(path,{cache:'reload'})))))
})
self.addEventListener('message',event=>{
  if(event.data==='apply-update')event.waitUntil(self.skipWaiting())
})
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for(const name of await caches.keys())if(name.startsWith(prefix)&&name!==cacheName)await caches.delete(name)
    await self.clients.claim()
  })())
})
self.addEventListener('fetch',event=>{
  const request=event.request
  const url=new URL(request.url)
  if(request.method!=='GET'||url.origin!==self.location.origin)return
  const path=request.mode==='navigate'?'/index.html':url.pathname
  if(!assets.includes(path))return
  event.respondWith((async()=>{
    const cache=await caches.open(cacheName)
    return (await cache.match(path))??fetch(request)
  })())
})
