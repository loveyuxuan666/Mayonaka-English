'use strict';
const $=id=>document.getElementById(id), native=window.Night, esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const paths={
home:'M3 11 12 3 21 11V21H15V14H9V21H3Z',
book:'M12 6Q8 3 2 5V20Q8 18 12 21Q16 18 22 20V5Q16 3 12 6V21',
star:'M12 2 15 9 22 10 17 15 18 22 12 18 6 22 7 15 2 10 9 9Z',
album:'M3 7H21V21H3Z M6 3H18 M16 14A4 4 0 1 1 8 14A4 4 0 1 1 16 14M12 14h.1',
user:'M16 7A4 4 0 1 1 8 7A4 4 0 1 1 16 7M4 21Q4 14 12 14T20 21',
ear:'M3 16V11A9 9 0 0 1 21 11V16M3 13H7V21H5Q3 21 3 19Z M21 13H17V21H19Q21 21 21 19Z',
pen:'M4 16 16 4Q18 2 20 4T20 8L8 20 3 21Z M14 6 18 10M12 21H21',
word:'M2 19 8 5 14 19M4 15H12M16 11Q22 9 22 13V19M22 14Q15 13 16 17T22 17',
next:'M9 5 16 12 9 19',back:'M15 5 8 12 15 19',
mix:'M3 6H6C12 6 12 18 18 18H21M18 15 21 18 18 21M3 18H6Q9 18 10 15M14 9Q16 6 18 6H21M18 3 21 6 18 9',
play:'M6 3 21 12 6 21Z',wave:'M3 10V14M7 6V18M12 3V21M17 8V16M21 10V14',
sound:'M3 9H7L12 5V19L7 15H3Z M16 8Q20 12 16 16M19 5Q25 12 19 19',
mail:'M2 5H22V19H2Z M3 6 12 13 21 6',check:'M4 12 9 17 20 6',
lock:'M5 10H19V21H5ZM8 10V7A4 4 0 0 1 16 7V10',path:'M5 20H16A4 4 0 1 0 16 12H8A4 4 0 1 1 8 4H19M16 1 19 4 16 7',
clock:'M21 12A9 9 0 1 1 3 12A9 9 0 1 1 21 12M12 6V12L16 14'};
const icon=k=>`<svg viewBox="0 0 24 24" fill="${k=='play'?'currentColor':'none'}" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[k]}"/></svg>`;
const defaultLogo='<span class="logo nightMark" aria-hidden="true">'+icon('wave')+'</span>';
let logo=defaultLogo;
const pad=n=>String(n).padStart(2,'0'),date=(off=0)=>{let d=new Date;d.setDate(d.getDate()+off);return [d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join('-')};
const storage=window.portable?'mayonaka-study-v1':'night-01',blank=()=>({stars:[],wrong:[],done:[],seen:{},run:null}),s=JSON.parse(localStorage.getItem(storage)||'null')||{level:4,theme:0,days:{},4:blank(),6:blank(),drafts:{},goal:10};
let page='home',level=s.level,db=s[level],sound,timeout,part=0,prevPage='home';
const save=()=>localStorage.setItem(storage,JSON.stringify(s)),shuffle=a=>{let b=[...a];for(let i=b.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]]}return b};
function toast(t){clearTimeout(timeout);$('notice').textContent=t;$('notice').style.display='block';timeout=setTimeout(()=>$('notice').style.display='none',3400)}
const img=i=>`<img class="bg nightCover" alt="" src="mint.png" style="object-position:${(i*29+50)%101}% center;filter:hue-rotate(${i*47%360}deg)">`;
const btn=(text,action,cls='')=>`<button class="btn ${cls}" onclick="${action}">${text}</button>`;
const back=(title,to='home',action="go('"+to+"')")=>`<header class="stick"><div class="row"><button aria-label="返回" class="round" onclick="${action}">${icon('back')}</button><h2>${title}</h2></div>${stageSong?'<div id="stageMusic">'+stageKey()+'</div>':playing&&page!=='radio'?'<button class="text stopRadio" onclick="toggleRadio();this.remove()">音乐 Ⅱ</button>':'<span class="kicker">CET-'+level+'</span>'}</header>`;
const row=(sym,t,sub,act)=>`<button class="line" onclick="${act}">${icon(sym)}<div><b>${t}</b><small>${sub}</small></div>${icon('next')}</button>`;
function meter(n,t){return `<div class="meter"><i style="width:${Math.min(100,n/t*100)}%"></i></div>`}
function stats(l=level,d=date()){return s.days[d]?.[l]||{n:0,y:0,w:0,t:{}}}
function count(day=date()){return [4,6].reduce((a,l)=>a+stats(l,day).n+stats(l,day).w,0)}
const labels={V:'单词',L:'听力',R:'阅读'},sets={V:words,L,R};
const pool=(k,l=level)=>sets[k].flatMap((a,i)=>a[0]==l?[k+i]:[]);
const banks={4:{},6:{}};for(let l of [4,6])for(let k in sets)banks[l][k]=pool(k,l);
function clipURL(key){return "audio/"+key+".mp3"}
function stopped(){window.portable?.stopVoice();if(sound)sound.pause();sound=null;clearLine()}
function go(p,reset=true){
 if(page==='skins'&&p!=='skins')leaveSkins();
 document.querySelector('audio')?.pause();
 stopped();
 if(p!=='exams')readySection=null;
 if(p==='path'&&page!=='path')chapter=Math.min(4,Math.floor(db.stars.length/9));
 musicForPage(p);
 page=p;$('app').dataset.page=p;
 setColors((p==='quiz'||p==='study')?db.run.art:p==='finish'?db.last.art:s.theme);
 $('nav').innerHTML=[['home','练习'],['path','关卡'],['book','错题'],['album','主题'],['user','我的']].map(([k,t])=>`<button class="${k==p?'on':''}" onclick="go('${k}')">${icon(k)}${t}</button>`).join('');
 if(!['home','path','book','album','user'].includes(p))$('nav').innerHTML='';
 $('app').className=$('nav').innerHTML?'':'plain';$('app').innerHTML=({home,path,book,album,user,skins,quiz,finish,write,settings,materials,report,special,plan,exams,study,tips,methods,radio,notebook,reaction,dotHelp})[p]();

 window.portable?.render(p);
 if(p==='home')wireDeck();
 if(p==='settings')updateDeliveryFields();
 if(p==='quiz')document.querySelector('audio')?.addEventListener('play',stopped);
 mix();
 if(p==='quiz'&&db.run.pick!=null)$('feedback').scrollIntoView({block:'center'});
 else if(reset)window.scrollTo(0,0);
}
function sysBack(){if($('dictionary').open){$('dictionary').close();return true}if(page=='home')return false;if(page==='study'&&db.run.study.fromQuiz){beginQuiz();return true}go(({skins:'album',materials:'user',plan:'report',settings:'report',report:'user',write:typeof part==='string'?'exams':'special',quiz:prevPage,study:prevPage,reaction:'exams',dotHelp:'report',radio:radioFrom,notebook:'book',tips:lessonState?.from})[page]||'home');return true}
function change(l){s.level=level=l;db=s[l];save();go('home')}
function theme(i){delete s.pick;s.theme=i;save();go('home')}
function sticker(k){
 if(skin.art[k])return `<img class="sticker skinSticker" alt="" src="${skin.art[k]}">`;
 const art={
 words:`<g transform="rotate(-16 55 49)"><rect x="21" y="21" width="51" height="62" rx="8" fill="#ac88fc"/><path d="M27 32H66M27 42H55" stroke="#fff"/></g>
 <g transform="rotate(12 54 49)"><rect x="31" y="16" width="53" height="65" rx="9" fill="#ceb2ff"/><rect x="31" y="12" width="53" height="64" rx="9" fill="#f7edff"/><path d="M42 65H72" stroke="#9676db" stroke-width="4"/><path d="M43 53 53 29 63 53M47 46H60" fill="none" stroke="#6842b9" stroke-width="5"/><circle cx="70" cy="26" r="4" fill="#ffd07e"/></g>`,
 listen:`<g transform="rotate(14 51 54)"><path d="M18 62V43A33 33 0 0 1 84 43V62H75V44A24 24 0 0 0 27 44V62Z" fill="#b0fff2"/>
 <path d="M22 35Q49-2 81 35" stroke="#fff" fill="none" stroke-width="3"/>
 <rect x="12" y="44" width="21" height="32" rx="10" fill="#54bea9"/><rect x="23" y="38" width="14" height="43" rx="7" fill="#c2fff1"/>
 <rect x="69" y="44" width="23" height="32" rx="10" fill="#54bea9"/><rect x="65" y="38" width="15" height="43" rx="7" fill="#c2fff1"/><path d="M86 54V62M18 54V62" stroke="white"/><path d="M52 56V38L61 40V45L52 44" fill="#ffc36f"/><ellipse cx="47" cy="57" rx="6" ry="4.5" fill="#ffc36f"/></g>`,
 read:`<g transform="rotate(-12 48 45)">
 <path d="M9 25Q30 17 51 30Q72 17 93 25V80Q71 73 52 85Q28 74 9 80Z" fill="#ca7139"/>
 <path d="M13 22Q35 17 51 30Q66 17 89 22V74Q68 69 51 81Q32 70 13 74Z" fill="#ffd698"/>
 <path d="M17 15Q34 14 51 27Q68 14 85 15V66Q66 65 51 77Q33 65 17 66Z" fill="#fff2d6"/>
 <path d="M51 27V76M25 32 42 37M25 41 42 46M25 51 38 55M60 48 77 43M60 57 73 53" stroke="#b86c49" fill="none"/>
 <path d="M65 19V37L71 32 77 34V16Z" fill="#ff847c"/></g>`,
 write:`<g transform="rotate(9 50 50)"><path d="M18 19H61L75 33V84H18Z" fill="#e674a6"/><path d="M18 14H61L75 28V79H18Z" fill="#ffebf2"/>
 <path d="M61 14V28H75" fill="#ffacc8"/><path d="M29 32H48M29 43H46M29 54H40" stroke="#df86b0"/><path d="M28 70Q43 55 39 68T57 64" fill="none" stroke="#9d5abb"/></g>
 <g transform="rotate(39 68 43)"><path d="M59 21H77V70L68 83 59 70Z" fill="#ffe3c3"/>
 <path d="M59 19H77V70L72 67 68 70 64 67 59 70Z" fill="#ff8db7"/><path d="M64 32V60" stroke="#ffe2ec"/>
 <path d="M59 18A9 9 0 1 1 77 18V27H59Z" fill="#c6aeff"/><path d="M59 21H77V27H59Z" fill="#fff5cb"/><path d="M65 78H71L68 83Z" fill="#332338"/></g>`
 };
 return `<svg class="sticker" aria-hidden="true" viewBox="0 0 103 98" stroke="#221831" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round">
 <path d="M6 69 10 77 18 80 10 83 7 91 4 83 0 80 5 77Z" fill="white" stroke-width="2"/>${art[k]}
 <path d="M86 3 90 12 99 15 90 18 86 27 83 18 74 15 83 12Z" fill="#fff6aa" stroke-width="2.1"/><path d="M12 13V23M7 18H17M90 83V90M86 86H94" stroke="white" stroke-width="3"/></svg>`
}
Object.assign(paths,{
 heart:'M12 21 3.6 12.5C-2 5 7-1 12 6 17-1 26 5 20.4 12.5Z',
 expand:'M3 9V4H8M16 4H21V9M21 15V20H16M8 20H3V15',
 compact:'M8 4V9H3M16 4V9H21M16 20V15H21M8 20V15H3',
 disc:'M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12 M15 12A3 3 0 1 1 9 12A3 3 0 1 1 15 12M5 12Q5 7 10 5M19 12Q19 17 14 19',
 rewind:'M19 5 8 12 19 19Z M5 5V19',forward:'M5 5 16 12 5 19Z M19 5V19',
 spark:'M10 4Q10 13 2 13Q10 13 10 22Q10 13 18 13Q10 13 10 4M19 2V8M16 5H22'
});
s.likes??=[];
let albumFilter=false,chapter=0;
const makeFavorite=(i)=>`<button class="favorite ${s.likes.includes(i)?'liked':''}" aria-label="${s.likes.includes(i)?'取消收藏':'收藏主题'}" aria-pressed="${s.likes.includes(i)}" onclick="toggleLike(${i},this)">${icon('heart')}</button>`;
function toggleLike(i,b){
 const liked=s.likes.includes(i);
 s.likes=liked?s.likes.filter(v=>v!==i):[i,...s.likes];save();
 if(page==='album')go('album',false);else b.outerHTML=makeFavorite(i);
 toast(liked?'已取消收藏':'已加入「主题 · 收藏」');
}
function setColors(i){
 if(skin.active)return;
 const color=themes[i][2],style=document.documentElement.style;
 style.setProperty('--c',color);style.setProperty('--wash',color+'22');style.setProperty('--glow',color+'36')
}
function deckInfo(i){
 return `<div class="songCopy"><button class="trackID" onclick="go('album')">${icon('wave')}ZUTOMAYO　/　${pad(i+1)}</button>
 <button class="songName" lang="ja" onclick="go('album')">${themes[i][1]}</button></div>
 <div class="controls"><button aria-label="上一张封面" onclick="switchCover(-1)">${icon('rewind')}</button>${makeFavorite(i)}<button aria-label="下一张封面" onclick="switchCover(1)">${icon('forward')}</button></div>`
}
function switchCover(step){
 delete s.pick;
 s.theme=(s.theme+step+themes.length)%themes.length;save();setColors(s.theme);
 $('artwork').innerHTML=skinPicture('cover',s.theme);$('deckInfo').innerHTML=deckInfo(s.theme);refreshRadio()
}
function wireDeck(){
 const deck=$('deck');let finger;
 deck.addEventListener('pointerdown',e=>{if(e.isPrimary)finger=[e.clientX,e.clientY,e.pointerId]});
 deck.addEventListener('pointercancel',()=>{finger=null});
 deck.addEventListener('pointerup',e=>{
  if(!finger||e.pointerId!==finger[2])return;
  const dx=e.clientX-finger[0],dy=e.clientY-finger[1];finger=null;
  if(Math.abs(dx)>42&&Math.abs(dx)>Math.abs(dy)*1.4){
   switchCover(dx<0?1:-1);
   const block=t=>{t.preventDefault();t.stopPropagation()};
   deck.addEventListener('click',block,{once:true,capture:true});
   setTimeout(()=>deck.removeEventListener('click',block,true),300)
  }
 })
}
function toggleLayout(){
 s.compact=!s.compact; save();go('home');toast(s.compact?'紧凑布局 · 答题时隐藏封面':'大图布局 · 答题时显示封面')
}
function streak(){
 let i=count()?0:1,n=0;while(count(date(-i++)))n++;return n
}
function home(){
 const i=s.theme,r=db.run,n=count(),j=db.stars.length,days=streak(),atGoal=n>=s.goal;
 const resume=!!r?.options;
 const group=r?.name||(j<43?'第 '+pad(j+1)+' 关':'单词训练');
 const d=r?.study;
 const card=d&&d.index<d.order.length?d.index+1:resume?r.index+1:1;
 const studyHint=d&&d.index>=d.order.length?'再学一遍':d||resume?'第 '+card+' 张':group;
 const quizHint=resume?'第 '+(r.index+1)+' / '+r.ids.length+' 题':(r?.ids.length||10)+' 题';
 return `<section id="deck" class="deck ${s.compact?'compact':''}">
 <div id="artwork">${skinPicture('cover',i)}</div>
 <header><div class="row">${logo}<h1>真夜英语</h1><span class="edition">大众版</span></div><div class="seg">${[4,6].map(l=>`<button onclick="change(${l})" class="${l===level?'on':''}">${l===4?'四':'六'}级</button>`).join('')}</div></header>
 <div id="deckInfo" aria-live="polite">${deckInfo(i)}</div>
 </section>
 <div id="miniMusic">${miniPlayer()}</div><section class="lesson"><div class="bar"><button class="row" onclick="go('user')"><h2>${atGoal?'今日达标':'今日练习'}</h2><span class="muted"><strong class="accent">${n}</strong> / ${s.goal} 题</span></button>
 <button class="tune" onclick="toggleLayout()" aria-label="切换首页布局">${icon(s.compact?'expand':'compact')} ${s.compact?'大图':'紧凑'}</button></div>
 <div class="ticks" aria-hidden="true">${Array.from({length:s.goal},(_,x)=>`<i class="${x<n?'filled':''}"></i>`).join('')}</div>
 <div class="lessonModes">
 <button class="studyEntry ${resume?'modeAlt':'btn launch'}" onclick="openPrep()"><span class="playdisk">${icon('book')}</span><span><b>练前学习</b><small>${studyHint}</small></span></button>
 <button class="quizEntry ${resume?'btn launch':'modeAlt'}" onclick="homeQuiz()"><span class="playdisk">${icon('play')}</span><span><b>${resume?'继续答题':'直接练习'}</b><small>${quizHint}</small></span></button>
 </div>
 </section>
 <div class="bar trainingHeading"><h2>专项训练</h2><button class="text methodLink" onclick="go('methods')">${icon('spark')}技巧课</button><button class="pill" onclick="go('exams')">历年真题 ${icon('next')}</button></div>
 <section class="subjects">${[['words','背单词',banks[level].V.length+' 词',"start('V')"],['listen','听力','10 段音频',"start('L')"],['read','阅读','6 篇短文',"start('R')"],['write','写译','AI 作文评分',"go('special')"]].map(([k,t,u,a])=>`<button class="subject ${k}" onclick="${a}"><b>${t}</b><small>${u}</small>${sticker(k)}</button>`).join('')}</section>
 ${days||db.wrong.length?`<div class="bar miniStats"><button onclick="go('user')">${icon('spark')} 连续练习 ${days} 天</button><button onclick="go('book')">${db.wrong.length?'待复习 '+db.wrong.length+' 题':'错题本'} ${icon('next')}</button></div>`:''}`
}
function selectChapter(i){chapter=i;go('path')}
function routeLine(i){
 const odd=i%2, x=odd?77:23,y=100-x;
 return `<svg class="trackLink" aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M${x},0 C${x},70 ${y},30 ${y},100" fill="none" stroke="currentColor" stroke-width="2.5" stroke-dasharray="5 6" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>`
}
function path(){
 const current=db.stars.length,first=chapter*9,arr=themes.slice(first,first+9);
 return `<header><h1>夜行路线</h1><button class="text" onclick="selectChapter(Math.min(4,Math.floor(db.stars.length/9)))">${icon('path')} 定位当前章节</button></header>
 <div class="tripSummary"><div class="bar"><b>CET-${level}　·　已过 ${current} / 43 关</b><span class="star">★ ${db.stars.reduce((a,b)=>a+b,0)}</span></div>${meter(current,43)}
 <small>每关 10 题，答对 7 题过关，9 题两星，全对三星。</small></div>
 <div class="chapters">${Array.from({length:5},(_,i)=>`<button onclick="selectChapter(${i})" class="${chapter===i?'selected':''}">${pad(9*i+1)}–${pad(Math.min(43,i*9+9))}</button>`).join('')}</div>
 <section class="map">${arr.map((a,k)=>{
  const i=k+first,locked=i>current,now=i===current,stars=db.stars[i],resume=db.run?.mode===i;
  return `<div class="station ${locked?'locked':now?'now':'past'}" style="--station:${a[2]}">
   ${k<arr.length-1?routeLine(k):''}
   <button ${locked?'disabled':''} onclick="${resume?"resumeRun()":'start('+i+')'}">
    <div class="record">${img(i)}<span>${icon(locked?'lock':now?'play':'check')}</span></div>
    <div class="stop"><small>第 ${pad(i+1)} 关${skin.active?.songs?.[i+1]?'　♫':''}</small><b>${a[1]}</b>
    ${stars?`<span class="star">${'★'.repeat(stars)+'☆'.repeat(3-stars)}</span>`:now?`<span class="stationGo">${resume?(db.run.study?'继续预习':'继续练习'):'先学再练'} ${icon('next')}</span>`:''}</div>
   </button></div>`
 }).join('')}</section>
 ${chapter<4?btn('查看下一章','selectChapter('+(chapter+1)+')','alt'):''}`
}
function album(){
 const list=albumFilter?s.likes:themes.map((_,i)=>i);
 return `<header><h1>主题唱片架</h1><button class="round" aria-label="随机选择主题" onclick="theme(Math.floor(Math.random()*themes.length))">${icon('mix')}</button></header>
 <button class="line skinLink" onclick="go('skins')">${icon('spark')}<div><b>界面主题包</b><small>${esc(skin.active?.name||'跟随歌曲')} · 导入与切换</small></div>${icon('next')}</button>
 <div id="miniMusic">${miniPlayer()}</div><div class="filter"><button class="${!albumFilter?'selected':''}" onclick="albumFilter=false;go('album')">全部 43</button><button class="${albumFilter?'selected':''}" onclick="albumFilter=true;go('album')">收藏 ${s.likes.length}</button></div>
 <div class="grid">${list.map(i=>`<div class="sleeve"><button class="cover ${s.theme===i?'active':''}" onclick="theme(${i})">${img(i)}<span class="tag">${s.theme===i?'使用中':pad(i+1)}</span>${themes[i][1]}</button>${makeFavorite(i)}</div>`).join('')}</div>
 ${list.length?'':'<p class="card">点一下封面上的爱心，就能在这里找到它。</p>'}
 <p class="foot">点封面设为首页主题，也可以在首页左右滑动切换。同人练习主题，使用海边车站插画。可以在主题包里更换首页和练习图。</p>`
}

function book(){return `<header><h1>错题本</h1><b class="accent">CET-${level}　${db.wrong.length} 题</b></header>`+row('word','生词本',Object.keys(vocabulary()).length+' 词 · 回看原句',"go('notebook')")+(db.wrong.length?btn('复习错题 · 最多 10 题',"start('X')")+`<p class="foot">在复习中答对后移出错题本。</p>`+db.wrong.map((id,i)=>`<button class="line" onclick="start('X',${i})">${icon('book')}<div><small>${labels[id[0]]}</small>${data(id)[1]}</div>${icon('next')}</button>`).join(''):`<div class="empty">${logo}<h2>错题本是空的</h2><p class="foot">离线练习中答错的题会自动收进来。</p>${btn('练一组单词',"start('V')",'alt')}</div>`)}
function data(id){return sets[id[0]][+id.slice(1)]}
function choose(k,n){return shuffle(banks[level][k]).sort((a,b)=>(db.seen[a]||0)-(db.seen[b]||0)||studyOrder(a)-studyOrder(b)).slice(0,n)}
function start(mode,idx=-1){
 if(db.run&&db.run.mode===mode&&mode!=='X'){resumeRun();return}
 if(db.run&&!confirm('已有未完成的练习，换一组吗？已答题目的记录会保留。'))return;
 if(typeof mode==='number'&&mode>db.stars.length)return;
 let stage=typeof mode=='number',ids=stage?[...choose('V',8),...choose('L',1),...choose('R',1)]:mode=='X'?idx<0?db.wrong.slice(0,10):[db.wrong[idx]]:choose(mode,mode=='V'?10:3);
 if(!ids.length)return;
 db.run={ids,index:0,right:0,mode,name:stage?'第 '+pad(mode+1)+' 关':mode=='X'?'错题复习':labels[mode]+'训练',art:stage?mode:s.theme,miss:[]};
 db.run.study={order:[...ids],index:0,marked:[],review:false};
 prevPage=page=='finish'?'home':page;save();resumeRun()
}
function options(id){
 let a=data(id);if(id[0]!='V')return shuffle([0,1,2,3]).map(i=>[a[4+i],!i]);
 let pool=banks[level].V,list=[[coreMeaning(id),true]];
 while(list.length<4){
  let other=pool[Math.floor(Math.random()*pool.length)],candidate=coreMeaning(other);
  if(!wordNotes(id).includes(candidate)&&!wordNotes(other).includes(coreMeaning(id))&&!list.some(([v])=>v===candidate))list.push([candidate,false])
 }
 return shuffle(list)
}
function speak(i){stopped();if(window.portable&&!portable.ios)return portable.speak(words[i][1]);document.querySelector('audio')?.pause();sound=new Audio('audio/w_'+words[i][1]+'.mp3');duck(sound);sound.play().catch(()=>toast('请检查媒体音量后重试'))}
function companion(state){
 const desc={think:'小人正在思考',yes:'答对了，小人举起星星',oops:'答错了，小人翻开笔记'};
 if(skin.art[state])return `<img class="pal customPal ${state}" alt="${desc[state]}" src="${skin.art[state]}">`;
 return `<span class="pal ${state}" role="img" aria-label="${desc[state]}"></span>`
}
function practicePrompt(k,i,a,show){
 const pal=show?companion('think'):'';
 const line=content=>show?`<div class="withPal type${k}">${pal}<div class="palPrompt">${content}</div></div>`:content;
 if(k==='V')return line(`<div class="word"><div class="big ${a[1].length>12?'wide':''}">${esc(a[1])}</div><div class="center"><span class="muted">${esc(a[2])}</span><button aria-label="播放发音" class="play" onclick="speak(${i})">${icon('sound')}</button></div></div>`);
 if(k==='L')return line('<p class="foot">听短文和问题，选择合适的答案。</p>')+`<audio controls src="${clipURL('q'+i)}"></audio><button class="text" onclick="let m=document.querySelector('audio');m.playbackRate=m.playbackRate===1?.8:1;this.innerText=m.playbackRate+' ×'">1 ×</button>`;
 const prompt=tapWords(a[3]).replace(/(<button [^>]+>[^<]+<\/button>[?.!])$/,'<span class="questionEnd">$1</span>');
 return `<div class="card eng"><small class="lookupHint">点英文查词 · 可收藏到生词本</small>${tapWords(a[2])}</div>`+line(`<h3 class="q">${prompt}</h3>`)
}
function verdict(r,k,id,a){
 const correct=r.options[r.pick][1],letter='ABCD'[r.options.findIndex(x=>x[1])];
 const stage=typeof r.mode==='number',special=['V','L','R'].includes(r.mode);
 const title=correct?'回答正确':'正确答案 · '+letter;
 const notes=esc(k==='V'?wordNotes(id):a[8]);
 const mood=correct?'yes':'oops';
 const face=stage||special?companion(mood):'';
 const hint=correct?(r.streak>1?'连对 '+r.streak+' 题！':'拿下这一题！'):(r.mode==='X'?'再看一次解析':'记到错题本了');
 return `<section class="card verdict ${mood}" id="feedback" role="status"><div class="verdictTop">${face}<div><h3 class="${correct?'goodtxt':'badtxt'}">${title}</h3><small>${hint}</small></div></div><p>${notes}</p></section>`+(k==='L'?sentenceList(+id.slice(1)):'')+btn(r.index+1===r.ids.length?'查看结果':'下一题','next()')
}
function quiz(){
 const r=db.run,id=r.ids[r.index],k=id[0],i=+id.slice(1),a=data(id),done=r.pick!=null;
 if(!r.options){r.options=options(id);save()}
 return back(r.name,prevPage)+meter(r.index+(done?1:0),r.ids.length)+`<div class="bar quizInfo"><div><b>${labels[k]} · ${r.index+1} / ${r.ids.length}</b><small>${(r.streak||0)>1?'连对 '+r.streak+' 题 ✦':'已答对 '+r.right+' 题'}</small></div><button class="text studyEntry" onclick="openPrep()">${icon('book')}练前学习</button></div>
 ${s.compact?'':`<div class="banner">${skinPicture('banner',r.art)}<b>${themes[r.art][1]}</b></div>`}
 ${practicePrompt(k,i,a,!done&&typeof r.mode==='number')}
 ${r.options.map(([v,ok],j)=>`<button class="opt ${done?ok?'good':r.pick==j?'bad':'':''}" onclick="answer(${j})"><b>${'ABCD'[j]}</b>${esc(v)}</button>`).join('')}
 ${done?verdict(r,k,id,a):''}`
}
function log(k,ok,l=level){
 let d=s.days[date()]??={};let t=d[l]??=stats(l);
 if(k=='P'){t.w++;return}
 t.n++;t.y+=+ok;let z=t.t[k]??=[0,0];z[0]+=+ok;z[1]++;
}
function answer(j){
 let r=db.run;if(r.pick!=null)return;
 let id=r.ids[r.index],ok=r.options[j][1];r.pick=j;r.right+=+ok;r.streak=ok?(r.streak||0)+1:0;db.seen[id]=(db.seen[id]||0)+1;
 if(!ok){if(!db.wrong.includes(id))db.wrong.push(id);r.miss.push(id)}
 if(ok&&r.mode=='X')db.wrong=db.wrong.filter(x=>x!=id);
 log(id[0],ok);save();go('quiz',false);
}
function next(){let r=db.run;if(r.pick==null)return;
 delete r.options;delete r.pick;
 if(++r.index<r.ids.length){save();go('quiz');return}
 if(typeof r.mode=='number'&&r.right>=7)db.stars[r.mode]=Math.max(db.stars[r.mode]||0,r.right==10?3:r.right>=9?2:1);
 db.last=r;db.run=null;save();sync();go('finish')
}
function finish(){let r=db.last,m=r.mode,b=typeof m=='number',ok=r.right>=7;
 return back(r.name)+`<div class="hero">${skinPicture('banner',r.art)}<h2>${themes[r.art][1]}</h2>${b?companion(ok?'yes':'oops'):''}</div><div class="results">${b?'<div class="star">'+(ok?'★'.repeat(r.right==10?3:r.right>=9?2:1):'☆☆☆')+'</div>':''}<h1>${b?ok?(m==42?'全线通关！':'顺利过关！'):'再答对 '+(7-r.right)+' 题就能过关':'本组完成'}</h1><strong class="big accent">${r.right}</strong> / ${r.ids.length}<p class="foot">${r.miss.length?'需要复习 · '+r.miss.map(id=>data(id)[1]).join('、'):'全对！今天的节奏很稳。'}</p></div>`+(b?btn(ok&&m<42?'下一关':'再来一次','start('+(ok&&m<42?m+1:m)+')'):btn('返回练习',"go('home')"))+btn('查看日报 · '+esc(config().name||'Dot'),"go('report')",'alt')}
function user(){
 let c=stats(),last=Array.from({length:7},(_,i)=>date(i-6));
 return `<header><div class="row">${logo}<h1>我的学习</h1></div><span class="kicker">CET-${level}</span></header><div class="card"><div class="bar"><b>近 7 天 · 全部练习</b><b class="accent">${last.reduce((n,d)=>n+count(d),0)} 题</b></div><div class="bar" style="margin:20px 0 12px">${last.map(d=>`<div class="centered"><b class="accent">${count(d)}</b><div class="dayBar"><i style="height:${100*count(d)/Math.max(s.goal,...last.map(count))}%"></i></div><small>${d===date()?'今天':d.slice(8)+'日'}</small></div>`).join('')}</div><div class="bar"><span>每日目标</span><div class="seg">${[10,20,30].map(n=>`<button class="${s.goal==n?'on':''}" onclick="s.goal=${n};save();go('user')">${n}</button>`).join('')}</div></div></div>
 <div class="card"><div class="bar"><b>今天 · ${level==4?'四':'六'}级正确率</b><b class="accent">${c.n?Math.round(c.y/c.n*100)+'%':'—'}</b></div>${Object.keys(labels).filter(k=>sets[k]||c.t[k]).map(k=>`<div class="bar" style="margin-top:10px"><small>${labels[k]}　答对 / 作答</small>${(c.t[k]||[0,0]).join(' / ')}</div>`).join('')}<small>写译完成 ${c.w} 篇　·　共通过 ${db.stars.length} 关</small></div>`+dotEntry()+row('clock','课表提醒','设置每周时间或粘贴 Dot 的建议',"go('plan')")+row('book','备考资料与来源','考试大纲、题型、词库与封面',"go('materials')")
}
function materials(){return back('备考资料与来源')+`<div class="card"><h3>英语${level==4?'四':'六'}级 · 笔试</h3><p>写作 15%　听力 35%<br>阅读 35%　翻译 15%</p><div class="foot">写作 30 分钟 · 听力 ${level==4?25:30} 分钟<br>阅读 40 分钟 · 翻译 30 分钟</div></div>
 <p class="foot">选择资料后用浏览器联网打开。</p>`+[['中国教育考试网','试卷结构和题型','https://cet.neea.edu.cn/xhtml1/folder/16113/1586-1.htm'],['考试大纲','选择全国大学英语四、六级考试大纲','https://cet.neea.edu.cn/html1/folder/16113/1588-1.htm'],['英语大纲 PDF','大纲与附录 · 2016 年修订版','https://cet.neea.edu.cn/res/Home/1704/55b02330ac17274664f06d9d3db8249d.pdf'],['ECDICT','按 CET 标签整理 · MIT 许可','https://github.com/skywind3000/ECDICT'],['ZUTOMAYO','官方 MV 歌单 · 主题参考','https://www.youtube.com/playlist?list=PLbH4jxOhb1-I_xxosxZRwcDp_V1AOyrl8']].map(([a,b,u])=>row('book',a,b,"external('"+u+"')")).join('')+'<p class="foot">词库按标签筛选，双标签词归入四级。听力、阅读与写译为原创短练，语音为合成朗读。题库不等同于历年真题。曲名用于标识主题，应用与艺人及考试机构无隶属关系。</p><details><summary>词库许可</summary><p class="foot desc" id="license">MIT License  Copyright (c) 2025 Linwei  Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:  The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.  THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.</p></details>'}
function external(u){if(native)native.open(u);else window.open(u,'_blank','noopener')}
function pack(){let model={date:date(),goal:s.goal,levels:{}};
 for(let l of [4,6])model.levels[l]={...stats(l),stage:s[l].stars.length,errors:s[l].wrong.length};
 return model
}
function summary(){
 let out=['真夜英语 | '+date()+' · 今日累计','练习 '+count()+' / '+s.goal+' 题（含复习和写译完成）'];
 for(let l of [4,6]){let t=stats(l);out.push('CET-'+l+'  已通过 '+s[l].stars.length+'/43 关，离线待复习 '+s[l].wrong.length+' 题',...Object.entries(t.t).map(([k,v])=>labels[k]+' '+v[0]+'/'+v[1]+' 正确'), '客观题 '+t.y+'/'+t.n+'，写译完成 '+t.w+' 篇')}
 out.push('近七天练习量 '+Array.from({length:7},(_,i)=>date(i-6).slice(5)+' '+count(date(i-6))).join('，'),'同一天的多份报告取最后一份，不累加。');return out.join('\n')
}
function savePlan(){let t=$('times').value.trim().replaceAll('：',':').split(/\s+/),enabled=$('enabled').checked;
 if(enabled&&(t.length!=7||t.some(v=>!/^([01]\d|2[0-3]):[0-5]\d$|^休$/.test(v))||t.every(v=>v=='休')))return toast('请按示例填七项，时间用两位小时和分钟');
 if(!native)return toast('手机端才能设置提醒');if(window.portable)return portable.plan(t,enabled);s.times=t.join(' ');s.enabled=enabled;save();native.plan(enabled?s.times:'');toast(enabled?'已保存，请允许通知':'已关闭提醒')}
const parts={listening:'真题听力',banked:'选词填空',matching:'长篇匹配',careful:'仔细阅读',writing:'真题写作',translation:'真题翻译'};
let section='careful';
words.forEach((a,idx)=>lexicon.set(a[1],{idx,meaning:a[4]}));
 Object.assign(gloss,{i:'我',friday:'星期五',trips:'出行，旅程',thursday:'星期四',wednesday:'星期三',app:'应用程序',monday:'星期一',june:'六月',english:'英语',sundays:'每周日',saturdays:'每周六'});
 Object.assign(labels,parts);if(window.portable)portable.start();else{initSkins();go('home')}
function exams(){
 let years=['202606','202512','202506','202412','202406',...(level==4?['202312']:[])];
 return back('历年真题')+`<div class="row wrap">${Object.entries(parts).map(([k,t])=>`<button class="pill" style="${section==k?'background:var(--c);color:var(--ink)':''}" onclick="section='${k}';go('exams')">${t}</button>`).join('')}</div>${tipEntry(section,'exams')}<p class="foot" id="paperHelp">南京大学真题自测页 · ${section==='writing'?'首次联网打开，点右上角「去写作」进入编辑器，可选 AI 评分或自评。':'需联网。用右上角交卷，已答且有参考答案的题目计入日报。客观题按本专项可评分题数计算，未答不得分，练习及格线为 60%。下方保留最近一次成绩和错题题号。'}</p>`+
 years.map(y=>`<h3 class="label">${y.slice(0,4)} 年 ${+y.slice(4)} 月</h3>`+[1,2,3].map(n=>{
 let id=level+y+'-'+n,rec=section==='writing'&&s.paperPrompts?.[id]?essayStatus(id):s.papers?.[id+section],lack=section=='listening'&&id=='4202606-2';
 let d=lack?'题源暂无音频':rec||((section=='listening'&&/^6202512-[13]$/.test(id))?'前 15 题可评分':section=='matching'&&id=='4202312-2'?'第 38 题缺选项，不评分':(readyForPaper()?'开始练习':'看技巧 · 练真题'));
 return lack?'<p class="foot">第 2 套 · 暂缺音频</p>':row(section=='listening'?'ear':'book','第 '+n+' 套',d,"preparePaper('"+id+"')")
 }).join('')).join('')}
function openPaper(id){if(section==='writing'&&s.paperPrompts?.[id])return beginPaperEssay(id,s.paperPrompts[id]);if(window.portable)return portable.paper(id,section);if(native)native.paper(id,section);else external('https://eol.nju.edu.cn/cet'+level+'/papers/'+id.slice(1)+'.html#'+section)}
function recordPaper(id,k,marks){
 if(!parts[k]||!/^[46]20\d{4}-[123]$/.test(id)||!/^(S|[01x-]{1,25})$/.test(marks))return;
 if(['writing','translation'].includes(k)!==(marks==='S')||(marks!=='S'&&!/[01]/.test(marks)))return;
 if(level!=id[0])change(+id[0]);section=k;s.papers??={};
 let sub=marks=='S',wrong=[],n=0;
 if(sub)log('P');else [...marks].forEach((m,i)=>{if(m=='0'||m=='1'){n++;log(k,m=='1');if(m=='0')wrong.push(i+({listening:1,banked:26,matching:36,careful:46}[k]))}});
 s.papers[id+k]=sub?'已自评':('答对 '+(n-wrong.length)+' / '+n+(wrong.length?' · 错题 '+wrong.join('、'):''));
 currentPaper=sub?null:paperOutcome(id,k,marks,wrong);
 save();sync();go(sub?'exams':'reaction');
 if(sub)toast('自评已记入今日练习')
}
