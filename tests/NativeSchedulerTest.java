package com.sakura.planner;
import org.json.*;import java.time.*;import java.util.TimeZone;
public class NativeSchedulerTest {
 static int passed=0;static void check(boolean v,String msg){if(!v)throw new AssertionError(msg);passed++;}
 static JSONObject state(JSONObject t)throws Exception{return new JSONObject().put("tasks",new JSONArray().put(t)).put("settings",new JSONObject()).put("nativeFired",new JSONArray());}
 static JSONObject timer(long at)throws Exception{return new JSONObject().put("id","a").put("title","Test").put("kind","timer").put("deadline",at).put("revision",1).put("reminders",new JSONArray().put(new JSONObject().put("value",0).put("unit","seconds"))).put("repeat",new JSONObject().put("unit","").put("every",1).put("count",0));}
 public static void main(String[] args)throws Exception{TimeZone.setDefault(TimeZone.getTimeZone("UTC"));long now=Instant.parse("2026-10-26T12:00:00Z").toEpochMilli();JSONObject t=timer(now+10000),s=state(t);Scheduler.Event e=Scheduler.next(s,now);check(e.at==now+10000,"exact timer deadline");Store.add(s,"nativeFired",e.key);check(Scheduler.next(s,now)==null,"delivered reminder must not repeat");t=timer(now+10000);t.put("completed",new JSONArray().put(0));check(Scheduler.next(state(t),now)==null,"completed timers do not schedule");t=timer(now+10000);t.put("reminders",new JSONArray().put(new JSONObject().put("value",5).put("unit","seconds")));check(Scheduler.next(state(t),now).at==now+5000,"seconds offset");
 t=timer(now+10000);t.getJSONObject("repeat").put("unit","hours").put("every",2).put("count",2);t.put("completed",new JSONArray().put(0));check(Scheduler.next(state(t),now).index==1,"next recurrence after completion");check(Scheduler.next(state(t),now).at==now+10000+7200000,"repeat every 2 hours");t.put("completed",new JSONArray().put(0).put(1));check(Scheduler.next(state(t),now)==null,"finite recurrence stops");
 t=timer(now+10000);s=state(t);Store.add(s,"acks","a:1:0");check(Scheduler.next(s,now)!=null,"dismissing a pre-reminder preserves the due reminder");Store.add(s,"nativeFired",Scheduler.next(s,now).key);t.put("revision",2);check(Scheduler.next(s,now)!=null,"edited occurrence is active again");
 t=timer(now-10000);s=state(t);Store.add(s,"nativeFired",Scheduler.next(s,now).key);Store.add(s,"acks","a:1:0");t.put("snooze",new JSONObject().put("index",0).put("at",now+300000));check(Scheduler.next(s,now).snooze,"snooze survives acknowledgement");check(Scheduler.next(s,now).at==now+300000,"5 minute snooze deadline");
 t=timer(now+10000);s=state(t);JSONObject settings=s.getJSONObject("settings");settings.put("quiet",true).put("quietStart","11:00").put("quietEnd","13:00");check(Scheduler.next(s,now).at==now+10000,"timer overrides quiet hours");t.put("kind","precise").put("date","2026-10-26").put("time","12:01").put("alertMode","notification");check(Scheduler.next(s,now).at==now+3600000,"regular reminder waits until quiet end");
 t=timer(now-10000);s=state(t);Store.add(s,"nativeFired",Scheduler.next(s,now).key);JSONObject p=new JSONObject().put("id","a").put("revision",1).put("index",0).put("due",now-10000).put("last",now-60000).put("count",0);s.put("pending",new JSONArray().put(p));s.getJSONObject("settings").put("escalation",1);check(Scheduler.next(s,now).escalation,"balanced follow-up exists");p.put("count",1);check(Scheduler.next(s,now)==null,"balanced sends only one follow-up");s.getJSONObject("settings").put("profile","persistent");check(Scheduler.next(s,now).escalation,"persistent follow-ups continue");s.getJSONObject("settings").put("profile","gentle");check(Scheduler.next(s,now)==null,"gentle has no follow-up");
 for(String kind:new String[]{"precise","date","birthday"})for(String mode:new String[]{"music","vibrate","notification"}){JSONObject task=timer(now+60000).put("kind",kind).put("anchorAt",now+60000).put("alertMode",mode);JSONObject data=state(task);data.getJSONObject("settings").put("quiet",true).put("quietStart","11:00").put("quietEnd","13:00");check(Scheduler.next(data,now).at==(mode.equals("notification")?now+3600000:now+60000),"Quiet hours honor explicit mode for "+kind+" "+mode);check(Scheduler.alarm(task),"Due alarms support continuous delivery "+kind);}
 JSONObject todo=timer(now+60000).put("kind","todo").put("anchorAt",now+60000).put("alertMode","music");
 todo.getJSONObject("repeat").put("unit","days").put("count",2);
 todo.getJSONArray("reminders").put(new JSONObject().put("value",15).put("unit","seconds").put("alertMode","notification"));
 JSONObject planner=state(todo);
 check(Scheduler.next(planner,now).at==now+45000,"To-do pre-reminder uses the deadline");
 Scheduler.markTodo(todo,true,now);
 check(Scheduler.next(planner,now)==null,"Completed to-do suppresses every reminder and repeat");
 check(Scheduler.next(Snapshot.minimal(planner),now)==null,"Completion survives Direct Boot");
 check(Scheduler.base(todo,planner)==now+60000&&!todo.has("cleanupAt"),"Completion retains the deadline");
 todo.put("todoAfterDone","vibrate");
 JSONObject boot=Snapshot.minimal(planner),bootTask=Store.task(boot,"a");
 Scheduler.Event reminder=Scheduler.next(boot,now);
 check(reminder!=null&&"vibrate".equals(AlertMode.event(boot,bootTask,reminder)),"Completed reminder override survives Direct Boot");
 Store.add(boot,"nativeFired",reminder.key);
 check("vibrate".equals(AlertMode.event(boot,bootTask,Scheduler.next(boot,now))),"Completed main alarm uses the same override");
 Scheduler.markTodo(todo,false,now+47000);
 Scheduler.Event main=Scheduler.next(planner,now+47000);
 check(main!=null&&main.at==now+60000&&"music".equals(AlertMode.event(planner,todo,main)),"Reopening resumes future alarms without replaying reminders");

 todo.getJSONArray("reminders").put(new JSONObject().put("value",-15).put("unit","seconds"));
 Store.add(planner,"nativeFired",main.key);
 check(Scheduler.next(planner,now+61000)==null,"Legacy repeats and after-deadline offsets are never scheduled");
 JSONObject quietTodo=timer(now+60000).put("kind","todo").put("anchorAt",now+60000).put("alertMode","music");
 quietTodo.getJSONArray("reminders").put(new JSONObject().put("value",15).put("unit","seconds").put("alertMode","notification"));
 JSONObject quietPlanner=state(quietTodo);
 quietPlanner.getJSONObject("settings").put("quiet",true).put("quietStart","11:00").put("quietEnd","13:00");
 check(Scheduler.next(quietPlanner,now).originalAt==now+60000,"A quiet-hours reminder cannot be deferred past the deadline");

 JSONObject birthday=timer(now-10000).put("kind","birthday").put("anchorAt",now-10000).put("reminders",new JSONArray()).put("snooze",new JSONObject().put("index",0).put("at",now));
 check(Scheduler.next(state(birthday),now)==null,"Birthday with no reminders never schedules an alarm or snooze");

 JSONObject noBirthday=state(birthday);
 noBirthday.put("dispatch",new JSONObject().put("event",new Scheduler.Event("a","old-retry",0,0,now,now).json()).put("retryAt",now));
 check(Scheduler.next(noBirthday,now)==null,"Deleting birthday reminders cancels a queued delivery retry");
 noBirthday.remove("dispatch");
 noBirthday.put("pending",new JSONArray().put(new JSONObject().put("id","a").put("revision",1).put("index",0).put("last",now-600000)));
 check(Scheduler.next(noBirthday,now)==null,"Deleting birthday reminders cancels follow-ups");
 System.out.println("Native scheduler tests: "+passed+" assertions passed.");}}
