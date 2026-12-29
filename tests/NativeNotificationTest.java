package com.sakura.planner;
import org.json.*;import java.time.*;
public class NativeNotificationTest {
 static int n;static void check(boolean b,String message){if(!b)throw new AssertionError(message);n++;}
 public static void main(String[]args)throws Exception{for(String kind:new String[]{"precise","date","birthday","everyday","timer"}){JSONObject t=new JSONObject().put("kind",kind).put("zoneId","Asia/Kuala_Lumpur");int icon=NotificationTemplate.icon(t);check(icon==(kind.equals("timer")?R.drawable.ic_notice_stopwatch:kind.equals("everyday")?R.drawable.ic_notice_alarm:kind.equals("birthday")?R.drawable.ic_notice_cake:R.drawable.ic_notice_calendar),"Requested side icon for "+kind);String row=NotificationTemplate.main(t,Instant.parse("2026-11-06T08:00:00Z").toEpochMilli());check(row.contains("16:00")==!(kind.equals("date")||kind.equals("birthday")),"Date-only and timed metadata "+kind);}
 check(NotificationTemplate.status(true,1900000,1000000).equals("Starts in 15 min"),"Early reminder");check(NotificationTemplate.status(true,1000000,1900000).equals("After event · 15 min"),"After reminder");check(NotificationTemplate.status(false,1000000,1300000).equals("Overdue · 5 min late"),"Overdue main");check(NotificationTemplate.status(false,1000000,1000000).equals("Now · Main alarm"),"Main alarm now");System.out.println("Native notification tests: "+n+" assertions passed.");}
}
