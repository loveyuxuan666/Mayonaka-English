package me.mayonaka.cet.community.local;

final class DotMail {
 static boolean valid(String address) {
  if(address==null || address.length()>254 || address.contains(".."))return false;
  String[] parts=address.split("@",-1);
  if(parts.length!=2 || parts[0].isEmpty() || parts[0].length()>30)return false;
  return parts[0].matches("[a-z0-9](?:[a-z0-9.-]*[a-z0-9-])?")
      && parts[1].matches("(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\\.)?dotmail\\.com");
 }
 static boolean automatic(String mode){
  return mode.equals("direct")||mode.equals("dotAuto")||mode.equals("server");
 }
 static boolean toDot(String mode){
  return mode.equals("dot")||mode.equals("dotAuto");
 }
}
