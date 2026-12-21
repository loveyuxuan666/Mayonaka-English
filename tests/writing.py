"""Exercise the packaged WebView with a simulated AI bridge. No key, network or email required."""
from pathlib import Path
import sys,json,zipfile,tempfile
from playwright.sync_api import sync_playwright
apk=Path(sys.argv[1]) if len(sys.argv)>1 else Path("outputs/Mayonaka-English.apk")
work=Path("tmp");work.mkdir(exist_ok=True)
with tempfile.TemporaryDirectory(dir=work) as folder, zipfile.ZipFile(apk) as z,sync_playwright() as pw:
 for n in z.namelist():
  if n.startswith("assets/") and n.endswith(('.js','.css','.html','.png','.jpg')):z.extract(n,folder)
 assert b"api.deepseek.com" in z.read('classes.dex')
 b=pw.chromium.launch(channel='msedge',headless=True,args=['--disable-gpu'])
 p=b.new_page(viewport={'width':412,'height':862},is_mobile=True,has_touch=True,offline=True)
 p.set_default_timeout(3000)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.add_init_script("""window.calls=[];window.sent=[];window.enabled=false;
 window.Night={config(){return '{}'},copy(t){window.copied=t},music(){},songTime(){return 0},songTitle(){return ''},sync(...args){sent.push(args)},paper(...args){window.paperArgs=args}};
 window.WritingAI={ready(){return enabled},settings(){enabled=true;refreshEssaySettings()},grade(...args){calls.push(args)}};
 window.mockGrade=(score=11)=>({score,content:'用校报采访的例子说明了参加社团的益处。可以补充一次具体的意见分歧。',structure:'首段观点清楚，第二段可用 For example 引出经历。',language:'注意动名词短语作主语时的主谓一致。',edits:[{from:'Joining a club help',to:'Joining a club helps',why:'主语是动名词短语，谓语用第三人称单数。'},{from:'not present anywhere',to:'ignore',why:'ignore'}],next:'加一句你的同伴如何帮你解决分歧，再检查每句的谓语。'});
 window.finishGrade=(score=11)=>essayResult(pendingEssay.id,JSON.stringify(mockGrade(score)),'')""")
 p.goto((Path(folder)/'assets/index.html').resolve().as_uri())
 ev=p.evaluate
 def click(t):p.get_by_text(t,exact=True).first.click()
 def check(code):
  assert ev(code),(code,errors)
 def widths():
  for w in [320,360,430,412]:
   p.set_viewport_size({'width':w,'height':862})
   check("document.body.scrollWidth<=innerWidth")
 def snap(name):
  if len(sys.argv)>2:
   ev("$('notice').style.display='none'")
   p.screenshot(path=str(Path(sys.argv[2])/name))
 ev("go('special')")
 check("P[3][1]==='写作' && P[8][1]==='写作'")
 click("设置密钥");ev("prepareWriting(3)")
 check("page==='tips'");ev("afterLesson()")
 click("发送给 DeepSeek 评分")
 check("!calls.length&&!stats().w")
 text="Joining a club help students learn to work with others. Last term, I joined our campus newspaper. At first I wanted to write every article on my own, but an interview changed my mind.\n\nWhen we interviewed the coach, I took notes and my partner asked follow-up questions. Later, we compared our notes and found that we had noticed different things. Working together made our story more accurate and more interesting. I also learned to respect the ideas of others.\n\nFor students who are new to college, a small club can offer a place to meet people and develop useful skills. Even one hour each week can be enough to start a new friendship and learn something unexpected."
 p.fill('#essay',text)
 widths();snap('writing.png')
 check("!calls.length&&s.drafts[3]===document.querySelector('#essay').value")
 click('发送给 DeepSeek 评分')
 ev('gradeEssay()')
 check("calls.length===1&&JSON.parse(calls[0][2]).level===4&&calls[0][1].includes('120–180')&&JSON.parse(calls[0][2]).topic===P[3][3]")
 ev("essayResult('old','{}','')")
 check("!!pendingEssay")
 ev("essayResult(pendingEssay.id,'','网络错误')")
 check("!pendingEssay&&!stats().w&&s.drafts[3].startsWith('Joining')")
 ev("gradeEssay();finishGrade(16);gradeEssay();essayResult(pendingEssay.id,'{}','')")
 check("!pendingEssay&&!stats().w&&!sent.length")
 ev("gradeEssay();finishGrade()")
 widths();snap("review-mock.png")
 check("stats().w===1&&stats().n===0&&s.essayReviews[3].score===11&&document.querySelectorAll('.essayEdit').length===1&&!JSON.stringify(sent).includes('Joining')")
 p.reload();ev("prepareWriting(3)")
 check("currentReview(3)&&$('essay').value===s.drafts[3]")
 p.fill('#essay',text.replace('help ','helps '))
 check("!currentReview(3)&&$('aiReview').innerText.includes('上次参考分')")
 ev("enabled=true;gradeEssay()")
 p.fill('#essay',text+" More.")
 ev("finishGrade(12)")
 check("stats().w===1&&!currentReview(3)&&s.essayReviews[3].score===12")
 ev("gradeEssay();change(6);finishGrade(13)")
 check("stats(4).w===1&&!stats(6).w&&s.essayReviews[3].score===13")
 ev("prepareWriting(8);afterLesson()")
 p.fill('#essay','An example of a revised opinion.')
 ev("gradeEssay()")
 check("pendingEssay.rubric.includes('150–200')&&JSON.parse(pendingEssay.input).level===6")
 ev("change(4);finishGrade(0)")
 check("stats(6).w===1&&s.essayReviews[8].score===0&&page==='home'")
 ev("prepareWriting(0);afterLesson()")
 check("!$('aiActions')")
 p.fill('#essay','A translation.');click('完成自评')
 check("stats().w===2&&page==='special'")
 ev("section='writing';go('exams');openPaper('4202312-1')")
 check("paperArgs[1]==='writing'")
 ev("""enabled=false;beginPaperEssay('4202312-1','Write about a campus event. <img onerror=alert(1)>')""")
 check("!document.querySelector('.essayEditor img')&&page==='write'")
 p.fill('#essay','A campus event.')
 ev('copyEssay()')
 check("copied.includes('A campus event.')")
 ev("""$('aiPaste').value=JSON.stringify({id:'wrong',score:3,content:'a',structure:'b',language:'c',edits:[],next:'d'});importEssay()""")
 check("stats().w===2")
 ev("""$('aiPaste').value=JSON.stringify({id:s.essayCopies[part].id,score:9,content:'<img src=x>',structure:'b',language:'c',edits:[],next:'d'});importEssay()""")
 check("stats().w===3&&s.papers['4202312-1writing']==='AI 9 / 15'&&!document.querySelector('#aiReview img')")
 ev("sysBack()")
 check("page==='exams'&&section==='writing'")
 ev("openPaper('4202312-1')")
 check("page==='write'&&currentReview(part)&&$('essay').value==='A campus event.'")
 assert not errors,errors
 print('PASS',apk.name,'CET4/6, lessons, persistence, simulated grading, offline errors, stale responses, revisions, progress, privacy, import, paper, translation, 4 widths')
 b.close()
