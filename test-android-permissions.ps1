param([string]$Serial='emulator-5556')
$ErrorActionPreference='Stop'
if($Serial -notmatch '^emulator-'){throw 'Use a disposable emulator'}
$adb=Join-Path (Split-Path $PSScriptRoot) 'toolchain/sdk/platform-tools/adb.exe'
function Run([string[]]$a){$v=& $adb -s $Serial @a 2>&1;if($LASTEXITCODE -ne 0){throw ($v -join "`n")};$v -join "`n"}
function State {[xml]$x=Run @('shell','cat','/data/user_de/0/com.sakura.planner/shared_prefs/alarm-snapshot.xml');$x.SelectSingleNode('/map/string[@name="state"]').InnerText|ConvertFrom-Json}
try{
 Run @('root')|Out-Null
 $seed=Run @('shell','am','instrument','-w','-e','mode','seed','-e','kind','precise','-e','delay','120','com.sakura.planner.test/com.sakura.planner.AndroidSmoke')
 if($seed -notmatch '(?m)fixture=(.*)$'){throw $seed};$original=($Matches[1].Trim()|ConvertFrom-Json).originalAnchor
 Run @('shell','am','start','-n','com.sakura.planner/.MainActivity')|Out-Null
 Run @('shell','input','keyevent','KEYCODE_HOME')|Out-Null
 Run @('shell','appops','set','com.sakura.planner','SCHEDULE_EXACT_ALARM','deny')|Out-Null
 Run @('shell','cmd','jobscheduler','run','-f','com.sakura.planner','73421')|Out-Null
 $until=(Get-Date).AddSeconds(30)
 do{$s=State;if($s.lastRestoreReason -eq 'PERIODIC_RELIABILITY_CHECK'){break};Start-Sleep -Milliseconds 500}while((Get-Date) -lt $until)
 if($s.lastRestoreReason -ne 'PERIODIC_RELIABILITY_CHECK' -or !$s.nextWakeAt){throw 'Periodic fallback did not restore scheduling'}
 if(($s.tasks|Where-Object id -eq 'reliability-timer').anchorAt -ne $original){throw 'Fallback moved the original date'}
 'PASS: OS recovery job restores scheduling with exact access denied and preserves original date'
 Run @('shell','appops','set','com.sakura.planner','SCHEDULE_EXACT_ALARM','allow')|Out-Null
 Run @('shell','am','broadcast','-a','android.app.action.SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED','-n','com.sakura.planner/.BootReceiver')|Out-Null
 $s=State
 if(($s.tasks|Where-Object id -eq 'reliability-timer').anchorAt -ne $original -or !$s.nextWakeAt){throw 'Grant restoration failed'}
 'PASS: Exact-access grant broadcast restores the same saved date schedule'
}finally{
 Run @('shell','appops','set','com.sakura.planner','SCHEDULE_EXACT_ALARM','allow')|Out-Null
 Run @('shell','am','instrument','-w','-e','mode','restore','com.sakura.planner.test/com.sakura.planner.AndroidSmoke')|Write-Output
 Run @('shell','am','start','-n','com.sakura.planner/.MainActivity')|Out-Null
}
