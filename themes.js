// Persist only bounded, validated theme data and user-selected audio in this app's IndexedDB.
window.library=(()=>{
 const items=new Map(),tracks=new Map(),mb=1024*1024;
 let db;
 function transaction(mode,action){
  return new Promise((resolve,reject)=>{
   const tx=db.transaction('items',mode),r=action(tx.objectStore('items'));
   tx.oncomplete=()=>resolve(r.result);tx.onabort=()=>reject(tx.error)
  })
 }
 async function open(){
  db=await new Promise((resolve,reject)=>{
   const req=indexedDB.open('mayonaka-library',1);
   req.onupgradeneeded=()=>req.result.createObjectStore('items');
   req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)
  });
  for(const key of await transaction('readonly',st=>st.getAllKeys())){
   const entry=await transaction('readonly',st=>st.get(key));
   if(typeof key==='number')tracks.set(key,{...entry,url:URL.createObjectURL(entry.file)});
   else items.set(key,entry)
  }
 }
 function pick(accept,done){
  const field=document.createElement('input');
  field.type='file';field.accept=accept;field.hidden=true;document.body.append(field);
  field.onchange=()=>{const f=field.files[0];field.remove();if(f)done(f)};
  field.oncancel=()=>field.remove();field.click()
 }
 async function decode(file){
  if(file.size>9*mb)throw Error('ZIP 不能超过 9 MB');
  const bytes=new Uint8Array(await file.arrayBuffer());
  const files={},slots=new Set();
  let size=0,pixels=0,count=0;
  // Streaming inflate limits actual output even if the ZIP directory reports a smaller size.
  const reader=new fflate.Unzip(entry=>{
   if(++count>24||entry.name.length>180||/\\|\.\.|^\/|:/.test(entry.name))throw Error('ZIP 路径异常');
   if(entry.name.endsWith('/')||entry.name.startsWith('__MACOSX/')||entry.name.endsWith('.DS_Store'))return;
   const key=entry.name.split('/').pop().toLowerCase(),slot=key.split('.')[0];
   if(slots.has(slot)||entry.name.split('/').length>2||
     !(key==='theme.json'||(Object.hasOwn(skinLabels,slot)&&/^[a-z]+\.(png|jpe?g|webp)$/.test(key))))throw Error('包含重复或不支持的主题文件');
   slots.add(slot);
   const chunks=[];let length=0;
   entry.ondata=(err,data,last)=>{
    if(err)throw Error('解压失败');
    size+=data.length;length+=data.length;
    if(size>8*mb||length>(slot==='theme'?16384:3*mb))throw Error('解压后总量限 8 MB，单图限 3 MB');
    chunks.push(data);
    if(last)files[key]=new Blob(chunks)
   };
   entry.start()
  });
  reader.register(fflate.UnzipInflate);
  for(let n=0;n<bytes.length;n+=4096)reader.push(bytes.subarray(n,n+4096),n+4096>=bytes.length);
  if(!files['theme.json']||Object.keys(files).length!==slots.size)throw Error('缺少 theme.json 或 ZIP 不完整');
  const id=Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('');
  const meta={id,time:Date.now(),text:await files['theme.json'].text(),images:Object.keys(files).filter(k=>k!=='theme.json')};
  readSkin(meta);
  const images={};
  for(const key of meta.images){
   const bytes=new Uint8Array(await files[key].arrayBuffer());
   const kind=key.split('.')[1].replace('jpg','jpeg');
   if(!(kind==='png'&&bytes[0]===137&&bytes[1]===80||kind==='jpeg'&&bytes[0]===255&&bytes[1]===216||kind==='webp'&&String.fromCharCode(...bytes.slice(8,12))==='WEBP'))throw Error('图片类型不符');
   const image=new Image(),blob=new Blob([bytes],{type:'image/'+kind});
   image.src=URL.createObjectURL(blob);
   try{await image.decode();pixels+=image.naturalWidth*image.naturalHeight}
   finally{URL.revokeObjectURL(image.src)}
   if(pixels>12000000)throw Error('图片总像素超过 1200 万');
   images[key]=await new Promise((resolve,reject)=>{
    const f=new FileReader();f.onload=()=>resolve(f.result.split(',')[1]);f.onerror=reject;f.readAsDataURL(blob)
   })
  }
  return {meta,images}
 }
 window.SkinFiles={
  list:()=>JSON.stringify([...items.values()].map(x=>x.meta)),
  image:(id,key)=>items.get(id)?.images[key],
  choose(){
   skin.busy=false;
   pick('.zip,application/zip',async file=>{
    try{
     if(!db)throw Error('浏览器未开放本机存储');
     skin.busy=true;toast('正在检查主题…');
     const entry=await decode(file);
     await transaction('readwrite',st=>st.put(entry,entry.meta.id));
     items.set(entry.meta.id,entry);skinImported(entry.meta.id,'')
    }catch(e){skinImported('',e.name==='Error'?e.message:'导入失败，请检查 ZIP 格式和存储空间')}
   })
  },
  remove(id){
   if(!db)return false;
   transaction('readwrite',st=>st.delete(id)).catch(()=>toast('未能从本机移除'));
   return items.delete(id)
  }
 };
 async function unlink(i){
  if(!tracks.has(i))return;
  await transaction('readwrite',st=>st.delete(i));
  URL.revokeObjectURL(tracks.get(i).url);tracks.delete(i);
  delete s.pick;save();musicEvent('remove')
 }
 function choose(i){
  pick('audio/*,.mp3,.m4a',async file=>{
   try{
    if(!db||file.size>50*mb)return toast('需要本机存储，单首歌曲限 50 MB');
    const value={name:file.name,file};
    await transaction('readwrite',st=>st.put(value,i));
    if(tracks.has(i))URL.revokeObjectURL(tracks.get(i).url);
    tracks.set(i,{...value,url:URL.createObjectURL(file)});musicEvent('added')
   }catch(e){toast('保存音乐失败，请检查存储空间')}
  })
 }
 return {open,tracks,choose,unlink}
})();
