package me.mayonaka.cet.community.local;
import java.io.*;
public class SkinCheck {
 public static void main(String[] args) throws Exception {
  File out=new File(args[1]);out.mkdirs();
  try(FileInputStream in=new FileInputStream(args[0])){
   SkinZip.unpack(in,out,(n,b)->{java.awt.image.BufferedImage img=javax.imageio.ImageIO.read(new ByteArrayInputStream(b));if(img==null)throw new IOException("not an image");return (long)img.getWidth()*img.getHeight();});
  }
 }
}
