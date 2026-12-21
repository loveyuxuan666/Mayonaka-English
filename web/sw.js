'use strict';
const prefix='mayonaka-'+self.registration.scope+'-',current=prefix+'__VERSION__';
const assets=__FILES__;
const absolute=path=>new URL(path,self.registration.scope).href;
const urls=new Set(assets.map(absolute));
const lessons=new Map(Object.entries(__AUDIO__).map(([name,range])=>[absolute(name),range]));
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(current);
 await cache.addAll(assets.map(name=>new Request(absolute(name),{cache:'reload'})));
 // A new version waits for the current study session to close.
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 await Promise.all((await caches.keys()).filter(k=>k.startsWith(prefix)&&k!==current).map(k=>caches.delete(k)));
 await self.clients.claim()
})()));
self.addEventListener('fetch',event=>{
 const request=event.request;
 if(request.method!=='GET')return;
 const url=new URL(request.url);url.search='';
 const key=url.href===self.registration.scope?absolute('index.html'):url.href;
 if(!urls.has(key)&&!lessons.has(key))return;
 event.respondWith((async()=>{
  const cache=await caches.open(current);
  const clip=lessons.get(key);
  const hit=await cache.match(clip?absolute('lessons.bin'):key);
  if(!hit)return fetch(request);
  const range=request.headers.get('Range');
  if(!key.endsWith('.mp3'))return hit;
  const file=await hit.blob();
  const audio=clip?file.slice(clip[0],clip[0]+clip[1],'audio/mpeg'):file;
  if(!range)return new Response(audio,{headers:{'Accept-Ranges':'bytes','Content-Type':'audio/mpeg','Content-Length':String(audio.size)}});
  // iOS probes audio files with byte-range requests before playing.
  const blob=audio,m=/^bytes=(\d+)-(\d*)$/.exec(range);
  if(!m)return fetch(request);
  const first=+m[1],last=m[2]?Math.min(+m[2],blob.size-1):blob.size-1;
  if(first>last)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+blob.size}});
  return new Response(blob.slice(first,last+1),{status:206,headers:{'Content-Type':'audio/mpeg','Content-Range':'bytes '+first+'-'+last+'/'+blob.size,'Content-Length':String(last-first+1),'Accept-Ranges':'bytes'}})
 })())
});
