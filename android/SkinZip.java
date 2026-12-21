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
 interface Check { long pixels(String name, byte[] data) throws IOException; }

 static final class Limit extends FilterInputStream {
  private int left=9*MB;
  Limit(InputStream in){super(in);}
  private int consume(int n)throws IOException {
   if(n>0&&(left-=n)<0)throw new IOException("压缩包超过 9 MB");
   return n;
  }
  public int read()throws IOException {int b=super.read();if(b>=0)consume(1);return b;}
  public int read(byte[] b,int off,int len)throws IOException {return consume(in.read(b,off,len));}
 }

 static void unpack(InputStream input,File dest,Check check)throws IOException{
  int total=0,count=0;
  long pixels=0;
  String root=null;
  Set<String> seen=new HashSet<>();
  byte[] buffer=new byte[16384];
  try(ZipInputStream zip=new ZipInputStream(new BufferedInputStream(new Limit(input)))){
   for(ZipEntry e;(e=zip.getNextEntry())!=null;){
    String path=e.getName();
    if(++count>24||path.length()>180||path.startsWith("/")||path.contains("\\")||path.contains("..")||path.indexOf(':')>=0)
     throw new IOException("主题包内的路径不符合要求");
    if(e.isDirectory()){
     if(zip.read()!=-1)throw new IOException("目录格式错误");
     continue;
    }
    int split=path.lastIndexOf('/')+1;
    String folder=path.substring(0,split), name=path.substring(split).toLowerCase(Locale.ROOT);
    boolean ignore=path.startsWith("__MACOSX/")||name.equals(".ds_store")||name.equals("thumbs.db");
    boolean config=name.equals("theme.json");
    if(!ignore){
     if(root==null)root=folder;
     if(!root.equals(folder)||folder.indexOf('/')!=folder.length()-1)throw new IOException("请把 theme.json 和图片放在同一层");
     if(!config&&!ASSET.matcher(name).matches())throw new IOException("包含不支持的文件，请检查图片名和格式");
     if(!seen.add(name.substring(0,name.indexOf('.'))))throw new IOException("同一个位置只能放一张图片");
    }
    int limit=config?16384:3*MB;
    ByteArrayOutputStream data=new ByteArrayOutputStream();
    for(int n;(n=zip.read(buffer))!=-1;){
     if((total+=n)>8*MB||data.size()+n>limit)
      throw new IOException("总素材限 8 MB，单图限 3 MB，配置限 16 KB");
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
