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
  if(file.size>265*mb)throw Error('ZIP 不能超过 265 MB');
  const files={},songs={},slots=new Set();
  let size=0,audio=0,pixels=0,count=0,root;
  // Reject unexpected paths and cap actual output while streaming large music packs.
  const reader=new fflate.Unzip(entry=>{
   const path=entry.name;
   if(++count>80||path.length>180||/\\|\.\.|^\/|:/.test(path))throw Error('ZIP 路径异常');
   if(path.endsWith('/')||path.startsWith('__MACOSX/'))return;
   const key=path.split('/').pop().toLowerCase(),slot=key.split('.')[0];
   if(['.ds_store','thumbs.db'].includes(key))return;
   const folder=path.slice(0,path.lastIndexOf('/')+1),song=stageFile.test(key);
   root??=folder;
   if(slots.has(slot)||root!==folder||path.split('/').length>2||
     !(song||key==='theme.json'||(Object.hasOwn(skinLabels,slot)&&/^[a-z]+\.(png|jpe?g|webp)$/.test(key))))throw Error('包含重复或不支持的主题文件');
   slots.add(slot);
   const chunks=[];let length=0;
   entry.ondata=(err,data,last)=>{
    if(err)throw Error('解压失败');
    length+=data.length;
    if(song){
     if((audio+=data.length)>256*mb||length>12*mb)throw Error('单曲限 12 MB，配乐合计限 256 MB')
    }else if((size+=data.length)>8*mb||length>(slot==='theme'?16384:3*mb))throw Error('图片和配置共限 8 MB，单图限 3 MB');
    chunks.push(data);
    if(last){
     if(song)songs[key]=new Blob(chunks,{type:'audio/mpeg'});
     else files[key]=new Blob(chunks);
     chunks.length=0
    }
   };
   entry.start()
  });
  reader.register(fflate.UnzipInflate);
  for(let off=0;off<file.size;off+=mb){
   const bytes=new Uint8Array(await file.slice(off,off+mb).arrayBuffer());
   for(let n=0;n<bytes.length;n+=4096)reader.push(bytes.subarray(n,n+4096),off+n+4096>=file.size)
  }
  if(!files['theme.json']||Object.keys(files).length+Object.keys(songs).length!==slots.size)throw Error('缺少 theme.json 或 ZIP 不完整');
  for(const [key,blob] of Object.entries(songs)){
   const [a,b,c]=new Uint8Array(await blob.slice(0,3).arrayBuffer());
   if(blob.size<128||!(a===73&&b===68&&c===51||a===255&&(b&230)===226&&(c&240)!==240&&(c&12)!==12))throw Error('请检查 MP3 格式 · '+key)
  }
  const id=Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('');
  const meta={id,songs:Object.keys(songs),time:Date.now(),text:await files['theme.json'].text(),images:Object.keys(files).filter(k=>k!=='theme.json')};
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
  return {meta,images,songs}
 }
 window.SkinFiles={
  list:()=>JSON.stringify([...items.values()].map(x=>x.meta)),
  image:(id,key)=>items.get(id)?.images[key],
  choose(){
   skin.busy=false;
   pick('.zip,application/zip',async file=>{
    try{
     if(!db)throw Error('浏览器未开放本机存储');
     if(items.size>=16)throw Error('最多保留 16 个主题包，请先移除一个');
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
 let currentKey='',url='';
 function stageURL(song){
  const key=song?.file?song.id+'/'+song.file:'';
  if(key!==currentKey){
   if(url)URL.revokeObjectURL(url);
   const blob=items.get(song?.id)?.songs?.[song?.file];
   currentKey=key;url=blob?URL.createObjectURL(blob):''
  }
  return url
 }
 return {open,tracks,choose,unlink,stageURL}
})();
