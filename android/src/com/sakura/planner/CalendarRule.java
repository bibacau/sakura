package com.sakura.planner;
import org.json.*;import java.time.*;import java.time.temporal.ChronoUnit;import java.util.*;
/** Calendar day indices remain stable across excluded days, DST, snooze and process recovery. */
final class CalendarRule {
 static boolean enabled(JSONObject t){return "everyday".equals(t.optString("kind"))&&"calendar".equals(t.optString("mode"));}
 static ZoneId zone(JSONObject t){return ZoneId.of(t.optString("zoneId",ZoneId.systemDefault().getId()));}
 static ZonedDateTime base(JSONObject t){return Instant.ofEpochMilli(t.optLong("anchorAt")).atZone(zone(t));}
 static Set<LocalDate> dates(JSONObject t,String key){Set<LocalDate> out=new TreeSet<>();JSONArray a=t.optJSONArray(key);if(a!=null)for(int i=0;i<a.length();i++)try{out.add(LocalDate.parse(a.optString(i)));}catch(Exception ignored){}return out;}
 static Set<Integer> days(JSONObject t){Set<Integer> out=new HashSet<>();JSONArray a=t.optJSONArray("weekdays");if(a!=null)for(int i=0;i<a.length();i++)if(a.optInt(i)>=1&&a.optInt(i)<=7)out.add(a.optInt(i));return out;}
 static boolean weekly(JSONObject t){return !"dates".equals(t.optString("schedulePolicy"));}
 static boolean eligible(JSONObject t,LocalDate d){return !dates(t,"excludeDates").contains(d)&&((weekly(t)&&days(t).contains(d.getDayOfWeek().getValue()))||dates(t,"includeDates").contains(d));}
 static long rank(JSONObject t,int index){if(index<0)return 0;LocalDate start=base(t).toLocalDate(),end=start.plusDays(index);Set<Integer> weekdays=days(t);Set<LocalDate> includes=dates(t,"includeDates"),excludes=dates(t,"excludeDates");long n=0;
  if(weekly(t)){n=((long)index+1)/7*weekdays.size();int rest=(index+1)%7;for(int i=0;i<rest;i++)if(weekdays.contains(start.plusDays(i).getDayOfWeek().getValue()))n++;}
  for(LocalDate d:includes)if(!d.isBefore(start)&&!d.isAfter(end)&&(!weekly(t)||!weekdays.contains(d.getDayOfWeek().getValue())))n++;
  for(LocalDate d:excludes)if(!d.isBefore(start)&&!d.isAfter(end)&&((weekly(t)&&weekdays.contains(d.getDayOfWeek().getValue()))||includes.contains(d)))n--;
  return n;
 }
 static int indexOfRank(JSONObject t,long wanted,int hi){int lo=0;while(lo<hi){int mid=lo+(hi-lo)/2;if(rank(t,mid)>=wanted)hi=mid;else lo=mid+1;}return lo;}
 static int bound(JSONObject t){boolean finiteDates=!weekly(t)||days(t).isEmpty();int maximum=Integer.MAX_VALUE-10;if(finiteDates){LocalDate start=base(t).toLocalDate();long last=-1;for(LocalDate d:dates(t,"includeDates"))if(eligible(t,d))last=Math.max(last,ChronoUnit.DAYS.between(start,d));maximum=(int)Math.max(0,Math.min(Integer.MAX_VALUE-10,last+1));}int count=t.optJSONObject("repeat")==null?0:t.optJSONObject("repeat").optInt("count");if(count<=0)return maximum;int high=finiteDates?Math.max(0,maximum-1):Math.max(7,count*7);while(!finiteDates&&rank(t,high)<count&&high<10000000)high*=2;if(rank(t,high)<count)return maximum;return indexOfRank(t,count,high)+1;}
 static boolean allows(JSONObject t,int index){return index>=0&&index<bound(t)&&eligible(t,base(t).toLocalDate().plusDays(index));}
 static int rawIndex(JSONObject t,long target){ZonedDateTime b=base(t),d=Instant.ofEpochMilli(target).atZone(zone(t));long index=ChronoUnit.DAYS.between(b.toLocalDate(),d.toLocalDate());if(d.toLocalTime().isBefore(b.toLocalTime()))index--;return (int)Math.max(-1,Math.min(Integer.MAX_VALUE-20,index));}
 static int first(JSONObject t,long target){int raw=Math.min(rawIndex(t,target),bound(t)-1);long n=rank(t,raw);return n<=0?0:indexOfRank(t,n,Math.max(0,raw));}
 static boolean later(JSONObject t,int index,long target){return rank(t,Math.min(rawIndex(t,target),bound(t)-1))>rank(t,index);}
}
