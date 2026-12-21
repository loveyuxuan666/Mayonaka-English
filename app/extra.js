'use strict';
function tribute(){
 return `<aside class="tribute">${icon("book")}<div><b>致敬刘晓艳老师</b><p>谢谢您把难懂的英语讲得有趣，也让我们笑过之后，愿意再做一道题。</p></div></aside>`
}
const memeText={
 pass:[
 ['这题你是真会！','给你的细心点个赞','今天的正确率，拿得出手！'],
 ['嘴角比成绩先上扬','这下可以笑出声了','看到分数的我本人'],
 ['换个发型庆祝一下','今天的主角是你！','这份快乐，藏不住了'],
 ['这分数值得做个拼豆','来，给努力的你颁个奖','努力有了回音！'],
 ['来，隔空击个掌','这波配合默契！','下一关见，高手！'],
 ['你看，笑着就过线了','这题拿下，心情放晴','进度条又往前走了一截！']
 ],
 try:[
 ['这选项怎么还有两副面孔？','差点就被干扰项骗过去了','这道题，值得回头看一眼'],
 ['等一下！再看一眼题干','这个坑，下次咱绕着走','先别翻篇，挑一道错题'],
 ['我和正确答案面面相觑','大脑正在重新加载','沉默两秒，咱接着来'],
 ['今天的错题，明天的分','别急，这只是一次练习','这回看清自己卡在哪儿了'],
 ['答案揭晓，眼睛先闭上了','我以为我会了……','先深呼吸，再看解析'],
 ['叉腰看一眼错题本','先别溜，就复盘一道','这题咱俩再研究一下']
 ]
};
function takeMeme(kind){
 s.memeBags??={};
 const bag=s.memeBags[kind]??={order:[]};
 if(!bag.order.length){
  bag.order=shuffle(memeText[kind].map((_,i)=>i));
  if(bag.order.at(-1)===bag.last)bag.order.unshift(bag.order.pop())
 }
 const i=bag.last=bag.order.pop(),list=memeText[kind][i];
 return {line:list[Math.floor(Math.random()*list.length)]}
}
let currentPaper=null;
function paperOutcome(id,k,marks,wrong){
 const total=marks.replaceAll('x','').length,correct=marks.split('1').length-1;
 const skipped=marks.split('-').length-1,missing=marks.length-total;
 const pass=correct*10>=total*6;
 return {id,k,correct,total,skipped,missing,pass,wrong, ...takeMeme(pass?'pass':'try')}
}
function reaction(){
 const {id,k,correct,total,skipped,missing,pass,wrong,line}=currentPaper;
 const pct=Math.round(100*correct/total);
 return back('真题反馈','exams')+`<section class="scoreSheet ${pass?'passed':'retry'}">
 <small>CET-${id[0]}　·　${id.slice(1,5)} 年 ${Number(id.slice(5,7))} 月　第 ${id.slice(-1)} 套</small>
 <div class="bar"><h2>${parts[k]} · ${pass?'及格啦！':'还没及格'}</h2><strong>${pct}%</strong></div>
 <figure>${companion(pass?'yes':'oops')}<figcaption>${line}</figcaption></figure>
 <small>练习反馈 · 配字为应用原创</small>
 <p>答对 ${correct} / ${total} 题${skipped?'　·　未答 '+skipped+' 题':''}${missing?'　·　缺答案 '+missing+' 题':''}</p>
 ${wrong.length?`<div class="mistakes">错题号　${wrong.join('、')}</div>`:''}
 <p class="foot">本专项练习以 60% 为及格线。未答不得分，缺答案的题目不计入分母。此处不换算四六级总分。</p>
 </section>
 ${btn('回到历年真题',"go('exams')")}
 ${btn('复习'+parts[k]+'技巧',"openLesson('"+k+"','reaction')",'alt slim')}`
}
