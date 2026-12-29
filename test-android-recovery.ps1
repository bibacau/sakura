param([string]$Serial='emulator-5556')
$ErrorActionPreference='Stop'
if($Serial -notlike 'emulator-*'){throw 'Run recovery checks only on a disposable emulator'}
$toolchain=Join-Path (Split-Path $PSScriptRoot) 'toolchain'
$adb=Join-Path $toolchain 'sdk/platform-tools/adb.exe'
function Instrument([string]$mode,[string]$scenario){$r=& $adb -s $Serial shell am instrument -w -e mode $mode -e scenario $scenario com.sakura.planner.test/com.sakura.planner.AndroidSmoke 2>&1;if(($r -join "`n") -match 'failure=|INSTRUMENTATION_CODE: 0|INSTRUMENTATION_FAILED'){throw ($r -join "`n")};$r|Write-Output}
function Notices(){return (& $adb -s $Serial shell dumpsys notification --noredact 2>$null) -join "`n"}
try{
 Instrument 'seed' 'Sakura-closed-app-check'
 & $adb -s $Serial shell am kill com.sakura.planner
 Start-Sleep -Seconds 19
 if((Notices) -notmatch 'android.title=String \(Sakura-closed-app-check\)'){throw 'Alarm was not delivered after ordinary process death'}
 Write-Output 'PASS: alarm survives ordinary app process death.'
 Instrument 'restore' 'unused'
 Instrument 'seed' 'Sakura-force-stop-check'
 & $adb -s $Serial shell am force-stop com.sakura.planner
 Start-Sleep -Seconds 18
 if((Notices) -match 'android.title=String \(Sakura-force-stop-check\)'){throw 'Unexpected alarm while Android package is force-stopped'}
 Write-Output 'PASS: Android Force Stop suppresses delivery, as required by the operating system.'
 & $adb -s $Serial shell am start -W -n com.sakura.planner/.MainActivity | Out-Null
 Start-Sleep -Seconds 5
 if((Notices) -notmatch 'android.title=String \(Sakura-force-stop-check\)'){throw 'Overdue timer was not recovered after reopening'}
 Write-Output 'PASS: reopening recovers the elapsed timer without resetting its deadline.'
}finally{Instrument 'restore' 'unused'}
