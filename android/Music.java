package me.mayonaka.cet.community.local;
import android.app.Activity;
import android.content.*;
import android.content.res.AssetFileDescriptor;
import android.database.Cursor;
import android.media.*;
import android.net.Uri;
import android.provider.OpenableColumns;
import org.json.JSONObject;

// Playback lives only while the local activity is in the foreground.
final class Music {
 final Main a;
 final AudioManager manager;
 final AudioAttributes attributes=new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA).setContentType(AudioAttributes.CONTENT_TYPE_MUSIC).build();
 final AudioFocusRequest focus;
 MediaPlayer player;
 int active=-1;
 java.io.File packTrack;
 boolean prepared,desired,foreground,hasFocus;
 float gain;
 final BroadcastReceiver unplug=new BroadcastReceiver(){
   @Override public void onReceive(Context c,Intent i){interrupt();}
 };
 Music(Main main){
  a=main;manager=a.getSystemService(AudioManager.class);
  focus=new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN).setAudioAttributes(attributes)
    .setOnAudioFocusChangeListener(change->{if(change<0&&hasFocus)interrupt();}).build();
  IntentFilter f=new IntentFilter(AudioManager.ACTION_AUDIO_BECOMING_NOISY);
  if(android.os.Build.VERSION.SDK_INT>=33)a.registerReceiver(unplug,f,Context.RECEIVER_NOT_EXPORTED);else a.registerReceiver(unplug,f);
 }
 void event(String value){
  if(!a.isDestroyed())a.web.evaluateJavascript("window.musicEvent && musicEvent("+JSONObject.quote(value)+")",null);
 }
 void interrupt(){if(desired){pause();event("pause");}}
 void pause(){
  desired=false;
  if(player!=null&&prepared)player.pause();
  if(hasFocus){hasFocus=false;manager.abandonAudioFocusRequest(focus);}
 }
 void clear(){
  desired=false;prepared=false;active=-1;packTrack=null;
  if(player!=null){player.release();player=null;}
  if(hasFocus){hasFocus=false;manager.abandonAudioFocusRequest(focus);}
 }
 void destroy(){foreground=false;clear();a.unregisterReceiver(unplug);}
 void failed(){clear();event("error");}
 void startReady(){
  if(!desired||!foreground||!prepared)return;
  try{
   if(!hasFocus)hasFocus=manager.requestAudioFocus(focus)==AudioManager.AUDIOFOCUS_REQUEST_GRANTED;
   if(!hasFocus){desired=false;event("pause");return;}
   player.setVolume(gain,gain);player.start();
  }catch(Exception e){failed();}
 }
 // Slots 0 and 1 are bundled. Slots 2..44 are picked files.
 void update(int slot,int volume,boolean play){
  update(slot,volume,play,null);
 }
 void update(int slot,int volume,boolean play,java.io.File song){
  if(!play||!foreground||(song==null&&(slot<0||slot>=45))){pause();return;}
  gain=Math.max(0,Math.min(100,volume))/100f;
  if(active==slot&&java.util.Objects.equals(song,packTrack)&&player!=null){desired=true;startReady();return;}
  clear();active=slot;packTrack=song;desired=true;
  try{
   MediaPlayer p=player=new MediaPlayer();p.setAudioAttributes(attributes);
   if(song!=null){
    try(java.io.FileInputStream in=new java.io.FileInputStream(song)){p.setDataSource(in.getFD());}
   }else if(slot<2){
    String name="bgm"+slot+".mp3";
    try(AssetFileDescriptor f=a.getAssets().openFd(name)){
     p.setDataSource(f.getFileDescriptor(),f.getStartOffset(),f.getLength());
    }
   }else{
    Uri u=Uri.parse(a.get("song"+slot));if(!"content".equals(u.getScheme())){failed();return;}
    p.setDataSource(a,u);
   }
   p.setLooping(true);
   p.setOnErrorListener((mp,x,y)->{if(mp==player)failed();return true;});
   p.setOnPreparedListener(mp->{if(mp==player){prepared=true;startReady();}});
   p.prepareAsync();
  }catch(Exception e){failed();}
 }
 void choose(int slot){
  if(slot<2||slot>=45)return;
  Intent i=new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("audio/*")
   .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION|Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION);
  try{a.startActivityForResult(i,400+slot);}catch(Exception e){a.info("请先安装文件管理器");}
 }
 void bind(int slot,Intent data){
  if(slot<2||slot>=45)return;
  String old=a.get("song"+slot),name="",source="";
  if(data!=null){
   Uri uri=data.getData();
   if(uri==null||!"content".equals(uri.getScheme()))return;
   try{
    ContentResolver resolver=a.getContentResolver();
    String type=resolver.getType(uri);
    if(type==null||!type.startsWith("audio/")){a.info("请选择音频文件");return;}
    try(Cursor c=resolver.query(uri,new String[]{OpenableColumns.DISPLAY_NAME},null,null,null)){
     if(c!=null&&c.moveToFirst())name=c.getString(0);
    }
    if(name==null||name.trim().isEmpty())name="本地原曲";
    resolver.takePersistableUriPermission(uri,Intent.FLAG_GRANT_READ_URI_PERMISSION);
    source=uri.toString();
   }catch(Exception e){a.info("无法保存音频权限，请从手机本地文件中选择");return;}
  }
  if(active==slot)clear();
  a.prefs.edit().putString("song"+slot,source).putString("title"+slot,name).apply();
  boolean used=false;
  for(int i=2;i<45;i++)if(old.equals(a.get("song"+i)))used=true;
  if(!used&&!old.isEmpty())try{a.getContentResolver().releasePersistableUriPermission(Uri.parse(old),Intent.FLAG_GRANT_READ_URI_PERMISSION);}catch(Exception ignored){}
  event(data==null?"remove":"added");
 }
}
