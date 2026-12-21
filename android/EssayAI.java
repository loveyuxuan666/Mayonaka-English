package me.mayonaka.cet.community.local;
import android.app.AlertDialog;
import android.content.*;
import android.net.Uri;
import android.text.InputType;
import android.view.*;
import android.webkit.JavascriptInterface;
import android.widget.*;
import java.io.*;
import java.net.*;
import java.util.concurrent.atomic.AtomicBoolean;
import javax.net.ssl.HttpsURLConnection;
import org.json.*;
import static java.nio.charset.StandardCharsets.UTF_8;

public final class EssayAI {
 private final Main main;
 private final SharedPreferences prefs;
 private final AtomicBoolean busy=new AtomicBoolean();
 private static final String ALIAS="cet_essay_1";
 public EssayAI(Main main){
  this.main=main;
  prefs=main.getSharedPreferences("essay",Context.MODE_PRIVATE);
 }
 @JavascriptInterface public boolean ready(){return prefs.contains("api");}
 @JavascriptInterface public void settings(){main.runOnUiThread(this::showSettings);}
 private void showSettings(){
  if(main.isFinishing()||main.isDestroyed())return;
  LinearLayout form=new LinearLayout(main);
  form.setOrientation(LinearLayout.VERTICAL);
  int pad=(int)(22*main.getResources().getDisplayMetrics().density);
  form.setPadding(pad,0,pad,0);
  EditText input=new EditText(main);
  input.setSingleLine(true);
  input.setInputType(InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_VARIATION_PASSWORD);
  input.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO);
  input.setSaveEnabled(false);
  input.setHint(ready()?"已设置 · 在此粘贴新密钥":"在此粘贴 API Key");
  form.addView(input);
  Button link=new Button(main);
  link.setText("前往 DeepSeek 创建密钥 ↗");
  link.setOnClickListener(v->{
   try{main.startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse("https://platform.deepseek.com/api_keys")));}
   catch(ActivityNotFoundException e){main.info("请在浏览器打开 platform.deepseek.com/api_keys");}
  });
  form.addView(link);
  AlertDialog.Builder builder=new AlertDialog.Builder(main).setTitle("写作评分 · DeepSeek")
    .setMessage("密钥加密保存在本机。每次主动评分会将题目和作文发给 DeepSeek，按你的 API 账户用量计费。请勿填写邮箱授权码或登录密码。")
    .setView(form).setNegativeButton("取消",null).setPositiveButton("保存",null);
  if(ready())builder.setNeutralButton("移除密钥",(d,w)->{
   prefs.edit().remove("api").apply();
   try{Main.store().deleteEntry(ALIAS);}catch(Exception ignored){}
   refresh("已移除写作密钥");
  });
  AlertDialog dialog=builder.create();
  dialog.getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
  dialog.show();
  dialog.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(v->{
   String key=input.getText().toString().trim();
   if(!key.matches("sk-[A-Za-z0-9_-]{12,240}")){input.setError("请粘贴完整的 DeepSeek API Key");return;}
   try{
    prefs.edit().putString("api",Main.seal(key,ALIAS)).apply();
    input.setText("");dialog.dismiss();refresh("密钥已保存，点击评分时验证");
   }catch(Exception e){main.info("加密保存失败，请检查设备密钥库");}
  });
 }
 private void refresh(String msg){
  main.info(msg);
  main.web.evaluateJavascript("refreshEssaySettings()",null);
 }
 @JavascriptInterface public void grade(String token,String rubric,String text){
  if(token==null||!token.matches("[0-9-]{1,50}"))return;
  if(text==null||text.length()>24000||rubric==null||rubric.length()>3000){reply(token,"","请缩短作文后重试");return;}
  if(!busy.compareAndSet(false,true)){reply(token,"","上一份作文仍在评分中");return;}
  new Thread(()->{
   try{
    String key;
    try{key=Main.unseal(prefs.getString("api",""),ALIAS);}
    catch(Exception e){reply(token,"","无法读取密钥，请在 AI 设置中重新保存");return;}
    JSONObject body=new JSONObject().put("model","deepseek-flash")
      .put("thinking",new JSONObject().put("type","disabled"))
      .put("response_format",new JSONObject().put("type","json_object"))
      .put("max_tokens",2304).put("stream",false)
      .put("messages",new JSONArray()
        .put(new JSONObject().put("role","system").put("content",rubric))
        .put(new JSONObject().put("role","user").put("content",text)));
    request(token,key,body.toString().getBytes(UTF_8));
   }catch(SocketTimeoutException e){reply(token,"","评分超时，请稍后重试");}
   catch(IOException e){reply(token,"","连接失败，请检查网络后重试");}
   catch(Exception e){reply(token,"","未收到完整批改，请稍后重试");}
   finally{busy.set(false);}
  },"essay-review").start();
 }
 private void request(String token,String key,byte[] body)throws Exception{
  HttpsURLConnection c=(HttpsURLConnection)new URL("https://api.deepseek.com/chat/completions").openConnection();
  try{
   c.setConnectTimeout(12000);c.setReadTimeout(65000);c.setInstanceFollowRedirects(false);
   c.setUseCaches(false);c.setDoOutput(true);c.setRequestMethod("POST");
   c.setRequestProperty("Content-Type","application/json");
   c.setRequestProperty("Authorization","Bearer "+key);
   c.setFixedLengthStreamingMode(body.length);
   try(OutputStream out=c.getOutputStream()){out.write(body);}
   int status=c.getResponseCode();
   if(status!=200){
    reply(token,"",status==401||status==403?"密钥无效或无权限，请检查 AI 设置":
      status==402?"DeepSeek API 余额不足，可改用其他助手":
      status==429?"请求过于频繁，请稍后再试":"评分服务暂不可用 ("+status+")");
    return;
   }
   ByteArrayOutputStream data=new ByteArrayOutputStream();
   try(InputStream in=c.getInputStream()){
    byte[] buf=new byte[4096];int n;
    while((n=in.read(buf))!=-1){
     if(data.size()+n>131072)throw new JSONException("size");
     data.write(buf,0,n);
    }
   }
   JSONObject result=new JSONObject(data.toString("UTF-8")).getJSONArray("choices").getJSONObject(0);
   if(!"stop".equals(result.optString("finish_reason")))throw new JSONException("stop");
   reply(token,result.getJSONObject("message").getString("content"),"");
  }finally{c.disconnect();}
 }
 private void reply(String token,String content,String error){
  String js="essayResult("+JSONObject.quote(token)+","+JSONObject.quote(content)+","+JSONObject.quote(error)+")";
  main.runOnUiThread(()->{
   if(!main.isDestroyed()&&Main.LOCAL.equals(main.web.getUrl()))main.web.evaluateJavascript(js,null);
  });
 }
}
