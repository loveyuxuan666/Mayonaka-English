'use strict';
window.portable=(()=>{
 const bridge=window.webkit?.messageHandlers?.mayonaka;
 const ios=!!bridge,standalone=ios||navigator.standalone||matchMedia('(display-mode: standalone)').matches;
 const post=(action,data={})=>bridge?.postMessage({action,...data});
 let state=ios?'内置离线课程':'正在准备离线练习…',installEvent,voice,track,deepReady=false;
 const prefs='mayonaka-dot';
 function status(t){state=t;document.querySelectorAll('.offlineState').forEach(el=>el.textContent=t)}
 async function cache(){
  if(ios)return;
  if(!('serviceWorker' in navigator))return status('请使用 HTTPS 或本机预览');
  try{
   const reg=await navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'});
   const check=()=>{
    const w=reg.installing;if(!w)return;
    w.addEventListener('statechange',()=>{
     if(w.state==='installed'&&reg.active)status('更新已下载 · 关闭所有窗口后生效');
     if(w.state==='redundant'&&!reg.active)status('离线下载失败 · 联网后重新打开')
    })
   };
   check();reg.addEventListener('updatefound',check);
   await navigator.serviceWorker.ready;
   status(reg.waiting?'更新已下载 · 下次打开生效':'离线练习已就绪')
  }catch(e){status('离线缓存不可用 · 请保持联网')}
 }
 function panel(title,body){
  document.getElementById('portablePanel')?.remove();
  const el=document.createElement('dialog');el.id='portablePanel';
  el.innerHTML=`<div class="bar"><h2>${esc(title)}</h2><button class="round" aria-label="关闭" onclick="this.closest('dialog').close()">✕</button></div>`+body;
  document.body.append(el);el.onclose=()=>el.remove();el.showModal();return el
 }
 function install(){
  const el=panel('在手机上使用',`<div class="installIntro"><img src="icon-180.png" alt=""><div><h3>真夜英语</h3><small class="offlineState">${esc(state)}</small></div></div>
  ${standalone?'<p>已从主屏幕打开。</p>':'<h3>iPhone / iPad</h3><p>用 Safari 打开本页，点分享，选择「添加到主屏幕」，如有「作为网页 App 打开」请保持开启。再从新图标进入。</p><h3>安卓手机</h3><p>在浏览器菜单中选择「安装应用」或「添加到主屏幕」。</p>'}
  <p class="foot">首次从桌面打开时请保持联网，等离线练习就绪。进度保存在当前浏览器或桌面应用里，建议先安装再开练。切换入口可能有独立存档，清除网站数据会丢失本机记录。真题网页与外部助手需要网络。</p>
  ${installEvent?btn('安装真夜英语','portable.promptInstall()'):''}`);
  el.scrollTop=0
 }
 window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvent=e});
 async function promptInstall(){if(installEvent){await installEvent.prompt();installEvent=null;$('portablePanel')?.close()}}
 function stopVoice(){if(voice){voice=null;speechSynthesis.cancel();mix()}}
 function speak(word){
  if(!window.speechSynthesis)return toast('请在系统中安装英语语音');
  const v=voice=new SpeechSynthesisUtterance(word);v.lang='en-US';v.rate=.88;
  const local=speechSynthesis.getVoices().find(x=>x.localService&&/^en[-_]/.test(x.lang));if(local)v.voice=local;
  v.onend=v.onerror=e=>{if(voice===v){voice=null;mix();if(e.error)toast('请检查系统英语语音包')}};
  mix();speechSynthesis.speak(v)
 }
 function mix(){
  const slot=trackNo(),src=library.stageURL(stageSong)||(slot<2?'bgm'+slot+'.mp3':library.tracks.get(slot)?.url);
  if(!canHear()||voice||!src){track?.pause();return}
  if(track?.dataset.src!==src){
   track?.pause();track=new Audio(src);track.dataset.src=src;track.loop=true;track.preload='auto'
  }
  const active=track;
  active.volume=(s.volume??24)/100;
  if(active.paused)active.play().catch(e=>{
   if(active!==track||e.name==='AbortError')return;
   playing=false;manualPause=true;
   if(e.name!=='NotAllowedError')toast('音频不可用，请换一首试试');
   refreshRadio()
  })
 }
 function externalURL(url){
  if(!/^https:\/\//i.test(url)&&!url.startsWith('mailto:'))return;
  if(ios)post('open',{url});else if(url.startsWith('mailto:'))location.href=url;
  else window.open(url,'_blank','noopener')
 }
 function copyText(text){
  if(ios){post('copy',{text});return Promise.resolve()}
  return (navigator.clipboard?.writeText(text)||Promise.reject()).catch(()=>{
   const dialog=panel('长按复制',`<textarea readonly>${esc(text)}</textarea>`);dialog.querySelector('textarea').select()
  })
 }
 function openSource(id,k){externalURL('https://eol.nju.edu.cn/cet'+id[0]+'/papers/'+id.slice(1)+'.html#'+k)}
 function paper(id,k){
  if(k!=='writing')return openSource(id,k);
  const dlg=panel('真题写作',`<p>打开真题网页，复制英文写作要求，回到这里粘贴，即可保存草稿和批改。</p>
   <button class="pill" id="viewPaper">打开原题 ↗</button>
   <textarea id="paperTopic" maxlength="3000" placeholder="粘贴写作题目…"></textarea>
   <button class="btn" id="beginPaper">去写作</button>`);
  $('viewPaper').onclick=()=>openSource(id,k);
  $('beginPaper').onclick=()=>{const topic=$('paperTopic').value.trim();if(!topic)return $('paperTopic').focus();dlg.close();beginPaperEssay(id,topic)}
 }
 function plan(t,enabled){
  if(ios){post('plan',{times:t,enabled});return}
  s.times=t.join(' ');s.enabled=false;save();
  if(!enabled)return toast('已保存计划。已导入的提醒请在日历中管理');
  const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Mayonaka//Study//ZH'];
  t.forEach((time,i)=>{
   if(time==='休')return;
   const [h,m]=time.split(':').map(Number),day=new Date(),today=(day.getDay()+6)%7;
   day.setDate(day.getDate()+(i-today+7)%7);day.setHours(h,m,0,0);
   if(day<=new Date())day.setDate(day.getDate()+7);
   const stamp=day.getFullYear()+pad(day.getMonth()+1)+pad(day.getDate())+'T'+pad(h)+pad(m)+'00';
   lines.push('BEGIN:VEVENT','UID:mayonaka-study-'+i+'@mayonaka.local','DTSTAMP:'+new Date().toISOString().replace(/[-:]/g,'').split('.')[0]+'Z','DTSTART:'+stamp,'DURATION:PT'+config().minutes+'M','RRULE:FREQ=WEEKLY','SUMMARY:真夜英语 · 四六级练习','BEGIN:VALARM','TRIGGER:PT0M','ACTION:DISPLAY','DESCRIPTION:真夜英语','END:VALARM','END:VEVENT')
  });
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([[...lines,'END:VCALENDAR',''].join('\r\n')],{type:'text/calendar'}));
  a.download='Mayonaka.ics';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  toast('请将下载的日程导入日历并确认提醒')
 }
 function render(p){
  if(p==='home'){
   document.querySelector('.edition').textContent=ios?'iOS':standalone?'离线版':'网页版';
   if(!ios&&!standalone){
    const badge=document.querySelector('.edition'),button=document.createElement('button');
    button.className='edition getApp';button.textContent='安装 ↓';button.onclick=install;badge.replaceWith(button)
   }
  }
  if(p==='user'){
   const node=document.createElement('div');node.className='card portableStatus';
   node.innerHTML=`<div class="bar"><div><b>${ios?'iOS 客户端':'真夜英语 · 网页版'}</b><br><small class="offlineState">${esc(state)}</small></div>${ios?'':'<button class="pill" onclick="portable.install()">安装与离线</button>'}</div>`;
   document.querySelector('#app header').after(node)
  }
  if(p==='exams')$('paperHelp').textContent='南京大学在线真题 · 在浏览器作答。写作可粘贴题目到本机编辑器，其他外部页面的成绩不会自动导入。';
  if(p==='radio'){
   const foot=document.querySelector('#app .foot');
   if(foot)foot.textContent='首次请点播放。可选择本机 MP3、M4A，单曲最多 50 MB，副本保存在此设备。进入专项时自动暂停。iPhone 请用系统音量键调节。';
   if(/iPhone|iPad/.test(navigator.userAgent)||ios)document.querySelector('.volume')?.remove()
  }
  if(!ios&&p==='plan'){
   $('enabled').parentElement.lastChild.textContent='同时导出每周日历文件';
   document.querySelector('#app .foot:last-child').textContent='勾选后保存会下载 .ics 文件。请导入系统日历并检查提醒。更改或删除已有提醒请在日历中操作。'
  }
  if(!ios&&(p==='write'||p==='special')){
   $('aiState')?.remove();
   if($('aiActions')){
    $('aiActions').hidden=true;
    document.querySelector('.aiCard>small').textContent='网页版通过你自己的助手批改。只在复制时把题目和作文写到剪贴板，不需要输入密钥。';
    document.querySelector('.aiCard details').open=true
   }
  }
 }
 window.Night={
  config:()=>localStorage.getItem(prefs)||'{}',
  configure(raw){
   const c=JSON.parse(raw);
   if(!['copy','dot','manual'].includes(c.mode)||!c.name||!c.review)return '请检查助手昵称与复盘时间';
   const addr=c.mode==='dot'?c.dot:c.gmail;
   if(c.mode!=='copy'&&!/^[a-z0-9._+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(addr))return '请检查收件地址';
   if(c.mode==='dot'&&!/@(?:[a-z0-9-]+\.)*dotmail\.com$/i.test(addr))return '请使用 Dot 专属邮箱';
   const {mode,name,minutes,review,tone}=c;
   localStorage.setItem(prefs,JSON.stringify({mode,name,minutes,review,tone,dot:mode==='dot'?addr:'',gmail:mode==='manual'?addr:''}));
   return ''
  },
  clear(){localStorage.removeItem(prefs)},
  open:externalURL,paper:openSource,copy:copyText,
  compose(text){const c=config();externalURL('mailto:'+(c.mode==='dot'?c.dot:c.gmail)+'?subject='+encodeURIComponent('真夜英语 '+date())+'&body='+encodeURIComponent(text))},
  share(text){
   if(ios)return post('share',{text});
   if(navigator.share)navigator.share({text}).catch(e=>{if(e.name!=='AbortError')copy(text)});
   else copy(text)
  },
  songTitle:i=>library.tracks.get(i)?.name||'',chooseSong:library.choose,unbindSong:library.unlink
 };
 if(ios)window.WritingAI={ready:()=>deepReady,settings:()=>post('key'),grade:(id,rubric,input)=>post('grade',{id,rubric,input})};
 window.mayonakaReply=msg=>{
  if(msg.kind==='key'){deepReady=msg.ready;refreshEssaySettings()}
  if(msg.kind==='plan'&&!msg.error){s.times=msg.times.join(' ');s.enabled=msg.enabled;save()}
  if(msg.kind==='grade')return essayResult(msg.id,msg.content||'',msg.error||'');
  if(msg.error||msg.message)toast(msg.error||msg.message)
 };
 async function start(){
  cache();
  for(const key of ['dotAuto','direct','server'])delete dotModes[key];
  let missing=false;
  try{await library.open()}catch(e){missing=true}
  initSkins();go('home');if(ios)post('status');
  if(missing)toast('本机媒体存储不可用，主题和音乐导入已停用')
 }
 return {start,render,ios,stopVoice,speak,mix,unlocked:false,install,promptInstall,paper,plan}
})();
