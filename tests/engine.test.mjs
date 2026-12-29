import {test} from 'node:test';import assert from 'node:assert/strict';import {createRequire} from 'node:module';const require=createRequire(import.meta.url),P=require('../dist/engine.js');
const t=(x={})=>({id:'test',title:'Plan',kind:'precise',date:'2026-01-31',time:'09:00',reminders:[{value:0,unit:'seconds'}],repeat:{unit:'',every:1,count:0},...x});
test('all four reminder units preserve seconds',()=>{assert.equal(P.offsetMs({value:12,unit:'seconds'}),12000);assert.equal(P.offsetMs({value:2,unit:'minutes'}),120000);assert.equal(P.offsetMs({value:3,unit:'hours'}),10800000);assert.equal(P.offsetMs({value:1,unit:'days'}),86400000);});
test('date-only plans honor chosen local reminder time',()=>{assert.equal(new Date(P.base(t({kind:'date'}),{dateTime:'07:35'})).getHours(),7);assert.equal(new Date(P.base(t({kind:'date'}),{dateTime:'07:35'})).getMinutes(),35);});
test('monthly recurrence clamps January 31 and restores March 31',()=>{const task=t({repeat:{unit:'months',every:1,count:3}});assert.equal(new Date(P.at(task,1)).getDate(),28);assert.equal(new Date(P.at(task,2)).getDate(),31);assert.equal(P.occurrences(task,P.base(task),+new Date('2027-01-01')).length,3);});
test('leap-day birthdays clamp to February 28, return in leap year',()=>{const task=t({kind:'birthday',date:'2024-02-29',repeat:{unit:'years',every:1,count:0}});assert.equal(new Date(P.at(task,1)).getDate(),28);assert.equal(new Date(P.at(task,4)).getDate(),29);});
test('repeat count includes first occurrence, excludes completed',()=>{const task=t({completed:[1],repeat:{unit:'days',every:2,count:3}});assert.deepEqual(P.occurrences(task,P.base(task),P.base(task)+10*86400000).map(o=>o.index),[0,2]);});
test('unlimited reminders survive backup round-trip',()=>{const task=t({reminders:Array.from({length:250},(_,i)=>({value:i,unit:'seconds'}))});const data=P.validateBackup(JSON.parse(JSON.stringify({version:1,tasks:[task],settings:{}})));assert.equal(data.tasks[0].reminders.length,250);});
test('archived and completed single events are not scheduled',()=>{assert.equal(P.occurrences(t({archived:true}),0,Date.now()+1e12).length,0);assert.equal(P.occurrences(t({completed:[0]}),0,Date.now()+1e12).length,0);});
test('old hourly recurrence seeks without dropping occurrences',()=>{const task=t({repeat:{unit:'hours',every:1,count:0}}),from=P.base(task)+100000*3600000;assert.equal(P.occurrences(task,from,from+3*3600000).length,4);});
test('invalid restores fail before replacing state',()=>{assert.throws(()=>P.validateBackup({version:2,tasks:[]}));assert.throws(()=>P.validateBackup({version:1,tasks:[t(),t()]}));assert.throws(()=>P.validateBackup({version:1,tasks:[t({reminders:[{value:-367,unit:'days'}]})]}));assert.throws(()=>P.validateBackup({version:1,tasks:[],settings:{dateTime:'30:00'}}));assert.throws(()=>P.validateBackup({version:1,tasks:[],settings:{escalation:0}}));});
test('timer deadlines and 366-day offsets are precise',()=>{assert.equal(P.base(t({kind:'timer',deadline:123456789})),123456789);assert.equal(P.offsetMs({value:366,unit:'days'}),31622400000);assert.throws(()=>P.validate(t({reminders:[{value:367,unit:'days'}]})));});
test('invalid calendar dates and fractional offsets are rejected',()=>{assert.throws(()=>P.validate(t({date:'2026-02-31'})));assert.throws(()=>P.validate(t({reminders:[{value:.5,unit:'seconds'}]})));});
test('days-before offsets keep the same local hour',()=>{const due=+new Date(2026,2,8,9,0);const before=new Date(P.reminderAt(due,{value:1,unit:'days'}));assert.equal(before.getHours(),9);assert.equal(before.getDate(),7);});
test('completing a snoozed timer prevents a later snooze alert',()=>{const task=t({kind:'timer',deadline:1000,snooze:{index:0,at:2000}});assert.equal(P.snoozeReady(task,3000),true);task.completed=[0];assert.equal(P.snoozeReady(task,3000),false);});
test('birthday, long-term and timer categories remain distinct',()=>{assert.equal(P.group(t()),'plans');assert.equal(P.group(t({kind:'date'})),'plans');assert.equal(P.group(t({kind:'birthday'})),'birthdays');assert.equal(P.group(t({kind:'timer'})),'timers');});
test('dial crosses twelve o clock in both directions without resetting',()=>{const toRad=n=>n*Math.PI/180;assert.ok(Math.abs(P.dialDelta(toRad(179),toRad(-179))-toRad(2))<1e-10);assert.ok(Math.abs(P.dialDelta(toRad(-179),toRad(179))-toRad(-2))<1e-10);let unwrapped=0;for(let loop=0;loop<3;loop++)for(let step=0;step<36;step++)unwrapped+=P.dialDelta(toRad(step*10%360),toRad((step+1)*10%360));assert.ok(Math.abs(unwrapped/(2*Math.PI)-3)<1e-10);});
test('dial corners and center are scroll surfaces, only the annulus adjusts',()=>{for(const [x,y]of [[-1,-1],[1,-1],[-1,1],[1,1],[0,0],[.4,.2]])assert.equal(P.dialHit(x,y),false);assert.equal(P.dialHit(.84,0),true);assert.equal(P.dialHit(0,-.84),true);});
test('done one-off items expire after exactly 24 hours; dismissed items stay',()=>{const one=t(),two=t({id:'dismissed',dismissed:{0:1000}});P.done(one,0,1000);let state={tasks:[one,two]};assert.equal(P.cleanup(state,1000+86400000-1),false);assert.equal(P.cleanup(state,1000+86400000),true);assert.deepEqual(state.tasks.map(t=>t.id),['dismissed']);});
test('repeating everyday alarms remain separate and survive occurrence completion',()=>{const routine=t({kind:'everyday',mode:'interval',deadline:10000,repeat:{unit:'seconds',every:10,count:0}});P.validate(routine);assert.equal(P.group(routine),'everyday');P.done(routine,0,10000);assert.equal(routine.cleanupAt,undefined);assert.equal(P.next(routine,11000).due,20000);routine.paused=true;assert.equal(P.next(routine,11000),null);});
test('anchored dates ignore default time and origin-zone DST recurrence stays correct',()=>{const task=t({anchorAt:Date.parse('2026-03-07T14:00:00Z'),zoneId:'America/New_York',repeat:{unit:'days',every:1,count:0}});assert.equal(P.base(task,{dateTime:'20:00'}),Date.parse('2026-03-07T14:00:00Z'));assert.equal(P.at(task,1),Date.parse('2026-03-08T13:00:00Z'));});
test('high-frequency intervals seek the next occurrence without scanning old cycles',()=>{const task=t({kind:'everyday',mode:'interval',deadline:1000,repeat:{unit:'seconds',every:1,count:0}});assert.equal(P.next(task,100000000).due,100000000);});

test('Checking a legacy repeating to-do keeps only its original deadline and preserves completion',()=>{
 const due=Date.UTC(2026,10,10,9),task={id:'check',kind:'todo',title:'Check the list',date:'2026-11-10',time:'09:00',anchorAt:due,zoneId:'UTC',alertMode:'music',reminders:[{value:0,unit:'seconds'}],repeat:{unit:'days',every:1,count:3}};
 P.setTodoDone(task,true,due-1000);
 assert.equal(P.alarmsMuted(task),true);
 assert.deepEqual(P.occurrences(task,due,due+3*86400000).map(o=>o.due),[due]);
 assert.equal(P.firstIndex(task,due+5*86400000),0);
 assert.equal(P.validateBackup(JSON.parse(JSON.stringify({version:1,tasks:[task]}))).tasks[0].todoDoneAt,due-1000);
 task.todoAfterDone='vibrate';
 assert.equal(P.alarmsMuted(task),false);
 assert.equal(P.alertMode(task,{alertMode:'notification'}),'vibrate');
 P.setTodoDone(task,false,due+1000);
 assert.equal(P.todoDone(task),false);
 assert.equal(task.skipBefore,due+1000);
 assert.equal(P.alertMode(task,null),'music');
});
test('To-do count includes unique future reminders strictly before the deadline',()=>{
 const due=Date.UTC(2026,10,10,1);
 const offsets=P.intervalOffsets({every:15,start:60,unit:'minutes'});
 assert.deepEqual(offsets.map(item=>item.value),[60,45,30,15]);
 const task=t({kind:'todo',anchorAt:due,zoneId:'Asia/Kuala_Lumpur',reminders:[
  ...offsets,{value:1,unit:'hours'},{value:0,unit:'minutes'},{value:-5,unit:'minutes'}
 ]});
 assert.equal(P.todoReminderCount(task,due-61*60000),4);
 assert.equal(P.todoReminderCount(task,due-30*60000),1);
 assert.equal(P.todoReminderCount(task,due),0);
 task.todoDoneAt=due-61*60000;
 assert.equal(P.todoReminderCount(task,due-61*60000),0);
 task.todoAfterDone='vibrate';
 assert.equal(P.todoReminderCount(task,due-61*60000),4);
 assert.throws(()=>P.intervalOffsets({every:1,start:1000,unit:'minutes'}));
});

test('Undated to-dos survive backups and never schedule a deadline or snooze',()=>{
 const task=t({kind:'todo',noDeadline:true,date:'',time:'',reminders:[],snooze:{at:1,index:0}});
 assert.equal(P.validateBackup({version:1,tasks:[task]}).tasks[0].noDeadline,true);
 assert.equal(P.alarmsMuted(task),true);
 assert.equal(P.occurrences(task,0,Date.now()+1e12).length,0);
 assert.equal(P.next(task),null);
 assert.equal(P.snoozeReady(task,Date.now()),false);
});
test('Birthday midnight anchor is independent of the default notification hour',()=>{
 const task=t({kind:'birthday',time:'00:00'});
 assert.equal(new Date(P.base(task,{dateTime:'09:00'})).getHours(),0);
});

test('Birthday without reminders remains in the calendar and never snoozes',()=>{
 const task=t({kind:'birthday',time:'00:00',reminders:[],snooze:{at:1,index:0}});
 assert.equal(P.validateBackup({version:1,tasks:[task]}).tasks[0].reminders.length,0);
 assert.equal(P.alarmsMuted(task),true);
 assert.equal(P.snoozeReady(task,Date.now()),false);
 assert.equal(P.occurrences(task,P.base(task),P.base(task)+86400000).length,1);
 const midnight=P.base(task);
 assert.equal(P.reminderAt(midnight,{value:-9,unit:'hours'}),midnight+9*3600000);
});
