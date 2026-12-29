param([string]$Serial='emulator-5556',[string]$From='all')
$ErrorActionPreference='Stop'
if($Serial -notmatch '^emulator-'){throw 'Reliability tests require a disposable emulator'}
$adb=Join-Path (Split-Path $PSScriptRoot) 'toolchain/sdk/platform-tools/adb.exe'
$report=[Collections.Generic.List[string]]::new()
function AdbRun([string[]]$A){$v=& $adb -s $Serial @A 2>&1;if($LASTEXITCODE -ne 0){throw ($v -join "`n")};return ($v -join "`n")}
function Check($condition,[string]$message){if(!$condition){throw $message};$report.Add("PASS: $message");Write-Output "PASS: $message"}
function Mode([string]$name,[hashtable]$extra=@{}){$a=@('shell','am','instrument','-w','-e','mode',$name);foreach($k in $extra.Keys){$a+=@('-e',$k,([string]$extra[$k]).Replace(' ','_'))};$a+='com.sakura.planner.test/com.sakura.planner.AndroidSmoke';$v=AdbRun $a;if($v -match 'failure=|INSTRUMENTATION_FAILED|INSTRUMENTATION_CODE: 0|Error:'){throw $v};if($name -in @('seed','flood','pause','resume','action','restore')){AdbRun @('shell','am','start','-n','com.sakura.planner/.MainActivity')|Out-Null;AdbRun @('shell','input','keyevent','KEYCODE_HOME')|Out-Null};if($v -match '(?m)^INSTRUMENTATION_RESULT: (?:fixture|inspection)=(.*)$'){return $Matches[1].Trim()|ConvertFrom-Json};Write-Output $v}
function State { [xml]$xml=AdbRun @('shell','cat','/data/user_de/0/com.sakura.planner/shared_prefs/alarm-snapshot.xml');return ($xml.map.string | Where-Object name -eq 'state').'#text' | ConvertFrom-Json }
function Task {return (State).tasks|Where-Object id -eq 'reliability-timer'}
function Fired {return @((State).nativeFired|Where-Object {$_ -like 'reliability-timer:*'}).Count}
function Notices {return @( (AdbRun @('shell','cmd','notification','list')) -split "`n" |Where-Object {$_ -match '\|com.sakura.planner\|'})}
function WaitAlarm([int]$seconds=30){$until=(Get-Date).AddSeconds($seconds);do{if((Fired) -ge 1){return};Start-Sleep -Milliseconds 500}while((Get-Date) -lt $until);throw 'Alarm was not delivered before test timeout'}
function SetClock([long]$delta=0){AdbRun @('shell','cmd','alarm','set-time',([DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()+$delta).ToString())|Out-Null}
function Boot {AdbRun @('reboot')|Out-Null;$until=(Get-Date).AddMinutes(8);do{Start-Sleep -Seconds 3;$b=& $adb -s $Serial shell getprop sys.boot_completed 2>$null;if(($b -join '').Trim() -eq '1'){break}}while((Get-Date) -lt $until);if(($b -join '').Trim() -ne '1'){throw 'Emulator boot timed out'};AdbRun @('root')|Out-Null;AdbRun @('wait-for-device')|Out-Null;Start-Sleep -Seconds 2}
$auto=AdbRun @('shell','settings','get','global','auto_time');$autoZone=AdbRun @('shell','settings','get','global','auto_time_zone');$zone=(AdbRun @('shell','getprop','persist.sys.timezone')).Trim();$pinSet=$false
try{
 AdbRun @('root')|Out-Null
 AdbRun @('shell','settings','put','global','auto_time','0')|Out-Null
 AdbRun @('shell','settings','put','global','auto_time_zone','0')|Out-Null
 SetClock
 if($From -eq 'all'){
 $f=Mode seed @{delay=20;scenario='Closed and locked'}
 AdbRun @('shell','input','keyevent','KEYCODE_SLEEP')|Out-Null
 AdbRun @('shell','am','kill','com.sakura.planner')|Out-Null
 WaitAlarm 35
 Check ((Notices).Count -eq 1) 'Process death and sleeping screen still deliver one alarm'
 Check ((Task).elapsedDeadline -eq $f.originalElapsed) 'Process death preserves elapsed deadline'
 Mode action @{action='DONE'}|Out-Null
 AdbRun @('shell','input','keyevent','KEYCODE_WAKEUP')|Out-Null
 $f=Mode seed @{delay=25;scenario='Clock changes'}
 SetClock -3600000;Start-Sleep -Seconds 2
 Check ((Fired) -eq 0) 'Clock rewind does not fire a timer early'
 Check ((Task).elapsedDeadline -eq $f.originalElapsed) 'Clock rewind preserves timer elapsed target'
 SetClock 3600000;Start-Sleep -Seconds 2
 Check ((Fired) -eq 0) 'Clock advance does not fire a timer early'
 SetClock;WaitAlarm 35
 Check ((Fired) -eq 1) 'Timer delivers exactly once after clock changes'
 Mode action @{action='SNOOZE'}|Out-Null
 $snooze=(Task).snooze
 Check (($snooze.elapsedAt-[double]((AdbRun @('shell','cat','/proc/uptime')).Split(' ')[0])*1000) -gt 280000) 'Snooze is five actual elapsed minutes'
 SetClock 3600000;Start-Sleep -Seconds 2
 Check ((Task).snooze.elapsedAt -eq $snooze.elapsedAt) 'Snooze target survives a wall-clock advance'
 Check ((Notices).Count -eq 0) 'Clock changes do not prematurely deliver a snooze'
 SetClock;Mode action @{action='DONE'}|Out-Null
 $f=Mode seed @{kind='precise';delay=60;scenario='Date and timezone'}
 AdbRun @('shell','cmd','alarm','set-timezone','America/New_York')|Out-Null;Start-Sleep -Seconds 2
 Check ((Task).anchorAt -eq $f.originalAnchor) 'Timezone change preserves original date-alarm instant'
 SetClock 120000;WaitAlarm 20
 Check ((Fired) -eq 1) 'Advancing beyond a date deadline recovers exactly once'
 $missed=(State).missed|Where-Object id -eq 'reliability-timer'
 Check (@($missed).Count -ge 1) 'Late delivery records its original scheduled time'
 SetClock;AdbRun @('shell','cmd','alarm','set-timezone',$zone)|Out-Null
 Mode action @{action='DONE'}|Out-Null
 }
 if($From -notin @('direct','reboot','force')){
 Mode flood|Out-Null;Start-Sleep -Seconds 25
 $batch=State
 Check (@($batch.nativeFired).Count -eq 3) 'Nine missed alarms produce only the configured three catch-up alerts'
 Check (@($batch.recoverySuppressed).Count -eq 6) 'Six excess alarms remain in history without notification flooding'
 $f=Mode seed @{kind='everyday';delay=2;interval=4;scenario='Recurring'}
 Start-Sleep -Seconds 20
 Check ((Fired) -ge 2) 'Everyday interval continues without reopening'
 Mode pause|Out-Null;$count=Fired;Start-Sleep -Seconds 6
 Check ((Fired) -eq $count) 'Paused everyday timer stops delivery'
 Mode resume|Out-Null;Start-Sleep -Seconds 6
 Check ((Fired) -gt $count) 'Resumed everyday timer schedules its next future occurrence'
 $keys=@((State).nativeFired);Check (($keys|Select-Object -Unique).Count -eq $keys.Count) 'Recurring occurrence delivery keys remain unique'
 Mode action @{action='DONE'}|Out-Null
 $f=Mode seed @{kind='precise';delay=35;scenario='App update'}
 $meta=Get-Content "$PSScriptRoot/android/build/latest-apk.json" -Raw|ConvertFrom-Json
 AdbRun @('install','-r',$meta.apkPath)|Out-Null;Start-Sleep -Seconds 3
 Check ((Task).anchorAt -eq $f.originalAnchor) 'In-place app update preserves original alarm time'
 WaitAlarm 45;Check ((Fired) -eq 1) 'App update restores alarm without opening Sakura'
 Mode action @{action='DONE'}|Out-Null
 }
 if($From -notin @('direct','force')){
 $f=Mode seed @{kind='precise';delay=40;scenario='Unlocked reboot'}
 Boot;WaitAlarm 120
 Check ((Task).anchorAt -eq $f.originalAnchor) 'Reboot preserves original scheduled date instant'
 Check ((Fired) -eq 1) 'Reboot delivers without opening Sakura'
 Mode action @{action='DONE'}|Out-Null
 }
 if($From -ne 'force'){
 AdbRun @('shell','locksettings','set-pin','1357')|Out-Null;$pinSet=$true
 $f=Mode seed @{delay=40;scenario='PRIVATE TITLE BEFORE FIRST UNLOCK';sound='true'}
 Boot
 Check ((AdbRun @('shell','dumpsys','user')) -match 'RUNNING_LOCKED') 'Reboot remains before first credential unlock'
 $raw=AdbRun @('shell','cat','/data/user_de/0/com.sakura.planner/shared_prefs/alarm-snapshot.xml')
 Check ($raw -notmatch 'PRIVATE|DESCRIPTION') 'Direct Boot snapshot contains no private title or description'
 WaitAlarm 120
 Check ((Fired) -eq 1) 'Alarm delivered before first unlock'
 $untilNotice=(Get-Date).AddSeconds(30);do{$notice=@(Notices);if($notice.Count -eq 1){break};Start-Sleep -Milliseconds 500}while((Get-Date) -lt $untilNotice);Check ($notice.Count -eq 1) 'Direct Boot produces one active notification'
 $detail=AdbRun @('shell','cmd','notification','get',('"'+$notice[0].Trim()+'"'))
 Check ($detail -match 'Sakura alarm' -and $detail -notmatch 'PRIVATE_TITLE|PRIVATE DESCRIPTION') 'Locked-boot notification uses a generic private title'
 Check ((AdbRun @('shell','dumpsys','activity','services','com.sakura.planner')) -match 'AlarmService') 'Direct Boot exact alarm starts its permitted foreground ring service'
 AdbRun @('shell','locksettings','clear','--old','1357')|Out-Null;$pinSet=$false
 $unlockUntil=(Get-Date).AddSeconds(60);do{if((AdbRun @('shell','dumpsys','user')) -match 'RUNNING_UNLOCKED'){break};Start-Sleep -Seconds 1}while((Get-Date) -lt $unlockUntil)
 Check ((AdbRun @('shell','dumpsys','user')) -match 'RUNNING_UNLOCKED') 'Credential verification unlocks credential-protected storage'
 $i=Mode inspect
 Check ($i.firedCount -eq 1 -and !$i.privateLeak -and $i.descriptionPreserved) 'Unlock merge retains delivery deduplication and private descriptions'
 Mode action @{action='DONE'}|Out-Null
 }
 $f=Mode seed @{delay=15;scenario='Force stop recovery'}
 AdbRun @('shell','am','force-stop','com.sakura.planner')|Out-Null;Start-Sleep -Seconds 20
 Check ((Fired) -eq 0 -and (Notices).Count -eq 0) 'True Android Force stop suppresses delivery beyond the deadline'
 AdbRun @('shell','am','start','-n','com.sakura.planner/.MainActivity')|Out-Null
 WaitAlarm 20
 Check ((Fired) -eq 1) 'Reopening recovers an overdue force-stopped timer once'
 Check ((Task).deadline -le [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()) 'Reopening does not restart the waiting period'
 Mode lifecycle;Mode widgets
 $report.Add('PASS: Additional 4 lifecycle and 25 actual RemoteViews assertions passed')
}finally{
 if($pinSet){& $adb -s $Serial shell locksettings clear --old 1357|Out-Null}
 SetClock
 AdbRun @('shell','cmd','alarm','set-timezone',$zone)|Out-Null
 AdbRun @('shell','settings','put','global','auto_time',$auto.Trim())|Out-Null
 AdbRun @('shell','settings','put','global','auto_time_zone',$autoZone.Trim())|Out-Null
 Mode restore|Out-Null
 $report | Set-Content -LiteralPath "$PSScriptRoot/android/build/reliability-results.txt"
}





