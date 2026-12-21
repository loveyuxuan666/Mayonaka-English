"""No mail is sent. Native file and account APIs are simulated for browser tests."""
from pathlib import Path
import hashlib,subprocess,json,zipfile
from playwright.sync_api import sync_playwright
base=Path(__file__).resolve().parent
out=base/'outputs'
tmp=base/'tmp'/'test'
tmp.mkdir(exist_ok=True,parents=True)
apk=out/'Mayonaka-English.apk'
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
with zipfile.ZipFile(apk) as z:
 assert z.testzip() is None
 names=z.namelist()
 assert sum(n.endswith('.mp3') for n in names)==5943
 assert not any(n.startswith('assets/music/') or n.endswith(('songbook.js','.ncm','.lrc','.pem','.p12','.db','signing.txt')) for n in names)
 for n in names:
  if n.startswith('assets/'):
   assert z.read(n)==(base/'app'/n[7:]).read_bytes()
   if n.endswith(('.js','.html','.css','.jpg','.png')):z.extract(n,tmp)
   if n.endswith(('.js','.html','.css')):assert not any(x in z.read(n).decode('utf8') for x in ('songbook','40 首','原曲'))
 assert not any(n.startswith(('assets/art/','assets/reactions/')) for n in names)
print('PASS public assets, 5943 audio files, music and lyrics absent')
f=tmp/'Check.java'
f.write_text('''package me.mayonaka.cet.community.local;
class Check {
 public static void main(String[] args){
  for(String email:new String[]{"my-dot@dotmail.com","me.2@teams-1234.dotmail.com","s@dotmail.com"})
   if(!DotMail.valid(email))throw new Error(email);
  for(String email:new String[]{"@dotmail.com","name@gmail.com","a@.dotmail.com","a@dotmail.com.xx","x..z@dotmail.com","dot@dotmail.com\\\\n","abc;def@dotmail.com"})
   if(DotMail.valid(email))throw new Error(email);
  if(DotMail.automatic("dot")||DotMail.automatic("copy")||!DotMail.automatic("dotAuto"))throw new Error();
 }
}''',encoding='utf8')
subprocess.run(['javac','-d',str(tmp),str(f),str(base/'android/DotMail.java')],check=True)
subprocess.run(['java','-cp',str(tmp),'me.mayonaka.cet.community.local.Check'],check=True)
print('PASS native personal and workspace addresses, manual/automatic mode rules')
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge',headless=True,args=['--disable-gpu'])
 p=b.new_page(viewport={'width':412,'height':862},is_mobile=True,has_touch=True)
 p.set_default_timeout(3600)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('dialog',lambda d:d.accept())
 p.add_init_script("""window.cfg={};window.sent=[];window.Night={
 config(){return JSON.stringify(cfg)},configure(j){const c=JSON.parse(j);if(c.mode==='dotAuto'&&!c.code)return '请输入授权码';
 const {code,token,...rest}=c;cfg={...rest,status:'已设置',hasCode:!!code,hasToken:!!token};return ''},
 clear(){cfg={}},copy(t){window.copied=t},share(t){window.shared=t},plan(t){window.reminder=t},compose(t){window.mail=t},
 open(url){window.dest=url},music(slot){window.slot=slot},songTitle(){return window.myTitle||''},sync(...args){sent.push(args)}
 }""")
 ev=p.evaluate
 def click(sel):p.locator(sel).first.click()
 def shot(name):
  ev("document.getElementById('notice').style.display='none'")
  p.wait_for_timeout(300)
  p.screenshot(path=str(out/('Dot-'+name+'.png')))
 p.goto((tmp/'assets/index.html').as_uri())
 assert ev("page==='home'&&trackNo()===0")
 shot('home')
 click('.tuneIn')
 assert p.get_by_text("原创纯音乐",exact=True).count()==1
 ev("nextRecord(1);window.myTitle='本机音频';nextRecord(1)")
 assert ev("trackNo()===s.theme+2")
 ev("go('user')")
 shot('user')
 p.get_by_text("国内助手推荐",exact=True).click()
 assert p.get_by_text("仅推荐，并非宣传",exact=True).is_visible()
 assert p.locator('.helper').count()==4
 shot('recommend')
 for i in range(4):
  p.locator('.helper .pill').nth(i).click()
  assert ev("copied.length>60&&!copied.includes('Gmail')&&!copied.includes('dotmail')&&sent.length===0")
  p.locator('.helper .text').nth(i).click()
  assert ev("dest===dotSites["+str(i)+"][3]")
  assert ev("dest") in (base/'android/Main.java').read_text(encoding='utf8')
 ev("go('user')");click('.dotEntry');shot('report')
 click('button[onclick="copy(promptText())"]')
 assert ev("copied.includes('CET-4')&&copied.includes('22:00')&&sent.length===0")
 click('button[onclick="sendReview()"]')
 assert ev("shared.includes('今日累计')&&sent.length===0")
 ev("go('settings')")
 for mode in ['dot','direct','manual','server','copy','dotAuto']:
  p.select_option('#mode',mode)
  for sel,expected in [('#code',mode in ['direct','dotAuto']),('#owner',mode=='dotAuto'),('#token',mode=='server'),('#allow',mode in ['server','direct','dotAuto']),('#dot',mode in ['dot','dotAuto'])]:
   assert p.locator(sel).is_visible()==expected,(mode,sel)
 p.fill('#name','星星');p.fill('#dot','study@dotmail.com');p.fill('#qq','test@qq.com')
 p.fill('#review','21:10');p.select_option('#tone','brief');p.select_option('#minutes','20')
 click('button[onclick="configure()"]');assert ev("page==='settings'")
 p.check('#matchesLogin');click('button[onclick="configure()"]');assert ev("page==='settings'")
 p.check('#allowAuto');click('button[onclick="configure()"]');assert ev("page==='settings'")
 p.fill('#code','demoOnly2026test')
 click('button[onclick="configure()"]')
 assert ev("page==='report'&&sent.length===0&&promptText().includes('21:10')&&promptText().includes('20 分钟')&&!promptText().includes('Gmail')")
 ev("go('home');start(0);beginQuiz();for(let i=0;i<10;i++){answer(0);next()}")
 assert ev("sent.length===1&&!sent[0][2]&&JSON.parse(sent[0][0]).levels[4].n===10&&sent[0][1].includes('简短直接')")
 assert ev("!JSON.stringify([sent,localStorage]).includes('demoOnly')&&!JSON.stringify(sent).includes('@')")
 ev("go('report')");click('button[onclick="sendReview()"]')
 assert ev('sent.length===2&&sent[1][2]')
 ev("go('plan')");p.fill('#times','19:00 19:00 19:30 休 休 14:30 16:30');p.check('#enabled');click('button[onclick="savePlan()"]')
 assert ev("reminder===s.times&&sent.length===2")
 ev("go('settings')")
 p.select_option('#mode','dot')
 click('button[onclick="configure()"]')
 click('button[onclick="sendReview()"]')
 assert ev("mail.includes('复盘')&&sent.length===2")
 ev("go('settings');clearCfg();sync()")
 assert ev("sent.length===2&&config().mode==='copy'&&s.enabled&&count()===10")
 for w,h in [(320,680),(360,760),(412,862),(430,916)]:
  p.set_viewport_size({'width':w,'height':h})
  for dest in ['home','radio','user','report','dotHelp','plan','album','skins','settings']:
   assert ev("()=>{go('"+dest+"');return document.body.scrollWidth<=innerWidth}"),(w,dest)
  p.select_option('#mode','dotAuto')
  assert ev("document.body.scrollWidth<=innerWidth")
  if w==412:shot('setup')
 assert not errors,errors
 print('PASS 4 recommendations, 6 modes, manual, consent, automatic, reminder, clear, local songs, 4 widths')
 b.close()
