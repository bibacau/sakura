/* Shared calendar logic. Dates without a time are anchored to the user's chosen local reminder hour. */
(function(root){
'use strict';
const units={seconds:1000,minutes:60000,hours:3600000,days:86400000};
function group(t){return t.kind==='timer'?'timers':t.kind==='everyday'?'everyday':t.kind==='birthday'?'birthdays':t.kind==='todo'?'todos':'plans';}
function dialDelta(previous,current){let d=current-previous;while(d>Math.PI)d-=2*Math.PI;while(d< -Math.PI)d+=2*Math.PI;return d;}
function dialHit(x,y){const r=Math.hypot(x,y);return r>=.76&&r<=.96;}
function todoDone(t){return t?.kind==='todo'&&Number(t.todoDoneAt)>0;}
function alarmsMuted(t){return t?.kind==='birthday'&&!t.reminders?.length||t?.kind==='todo'&&t.noDeadline===true||todoDone(t)&&!t.todoAfterDone;}
function setTodoDone(t,checked,now){
 if(t.kind!=='todo'||todoDone(t)===checked)return;
 t.todoDoneAt=checked?now:0;
 t.skipBefore=now;
 delete t.snooze;
}
function done(t,index,now){
 if(t.kind==='todo'){setTodoDone(t,true,now);return;}
t.completed=[...new Set([...(t.completed||[]),index])];t.completedAt={...t.completedAt,[index]:now};if(t.kind!=='everyday'&&!t.repeat?.unit)t.cleanupAt=now+86400000;}
function cleanup(state,now){const before=state.tasks.length;state.tasks=state.tasks.filter(t=>t.kind==='everyday'||t.kind==='todo'||t.repeat?.unit||!(Number(t.cleanupAt)<=now));return before!==state.tasks.length;}
function late(original,now){const s=Math.max(0,Math.floor((now-original)/1000));return s<60?s+' seconds late':s<3600?Math.floor(s/60)+' minutes late':s<86400?Math.floor(s/3600)+' hours '+Math.floor(s%3600/60)+' minutes late':Math.floor(s/86400)+' days late';}
function zoned(ms,zone){if(!zone)return null;const p={};new Intl.DateTimeFormat('en-GB',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(new Date(ms)).forEach(v=>{if(v.type!=='literal')p[v.type]=Number(v.value);});return p;}
function inZone(p,zone){const target=Date.UTC(p.year,p.month-1,p.day,p.hour||0,p.minute||0,p.second||0);let guess=target,seen=[];for(let i=0;i<5;i++){const x=zoned(guess,zone),projected=Date.UTC(x.year,x.month-1,x.day,x.hour,x.minute,x.second),next=guess+target-projected;if(next===guess)return guess;if(seen.includes(next))return Math.max(guess,next);seen.push(guess);guess=next;}return guess;}
function calendarShift(ms,n,unit,zone){if(!zone){const d=new Date(ms),day=d.getDate();if(unit==='days')d.setDate(day+n);else{d.setDate(1);if(unit==='months')d.setMonth(d.getMonth()+n);else d.setFullYear(d.getFullYear()+n);d.setDate(Math.min(day,new Date(d.getFullYear(),d.getMonth()+1,0).getDate()));}return +d;}const p=zoned(ms,zone),d=new Date(Date.UTC(p.year,p.month-1,p.day,12));if(unit==='days')d.setUTCDate(d.getUTCDate()+n);else{const day=d.getUTCDate();d.setUTCDate(1);if(unit==='months')d.setUTCMonth(d.getUTCMonth()+n);else d.setUTCFullYear(d.getUTCFullYear()+n);d.setUTCDate(Math.min(day,new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate()));}return inZone({...p,year:d.getUTCFullYear(),month:d.getUTCMonth()+1,day:d.getUTCDate()},zone);}
function alertMode(t,r,settings={},afterCompletion=true){if(afterCompletion&&todoDone(t)&&t.todoAfterDone)return t.todoAfterDone;if(['music','vibrate','notification'].includes(r?.alertMode))return r.alertMode;if(t?.kind==='birthday'&&r&&Number.isFinite(Number(r.value))&&Number(r.value)!==0)return 'notification';if(['music','vibrate','notification'].includes(t?.alertMode))return t.alertMode;if(t?.kind==='birthday')return 'notification';return settings.sound!==false?'music':settings.vibrate!==false?'vibrate':'notification';}
function offsetMs(r){return Number(r.value)*units[r.unit];}
function snoozeReady(t,now){return !alarmsMuted(t)&&!t.archived&&!!t.snooze&&t.snooze.at<=now&&!(t.completed||[]).includes(t.snooze.index);}
function reminderAt(due,r,zone){return r.unit==='days'?calendarShift(due,-Number(r.value),'days',zone):due-offsetMs(r);}
function base(t,settings={}){if(t.kind==='todo'&&t.noDeadline===true)return NaN;return t.kind==='timer'||t.kind==='everyday'&&t.mode==='interval'?Number(t.deadline):Number.isFinite(t.anchorAt)?t.anchorAt:new Date(t.date+'T'+(t.kind==='date'||t.kind==='birthday'?(t.kind==='birthday'&&t.time?t.time:settings.dateTime||'09:00'):(t.time||'09:00'))+':00').getTime();}

function calendarRule(t){return t.kind==='everyday'&&t.mode==='calendar';}
function ruleStart(t){const b=base(t),p=t.zoneId?zoned(b,t.zoneId):{year:new Date(b).getFullYear(),month:new Date(b).getMonth()+1,day:new Date(b).getDate(),hour:new Date(b).getHours(),minute:new Date(b).getMinutes(),second:0};return {...p,serial:Date.UTC(p.year,p.month-1,p.day)/86400000};}
function ruleDate(t,i){return new Date((ruleStart(t).serial+i)*86400000).toISOString().slice(0,10);}
function ruleEligible(t,date){const weekday=(new Date(date+'T12:00:00Z').getUTCDay()||7);return !(t.excludeDates||[]).includes(date)&&((t.schedulePolicy!=='dates'&&(t.weekdays||[]).includes(weekday))||(t.includeDates||[]).includes(date));}
function ruleRank(t,i){if(i<0)return 0;const start=ruleStart(t),date=ruleDate(t,i),days=new Set(t.weekdays||[]),inc=new Set(t.includeDates||[]),exc=new Set(t.excludeDates||[]);let n=0;const first=(new Date(start.serial*86400000).getUTCDay()||7);if(t.schedulePolicy!=='dates'){n=Math.floor((i+1)/7)*days.size;for(let d=0;d<(i+1)%7;d++)if(days.has((first-1+d)%7+1))n++;}const lo=ruleDate(t,0);for(const d of inc)if(d>=lo&&d<=date&&(t.schedulePolicy==='dates'||!days.has(new Date(d+'T12:00:00Z').getUTCDay()||7)))n++;for(const d of exc)if(d>=lo&&d<=date&&((t.schedulePolicy!=='dates'&&days.has(new Date(d+'T12:00:00Z').getUTCDay()||7))||inc.has(d)))n--;return n;}
function ruleNth(t,n,hi){let lo=0;while(lo<hi){const mid=Math.floor((lo+hi)/2);if(ruleRank(t,mid)>=n)hi=mid;else lo=mid+1;}return lo;}
function repeatMax(t){if(t.kind==='todo')return 1;const r=t.repeat||{};if(!calendarRule(t))return r.unit?(r.count||Infinity):1;let max=Infinity;const finite=t.schedulePolicy==='dates'||!(t.weekdays||[]).length;if(finite){max=0;const start=ruleStart(t).serial;for(const d of t.includeDates||[])if(ruleEligible(t,d))max=Math.max(max,Date.parse(d+'T00:00:00Z')/86400000-start+1);}if(!r.count)return max;let hi=finite?Math.max(0,max-1):Math.max(7,r.count*7);while(!finite&&ruleRank(t,hi)<r.count&&hi<10000000)hi*=2;return ruleRank(t,hi)<r.count?max:ruleNth(t,r.count,hi)+1;}
function allowed(t,i){return !calendarRule(t)||i>=0&&i<repeatMax(t)&&ruleEligible(t,ruleDate(t,i));}
function ruleRaw(t,target){const b=ruleStart(t),d=t.zoneId?zoned(target,t.zoneId):{year:new Date(target).getFullYear(),month:new Date(target).getMonth()+1,day:new Date(target).getDate(),hour:new Date(target).getHours(),minute:new Date(target).getMinutes(),second:new Date(target).getSeconds()};let i=Date.UTC(d.year,d.month-1,d.day)/86400000-b.serial;if(d.hour*3600+d.minute*60+d.second<b.hour*3600+b.minute*60+b.second)i--;return i;}
function ruleFirst(t,target){const raw=Math.min(ruleRaw(t,target),repeatMax(t)-1),n=ruleRank(t,raw);return n<=0?0:ruleNth(t,n,Math.max(0,raw));}
function ruleLater(t,i,target){return ruleRank(t,Math.min(ruleRaw(t,target),repeatMax(t)-1))>ruleRank(t,i);}

function at(t,i,settings={}){const b=base(t,settings),r=t.repeat||{},n=i*(Number(r.every)||1);if(!i)return b;if(t.kind==='todo')return NaN;if(['seconds','minutes','hours'].includes(r.unit))return b+n*units[r.unit];if(r.unit==='days'||r.unit==='weeks')return calendarShift(b,n*(r.unit==='weeks'?7:1),'days',t.zoneId);if(r.unit==='months'||r.unit==='years')return calendarShift(b,n,r.unit,t.zoneId);return NaN;}
function firstIndex(t,from,settings={}){if(calendarRule(t))return ruleFirst(t,from);if(t.kind==='todo'||!t.repeat||!t.repeat.unit)return 0;const b=base(t,settings),r=t.repeat;let rough=r.unit==='seconds'?Math.floor((from-b)/(1000*r.every)):r.unit==='minutes'?Math.floor((from-b)/(60000*r.every)):r.unit==='hours'?Math.floor((from-b)/(3600000*r.every)):r.unit==='days'?Math.floor((from-b)/(86400000*r.every)):r.unit==='weeks'?Math.floor((from-b)/(604800000*r.every)):r.unit==='months'?Math.floor((from-b)/(2678400000*r.every)):Math.floor((from-b)/(31622400000*r.every));return Math.max(0,rough-2);}
function occurrences(t,from,to,settings={}){if(t.archived||t.paused||Number(t.cleanupAt)<=from)return [];const r=t.repeat||{},max=repeatMax(t),out=[];let i=firstIndex(t,from,settings);for(;i<max;i++){const due=at(t,i,settings);if(!Number.isFinite(due)||due>to)break;if(allowed(t,i)&&due>=from&&!(t.completed||[]).includes(i))out.push({task:t,index:i,due,key:t.id+':'+i});if(out.length>20000)break;}return out;}
function next(t,now=Date.now(),settings={}){if(t.archived||t.paused||Number(t.cleanupAt)<=now)return null;const max=repeatMax(t);let past=null;for(let i=Math.min(firstIndex(t,now,settings),max-1),n=0;i<max&&n<50000;i++,n++){const due=at(t,i,settings);if(!Number.isFinite(due))break;if(!allowed(t,i)||(t.kind==='everyday'&&due<=Number(t.skipBefore||0))||(t.completed||[]).includes(i))continue;const o={task:t,index:i,due,key:t.id+':'+i};if(due>=now)return o;past=o;}return past;}
function validate(t){if(!t||typeof t.id!=='string'||typeof t.title!=='string'||!t.title.trim()||t.title.length>180)throw Error('Give this plan a title of 1–180 characters.');if(!['precise','date','timer','birthday','everyday','todo'].includes(t.kind))throw Error('Unknown plan type.');if(t.kind==='timer'||t.kind==='everyday'&&t.mode==='interval'){if(!Number.isFinite(t.deadline))throw Error('Invalid timer.');}else if(!(t.kind==='todo'&&t.noDeadline===true)&&(!/^\d{4}-\d{2}-\d{2}$/.test(t.date)||!Number.isFinite(base(t))))throw Error('Choose a valid date.');if(!(t.kind==='todo'&&t.noDeadline===true)&&t.kind!=='timer'&&!(t.kind==='everyday'&&t.mode==='interval')){const d=new Date(t.date+'T00:00:00');if(d.getFullYear()!==Number(t.date.slice(0,4))||d.getMonth()+1!==Number(t.date.slice(5,7))||d.getDate()!==Number(t.date.slice(8,10)))throw Error('Choose a valid calendar date.');}if(!Array.isArray(t.reminders)||t.reminders.some(r=>!units[r.unit]||!Number.isInteger(Number(r.value))||Math.abs(offsetMs(r))>366*86400000))throw Error('Reminder offsets must be within 366 days before or after the event.');if([t,...t.reminders].some(r=>r.alertMode!==undefined&&r.alertMode!==''&&!['music','vibrate','notification'].includes(r.alertMode)))throw Error('Choose one of the three alert modes.');if(t.repeat?.unit&&(!['seconds','minutes','hours','days','weeks','months','years'].includes(t.repeat.unit)||!Number.isInteger(t.repeat.every)||t.repeat.every<1||!Number.isInteger(t.repeat.count)||t.repeat.count<0))throw Error('Invalid repeat interval or count.');if(calendarRule(t)){if(!['weekly','dates'].includes(t.schedulePolicy)||!Array.isArray(t.weekdays)||t.weekdays.some(d=>!Number.isInteger(d)||d<1||d>7))throw Error('Choose valid weekdays.');for(const field of ['includeDates','excludeDates'])if(!Array.isArray(t[field])||t[field].some(d=>!/^\d{4}-\d{2}-\d{2}$/.test(d)||!Number.isFinite(Date.parse(d+'T00:00:00Z'))||new Date(d+'T00:00:00Z').toISOString().slice(0,10)!==d))throw Error('Choose valid exception dates.');if(t.schedulePolicy==='dates'&&!t.includeDates.length)throw Error('Select at least one included date.');if(t.schedulePolicy==='weekly'&&!t.weekdays.length&&!t.includeDates.length)throw Error('Select weekdays or included dates.');}if(t.kind==='todo'){
 if(t.noDeadline!==undefined&&typeof t.noDeadline!=='boolean')throw Error('Choose a valid deadline option.');
 if(!t.noDeadline&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(t.time||''))throw Error('Choose a deadline time.');
 if(t.todoDoneAt!==undefined&&(!Number.isFinite(t.todoDoneAt)||t.todoDoneAt<0))throw Error('Invalid to-do completion time.');
 if(t.todoAfterDone!==undefined&&!['','music','vibrate','notification'].includes(t.todoAfterDone))throw Error('Choose a valid alert mode for completed to-dos.');
 if(t.todoReminder)intervalOffsets(t.todoReminder);
 }if(t.alarmSound!==undefined&&!['','system','custom','blossom','aurora','marimba','starlight','sunrise','pulse'].includes(t.alarmSound))throw Error('Choose an available alarm sound.');return t;}
function validateBackup(data){if(data?.version!==1||!Array.isArray(data.tasks))throw Error('This is not a Sakura backup.');if(data.tasks.length>10000)throw Error('Backup is too large.');const ids=new Set;for(const t of data.tasks){validate(t);if(ids.has(t.id))throw Error('Duplicate plan ID.');ids.add(t.id);}const s=data.settings||{};
 if(s.todoSort!==undefined&&!['added','due','custom'].includes(s.todoSort))throw Error('Invalid to-do sort order.');
 if(s.todoOrder!==undefined&&(!Array.isArray(s.todoOrder)||s.todoOrder.length>10000||s.todoOrder.some(id=>typeof id!=='string')))throw Error('Invalid custom to-do order.');
 if(s.alarmSound!==undefined&&!['system','custom','blossom','aurora','marimba','starlight','sunrise','pulse'].includes(s.alarmSound))throw Error('Choose an available alarm sound.');if(s.catchupPolicy&&!['recent','latest','none'].includes(s.catchupPolicy))throw Error('Invalid catch-up policy.');if(s.catchupHours!==undefined&&(!Number.isFinite(Number(s.catchupHours))||s.catchupHours<1||s.catchupHours>8760))throw Error('Catch-up window must be 1–8760 hours.');if(s.catchupMax!==undefined&&(!Number.isInteger(Number(s.catchupMax))||s.catchupMax<1||s.catchupMax>10))throw Error('Choose 1–10 recovery notifications.');if(s.dateTime&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(s.dateTime))throw Error('Invalid daily reminder time.');if(s.profile&&!['gentle','balanced','persistent'].includes(s.profile))throw Error('Invalid notification profile.');if(s.escalation!==undefined&&(!Number.isFinite(Number(s.escalation))||s.escalation<1||s.escalation>1440))throw Error('Escalation must be 1–1440 minutes.');return data;}
function intervalOffsets({every,start,unit,alertMode=''}){
 if(!['minutes','hours','days'].includes(unit)||!Number.isInteger(every)||every<1||
    !Number.isInteger(start)||start<1||start*units[unit]>366*units.days||Math.ceil(start/every)>500||
    !['','music','vibrate','notification'].includes(alertMode)){
  throw Error('Use positive reminder intervals, up to 366 days before the deadline and 500 reminders.');
 }
 const offsets=[];
 for(let value=start;value>0;value-=every)offsets.push({value,unit,alertMode,todoInterval:true});
 return offsets;
}
function todoReminderCount(t, now) {
 const due=base(t), start=Math.max(now,Number(t.skipBefore||0));
 if(alarmsMuted(t))return 0;
 const times=new Set();
 for(const reminder of t.reminders){
  if(Number(reminder.value)<=0)continue;
  const at=reminderAt(due,reminder,t.zoneId);
  if(at>start&&at<due)times.add(at);
 }
 return times.size;
 }
const api={todoDone,alarmsMuted,setTodoDone,intervalOffsets,todoReminderCount,alertMode,calendarRule,repeatMax,allowed,ruleLater,ruleRank,firstIndex,group,dialDelta,dialHit,done,cleanup,late,units,offsetMs,snoozeReady,reminderAt,base,at,occurrences,next,validate,validateBackup};if(typeof module!=='undefined')module.exports=api;root.Planner=api;
})(typeof window!=='undefined'?window:globalThis);
