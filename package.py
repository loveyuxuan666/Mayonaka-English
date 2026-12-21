import zipfile,sys
with zipfile.ZipFile('build/app.apk') as src,zipfile.ZipFile('build/packed.apk','w') as out:
 for obj in src.infolist():
  out.writestr(obj.filename,src.read(obj.filename),compress_type=obj.compress_type)
 out.write(sys.argv[1]+'/dex/classes.dex','classes.dex')
