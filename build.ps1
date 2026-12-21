#requires -Version 7.4
param(
 [string]$SdkRoot = $env:ANDROID_HOME,
 [string]$BuildToolsVersion = '35.0.0',
 [string]$ToolsPath,
 [string]$AudioSource
)
$ErrorActionPreference='Stop'
$PSNativeCommandUseErrorActionPreference=$true
Set-Location -LiteralPath $PSScriptRoot
New-Item -ItemType Directory -Force -Path tmp,cache,build,keys,outputs | Out-Null
$env:TEMP="$PSScriptRoot\tmp"
$env:TMP=$env:TEMP
$env:ANDROID_USER_HOME="$PSScriptRoot\cache\android"
$env:JAVA_TOOL_OPTIONS="-Duser.home=`"$PSScriptRoot\cache`" -Djava.io.tmpdir=`"$PSScriptRoot\tmp`""
if ($ToolsPath) {
 $tool=(Resolve-Path -LiteralPath $ToolsPath).Path
 $platform="$tool\android.jar"
 $lib=$tool
} else {
 if (!$SdkRoot) {$SdkRoot=$env:ANDROID_SDK_ROOT}
 if (!$SdkRoot) {throw '请指定 -SdkRoot 或设置 ANDROID_HOME'}
 $tool="$SdkRoot\build-tools\$BuildToolsVersion"
 $platform="$SdkRoot\platforms\android-35\android.jar"
 $lib="$tool\lib"
}
foreach($path in @($platform,"$tool\aapt2.exe","$tool\aapt.exe","$tool\zipalign.exe","$lib\d8.jar","$lib\apksigner.jar")){
 if (!(Test-Path -LiteralPath $path -PathType Leaf)) {throw "Missing Android SDK file $path"}
}
if ($AudioSource) {python scripts/audio.py $AudioSource} else {python scripts/audio.py}
$work="build\$([guid]::NewGuid().ToString('N'))"
New-Item -ItemType Directory -Path "$work\classes","$work\gen","$work\dex" -Force |Out-Null
& "$tool\aapt2.exe" compile --dir android/res -o build/res.zip
& "$tool\aapt2.exe" link -I "$platform" --manifest android/AndroidManifest.xml --java "$work/gen" -A app -0 mp3 -o build/app.apk build/res.zip
$src=Get-ChildItem android,"$work/gen" -Recurse -Filter '*.java' | ForEach-Object {$_.FullName}
javac -encoding UTF-8 --release 11 -classpath "$platform" -d "$work/classes" $src
jar cf "$work/classes.jar" -C "$work/classes" .
java -cp "$lib\d8.jar" com.android.tools.r8.D8 --min-api 26 --lib "$platform" --output "$work/dex" "$work/classes.jar"
python package.py "$work"
& "$tool\zipalign.exe" -p -f 4 build/packed.apk build/aligned.apk
if(!(Test-Path keys/release.p12)){
 $buf=[System.Security.Cryptography.RandomNumberGenerator]::GetBytes(30)
 [Convert]::ToBase64String($buf) | Set-Content keys/signing.txt -Encoding Ascii
 keytool -genkeypair -keystore keys/release.p12 -storetype pkcs12 -storepass:file keys/signing.txt -keyalg RSA -keysize 3072 -alias night -validity 10000 -dname 'CN=Mayonaka Local Build'
}
java -jar "$lib\apksigner.jar" sign --ks keys/release.p12 --ks-pass file:keys/signing.txt --out outputs/Mayonaka-English.apk build/aligned.apk
java -jar "$lib\apksigner.jar" verify --verbose outputs/Mayonaka-English.apk
& "$tool\zipalign.exe" -c -p 4 outputs/Mayonaka-English.apk
& "$tool\aapt.exe" dump badging outputs/Mayonaka-English.apk | Select-Object -First 14
