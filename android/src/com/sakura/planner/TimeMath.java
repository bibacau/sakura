package com.sakura.planner;
import java.time.*;
public final class TimeMath {
 public static long occurrence(long base,int i,int every,String unit,ZoneId zone){
  ZonedDateTime d=Instant.ofEpochMilli(base).atZone(zone);long n=(long)i*every;
  switch(unit){case "seconds":return base+n*1000L;case "minutes":return base+n*60000L;case "hours":return base+n*3600000L;case "days":return d.plusDays(n).toInstant().toEpochMilli();case "weeks":return d.plusWeeks(n).toInstant().toEpochMilli();case "months":return d.plusMonths(n).toInstant().toEpochMilli();case "years":return d.plusYears(n).toInstant().toEpochMilli();default:return base;}
 }
 public static int first(long base,long from,int every,String unit){long span=unit.equals("seconds")?1000L:unit.equals("minutes")?60000L:unit.equals("hours")?3600000L:unit.equals("days")?86400000L:unit.equals("weeks")?604800000L:unit.equals("months")?2678400000L:31622400000L;return (int)Math.max(0,Math.min(Integer.MAX_VALUE-10,(from-base)/span/Math.max(1,every)-3));}
}
