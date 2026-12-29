param([switch]$AcceptSdkLicenses)
$ErrorActionPreference='Stop'
$toolchain=Join-Path (Split-Path $PSScriptRoot) 'toolchain'
New-Item -ItemType Directory -Force $toolchain | Out-Null
function Fetch([string]$url,[string]$file){if(!(Test-Path -LiteralPath $file)){& curl.exe -fL --retry 2 $url -o $file;if($LASTEXITCODE -ne 0){throw "Download failed: $url"}}}
Add-Type -AssemblyName System.IO.Compression.FileSystem
if(!(Test-Path -LiteralPath "$toolchain/java")){Fetch 'https://aka.ms/download-jdk/microsoft-jdk-17-windows-x64.zip' "$toolchain/jdk.zip";[IO.Compression.ZipFile]::ExtractToDirectory("$toolchain/jdk.zip","$toolchain/java")}
if(!(Test-Path -LiteralPath "$toolchain/sdk/cmdline-tools")){Fetch 'https://dl.google.com/android/repository/commandlinetools-win-11076708_latest.zip' "$toolchain/android-tools.zip";[IO.Compression.ZipFile]::ExtractToDirectory("$toolchain/android-tools.zip","$toolchain/sdk")}
$env:JAVA_HOME=(Get-ChildItem "$toolchain/java" -Directory | Select-Object -First 1).FullName
if(!(Test-Path -LiteralPath "$toolchain/sdk/platforms/android-35/android.jar")){
 if(!$AcceptSdkLicenses){throw 'Read the Android SDK license terms, then rerun with -AcceptSdkLicenses to install the build packages.'}
 1..100 | ForEach-Object {'y'} | & "$toolchain/sdk/cmdline-tools/bin/sdkmanager.bat" "--sdk_root=$toolchain/sdk" --licenses *> "$toolchain/sdk-licenses.log"
 & "$toolchain/sdk/cmdline-tools/bin/sdkmanager.bat" "--sdk_root=$toolchain/sdk" 'platforms;android-35' 'build-tools;35.0.0' 'platform-tools'
 if($LASTEXITCODE -ne 0){throw 'Android SDK installation failed'}
}
Fetch 'https://repo.maven.apache.org/maven2/org/json/json/20240303/json-20240303.jar' "$toolchain/json.jar"
& node --test "$PSScriptRoot/tests/engine.test.mjs" "$PSScriptRoot/tests/v13.test.mjs" "$PSScriptRoot/tests/v14.test.mjs" "$PSScriptRoot/tests/v15.test.mjs" "$PSScriptRoot/tests/clock-target.test.mjs" "$PSScriptRoot/tests/themes.test.mjs" "$PSScriptRoot/tests/alarm-styles.test.mjs" "$PSScriptRoot/tests/alert-modes.test.mjs" "$PSScriptRoot/tests/widgets.test.mjs" "$PSScriptRoot/tests/plan-import.test.mjs" "$PSScriptRoot/tests/import-types.test.mjs" "$PSScriptRoot/tests/notification-template.test.mjs"
if($LASTEXITCODE -ne 0){throw 'Planner tests failed'}
Compress-Archive -LiteralPath "$PSScriptRoot/dist/sakura-plans.v1.schema.json","$PSScriptRoot/dist/sakura-plans.schema.json","$PSScriptRoot/dist/SAKURA-IMPORT-GUIDE.md","$PSScriptRoot/dist/PROMPT-FOR-GPT.md","$PSScriptRoot/dist/import-examples" -DestinationPath "$PSScriptRoot/dist/Sakura-Import-Kit.zip" -Force
& "$PSScriptRoot/build-android.ps1" -SdkRoot "$toolchain/sdk" -JavaRoot $env:JAVA_HOME -OutputApk "$PSScriptRoot/Sakura-1.21.0.apk"
if($LASTEXITCODE -ne 0){throw 'APK build failed'}
$testOut=Join-Path $toolchain 'native-tests'
New-Item -ItemType Directory -Force $testOut | Out-Null
$sdkJar="$toolchain/sdk/platforms/android-35/android.jar"
$cp="$toolchain/json.jar;$sdkJar;$PSScriptRoot/android/build/classes"
& "$env:JAVA_HOME/bin/javac.exe" --release 8 -encoding UTF-8 -cp $cp -d $testOut "$PSScriptRoot/android/src/com/sakura/planner/TimeMath.java" "$PSScriptRoot/tests/TimeMathTest.java" "$PSScriptRoot/tests/NativeSchedulerTest.java" "$PSScriptRoot/tests/NativeReliabilityTest.java" "$PSScriptRoot/tests/NativeCalendarTest.java" "$PSScriptRoot/tests/NativeSwipeTest.java" "$PSScriptRoot/tests/NativeAlertModeTest.java" "$PSScriptRoot/tests/NativeWidgetTest.java" "$PSScriptRoot/tests/NativeNotificationTest.java" "$PSScriptRoot/tests/NativeMessageNotificationTest.java"
if($LASTEXITCODE -ne 0){throw 'Native test compilation failed'}
& "$env:JAVA_HOME/bin/java.exe" -cp $testOut TimeMathTest
if($LASTEXITCODE -ne 0){throw 'Native recurrence tests failed'}
& "$env:JAVA_HOME/bin/java.exe" -cp "$toolchain/json.jar;$testOut;$PSScriptRoot/android/build/classes;$sdkJar" com.sakura.planner.NativeSchedulerTest
if($LASTEXITCODE -ne 0){throw 'Native scheduler tests failed'}
& "$env:JAVA_HOME/bin/java.exe" -cp "$toolchain/json.jar;$testOut;$PSScriptRoot/android/build/classes;$sdkJar" com.sakura.planner.NativeReliabilityTest
if($LASTEXITCODE -ne 0){throw 'Native reliability tests failed'}
& "$env:JAVA_HOME/bin/java.exe" -cp "$toolchain/json.jar;$testOut;$PSScriptRoot/android/build/classes;$sdkJar" com.sakura.planner.NativeCalendarTest
if($LASTEXITCODE -ne 0){throw 'Native calendar tests failed'}
& "$env:JAVA_HOME/bin/java.exe" -cp "$toolchain/json.jar;$testOut;$PSScriptRoot/android/build/classes;$sdkJar" com.sakura.planner.NativeSwipeTest
if($LASTEXITCODE -ne 0){throw 'Native swipe tests failed'}
& "$env:JAVA_HOME/bin/java.exe" -cp "$toolchain/json.jar;$testOut;$PSScriptRoot/android/build/classes;$sdkJar" com.sakura.planner.NativeAlertModeTest
if($LASTEXITCODE -ne 0){throw 'Native alert-mode tests failed'}
& "$env:JAVA_HOME/bin/java.exe" -cp "$toolchain/json.jar;$testOut;$PSScriptRoot/android/build/classes;$sdkJar" com.sakura.planner.NativeWidgetTest
if($LASTEXITCODE -ne 0){throw 'Native widget tests failed'}
Write-Output 'APK and tests complete. Run npm run preview to open the website locally.'


& "$env:JAVA_HOME/bin/java.exe" -cp "$toolchain/json.jar;$testOut;$PSScriptRoot/android/build/classes;$sdkJar" com.sakura.planner.NativeNotificationTest
if($LASTEXITCODE -ne 0){throw 'Native notification tests failed'}

& "$env:JAVA_HOME/bin/java.exe" -cp "$toolchain/json.jar;$testOut;$PSScriptRoot/android/build/classes;$sdkJar" com.sakura.planner.NativeMessageNotificationTest
if($LASTEXITCODE -ne 0){throw 'Native message notification tests failed'}
