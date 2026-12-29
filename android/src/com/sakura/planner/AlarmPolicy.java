package com.sakura.planner;
import org.json.*;
final class AlarmPolicy {
 static boolean permits(JSONObject settings,long scheduled,long now){if(scheduled>=now-60000)return true;String p=settings.optString("catchupPolicy","recent");if(p.equals("none"))return false;return p.equals("latest")||now-scheduled<=Math.max(1,settings.optInt("catchupHours",24))*3600000L;}
 static long window(JSONObject settings){return settings.optString("catchupPolicy","recent").equals("latest")?3660L*86400000L:Math.max(1,settings.optInt("catchupHours",24))*3600000L;}
 static String late(long original,long now){long seconds=Math.max(0,(now-original)/1000);if(seconds<60)return seconds+" seconds late";if(seconds<3600)return seconds/60+" minutes late";if(seconds<86400)return seconds/3600+" hours "+seconds%3600/60+" minutes late";return seconds/86400+" days "+seconds%86400/3600+" hours late";}
}
