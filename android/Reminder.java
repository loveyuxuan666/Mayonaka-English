package me.mayonaka.cet.community.local;
import android.app.*;
import android.content.*;
import java.time.*;
import android.os.Build;
public class Reminder extends BroadcastReceiver {
 static PendingIntent alarm(Context c){
  return PendingIntent.getBroadcast(c,42,new Intent(c,Reminder.class).setAction("me.mayonaka.community.local.ALARM"),PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
 }
 static void schedule(Context c){
  AlarmManager a=c.getSystemService(AlarmManager.class);
  a.cancel(alarm(c));
  String[] slots=c.getSharedPreferences("night",0).getString("plan","").split(" ");
  if(slots.length!=7)return;
  ZonedDateTime now=ZonedDateTime.now();
  for(int n=0;n<=7;n++){
   ZonedDateTime d=now.plusDays(n); String s=slots[d.getDayOfWeek().getValue()-1];
   if(s.equals("休"))continue;
   ZonedDateTime t=d.with(LocalTime.parse(s));
   if(t.isAfter(now)){
    a.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,t.toInstant().toEpochMilli(),alarm(c));return;
   }
  }
 }
 public void onReceive(Context c,Intent i){
  schedule(c);
  if(!"me.mayonaka.community.local.ALARM".equals(i.getAction()))return;
  NotificationManager m=c.getSystemService(NotificationManager.class);
  if(!m.areNotificationsEnabled())return;
  m.createNotificationChannel(new NotificationChannel("study","课表提醒",NotificationManager.IMPORTANCE_DEFAULT));
  PendingIntent p=PendingIntent.getActivity(c,8,new Intent(c,Main.class),PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
  m.notify(7,new Notification.Builder(c,"study").setSmallIcon(R.drawable.icon).setContentTitle("真夜英语 · 到练习时间了").setContentText("留十分钟给自己，今天想听哪一首？").setContentIntent(p).setAutoCancel(true).build());
 }
}
