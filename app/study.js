'use strict';
const starterWords=Object.keys(examples);
const starterRank=new Map(starterWords.map((word,i)=>[word,i]));
// Don't reorder words[] or change a stored exercise's existing options.
function studyOrder(id){return id[0]==='V'?(starterRank.get(data(id)[1])??999):0}
function coreMeaning(id){
 const a=data(id);
 return examples[a[1]]?.[0]||a[3]
}
function wordNotes(id){
 const a=data(id),core=coreMeaning(id);
 return (a[4].includes(core)?'':core+'；')+a[4]
}
function playExample(key,button){
 stopped();const clip=new Audio('audio/'+key+'.mp3');sound=clip;duck(clip);
 const reset=()=>button.classList.remove('playing');
 clip.onended=reset;clip.onpause=reset;button.classList.add('playing');
 clip.play().catch(()=>{reset();if(sound===clip)toast('播放失败，请重试')})
}
function listenButton(key,label='听例句'){
 return `<button class="listenExample" onclick="playExample('${key}',this)">${icon('sound')}${label}</button>`
}
function studyWord(id){
 const [,word,ipa]=data(id),meaning=coreMeaning(id);
 const entry=examples[word], [english='',forms=[]]=extraInfo[word]||[];
 const sentence=entry?entry[2]:'';
 const pattern=new RegExp('\\b('+word+'[a-z]{0,3})\\b','i');
 return `<div class="studyHead">
 <div><div class="big">${word}</div>${ipa?`<div class="ipa">/${esc(ipa)}/</div>`:''}</div>
 <button class="play" aria-label="听单词" onclick="speak(${Number(id.slice(1))})">${icon('sound')}</button></div>
 <div class="meaning"><strong>${esc(meaning)}</strong>${entry?`<p>${esc(entry[1])}</p>`:''}</div>
 ${entry?`<div class="studyBlock"><div class="bar"><small>放进句子里</small>${listenButton('ex_'+word)}</div><p class="eng">${esc(sentence).replace(pattern,'<mark>$1</mark>')}</p><p class="translation">${esc(entry[3])}</p></div>`:
 `<div class="studyBlock"><small>常见释义</small><p>${esc(wordNotes(id))}</p>${forms.length?`<small>过去式 · 过去分词 · 现在分词</small><p class="eng">${forms.map(esc).join(' · ')}</p>`:''}
 ${english?`<details><summary>再读一条英文释义</summary><p class="eng">${esc(english)}</p></details>`:''}
 <p class="foot">先听一遍，跟读两次。然后遮住释义，试着说出这个词的意思。</p></div>`}
 <button class="text saveWord" onclick="noteWord('${word}',this)">${vocabulary()[word]?'★ 已收词':'☆ 收进生词本'}</button>
 ${entry?`<details><summary>更多词义</summary><p>${esc(wordNotes(id))}</p></details>`:''}`
}
function studyPassage(id){
 const k=id[0],n=Number(id.slice(1))+(k==='L'?0:L.length),[phrase,meaning,hint,en,zh]=guideData[n];
 return `<div class="kicker">${k==='L'?'LISTENING':'READING'}</div>
 <h2 class="phrase">${esc(phrase)}</h2><strong class="accent">${esc(meaning)}</strong>
 <div class="studyBlock"><div class="bar"><small>例句</small>${listenButton('pre_'+n)}</div>
 <p class="eng">${esc(en)}</p><p class="translation">${esc(zh)}</p></div>
 <div class="studyBlock"><small>${k==='L'?'待会儿留心听':'待会儿重点读'}</small><p>${esc(hint)}</p>
 <button class="text" onclick="openLesson('${k==='L'?'listening':'careful'}','study')">${icon('book')} 看${labels[k]}技巧 ${icon('next')}</button></div>`
}
function openPrep(){
 const r=db.run;
 if(!r){start(db.stars.length<43?db.stars.length:'V');return}
 if(page==='home')prevPage='home';
 if(!r.study||r.study.index>=r.study.order.length){
  r.study={order:[...r.ids],index:r.options?r.index:0,marked:r.study?.marked||r.marked||[],review:false}
 }
 r.study.fromQuiz=page==='quiz';save();go('study')
}
function homeQuiz(){
 if(!db.run)openPrep();
 prevPage='home';
 if(db.run.study)beginQuiz();else go('quiz')
}
function resumeRun(){go(db.run.study?'study':'quiz')}
function beginQuiz(){
 const r=db.run;if(!r?.study)return;
 r.marked=r.study.marked;delete r.study;save();go('quiz')
}
function moveCard(delta){
 const deck=db.run.study;
 deck.index=Math.min(deck.order.length,Math.max(0,deck.index+delta));
 save();go('study')
}
function markCard(){
 const d=db.run.study,id=d.order[d.index];
 if(!id)return;
 if(d.marked.includes(id))d.marked=d.marked.filter(x=>x!==id);else d.marked.push(id);
 save();go('study',false)
}
function replayCards(markedOnly){
 const r=db.run,deck=r.study;
 deck.order=markedOnly?[...deck.marked]:[...r.ids];deck.index=0;deck.review=markedOnly;save();go('study')
}
function study(){
 const r=db.run,d=r.study,n=d.order.length,i=d.index,id=d.order[i],m=d.marked.length;
 const head=back(d.review?'再看一次':'练前学习',prevPage,d.fromQuiz?'beginQuiz()':undefined);
 const resume=!!r.options,action=resume?'回到第 '+(r.index+1)+' 题':'直接练习';
 if(!id)return head+`<div class="studyEnd">${logo}<h1>${d.review?'复习完成':'预习完成'}</h1>
 <p class="foot">看完了 ${n} 张卡片。${resume?'之前的答题进度已保留。':'接下来练的就是这组内容。'}</p>
 ${m?`<div class="card"><h3>标记了 ${m} 张</h3><p class="accent">${d.marked.map(i=>esc(data(i)[1])).join(' · ')}</p>${btn('再看标记的卡片','replayCards(true)','alt slim')}</div>`:''}
 ${btn(resume?action:'开始练习 · '+r.ids.length+' 题','beginQuiz()')}
 ${btn('全部再学一遍','replayCards(false)','alt slim')}</div>`;
 const marked=d.marked.includes(id);
 return head+`<div class="bar prepNav"><b>${labels[id[0]]}　${i+1} / ${n}</b><button class="text" onclick="beginQuiz()">${action} ${icon('next')}</button></div>
 ${meter(i+1,n)}
 <div class="studyCard">${s.compact?'':`<div class="banner">${skinPicture('banner',r.art)}<b>${themes[r.art][1]}</b></div>`}
 <div class="lessonBody">${id[0]==='V'?studyWord(id):studyPassage(id)}</div></div>
 <div class="studyActions"><button class="round" aria-label="上一张" ${i?'':'disabled'} onclick="moveCard(-1)">${icon('back')}</button>
 <button class="flag ${marked?'marked':''}" aria-pressed="${marked}" onclick="markCard()">${icon('star')}${marked?'已标记':'再看一次'}</button>
 ${btn(i+1===n?'学完了':'下一张 '+icon('next'),'moveCard(1)')}</div>
 <p class="foot centered">${m?'已标记 '+m+' 张，学完可以集中复习':r.name+' · 学习不计分，没记住的可以标记。'}</p>`
}
let lessonState=null,readySection=null;
function methods(){
 return back('题型技巧课')+tribute()+'<p class="foot">挑一个题型，跟着例题走一遍。切换四、六级可以在首页完成。</p>'+Object.keys(parts).map(k=>tipEntry(k,'methods')).join('')
}
function readyForPaper(){return readySection===level+section}
function preparePaper(id){
 if(readyForPaper())openPaper(id);
 else openLesson(section,'exams',id)
}
function openLesson(k,from,task=null){
 lessonState={k,from,task};go('tips')
}
function showReason(j){
 const [,,,,,correct,why]=lessons[lessonState.k].levels[level];
 const buttons=document.querySelectorAll('.tryOption');
 buttons.forEach((b,i)=>{b.classList.toggle('right',i===correct);b.classList.toggle('miss',i!==correct&&i===j)});
 $('why').hidden=false;
 $('why').innerHTML=`<b class="${j===correct?'goodtxt':'badtxt'}">${j===correct?'判断正确':'再看一下证据'} · ${'AB'[correct]}</b><p>${esc(why)}</p>`;
 $('why').scrollIntoView({block:'nearest'})
}
function afterLesson(){
 const {from,task}=lessonState;
 if(from==='special'){part=task;go('write')}
 else if(from==='methods'||from==='exams'){
  section=lessonState.k;readySection=level+section;go('exams');
  if(task)openPaper(task)
 }
 else go(from)
}
function tipEntry(k,from,task=null){
 const item=lessons[k];
 return `<button class="tipEntry" onclick="openLesson('${k}','${from}',${task===null?'null':task})">
 <div class="tipIcon">${icon('spark')}</div><div><small>${parts[k]} · 技巧课</small>
 <b>${item.title}</b><div class="stepsInline">${item.focus.join(' → ')}</div></div>${icon('next')}</button>`
}
function tips(){
 const {from,task,k}=lessonState,l=lessons[k], [intro,question,material,a,b]=l.levels[level];
 const listen=k==='listening';
 const resource=k==='writing'?'BV14CGW65Ehu':k==='translation'?'BV1RP411n7nM':'BV1dL2LBnENE';
 const cta=from==='reaction'?'返回真题反馈':from==='study'?'回到预习':from==='write'?'回到草稿':from==='special'?'开始动笔':task?'开始这套真题':'去选一套真题';
 return back(parts[k]+' · 技巧',from)+`<section class="tipIntro"><div class="bar"><div class="kicker">CET-${level}　/　${parts[k]}</div>${task!==null?'<button class="text" onclick="afterLesson()">直接练习 ›</button>':''}</div><h1>${l.title}</h1><p>${intro}</p></section>
 <div class="workshop">${l.steps.map(([title,body],i)=>`<section><div class="countNo">${i+1}</div><div><h3>${title}</h3><p>${body}</p></div></section>`).join('')}</div>
 <div class="card demo"><div class="bar"><b class="accent">试一试 · 原创例题</b><small>不计分</small></div><p>${question}</p>
 ${listen?`<audio controls preload="metadata" src="audio/tip_${level}.mp3"></audio><details><summary>查看听力原文</summary><p class="eng">${material}</p></details>`:`<p class="desc eng">${material}</p>`}
 ${[a,b].map((v,j)=>`<button class="tryOption" onclick="showReason(${j})"><b>${'AB'[j]}</b>${v}</button>`).join('')}<div id="why" hidden></div></div>
 <div class="box"><b class="accent">容易踩的坑</b><br>${l.trap}</div>
 ${tribute()}<p class="foot">参考老师的公开备考内容。例题和解析由本应用编写。</p>
 <button class="text" onclick="external('https://www.bilibili.com/video/${resource}/')">看老师的公开课 · 哔哩哔哩 ${icon('next')}</button>
 ${btn(cta,'afterLesson()')}`
}
function prepareWriting(n){
 part=n;
 if(s.drafts[n]||db.done.includes(n))go('write');
 else openLesson(P[n][1]==='翻译'?'translation':'writing','special',n)
}
