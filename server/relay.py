"""Private single-user progress relay. Run behind an HTTPS reverse proxy."""
import os,json,sqlite3,sys,ssl,smtplib,secrets,re
from datetime import datetime,timedelta,timezone,date
from email.message import EmailMessage
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from contextlib import closing

DB=os.environ.get("DB","progress.db")
TZ=timezone(timedelta(hours=8))
def today():return datetime.now(TZ).date()
def db():
 c=sqlite3.connect(DB,timeout=5,isolation_level=None)
 c.execute("create table if not exists day(d text primary key,n integer,payload text,sent integer default 0)")
 return c
LABELS=dict(V="词汇",L="听力",R="阅读",listening="真题听力",banked="真题选词",matching="真题匹配",careful="真题仔细阅读")
def require(v):
 if not v:raise ValueError("invalid")
def validate(p):
 require(set(p)=={"date","goal","levels"} and type(p["goal"])==int and p["goal"] in (10,20,30))
 require(abs((date.fromisoformat(p["date"])-today()).days)<=1 and set(p["levels"])=={"4","6"})
 n=0
 for t in p["levels"].values():
  require(set(t)=={"n","y","w","stage","errors","t"})
  require(all(type(t[k])==int and 0<=t[k]<=50000 for k in t if k!="t"))
  require(t["stage"]<=43 and set(t["t"])<=set(LABELS))
  for pair in t["t"].values():
   require(type(pair)==list and len(pair)==2 and all(type(i)==int for i in pair) and 0<=pair[0]<=pair[1])
  require([sum(z[i] for z in t["t"].values()) for i in range(2)]==[t["y"],t["n"]])
  n+=t["n"]+t["w"]
 return n
def put(p):
 n=validate(p)
 with closing(db()) as c:
  c.execute("INSERT INTO day(d,n,payload) VALUES(?,?,?) ON CONFLICT(d) DO UPDATE SET n=excluded.n,payload=excluded.payload WHERE excluded.n>=day.n",(p["date"],n,json.dumps(p)))
  c.execute("DELETE FROM day WHERE d<?",((today()-timedelta(days=90)).isoformat(),))
class API(BaseHTTPRequestHandler):
 def answer(self,status):
  msg=b'{"ok":true}' if status==200 else b'{"ok":false}'
  self.send_response(status);self.send_header("Content-Type","application/json");self.send_header("Content-Length",str(len(msg)));self.end_headers();self.wfile.write(msg)
 def do_POST(self):
  if self.path!="/v1/progress":return self.answer(404)
  if not secrets.compare_digest(self.headers.get("Authorization","").encode(),"Bearer ".encode()+self.server.token.encode()):return self.answer(401)
  try:
   self.connection.settimeout(10)
   n=int(self.headers.get("Content-Length","0"))
   require(0<n<=8192)
   put(json.loads(self.rfile.read(n)))
  except (ValueError,TypeError,AttributeError,KeyError,OverflowError):return self.answer(400)
  self.answer(200)
 def log_message(self,*a):pass
def render(p):
 t=[f'真夜英语 {p["date"]} · 截至最后同步',f'今日练习 {sum(a["n"]+a["w"] for a in p["levels"].values())}/{p["goal"]}']
 for l,a in p["levels"].items():
  t.append(f'CET-{l} · 过关 {a["stage"]}/43，待复习 {a["errors"]}，客观题答对 {a["y"]}/{a["n"]}，写译自评 {a["w"]}')
  for k,(y,n) in a['t'].items():t.append(f'{LABELS[k]} 答对 {y}/{n}')
 return '\n'.join(t)
def send():
 a,b,password=[os.environ[k] for k in ['QQ_FROM','GMAIL_TO','QQ_CODE']]
 require(bool(re.fullmatch(r'[\w.+-]+@qq\.com',a,re.ASCII) and re.fullmatch(r'[\w.+-]+@gmail\.com',b,re.ASCII)))
 with closing(db()) as c:
  c.execute("BEGIN IMMEDIATE")
  row=c.execute("SELECT payload FROM day WHERE d=? AND sent=0",(str(today()),)).fetchone()
  if not row:return
  m=EmailMessage();m['From']=a;m['To']=b;m["Subject"]="真夜英语 "+str(today());m.set_content(render(json.loads(row[0])))
  with smtplib.SMTP_SSL('smtp.qq.com',465,timeout=15,context=ssl.create_default_context()) as client:
   client.login(a,password);client.send_message(m)
  c.execute("UPDATE day SET sent=1 WHERE d=?",(str(today()),));c.commit()
if __name__=="__main__":
 os.umask(0o077)
 if sys.argv[1:] == ["report"]:send()
 else:
  token=os.environ['SYNC_TOKEN']
  require(re.fullmatch('[A-Za-z0-9_-]{32,160}',token))
  http=ThreadingHTTPServer(('127.0.0.1',8787),API);http.token=token;http.serve_forever()
