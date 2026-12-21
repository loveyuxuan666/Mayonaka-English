package me.mayonaka.cet.community.local;

import java.io.*;
import java.util.*;
import java.util.zip.*;
import java.util.regex.Pattern;
import java.nio.charset.StandardCharsets;

// Extract only the known fixed file names. Never resolve archive paths on disk.
final class SkinZip {
 static final int MB = 1024 * 1024;
 static final Pattern ASSET = Pattern.compile("(cover|banner|wallpaper|logo|think|yes|oops|words|listen|read|write)\\.(png|jpg|jpeg|webp)");
 static final Pattern SONG = Pattern.compile("stage(0[1-9]|[1-3][0-9]|4[0-3])\\.mp3");
 private static boolean mp3(byte[] b,int n){
  return n>=3&&((b[0]=='I'&&b[1]=='D'&&b[2]=='3')||
   ((b[0]&255)==255&&(b[1]&230)==226&&(b[2]&240)!=240&&(b[2]&12)!=12));
 }
 interface Check { long pixels(String name, byte[] data) throws IOException; }

 static final class Limit extends FilterInputStream {
  private int left=265*MB;
  Limit(InputStream in){super(in);}
  private int consume(int n)throws IOException {
   if(n>0&&(left-=n)<0)throw new IOException("压缩包超过 265 MB");
   return n;
  }
  public int read()throws IOException {int b=super.read();if(b>=0)consume(1);return b;}
  public int read(byte[] b,int off,int len)throws IOException {return consume(in.read(b,off,len));}
 }

 static void unpack(InputStream input,File dest,Check check)throws IOException{
  int total=0,count=0,audio=0;
  long pixels=0;
  String root=null;
  Set<String> seen=new HashSet<>();
  byte[] buffer=new byte[16384];
  try(ZipInputStream zip=new ZipInputStream(new BufferedInputStream(new Limit(input)))){
   for(ZipEntry e;(e=zip.getNextEntry())!=null;){
    String path=e.getName();
    if(++count>80||path.length()>180||path.startsWith("/")||path.contains("\\")||path.contains("..")||path.indexOf(':')>=0)
     throw new IOException("主题包内的路径不符合要求");
    if(e.isDirectory()){
     if(zip.read()!=-1)throw new IOException("目录格式错误");
     continue;
    }
    int split=path.lastIndexOf('/')+1;
    String folder=path.substring(0,split), name=path.substring(split).toLowerCase(Locale.ROOT);
    boolean ignore=path.startsWith("__MACOSX/")||name.equals(".ds_store")||name.equals("thumbs.db");
    boolean config=name.equals("theme.json"),song=!ignore&&SONG.matcher(name).matches();
    if(!ignore){
     if(root==null)root=folder;
     if(!root.equals(folder)||folder.indexOf('/')!=folder.length()-1)throw new IOException("请把 theme.json 和素材放在同一层");
     if(!song&&!config&&!ASSET.matcher(name).matches())throw new IOException("包含不支持的文件，请检查素材名和格式");
     if(!seen.add(name.substring(0,name.indexOf('.'))))throw new IOException("同一位置的素材重复");
    }
    if(song){
     // Stream into the temporary pack. Only the fixed, validated basename reaches disk.
     int length=0;
     byte[] head=new byte[3];
     try(OutputStream out=new FileOutputStream(new File(dest,name))){
      for(int n;(n=zip.read(buffer))!=-1;){
       if(length<3)System.arraycopy(buffer,0,head,length,Math.min(n,3-length));
       if((length+=n)>12*MB||(audio+=n)>256*MB)throw new IOException("单曲限 12 MB，配乐合计限 256 MB");
       out.write(buffer,0,n);
      }
     }
     if(length<128||!mp3(head,length))throw new IOException("请检查 MP3 格式 · "+name);
     continue;
    }
    int limit=config?16384:3*MB;
    ByteArrayOutputStream data=new ByteArrayOutputStream();
    for(int n;(n=zip.read(buffer))!=-1;){
     if((total+=n)>8*MB||data.size()+n>limit)
      throw new IOException("图片和配置共限 8 MB，单图限 3 MB，配置限 16 KB");
     data.write(buffer,0,n);
    }
    if(ignore)continue;
    if(!config){
     pixels+=check.pixels(name,data.toByteArray());
     if(pixels>12000000L)throw new IOException("图片总像素超过 1200 万，请缩小后导入");
    }
    try(FileOutputStream out=new FileOutputStream(new File(dest,name))){data.writeTo(out);}
   }
  }
  if(!seen.contains("theme"))throw new IOException("请选含有 theme.json 的 ZIP 主题包");
 }
}
