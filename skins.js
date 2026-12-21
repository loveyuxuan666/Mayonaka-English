'use strict';
// Independent from the learning log, cover selection and music preferences.
const skin={key:'me-skin-1',active:null,art:{},list:[],preview:null,previewArt:{},busy:false};
const skinPresets=[
 {id:'mint',name:'薄荷末班车',author:'海边车站',base:'#071e26',panel:'#10323b',accent:'#7eeed5',secondary:'#ffaf83',radius:13,files:{cover:'mint.png',banner:'mint.png'}},
 {id:'soda',name:'樱花汽水',author:'浅色 · 跟随歌曲封面',base:'#fff5f6',panel:'#ffffff',accent:'#ac255f',secondary:'#633db6',radius:25,files:{}}
];
const skinLabels={cover:'首页大图',banner:'练习横幅',wallpaper:'壁纸',logo:'应用内头像',think:'思考',yes:'答对',oops:'答错',words:'单词',listen:'听力',read:'阅读',write:'写译'};
const stageFile=/^stage(0[1-9]|[1-3][0-9]|4[0-3])\.mp3$/;
function readStageSongs(item,cfg){
 const songs={},files=new Set(item.songs||[]);
 for(const file of files)if(!stageFile.test(file))throw Error('无效配乐文件');
 // Plain numbered files work without a manifest mapping. A mapping may reuse a file.
 const map=cfg.music===undefined?Object.fromEntries([...files].map(file=>[+file.slice(5,7),{file}])):cfg.music;
 if(!map||typeof map!=='object'||Array.isArray(map))throw Error('请检查 music 关卡配置');
 const used=new Set();
 for(const [key,entry] of Object.entries(map)){
  if(!/^([1-9]|[1-3]\d|4[0-3])$/.test(key)||!files.has(entry?.file))throw Error('配乐关卡或文件名有误，请检查第 '+key.slice(0,4)+' 关');
  const title=entry.title??'';
  if(typeof title!=='string'||title.length>64)throw Error('曲名最多 64 个字符');
  songs[key]={id:item.id,file:entry.file,title:title.trim()||'第 '+pad(key)+' 关配乐'};
  used.add(entry.file)
 }
 if(used.size!==files.size)throw Error('存在未关联关卡的配乐');
 return songs
}
function readSkin(item){
 const cfg=JSON.parse(item.text.replace(/^\uFEFF/,''));
 if(!cfg||cfg.format!==1)throw Error('theme.json 的 format 应为数字 1');
 if(typeof cfg.name!=='string'||!cfg.name.trim()||cfg.name.length>32)throw Error('主题名需为 1 到 32 个字符');
 if(cfg.author!==undefined&&(typeof cfg.author!=='string'||cfg.author.length>32))throw Error('作者名最多 32 个字符');
 const pack={id:item.id,name:cfg.name.trim(),author:cfg.author||'本地导入',files:{},custom:true};
 for(const key of ['base','panel','accent','secondary']){
  const v=cfg[key]??skinPresets[0][key];
  if(typeof v!=='string'||!/^#[a-f0-9]{6}$/i.test(v))throw Error(key+' 需要 # 加六位色值');
  pack[key]=v;
 }
 pack.radius=cfg.radius??18;
 if(!Number.isInteger(pack.radius)||pack.radius<0||pack.radius>28)throw Error('圆角需为 0 到 28 的整数');
 for(const file of item.images){
  const slot=file.split('.')[0];
  if(Object.prototype.hasOwnProperty.call(skinLabels,slot))pack.files[slot]=file;
 }
 pack.songs=readStageSongs(item,cfg);
 if(!Object.keys(pack.songs).length&&!item.images.length&&!['base','panel','accent','secondary','radius'].some(k=>k in cfg))throw Error('请至少提供一项配色、圆角、图片或配乐');
 return pack;
}
function refreshSkins(imported=''){
 const found=[];
 let error='';
 if(window.SkinFiles){
  const list=JSON.parse(SkinFiles.list()).sort((a,b)=>b.time-a.time);
  for(const item of list){
   if(!/^[0-9a-f]{32}$/.test(item.id))continue;
   try{found.push(readSkin(item))}
   catch(e){
    if(item.id===imported)error=e instanceof SyntaxError?'theme.json 格式有误，请检查引号和逗号':e.message;
    if(item.id===imported)SkinFiles.remove(imported);
    else found.push({id:item.id,custom:true,invalid:true,name:'配置损坏 · 请移除',author:'无法读取 theme.json',files:{}});
   }
  }
 }
 skin.list=[...found,...skinPresets];
 return error;
}
function skinFind(id){return skin.list.find(p=>p.id===id)}
function skinRGB(c){return [1,3,5].map(i=>parseInt(c.slice(i,i+2),16))}
function skinMix(a,b,t){
 const to=skinRGB(b);
 return '#'+skinRGB(a).map((v,i)=>Math.round(v*(1-t)+to[i]*t).toString(16).padStart(2,'0')).join('');
}
function skinLum(c){
 const [r,g,b]=skinRGB(c).map(x=>x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);
 return .2126*r+.7152*g+.0722*b;
}
function contrast(a,b){const x=skinLum(a)+.05,y=skinLum(b)+.05;return Math.max(x/y,y/x)}
function skinPalette(p){
 const base=p.base,light=skinLum(base)>.18,fg=light?'#100e18':'#fcfcff';
 const panel=contrast(fg,p.panel)<4.5?skinMix(base,light?'#ffffff':'#000000',.2):p.panel;
 function readable(c){
  for(let i=0;i<=10;i++){
   const color=skinMix(c,fg,i/10);
   if(Math.min(contrast(color,base),contrast(color,panel))>=4.5)return color;
  }
  return fg;
 }
 const c=readable(p.accent),secondary=readable(p.secondary);
 return {base,panel,fg,c,secondary,low:readable(skinMix(panel,fg,.70)),ink:skinLum(c)>.18?'#080913':'#ffffff',
  altWash:secondary+'23',ok:readable('#12c695'),err:readable('#ec5070'),wash:c+'1c',glow:c+'38',line:skinMix(panel,fg,.18),soft:skinMix(panel,c,.09),
  radius:p.radius+'px',scheme:light?'light':'dark'};
}
function skinVars(el,pack){
 for(const [key,val] of Object.entries(skinPalette(pack)))el.style.setProperty('--'+key,val);
}
function skinLoad(pack){
 const art={};
 if(!pack)return art;
 if(!pack.custom)return {...pack.files};
 try{
  for(const [slot,file] of Object.entries(pack.files)){
   const data=SkinFiles.image(pack.id,file);
   if(!data)throw Error('缺少主题图片');
   const raw=atob(data),bytes=new Uint8Array(raw.length);
   for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
   const ext=file.split('.')[1];
   art[slot]=URL.createObjectURL(new Blob([bytes],{type:'image/'+(ext==='jpg'?'jpeg':ext)}));
  }
  return art;
 }catch(e){skinRelease(art);throw e}
}
function skinRelease(art){for(const src of Object.values(art))if(src.startsWith('blob:'))URL.revokeObjectURL(src)}
function paintSkin(pack,art){
 const root=document.documentElement;
 skinRelease(skin.art);
 skin.active=pack;
 skin.art=art;
 root.classList.toggle('themed',!!pack);
 root.classList.toggle('withPaper',!!art.wallpaper);
 if(pack){
  skinVars(root,pack);
  root.style.setProperty('--paper',art.wallpaper?'url("'+art.wallpaper+'")':'none');
 }else{
  for(const key of [...Object.keys(skinPalette(skinPresets[0])),'paper'])root.style.removeProperty('--'+key);
 }
 logo=art.logo?`<img class="logo" src="${art.logo}" alt="">`:defaultLogo;
 document.querySelector('meta[name=theme-color]').content=pack?.base||'#11101a';
}
function initSkins(){
 try{
  refreshSkins();
  const active=skinFind(localStorage.getItem(skin.key));
  if(active&&!active.invalid)paintSkin(active,skinLoad(active));
 }catch(e){toast('已临时恢复默认界面，请检查主题包')}
}
function skinPicture(role,i){
 const url=skin.art[role];
 return url?`<img class="bg skinImage" src="${url}" alt="">`:img(i);
}
function leaveSkins(){
 if(skin.previewArt!==skin.art)skinRelease(skin.previewArt);
 skin.previewArt={};skin.preview=null;skin.confirm=false;
}
function previewSkin(id){
 const p=skinFind(id);
 if(!p)return;
 try{
  const art=p===skin.active?skin.art:skinLoad(p);
  leaveSkins();
  skin.preview=p;skin.previewArt=art;
  go('skins');
 }catch(e){toast('主题图片读取失败，请重新导入')}
}
function useSkin(reset=false){
 const p=reset?null:skin.preview;
 if(p?.invalid||(!reset&&!p))return;
 try{
  if(p)localStorage.setItem(skin.key,p.id);else localStorage.removeItem(skin.key);
 }catch(e){toast('保存主题失败，请检查手机剩余空间');return}
 if(!p||skin.previewArt!==skin.art)paintSkin(p,reset?{}:skin.previewArt);
 go('home');toast(p?'已应用「'+p.name+'」':'已恢复跟随歌曲');
}
function removeSkin(){
 const p=skin.preview;
 if(!p?.custom)return;
 if(!skin.confirm){skin.confirm=true;go('skins',false);return}
 if(!SkinFiles.remove(p.id)){toast('未能移除主题包');return}
 if(skin.active?.id===p.id||localStorage.getItem(skin.key)===p.id){
  localStorage.removeItem(skin.key);
  paintSkin(null,{});
 }
 leaveSkins();refreshSkins();go('skins');toast('已移除，原 ZIP 文件仍然保留');
}
function importSkin(){
 if(!window.SkinFiles)return toast('请在安卓应用里选择本地 ZIP');
 if(skin.busy)return;
 skin.busy=true;SkinFiles.choose();go('skins',false);
}
function skinImported(id,error){
 skin.busy=false;
 if(id){
  const activeId=skin.active?.id;
  error=refreshSkins(id);
  if(activeId)skin.active=skinFind(activeId);
 }
 if(page==='skins'){
  if(id&&!error&&skinFind(id))return previewSkin(id);
  go('skins',false);
 }
 if(error)toast(error);else if(id)toast('已导入，可在「主题」中预览');
}
function skinPreview(p){
 const art=skin.previewArt;
 const name=esc(p.name);
 const controls=p.custom?`<button class="skinRemove" onclick="removeSkin()">${skin.confirm?'确认移除':'移除'}</button>`:'';
 if(p.invalid)return `<div class="card bar">${name}${controls}</div>`;
 const vars=Object.entries(skinPalette(p)).map(([k,v])=>'--'+k+':'+v).join(';');
 return `<section class="skinView" style="${vars}">
 <div class="skinHero"><img src="${art.cover||art.wallpaper||'mint.png'}" alt="">
 <div><small>界面预览</small><h2>${name}</h2></div></div>
 <div class="skinDemo"><div class="bar"><b>今日练习</b><small>${esc(p.author)}</small></div>
 <div class="skinSample"><span>${icon('book')} 练前学习</span><span>${icon('play')} 直接练习</span></div></div>
 </section>${Object.keys(art).length?`<div class="skinStrip">${Object.entries(art).map(([k,u])=>`<div><img src="${u}" alt=""><small>${skinLabels[k]}</small></div>`).join('')}</div>`:'<p class="foot">保留歌曲封面</p>'}
 ${Object.keys(p.songs||{}).length?`<details class="card"><summary>♫　关卡配乐 · ${Object.keys(p.songs).length} / 43 关</summary>${Object.entries(p.songs).map(([n,t])=>`<p class="foot">第 ${pad(n)} 关　${esc(t.title)}</p>`).join('')}</details>`:''}
 <div class="skinButtons">${btn(skin.active?.id===p.id?'已在使用 · 回首页':'应用并回首页','useSkin()','slim')}${controls}</div>`;
}
function skins(){
 if(!skin.preview){
  skin.preview=skin.active||skinPresets[0];skin.previewArt=skin.active?skin.art:{...skinPresets[0].files};
 }
 return back('界面主题包','album')+`<div class="skinButtons">
 <button class="btn slim importSkin" onclick="importSkin()" ${skin.busy?'disabled':''}>${icon('expand')} ${skin.busy?'正在读取…':'导入 ZIP'}</button>
 <button class="btn slim alt" onclick="useSkin(true)">恢复默认</button></div>
 <div class="skinStatus">当前 · ${esc(skin.active?.name||'跟随歌曲')}</div>
 ${skinPreview(skin.preview)}
 <div class="bar label"><h2>我的主题</h2><small>点选预览</small></div>
 <div class="skinList">${skin.list.map(p=>`<button class="line skinRow" onclick="previewSkin('${p.id}')" aria-pressed="${p.id===skin.preview.id}">
 <i style="background:linear-gradient(125deg,${p.base||'#333333'} 45%,${p.accent||'#888888'} 45% 70%,${p.secondary||'#aaaaaa'} 70%)"></i>
 <div><b>${esc(p.name)}</b><small>${p.custom?'导入':'内置'} · ${esc(p.author)}</small></div>${icon(p.id===skin.active?.id?'check':'next')}</button>`).join('')}</div>
 <details class="card"><summary>怎样制作主题包？</summary><p class="foot">在「主题包制作器」里选颜色、配图，给第 01–43 关选 MP3，再导出 ZIP。四、六级共用配乐，应用后进入对应关卡即可播放。未设置的关卡沿用现有音乐。切换主题不会改动本地歌曲关联和学习进度。</p>
 <p class="foot">最多保存 16 个导入包。图片和配置共限 8 MB，单图限 3 MB。单首 MP3 限 12 MB，配乐共限 256 MB。请使用有权分享的素材。</p></details>`;
}
