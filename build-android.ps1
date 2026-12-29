param([string]$SdkRoot,[string]$JavaRoot,[string]$OutputApk)
$ErrorActionPreference='Stop'
$project=$PSScriptRoot
if(!$SdkRoot){$SdkRoot=Join-Path (Split-Path $project) 'toolchain/sdk'}
if(!$JavaRoot){$JavaRoot=(Get-ChildItem (Join-Path (Split-Path $project) 'toolchain/java') -Directory | Select-Object -First 1).FullName}
if(!$OutputApk){$OutputApk=Join-Path $project '../../outputs/Sakura-1.21.0.apk'}
$env:JAVA_HOME=$JavaRoot
$env:PATH="$JavaRoot/bin;$env:PATH"
$build=Join-Path $project 'android/build'
$tools=Join-Path $SdkRoot 'build-tools/35.0.0'
$jar=Join-Path $SdkRoot 'platforms/android-35/android.jar'
function Check([string]$step){if($LASTEXITCODE -ne 0){throw "$step failed with exit code $LASTEXITCODE"}}
New-Item -ItemType Directory -Force "$build/classes","$build/generated","$build/dex","$build/assets/www",(Split-Path $OutputApk) | Out-Null
Copy-Item -LiteralPath (Join-Path $project 'dist/index.html'),(Join-Path $project 'dist/style.css'),(Join-Path $project 'dist/app.js'),(Join-Path $project 'dist/todo-ui.js'),(Join-Path $project 'dist/notification-ui.js'),(Join-Path $project 'dist/notification-status.svg'),(Join-Path $project 'dist/engine.js'),(Join-Path $project 'dist/icon.svg'),(Join-Path $project 'dist/timer-ui.js'),(Join-Path $project 'dist/features-ui.js'),(Join-Path $project 'dist/ui-v13.js'),(Join-Path $project 'dist/clock-target.js'),(Join-Path $project 'dist/ui-v15.js'),(Join-Path $project 'dist/stopwatch.js'),(Join-Path $project 'dist/themes.js'),(Join-Path $project 'dist/theme-ui.js'),(Join-Path $project 'dist/theme.css'),(Join-Path $project 'dist/alarm-styles.js'),(Join-Path $project 'dist/alarm-settings.js'),(Join-Path $project 'dist/alarm-settings.css'),(Join-Path $project 'dist/alert-modes.js'),(Join-Path $project 'dist/theme-icons.js'),(Join-Path $project 'dist/widget-model.js'),(Join-Path $project 'dist/widget-ui.js'),(Join-Path $project 'dist/plan-import.js'),(Join-Path $project 'dist/plan-import-ui.js'),(Join-Path $project 'dist/plan-import.css'),(Join-Path $project 'dist/sakura-plans.schema.json'),(Join-Path $project 'dist/sakura-plans.v1.schema.json'),(Join-Path $project 'dist/SAKURA-IMPORT-GUIDE.md'),(Join-Path $project 'dist/PROMPT-FOR-GPT.md') -Destination "$build/assets/www" -Force
Copy-Item -LiteralPath "$project/dist/themes" -Destination "$build/assets/www" -Recurse -Force
Copy-Item -LiteralPath "$project/dist/import-examples" -Destination "$build/assets/www" -Recurse -Force
Copy-Item -LiteralPath "$project/dist/sounds" -Destination "$build/assets/www" -Recurse -Force
& "$tools/aapt2.exe" compile --dir "$project/android/res" -o "$build/resources.zip"
Check 'Resource compilation'
& "$tools/aapt2.exe" link -0 wav -o "$build/base.apk" -I $jar --manifest "$project/android/AndroidManifest.xml" --java "$build/generated" -A "$build/assets" "$build/resources.zip"
Check 'Resource linking'
$sources=@(Get-ChildItem "$project/android/src","$build/generated" -Filter '*.java' -Recurse | ForEach-Object FullName)
& "$JavaRoot/bin/javac.exe" -encoding UTF-8 --release 8 -classpath $jar -d "$build/classes" @sources
Check 'Java compilation'
& "$JavaRoot/bin/jar.exe" "-J-Djava.io.tmpdir=$build" cf "$build/classes.jar" -C "$build/classes" .
Check 'Class packaging'
& "$tools/d8.bat" --lib $jar --min-api 26 --output "$build/dex" "$build/classes.jar"
Check 'DEX compilation'
Copy-Item -LiteralPath "$build/base.apk" -Destination "$build/unsigned.apk" -Force
Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip=[IO.Compression.ZipFile]::Open("$build/unsigned.apk",[IO.Compression.ZipArchiveMode]::Update)
try{
 # Some Windows aapt2 versions emit backslashes in nested asset names. APK paths must use forward slashes.
 $wrongPaths=@($zip.Entries | Where-Object {$_.FullName.Contains('\')})
 foreach($entry in $wrongPaths){
  $correctName=$entry.FullName.Replace('\','/')
  $buffer=[IO.MemoryStream]::new()
  $inputStream=$entry.Open()
  try{$inputStream.CopyTo($buffer)}finally{$inputStream.Dispose()}
  $entry.Delete()
  $compression=if($correctName.EndsWith('.wav',[StringComparison]::OrdinalIgnoreCase)){[IO.Compression.CompressionLevel]::NoCompression}else{[IO.Compression.CompressionLevel]::Optimal};$replacement=$zip.CreateEntry($correctName,$compression)
  $targetStream=$replacement.Open()
  try{$buffer.Position=0;$buffer.CopyTo($targetStream)}finally{$targetStream.Dispose();$buffer.Dispose()}
 }
 [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip,"$build/dex/classes.dex",'classes.dex') | Out-Null
}finally{$zip.Dispose()}
& "$tools/zipalign.exe" -f -p 4 "$build/unsigned.apk" "$build/aligned.apk"
Check 'APK alignment'
$key=Join-Path (Split-Path $project) 'toolchain/sakura-local.jks'
if(!(Test-Path -LiteralPath $key)){& "$JavaRoot/bin/keytool.exe" -genkeypair -keystore $key -storepass sakura-local-build -keypass sakura-local-build -alias sakura -dname 'CN=Sakura Local Build' -keyalg RSA -keysize 2048 -validity 10000;Check 'Signing key generation'}
& "$tools/apksigner.bat" sign --ks $key --ks-pass pass:sakura-local-build --key-pass pass:sakura-local-build --ks-key-alias sakura --out $OutputApk "$build/aligned.apk"
Check 'APK signing'
& "$tools/apksigner.bat" verify --verbose --print-certs $OutputApk
Check 'Signature verification'
$verifyZip=[IO.Compression.ZipFile]::OpenRead($OutputApk)
try{foreach($required in @('assets/www/index.html','assets/www/app.js','assets/www/todo-ui.js','assets/www/notification-ui.js','assets/www/notification-status.svg','assets/www/engine.js','assets/www/style.css','assets/www/timer-ui.js','assets/www/features-ui.js','assets/www/ui-v13.js','assets/www/ui-v15.js','assets/www/clock-target.js','assets/www/stopwatch.js','assets/www/themes.js','assets/www/theme-ui.js','assets/www/theme.css','assets/www/themes/alarms/midnight-background.png','assets/www/themes/alarms/cozy-background.png','assets/www/alarm-settings.js','assets/www/themes/catalog.json','assets/www/themes/cozy-cats.png','assets/www/themes/forest-friends.png','assets/www/themes/ocean-buddies.png','assets/www/plan-import.js','assets/www/plan-import-ui.js','assets/www/sakura-plans.schema.json','assets/www/sakura-plans.v1.schema.json','assets/www/import-examples/mixed-all-types.sakura.json','assets/www/SAKURA-IMPORT-GUIDE.md','assets/www/PROMPT-FOR-GPT.md','assets/www/import-examples/minimal-date-only.sakura.json','assets/www/sounds/blossom.wav','classes.dex')){if(!$verifyZip.GetEntry($required)){throw "APK is missing $required"}}foreach($entry in $verifyZip.Entries){if($entry.FullName.EndsWith('.wav') -and $entry.CompressedLength -ne $entry.Length){throw "Alarm music must remain uncompressed: $($entry.FullName)"}}}finally{$verifyZip.Dispose()}
& "$tools/aapt2.exe" dump badging $OutputApk
Check 'Installation metadata verification'
Get-FileHash -LiteralPath $OutputApk -Algorithm SHA256
$releaseMeta=@{apkPath=[IO.Path]::GetFullPath($OutputApk);sha256=(Get-FileHash -LiteralPath $OutputApk -Algorithm SHA256).Hash}
$releaseMeta | ConvertTo-Json | Set-Content -LiteralPath "$build/latest-apk.json" -Encoding utf8
Write-Output "APK ready: $OutputApk"

