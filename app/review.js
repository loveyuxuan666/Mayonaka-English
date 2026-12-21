'use strict';
const lexicon=new Map();
let openWord='',readingIndex=-1,listenAll=false;
function vocabulary(){return db.savedWords??={}}
function definition(w){
 const short={a:'冠词 · 一个，一种',an:'冠词 · 一个，一种',the:'定冠词 · 指特定的人或物',this:'这，这个',of:'……的，属于',in:'在……里，在……期间',is:'是，处于',to:'到，向，也用于动词不定式前',for:'为了，给，持续',and:'和，并且',on:'在……上，在某天',by:'通过，在……之前，由',as:'作为，如同，当……时',was:'是，处于（过去式）',it:'它，也可作形式主语'};
 return (short[w]||lexicon.get(w)?.meaning||gloss[w]||'').replace(/\\[rn]/g,'；').replace(/；+/g,'；').split('[')[0].trim().replace(/；$/,'')||gloss[w]
}
function termInfo(w){return lexicon.get(w)||gloss[w]||''}
function tapWords(t){
 return t.split(/([A-Za-z]+(?:'[a-z]+)?)/g).map(x=>{
  const key=x.toLowerCase().replace(/'s$/,'');
  if(!/^[a-z]+$/.test(key)||!termInfo(key))return esc(x);
  return `<button class="term ${vocabulary()[key]?'kept':''}" onclick="lookup('${key}')">${esc(x)}</button>`
 }).join('')
}
function wordPanel(){
 const w=openWord,kept=vocabulary()[w],idx=lexicon.get(w)?.idx;
 return `<div class="bar"><h2>${esc(w)}</h2>${idx!=null?`<button class="round" onclick="speak(${idx})">${icon('sound')}</button>`:''}<button class="text" onclick="$('dictionary').close()">关闭</button></div><p>${esc(definition(w))}</p>
 ${btn(kept?'移出生词本':'加入生词本','saveTerm()',kept?'alt slim':'slim')}`
}
function lookup(w){
 document.querySelector('audio')?.pause();stopped();mix();
 openWord=w;
 const modal=$('dictionary');modal.innerHTML=wordPanel();modal.showModal()
}
function saveTerm(){
 const w=openWord,book=vocabulary(),add=!book[w];
 if(add)book[w]=db.run.ids[db.run.index];else delete book[w];
 save();$('dictionary').close();
 for(const b of document.querySelectorAll('button.term'))if(b.textContent.toLowerCase().replace(/'s$/,'')===w)b.classList.toggle('kept',add);
 toast(add?'已加入「错题 → 生词本」':'已从生词本移除')
}
function noteWord(w,b){
 const book=vocabulary(),added=!book[w];
 if(added)book[w]=db.run.ids[db.run.index];else delete book[w];
 save();b.textContent=added?'★ 已收词':'☆ 收进生词本'
}
function forget(w){
 delete vocabulary()[w];save();go('notebook',false)
}
function notebook(){
 const keys=Object.keys(vocabulary()).reverse();
 return back('生词本 · '+keys.length+' 词','book')+(keys.length?`<p class="foot">点开单词看释义和当时的原句，掌握后可以移出。</p>`:`<div class="empty">${logo}<h2>还没有收藏生词</h2><p class="foot">预习时可以收词，阅读和听力复盘里也能点词查义。</p></div>`)+keys.map(w=>{
  const id=vocabulary()[w],idx=lexicon.get(w)?.idx;
  const quote=id[0]==='V'?examples[w]?.[2]:[...data(id)[2].split(/(?<=[.!?]) /),data(id)[3]].find(t=>new RegExp('\\b'+w+'\\b','i').test(t));
  return `<details class="card note"><summary>${esc(w)}</summary><p>${esc(definition(w))}</p>${quote?`<p class="eng">${esc(quote)}</p>`:''}<div class="bar">${idx!=null?`<button class="text" onclick="speak(${idx})">${icon('sound')} 发音</button>`:'<span></span>'}<button class="text" onclick="forget('${w}')">已掌握，移出</button></div></details>`
 }).join('')
}
function sentenceList(i){
 return `<section class="transcript" id="transcript"><div class="bar"><b>逐句复听</b><button class="text" onclick="toggleCN(this)">${s.chinese?'隐藏':'显示'}中文</button><button class="text" id="listenAll" onclick="playAll(${i})">连续播放</button></div><small>点播放键听单句，点英文查词。</small>
 ${sentences[i].map(([en,zh],j)=>`<div class="sentence" id="line${j}"><button class="round" aria-label="重听第 ${j+1} 句" onclick="playLine(${i},${j})">${icon('play')}</button><div><div class="eng">${tapWords(en)}</div><p class="cn" ${s.chinese?'':'hidden'}>${zh}</p></div></div>`).join('')}</section>`
}
function toggleCN(b){
 s.chinese=!s.chinese;save();b.textContent=(s.chinese?'隐藏':'显示')+'中文';
 for(const el of document.querySelectorAll('.cn'))el.hidden=!s.chinese
}
function clearLine(){
 if(readingIndex!==-1)$('line'+readingIndex)?.classList.remove('readingNow');
 readingIndex=-1;listenAll=false;
 if($('listenAll'))$('listenAll').textContent='连续播放'
}
function playAll(i){if(listenAll)stopped();else playLine(i,0,true)}
function playLine(i,j,all=false){
 const same=readingIndex===j&&!all&&!listenAll;
 stopped();if(same)return;
 const main=document.querySelector('audio');main.pause();
 readingIndex=j;listenAll=all;
 const clip=sound=new Audio('audio/qs'+i+'_'+j+'.mp3');
 clip.playbackRate=main.playbackRate;
 const line=$('line'+j);line.classList.add('readingNow');
 line.scrollIntoView({block:'nearest'});
 if(all)$('listenAll').textContent='暂停';
 clip.onended=()=>{if(sound!==clip)return;if(all&&sentences[i][j+1])playLine(i,j+1,true);else stopped()};
 clip.play().catch(()=>{if(clip===sound){stopped();toast('无法播放此句')}})
}
