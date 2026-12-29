param([string]$Serial='emulator-5556',[string]$Mode='')
$ErrorActionPreference='Stop'
$project=$PSScriptRoot
$toolchain=Join-Path (Split-Path $project) 'toolchain'
$sdk=Join-Path $toolchain 'sdk'
$java=(Get-ChildItem "$toolchain/java" -Directory | Select-Object -First 1).FullName
$env:JAVA_HOME=$java
$tools=Join-Path $sdk 'build-tools/35.0.0'
$jar=Join-Path $sdk 'platforms/android-35/android.jar'
$build=Join-Path $project 'android/build/smoke'
New-Item -ItemType Directory -Force "$build/classes","$build/dex" | Out-Null
function Check([string]$step){if($LASTEXITCODE -ne 0){throw "$step failed"}}
& "$tools/aapt2.exe" link -o "$build/base.apk" -I $jar --manifest "$project/tests/AndroidSmokeManifest.xml"
Check 'Smoke package linking'
& "$java/bin/javac.exe" --release 8 -encoding UTF-8 -cp "$jar;$project/android/build/classes" -d "$build/classes" "$project/tests/AndroidSmoke.java" "$project/tests/AndroidPlanImport.java" "$project/tests/AndroidTodoTest.java" "$project/tests/AndroidReminderControls.java" "$project/tests/AndroidNotificationTemplates.java" "$project/tests/AndroidMessageNotifications.java" "$project/tests/AndroidImportDocumentProvider.java"
Check 'Smoke compilation'
& "$java/bin/jar.exe" "-J-Djava.io.tmpdir=$build" cf "$build/classes.jar" -C "$build/classes" .
Check 'Smoke class packaging'
& "$tools/d8.bat" --lib $jar --min-api 26 --output "$build/dex" "$build/classes.jar"
Check 'Smoke DEX compilation'
Copy-Item -LiteralPath "$build/base.apk" -Destination "$build/test.apk" -Force
Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip=[IO.Compression.ZipFile]::Open("$build/test.apk",[IO.Compression.ZipArchiveMode]::Update)
try{[IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip,"$build/dex/classes.dex",'classes.dex')|Out-Null}finally{$zip.Dispose()}
& "$tools/zipalign.exe" -f -p 4 "$build/test.apk" "$build/aligned.apk"
Check 'Smoke alignment'
& "$tools/apksigner.bat" sign --ks "$toolchain/sakura-local.jks" --ks-pass pass:sakura-local-build --key-pass pass:sakura-local-build --ks-key-alias sakura --out "$build/smoke.apk" "$build/aligned.apk"
Check 'Smoke signing'
$adb=Join-Path $sdk 'platform-tools/adb.exe'
$bootDeadline=(Get-Date).AddMinutes(5)
while((((& $adb -s $Serial shell getprop sys.boot_completed 2>$null) -join "").Trim()) -ne '1'){
 if((Get-Date) -gt $bootDeadline){throw 'Android did not finish booting within 5 minutes'}
 Start-Sleep -Seconds 3
}
$releaseMeta=Get-Content -LiteralPath "$project/android/build/latest-apk.json" -Raw | ConvertFrom-Json
$testedApk=$releaseMeta.apkPath
if((Get-FileHash -LiteralPath $testedApk -Algorithm SHA256).Hash -ne $releaseMeta.sha256){throw 'The APK no longer matches the last verified build'}
Write-Output "Testing verified APK SHA-256: $($releaseMeta.sha256)"
& $adb -s $Serial install --no-incremental -r $testedApk
Check 'App installation'
& $adb -s $Serial install --no-incremental -r "$build/smoke.apk"
Check 'Smoke installation'
& $adb -s $Serial shell pm grant com.sakura.planner android.permission.POST_NOTIFICATIONS
& $adb -s $Serial shell appops set com.sakura.planner SCHEDULE_EXACT_ALARM allow
if($Serial -match '^emulator-'){& $adb -s $Serial shell input keyevent KEYCODE_WAKEUP | Out-Null;& $adb -s $Serial shell wm dismiss-keyguard | Out-Null}
if($Serial -match '^emulator-' -and $Mode -in @('banner','overlay','lockedOnly','lockedVibration','alarmStyles','alertModes')){& $adb -s $Serial shell appops set com.sakura.planner USE_FULL_SCREEN_INTENT allow;& $adb -s $Serial shell appops set com.sakura.planner SYSTEM_ALERT_WINDOW $(if($Mode -eq 'banner'){'deny'}else{'allow'})}
if($Mode -in @('messageNotifications','notificationTemplates') -and [int](& $adb -s $Serial shell getprop ro.build.version.sdk) -ge 35){
 & $adb -s $Serial shell am start -W -n com.sakura.planner/.MainActivity | Out-Null
 & $adb -s $Serial shell input keyevent KEYCODE_HOME | Out-Null
}
$instrumentArgs=@('shell','am','instrument','-w');if($Mode){$instrumentArgs+=@('-e','mode',$Mode)};$instrumentArgs+='com.sakura.planner.test/com.sakura.planner.AndroidSmoke'
$runOutput=& $adb -s $Serial @instrumentArgs 2>&1
$runOutput | Write-Output
Check 'On-device smoke execution'
if(($runOutput -join "`n") -match 'failure=|INSTRUMENTATION_CODE: 0|INSTRUMENTATION_FAILED'){throw 'Android smoke assertions failed'}


