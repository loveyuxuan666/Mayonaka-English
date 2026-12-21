package me.mayonaka.cet.community.local;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.Locale;
import java.util.Date;
import java.util.UUID;
import java.text.SimpleDateFormat;
import javax.net.ssl.*;
final class Transport {
 static String b64(String s){return Base64.getEncoder().encodeToString(s.getBytes(StandardCharsets.UTF_8));}
 static boolean email(String s,String domain){return s!=null&&s.matches("[A-Za-z0-9][A-Za-z0-9._+\\-]{0,62}@"+domain+"\\.com");}
 static void expect(BufferedReader in,int code)throws IOException{
  for(int i=0;i<60;i++){
   String s=in.readLine();
   if(s==null||s.length()<3||!s.startsWith(String.valueOf(code)))throw new IOException(s!=null&&s.startsWith("535")?"auth":"smtp");
   if(s.length()==3||s.charAt(3)!='-')return;
  }
  throw new IOException("smtp");
 }
 static void command(BufferedWriter out,BufferedReader in,String msg,int code)throws IOException{
  out.write(msg);out.write("\r\n");out.flush();expect(in,code);
 }
 static void send(String from,String to,String secret,String body)throws Exception{
  if(!email(from,"qq")||(!email(to,"gmail")&&!DotMail.valid(to)))throw new IOException("email");
  final String host="smtp.qq.com";
  try(Socket tcp=new Socket()){
   tcp.connect(new InetSocketAddress(host,465),12000);tcp.setSoTimeout(15000);
   try(SSLSocket ssl=(SSLSocket)((SSLSocketFactory)SSLSocketFactory.getDefault()).createSocket(tcp,host,465,true)){
    SSLParameters p=ssl.getSSLParameters();p.setEndpointIdentificationAlgorithm("HTTPS");ssl.setSSLParameters(p);
    ssl.startHandshake();
    BufferedReader in=new BufferedReader(new InputStreamReader(ssl.getInputStream(),StandardCharsets.US_ASCII));
    BufferedWriter out=new BufferedWriter(new OutputStreamWriter(ssl.getOutputStream(),StandardCharsets.US_ASCII));
    expect(in,220);command(out,in,"EHLO localhost",250);
    command(out,in,"AUTH LOGIN",334);command(out,in,b64(from),334);command(out,in,b64(secret),235);
    command(out,in,"MAIL FROM:<"+from+">",250);command(out,in,"RCPT TO:<"+to+">",250);command(out,in,"DATA",354);
    String subject="真夜英语 "+new SimpleDateFormat("yyyy-MM-dd HH:mm",Locale.US).format(new Date());
    String msg="From: "+from+"\r\nTo: "+to+"\r\nDate: "+new SimpleDateFormat("EEE, dd MMM yyyy HH:mm:ss Z",Locale.US).format(new Date())+
     "\r\nMessage-ID: <"+UUID.randomUUID()+"@qq.com>\r\nSubject: =?UTF-8?B?"+b64(subject)+"?=\r\nMIME-Version: 1.0\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n"+
     Base64.getMimeEncoder().encodeToString(body.getBytes(StandardCharsets.UTF_8))+"\r\n.";
    command(out,in,msg,250);
    try{out.write("QUIT\r\n");out.flush();}catch(IOException ignored){}
   }
  }
 }
 static void post(String url,String token,String payload)throws Exception{
  HttpsURLConnection c=(HttpsURLConnection)new URL(url+"/v1/progress").openConnection();
  try{
   c.setInstanceFollowRedirects(false);c.setConnectTimeout(10000);c.setReadTimeout(15000);
   c.setRequestMethod("POST");c.setRequestProperty("Content-Type","application/json");c.setRequestProperty("Authorization","Bearer "+token);
   c.setDoOutput(true);try(OutputStream o=c.getOutputStream()){o.write(payload.getBytes(StandardCharsets.UTF_8));}
   int code=c.getResponseCode();if(code!=200)throw new IOException(code==401?"token":"server");
   try(BufferedReader r=new BufferedReader(new InputStreamReader(c.getInputStream(),StandardCharsets.UTF_8))){
    String result=r.readLine();if(result==null||!result.contains("\"ok\":true"))throw new IOException("server");
   }
  }finally{c.disconnect();}
 }
}
