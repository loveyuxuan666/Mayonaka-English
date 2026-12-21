package me.mayonaka.cet.community.local;
import android.app.*;
import android.content.*;
import android.webkit.*;
import android.widget.*;
import android.view.*;
import android.os.*;
import android.graphics.Color;
import org.json.*;
public class Paper extends Activity{
 WebView view;
 String url,part,id;
 boolean ready=false,scored=false;
 TextView title;
 Button submit;
 int dp(int n){return Math.round(n*getResources().getDisplayMetrics().density);}
 void msg(String s){Toast.makeText(this,s,Toast.LENGTH_LONG).show();}
 public void onCreate(Bundle b){
  super.onCreate(b);
  id=getIntent().getStringExtra("id");part=getIntent().getStringExtra("part");
  if(id==null||!id.matches("[46]20[2][3-6](06|12)-[123]")||part==null||!part.matches("listening|banked|matching|careful|writing|translation")){finish();return;}
  url="https://eol.nju.edu.cn/cet"+id.charAt(0)+"/papers/"+id.substring(1)+".html";
  LinearLayout page=new LinearLayout(this);page.setOrientation(LinearLayout.VERTICAL);
  if(Build.VERSION.SDK_INT>=35)page.setOnApplyWindowInsetsListener((v,i)->{
    android.graphics.Insets a=i.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());v.setPadding(a.left,a.top,a.right,a.bottom);return WindowInsets.CONSUMED;
  });
  LinearLayout head=new LinearLayout(this);head.setGravity(Gravity.CENTER_VERTICAL);page.addView(head,-1,dp(60));
  Button back=new Button(this);back.setText("返回");back.setOnClickListener(v->onBackPressed());head.addView(back,dp(68),-2);
  title=new TextView(this);title.setText("加载南京大学真题页…");title.setTextColor(Color.WHITE);head.addView(title,new LinearLayout.LayoutParams(0,-2,1f));
  submit=new Button(this);submit.setText("交卷");submit.setEnabled(false);submit.setOnClickListener(v->grade());head.addView(submit,dp(88),-2);
  view=new WebView(this);page.addView(view,new LinearLayout.LayoutParams(-1,0,1f));setContentView(page);
  WebSettings s=view.getSettings();s.setAllowContentAccess(false);s.setAllowFileAccess(false);s.setJavaScriptEnabled(true);
  s.setDomStorageEnabled(false);s.setBuiltInZoomControls(true);s.setDisplayZoomControls(false);
  view.setWebViewClient(new WebViewClient(){
   @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){return !r.getUrl().toString().equals(url);}
   @Override public void onReceivedError(WebView v,WebResourceRequest r,WebResourceError err){if(r.isForMainFrame()){title.setText("加载失败，请联网重试");ready=false;}}
   @Override public void onPageFinished(WebView v,String loaded){
    if(!loaded.equals(url)||ready)return;
    boolean subjective=part.equals("translation")||part.equals("writing");
    v.evaluateJavascript("(()=>{let p=document.getElementById('"+part+"');if(!p)return false;document.querySelectorAll('.part,.topbar,.submitbar').forEach(e=>{if(e!==p)e.style.display='none'});p.querySelectorAll('[data-ans]').forEach(q=>{let list=q.querySelector('select');if(!q.dataset.ans||(list&& !Array.from(list.options).some(o=>o.value===q.dataset.ans))){q.setAttribute('data-ans','');q.querySelectorAll('select,input').forEach(e=>e.disabled=true);q.append('（题源缺选项或答案，本题不评分）')}});window.scrollTo(0,0);return true})()",ok->{
     if(!"true".equals(ok)){title.setText("题源不可用，请稍后重试");return;}
     title.setText("南京大学 · CET-"+id.charAt(0)+"\n"+id.substring(1,5)+"."+id.substring(5,7)+" 第"+id.charAt(8)+"套");ready=true;
     if(subjective)submit.setText(part.equals("writing")?"去写作":"已自评");submit.setEnabled(true);
    });
   }
  });view.loadUrl(url);
 }
 void grade(){
  if(!ready)return;
  if(scored){finish();return;}
  if(part.equals("translation")){record("S");finish();return;}
  if(part.equals("writing")){
   submit.setEnabled(false);
   view.evaluateJavascript("document.querySelector('#writing .passage')?.innerText.trim() || ''",value->{
    submit.setEnabled(true);
    try{
     Object text=new JSONTokener(value).nextValue();
     if(text instanceof String&&!text.toString().isEmpty()&&text.toString().length()<=3000){
      setResult(RESULT_OK,new Intent().putExtra("id",id).putExtra("essayTopic",text.toString()));
      finish();return;
     }
    }catch(Exception ignored){}
    msg("未能提取题目，请重新打开真题");
   });
   return;
  }
  submit.setEnabled(false);
  String script="(()=>{const p=document.getElementById('"+part+"');const r=[...p.querySelectorAll('[data-ans]')].map(q=>{const a=q.dataset.ans,c=q.querySelector('input:checked,select')?.value;return !a?'x':!c?'-':a===c?'1':'0'}).join('');if(/[01]/.test(r))checkAll();return r})()";
  view.evaluateJavascript(script,result->{
   submit.setEnabled(true);String z=result.replace("\"","");
   if(!z.matches("[x10-]{1,25}")||!z.matches(".*[01].*")){msg("请先作答。无参考答案的题目不计分。");return;}
   int n=z.replaceAll("[^01]","").length(),y=z.replaceAll("[^1]","").length();
   record(z);title.setText("已答 "+n+" 题 · 对 "+y+" 题\n可滚动查看订正");submit.setText("完成");
  });
 }
 void record(String z){scored=true;setResult(RESULT_OK,new Intent().putExtra("id",id).putExtra("part",part).putExtra("marks",z));}
 public void onBackPressed(){if(ready&&!scored&&!"writing".equals(part))new AlertDialog.Builder(this).setMessage("这次真题尚未交卷，退出会丢失本页答案。").setNegativeButton("继续练习",null).setPositiveButton("退出",(d,w)->finish()).show();else finish();}
 public void onPause(){view.onPause();super.onPause();}
 public void onResume(){super.onResume();if(view!=null)view.onResume();}
 public void onDestroy(){if(view!=null)view.destroy();super.onDestroy();}
}
