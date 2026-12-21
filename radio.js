'use strict';
const tracks=[['夜班电车','电钢琴 · 78 BPM'],['霓虹汽水','轻快节拍 · 104 BPM']];
let playing=false,radioFrom='home',lastMix='',previewTrack=null;
const localTitle=()=>native?.songTitle?.(s.theme+2)||'';

function trackNo(){
 if(s.pick?.cover===s.theme)return s.pick.slot;
 if(localTitle()&&!s.skipLocal?.[s.theme])return s.theme+2;
 return s.record===1?1:0
}
function trackName(){
 const i=trackNo();
 return i<2?tracks[i][0]:localTitle().replace(/\.[a-z0-9]{2,5}$/i,'')
}
let manualPause=false;
function musicForPage(next){
 if(next==='home'&&s.homeMusic!==false&&!manualPause&&(!window.portable||portable.unlocked))playing=true;
 const drill=(next==='study'||next==='quiz')&&typeof db.run?.mode!=='number';
 if(drill||['methods','exams','special','write','tips','reaction'].includes(next))playing=false
}
function setAutoplay(){
 s.homeMusic=s.homeMusic===false;manualPause=false;playing=s.homeMusic;save();refreshRadio()
}
function canHear(){
 return playing&&!document.hidden&&!(page==='quiz'&&db.run.ids[db.run.index][0]==='L')&&
 !(page==='tips'&&lessonState.k==='listening')&&(!sound||sound.paused||sound.ended)
}
function mix(){
 if(window.portable)return portable.mix();
 const slot=trackNo(),v=s.volume??24,on=canHear(),code=[slot,v,on].join('/');
 if(code===lastMix)return;
 lastMix=code;
 if(native?.music)native.music(slot,v,on);
 else if(on){
  if(previewTrack?.recordId!==slot){
   previewTrack?.pause();previewTrack=new Audio('bgm'+slot+'.mp3');previewTrack.recordId=slot;previewTrack.loop=true
  }
  const player=previewTrack;
  player.volume=v/100;player.play().catch(e=>{if(player===previewTrack&&e.name!=='AbortError')musicEvent('error')})
 }else previewTrack?.pause()
}
function duck(clip){
 const recover=()=>{if(clip===sound)mix()};
 clip.addEventListener('play',recover);clip.addEventListener('pause',recover);
 clip.addEventListener('error',recover);clip.addEventListener('ended',recover)
}
function musicEvent(kind){
 playing=false;lastMix='';document.querySelector('.stopRadio')?.remove();
 if(kind==='added'){delete s.pick;if(s.skipLocal)delete s.skipLocal[s.theme];save();toast('已关联当前主题，点播放试听')}
 if(kind==='error'||kind==='pause')manualPause=true;
 if(kind==='error')toast('无法播放，请重新选择本机可播放的音频');
 if(kind==='remove')toast('已解除关联，原文件仍在手机里');
 refreshRadio()
}
document.addEventListener('visibilitychange',()=>{if(document.hidden){playing=false;stopped();document.querySelectorAll('audio').forEach(a=>a.pause());refreshRadio()}
 else if(page==='home'){musicForPage(page);refreshRadio()}});
function openRadio(){radioFrom=page;go('radio')}
function refreshRadio(){
 if($('miniMusic'))$('miniMusic').innerHTML=miniPlayer();
 if(page==='radio')go(page,false);else mix()
}
function toggleRadio(){if(window.portable)portable.unlocked=true;playing=!playing;manualPause=!playing;refreshRadio()}
function selectRecord(i){
 delete s.pick;
 s.skipLocal??={};s.skipLocal[s.theme]=!!localTitle()&&i<2;
 if(i<2)s.pick={cover:s.theme,slot:i};
 if(i<2)s.record=i;
 save();manualPause=false;playing=true;refreshRadio()
}
function nextRecord(d){
 const slots=localTitle()?[0,1,2]:[0,1],i=Math.min(trackNo(),2);
 selectRecord(slots[(i+d+slots.length)%slots.length])
}
function musicKey(){
 return `<button class="turn ${playing?'lit':''}" aria-label="${playing?'暂停音乐':'播放音乐'}" onclick="toggleRadio()">${playing?'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>':icon('play')}</button>`
}
function miniPlayer(){
 return `${musicKey()}<button class="tuneIn" onclick="openRadio()"><b>${esc(trackName())}</b><span>${trackNo()>=2?'本地':'原创'} · ${playing?'播放中':'音乐'}</span><i class="band ${playing?'lit':''}">${'<i></i>'.repeat(13)}</i>${icon('next')}</button>`
}
function radio(){
 const slot=trackNo(),file=localTitle();
 return back('真夜电台',radioFrom)+`<div class="tabletop">
 <div class="disc"><i>${img(s.theme)}</i></div>
 <div class="arm"></div><div class="needle"></div>
 <span>STEREO　✦　${pad(s.theme+1)}</span>
 </div>
 <div class="caption"><h1>${esc(trackName())}</h1><p>${slot>=2?'本地音乐':tracks[slot][1]+'　·　原创纯音乐'}</p></div>
 <div class="transport"><button aria-label="上一首" onclick="nextRecord(-1)">${icon('rewind')}</button>${musicKey()}<button aria-label="下一首" onclick="nextRecord(1)">${icon('forward')}</button></div>
 <div class="volume">${icon('sound')}<input aria-label="音乐音量" type="range" max="100" value="${s.volume??24}" oninput="s.volume=+this.value;$('vol').textContent=this.value+'%';mix()" onchange="save()"><small id="vol">${s.volume??24}%</small></div>
 <button class="autoMusic" role="switch" aria-checked="${s.homeMusic!==false}" onclick="setAutoplay()">首页自动播放<i></i></button>

 <div class="pair"><div class="row"><div class="thumb">${img(s.theme)}</div><div><small>当前主题　/　${pad(s.theme+1)}</small><h3>${themes[s.theme][1]}</h3></div></div>
 ${file?`<button class="localTrack" onclick="selectRecord(2)">${icon('wave')} ${esc(file)}</button>`:''}
 <div class="row">${btn(file?'更换配乐':'给这张封面选首歌',"pickSong()","slim alt")}${file?'<button class="text" onclick="native.unbindSong(s.theme+2)">解除关联</button>':''}</div></div>
 <p class="foot">从手机选择可直接播放的 MP3、M4A 等音频。歌曲随首页封面切换，文件留在原处。进入专项训练会暂停配乐。手动暂停后，本次使用期间回首页也会保持安静。</p>
 <h3>原创纯音乐</h3>${tracks.map(([t,d],i)=>row(slot===i?'wave':'play',t,d,'selectRecord('+i+')')).join('')}`
}
function pickSong(){
 if(!native?.chooseSong)return toast('请在安卓安装包中选择本地歌曲');
 playing=false;refreshRadio();native.chooseSong(s.theme+2)
}
