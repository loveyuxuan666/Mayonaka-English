package me.mayonaka.cet.community.local;
import android.content.Intent;
import android.graphics.*;
import android.net.Uri;
import android.webkit.JavascriptInterface;
import java.io.*;
import java.nio.file.Files;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.concurrent.Executors;
import java.util.concurrent.ExecutorService;
import org.json.*;

public final class SkinStore {
 static final int PICK=621;
 private static final ExecutorService worker=Executors.newSingleThreadExecutor();
 private final Main main;
 private final File root;
 private volatile boolean busy;
 SkinStore(Main main){
  this.main=main;
  root=new File(main.getFilesDir(),"skins-v1");
  root.mkdirs();
 }
 private static boolean valid(String id){return id!=null&&id.matches("[a-f0-9]{32}");}
 private static boolean erase(File dir){
  File[] files=dir.listFiles();
  if(files!=null)for(File f:files)if(!f.delete())return false;
  return dir.delete();
 }
 @JavascriptInterface public void choose(){
  main.runOnUiThread(()->{
   if(busy)return;
   busy=true;
   main.music.pause();
   Intent pick=new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
   try{main.startActivityForResult(pick,PICK);}
   catch(Exception e){notifyPage("","请使用系统文件管理器选择 ZIP");}
  });
 }
 private void notifyPage(String id,String error){
  main.runOnUiThread(()->{
   busy=false;
   if(!main.isDestroyed())main.web.evaluateJavascript("window.skinImported&&skinImported("+JSONObject.quote(id)+","+JSONObject.quote(error)+")",null);
  });
 }
 private static long verify(String name,byte[] raw)throws IOException{
  BitmapFactory.Options opt=new BitmapFactory.Options();
  opt.inJustDecodeBounds=true;
  BitmapFactory.decodeByteArray(raw,0,raw.length,opt);
  String ext=name.substring(name.lastIndexOf('.')+1);
  if(!("image/"+(ext.equals("jpg")?"jpeg":ext)).equals(opt.outMimeType))
   throw new IOException("图片格式与扩展名不一致");
  long size=(long)opt.outWidth*opt.outHeight;
  if(opt.outHeight<=0||opt.outWidth<=0||opt.outWidth>4096||opt.outHeight>4096||size>5000000L)
   throw new IOException("单图限 500 万像素，长边不超过 4096");
  opt.inJustDecodeBounds=false;opt.inSampleSize=4;
  Bitmap decoded=BitmapFactory.decodeByteArray(raw,0,raw.length,opt);
  if(decoded==null)throw new IOException("图片无法解码");
  decoded.recycle();return size;
 }
 void receive(Uri uri){
  if(uri==null){notifyPage("","");return;}
  if(!"content".equals(uri.getScheme())){notifyPage("","请从文件管理器选择 ZIP");return;}
  worker.execute(()->{
   File tmp=new File(root,"incoming");
   try{
    if(tmp.exists())erase(tmp);
    String[] dirs=root.list((d,n)->valid(n));
    if(dirs!=null&&dirs.length>=16){notifyPage("","最多保留 16 个主题包，请先移除一个");return;}
    if(!tmp.mkdir())throw new IOException();
    try(InputStream in=main.getContentResolver().openInputStream(uri)){
     if(in==null)throw new IOException();
     SkinZip.unpack(in,tmp,SkinStore::verify);
    }
    String id=UUID.randomUUID().toString().replace("-","");
    if(!tmp.renameTo(new File(root,id)))throw new IOException();
    notifyPage(id,"");
   }catch(Exception e){
    if(tmp.exists())erase(tmp);
    String reason=e.getMessage();
    notifyPage("",reason!=null&&reason.matches(".*[\\u4e00-\\u9fff].*")&&reason.length()<65?reason:"请检查 ZIP 是否完整、未加密且可读取");
   }
  });
 }
 @JavascriptInterface public String list(){
  JSONArray all=new JSONArray();
  File[] dirs=root.listFiles(d->valid(d.getName()));
  if(dirs!=null)for(File dir:dirs)try{
   String text=new String(Files.readAllBytes(new File(dir,"theme.json").toPath()),StandardCharsets.UTF_8);
   String[] images=dir.list((d,n)->SkinZip.ASSET.matcher(n).matches());
   String[] songs=dir.list((d,n)->SkinZip.SONG.matcher(n).matches());
   all.put(new JSONObject().put("songs",new JSONArray(Arrays.asList(songs))).put("id",dir.getName()).put("text",text).put("images",new JSONArray(Arrays.asList(images))).put("time",dir.lastModified()));
  }catch(Exception ignored){}
  return all.toString();
 }
 @JavascriptInterface public String image(String id,String name){
  if(!valid(id)||name==null||!SkinZip.ASSET.matcher(name).matches())return "";
  try{
   byte[] bytes=Files.readAllBytes(new File(new File(root,id),name).toPath());
   return Base64.getEncoder().encodeToString(bytes);
  }catch(IOException e){return "";}
 }
 @JavascriptInterface public void play(String id,String name,int volume,boolean play){
  if(!valid(id)||name==null||!SkinZip.SONG.matcher(name).matches())return;
  File song=new File(new File(root,id),name);
  main.runOnUiThread(()->main.music.update(-2,volume,play,song));
 }
 @JavascriptInterface public boolean remove(String id){
  return valid(id)&&erase(new File(root,id));
 }
}
