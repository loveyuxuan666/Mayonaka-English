package me.mayonaka.cet.community.local;
import android.app.*;
import android.content.*;
import android.net.Uri;
import android.os.*;
import android.view.*;
import android.webkit.*;
import android.security.keystore.*;
import android.widget.Toast;
import java.time.*;
import java.time.format.DateTimeFormatter;
import java.util.concurrent.*;
import java.security.KeyStore;
import java.util.Base64;
import javax.crypto.*;
import javax.crypto.spec.GCMParameterSpec;
import org.json.*;
import java.nio.charset.StandardCharsets;
public class Main extends Activity{
 SkinStore skins; Music music; WebView web; SharedPreferences prefs;
 static final String LOCAL="file:///android_asset/index.html",ALIAS="cet_mail_1";
 static final ExecutorService queue=Executors.newSingleThreadExecutor();
 @Override public void onCreate(Bundle state){
  super.onCreate(state);prefs=getSharedPreferences("night",0); web=new WebView(this);music=new Music(this);
  web.setBackgroundColor(0xff111019); android.widget.FrameLayout root=new android.widget.FrameLayout(this);root.addView(web,-1,-1);setContentView(root);
  if(Build.VERSION.SDK_INT>=35) root.setOnApplyWindowInsetsListener((v,in)->{
    android.graphics.Insets x=in.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());
    v.setPadding(x.left,x.top,x.right,x.bottom);return WindowInsets.CONSUMED;
  });
  WebSettings w=web.getSettings();w.setJavaScriptEnabled(true);w.setDomStorageEnabled(true);
  w.setAllowFileAccess(false);w.setAllowContentAccess(false);w.setBlockNetworkLoads(true);w.setTextZoom(100);
  web.setWebChromeClient(new WebChromeClient());
  web.setWebViewClient(new WebViewClient(){
    @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){return !LOCAL.equals(r.getUrl().toString());}
  });
  skins=new SkinStore(this);web.addJavascriptInterface(skins,"SkinFiles");
  web.addJavascriptInterface(new Bridge(),"Night");web.addJavascriptInterface(new EssayAI(this),"WritingAI");web.loadUrl(LOCAL);
 }
 @Override public void onBackPressed(){web.evaluateJavascript("typeof sysBack=='function'&&sysBack()",s->{if(!"true".equals(s))moveTaskToBack(true);});}
 @Override protected void onPause(){music.foreground=false;music.interrupt();web.onPause();super.onPause();}
 @Override protected void onResume(){super.onResume();music.foreground=true;if(web!=null)web.onResume();}
 @Override protected void onDestroy(){music.destroy();web.destroy();super.onDestroy();}
 static KeyStore store()throws Exception{KeyStore k=KeyStore.getInstance("AndroidKeyStore");k.load(null);return k;}
 static SecretKey key(String alias)throws Exception{
  KeyStore ks=store();
  if(ks.containsAlias(alias))return (SecretKey)ks.getKey(alias,null);
  KeyGenerator g=KeyGenerator.getInstance("AES","AndroidKeyStore");
  g.init(new KeyGenParameterSpec.Builder(alias,KeyProperties.PURPOSE_ENCRYPT|KeyProperties.PURPOSE_DECRYPT)
   .setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).build());
  return g.generateKey();
 }
 static String seal(String value)throws Exception{return seal(value,ALIAS);}
 static String seal(String value,String alias)throws Exception{
  Cipher c=Cipher.getInstance("AES/GCM/NoPadding");c.init(Cipher.ENCRYPT_MODE,key(alias));
  return Base64.getEncoder().encodeToString(c.getIV())+":"+Base64.getEncoder().encodeToString(c.doFinal(value.getBytes(StandardCharsets.UTF_8)));
 }
 static String unseal(String sealed)throws Exception{return unseal(sealed,ALIAS);}
 static String unseal(String sealed,String alias)throws Exception{
  String[] a=sealed.split(":");Cipher c=Cipher.getInstance("AES/GCM/NoPadding");
  c.init(Cipher.DECRYPT_MODE,key(alias),new GCMParameterSpec(128,Base64.getDecoder().decode(a[0])));
  return new String(c.doFinal(Base64.getDecoder().decode(a[1])),StandardCharsets.UTF_8);
 }
 String get(String key){return prefs.getString(key,"");}
 void info(String msg){runOnUiThread(()->Toast.makeText(this,msg,Toast.LENGTH_LONG).show());}
 void status(String msg){
  String t=LocalDateTime.now().format(DateTimeFormatter.ofPattern("MM-dd HH:mm"))+" · "+msg;
  prefs.edit().putString("status",t).apply();
  runOnUiThread(()->{if(!isDestroyed())web.evaluateJavascript("statusChanged("+JSONObject.quote(t)+")",null);});
 }
 @Override protected void onActivityResult(int req,int res,Intent intent){
  super.onActivityResult(req,res,intent);
  if(req==SkinStore.PICK){skins.receive(res==RESULT_OK&&intent!=null?intent.getData():null);return;}
  if(req>=402&&req<=444&&res==RESULT_OK&&intent!=null)music.bind(req-400,intent);
  if(req==19&&res==RESULT_OK&&intent!=null){
   if(intent.hasExtra("essayTopic")){
    String open="beginPaperEssay("+JSONObject.quote(intent.getStringExtra("id"))+","+JSONObject.quote(intent.getStringExtra("essayTopic"))+")";
    web.post(()->web.evaluateJavascript(open,null));return;
   }
   String js="recordPaper("+JSONObject.quote(intent.getStringExtra("id"))+","+JSONObject.quote(intent.getStringExtra("part"))+","+JSONObject.quote(intent.getStringExtra("marks"))+")";
   web.post(()->web.evaluateJavascript(js,null));
  }
 }
 public final class Bridge{
  private volatile int position=-1;
  @JavascriptInterface public int songTime(){
   runOnUiThread(()->{
    try{position=music.active>=2&&music.prepared&&music.desired?music.player.getCurrentPosition():-1;}
    catch(IllegalStateException ignored){position=-1;}
   });
   return position;
  }
  @JavascriptInterface public void music(int slot,int volume,boolean play){runOnUiThread(()->music.update(slot,volume,play));}
  @JavascriptInterface public String songTitle(int slot){return slot>=2&&slot<=44?get("title"+slot):"";}
  @JavascriptInterface public void chooseSong(int slot){runOnUiThread(()->music.choose(slot));}
  @JavascriptInterface public void unbindSong(int slot){runOnUiThread(()->music.bind(slot,null));}
  @JavascriptInterface public void paper(String id,String part){runOnUiThread(()->startActivityForResult(new Intent(Main.this,Paper.class).putExtra("id",id).putExtra("part",part),19));}
  @JavascriptInterface public void open(String url){
   Uri u=Uri.parse(url);String host=u.getHost();
   if("https".equals(u.getScheme())&&("cet.neea.edu.cn".equals(host)||"github.com".equals(host)||"www.youtube.com".equals(host)||"https://www.kimi.com/help/features/scheduled-tasks".equals(url)
     ||"https://www.codebuddy.cn/docs/workbuddy/From-Beginner-to-Expert-Guide/Function-Description/Automation-Guide".equals(url)
     ||"https://www.doubao.com/chat/".equals(url)||"https://www.deepseek.com/".equals(url)
     ||"https://help.mail.qq.com/detail/106/985".equals(url)||"https://help.openai.com/en/articles/20001732-set-up-and-use-your-dots-email".equals(url)
     ||"https://www.bilibili.com/video/BV1dL2LBnENE/".equals(url)
     ||"https://www.bilibili.com/video/BV14CGW65Ehu/".equals(url)
     ||"https://www.bilibili.com/video/BV1RP411n7nM/".equals(url)))
    runOnUiThread(()->{try{startActivity(new Intent(Intent.ACTION_VIEW,u));}catch(Exception e){info("请安装浏览器");}});
  }
  @JavascriptInterface public void copy(String text){runOnUiThread(()->getSystemService(ClipboardManager.class).setPrimaryClip(ClipData.newPlainText("真夜英语",text)));}
  @JavascriptInterface public void plan(String times){
   if(!times.isEmpty()&&!times.matches("((([01][0-9]|2[0-3]):[0-5][0-9]|休) ){6}(([01][0-9]|2[0-3]):[0-5][0-9]|休)"))return;
   prefs.edit().putString("plan",times).apply();Reminder.schedule(Main.this);
   if(!times.isEmpty()&&Build.VERSION.SDK_INT>=33)runOnUiThread(()->requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"},31));
  }
  private final String[] fields={"name","dot","qq","gmail","url","minutes","review","tone"};
  @JavascriptInterface public String config(){
   JSONObject j=new JSONObject();try{
    for(String k:fields)j.put(k,get(k));
    j.put("mode",prefs.getString("mode","copy")).put("hasCode",prefs.contains("code")).put("hasToken",prefs.contains("token")).put("status",prefs.getString("status","默认仅本机 · 不自动发送"));
   }catch(Exception ignored){}return j.toString();
  }
  @JavascriptInterface public String configure(String input){
   try{
    JSONObject j=new JSONObject(input);
    String name=j.getString("name"),mode=j.getString("mode"),review=j.getString("review"),minutes=j.getString("minutes"),tone=j.getString("tone");
    if(!mode.matches("copy|dot|dotAuto|direct|manual|server"))return "请选择汇报方式";
    if(!name.matches("[\\p{L}\\p{N} _·-]{1,18}")||name.trim().isEmpty())return "昵称请用 1–18 个文字、数字或短横线";
    if(!review.matches("([01][0-9]|2[0-3]):[0-5][0-9]")||!minutes.matches("10|15|20|30")||!tone.matches("gentle|direct|brief"))return "请检查监督偏好";
    boolean dotMode=DotMail.toDot(mode),relay=mode.equals("server"),smtp=mode.equals("direct")||mode.equals("dotAuto");
    String dot=dotMode?j.getString("dot"):"",gmail=mode.equals("manual")||mode.equals("direct")?j.getString("gmail"):"";
    String qq=smtp||mode.equals("manual")?j.getString("qq"):"";
    String url=relay?j.getString("url").replaceAll("/+$",""):"";
    if(dotMode&&!DotMail.valid(dot))return "请从 Dot 资料页复制完整的 dotmail.com 邮箱";
    if((mode.equals("manual")||mode.equals("direct"))&&!Transport.email(gmail,"gmail"))return "请检查 Gmail 地址";
    if((smtp||!qq.isEmpty())&&!Transport.email(qq,"qq"))return "请检查 QQ 邮箱地址";
    if(mode.equals("dotAuto")&&!j.optBoolean("matchesLogin",false))return "请确认发件 QQ 邮箱就是 ChatGPT 登录邮箱";
    if(DotMail.automatic(mode)&&!j.optBoolean("allowAuto",false))return "请确认每组练习结束后自动汇报";
    SharedPreferences.Editor e=prefs.edit().remove("code").remove("token");
    if(smtp){
     String code=j.getString("code");
     if(!code.isEmpty()&&!code.matches("[A-Za-z0-9]{16}"))return "QQ 邮箱授权码应为 16 位字母或数字";
     String val=code.isEmpty()&&get("qq").equals(qq)?get("code"):code.isEmpty()?"":seal(code);
     if(val.isEmpty())return "请填写 QQ 邮箱 SMTP 授权码";
     e.putString("code",val);
    }
    if(relay){
     if(!url.matches("https://[a-zA-Z0-9.-]+(:[0-9]{1,5})?"))return "请填写 HTTPS 服务器地址，不带路径";
     String token=j.getString("token");
     if(!token.isEmpty()&&!token.matches("[A-Za-z0-9_\\-]{32,160}"))return "请检查设备令牌";
     String val=token.isEmpty()&&get("url").equals(url)?get("token"):token.isEmpty()?"":seal(token);
     if(val.isEmpty())return "请输入自己服务器的设备令牌";e.putString("token",val);
    }
    e.putString("name",name).putString("minutes",minutes).putString("tone",tone).putString("review",review)
     .putString("mode",mode).putString("dot",dot).putString("gmail",gmail).putString("qq",qq).putString("url",url)
     .putString("revision",java.util.UUID.randomUUID().toString()).putString("status",DotMail.automatic(mode)?"已保存 · 等待下次汇报":"手动模式 · 不自动发送").apply();
    return "";
   }catch(Exception e){return "保存失败，请检查填写内容和设备密钥库";}
  }
  @JavascriptInterface public void clear(){
   SharedPreferences.Editor e=prefs.edit();
   for(String key:fields)e.remove(key);
   e.remove("code").remove("token").remove("mode").remove("status").remove("revision").apply();
   try{store().deleteEntry(ALIAS);}catch(Exception ignored){}
  }
  @JavascriptInterface public void share(String text){
   runOnUiThread(()->{
    try{startActivity(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT,text),"选择自己的 Dot 对话"));}
    catch(Exception ex){info("没有可用的分享应用，请复制文本");}
   });
  }
  @JavascriptInterface public void compose(String body){
   boolean dotMode=DotMail.toDot(get("mode"));
   String recipient=get(dotMode?"dot":"gmail");
   if(!(dotMode?DotMail.valid(recipient):Transport.email(recipient,"gmail"))){info("请先检查收件地址");return;}
   runOnUiThread(()->{
    String subject="真夜英语 "+LocalDate.now()+" · "+(body.startsWith("请帮我设置")?"学习监督设置":"今日进度");
    Intent m=new Intent(Intent.ACTION_SENDTO,Uri.parse("mailto:"+recipient+"?subject="+Uri.encode(subject)+"&body="+Uri.encode(body)));
    m.putExtra(Intent.EXTRA_EMAIL,new String[]{recipient});m.putExtra(Intent.EXTRA_SUBJECT,subject);m.putExtra(Intent.EXTRA_TEXT,body);
    try{startActivity(Intent.createChooser(m,dotMode?"请使用 ChatGPT 登录邮箱发信":"选择邮件应用"));}
    catch(Exception no){info("请安装邮件客户端，或复制进度后发送");}
   });
  }
  @JavascriptInterface public void sync(String data,String body,boolean force){
   String revision=get("revision"),mode=get("mode");
   if(!DotMail.automatic(mode)||revision.isEmpty())return;
   boolean smtp=!mode.equals("server");
   String sender=get("qq"),recipient=get(DotMail.toDot(mode)?"dot":"gmail"),url=get("url"),sealed=get(smtp?"code":"token");
   status("发送中…");
   queue.execute(()->{
    if(!revision.equals(get("revision")))return;
    String result;
    try{
     String value=unseal(sealed);
     if(smtp)Transport.send(sender,recipient,value,body);else Transport.post(url,value,data);
     result=smtp?"QQ 邮件服务器已接收，收件状态未知":"私人服务器已接收，Dot 读取状态未知";
    }catch(Exception ex){
     String reason=String.valueOf(ex.getMessage());
     result=reason.equals("auth")?"QQ 拒绝认证，请检查授权码与 SMTP":reason.equals("token")?"服务器拒绝令牌":smtp?"发信未确认，请检查网络和收件地址":"同步未确认，请检查地址、证书和网络";
    }
    if(revision.equals(get("revision")))status(result);
   });
  }

 }
}
