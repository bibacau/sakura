package com.sakura.planner;
import android.content.*;import android.graphics.*;import android.content.res.ColorStateList;import android.view.*;import android.widget.*;import org.json.*;
/** Public display preferences only. Private planner text remains in credential storage. */
final class ThemePalette {
 final JSONObject data;final int bg,panel,text,muted,accent,secondary,line,onAccent,nav;final boolean dark;final Typeface heading;
 ThemePalette(Context c,JSONObject d)throws Exception{data=d;bg=color("bg");panel=color("panel");text=color("text");muted=color("muted");accent=color("accent");secondary=color("secondary");line=color("line");onAccent=color("onAccent");nav=color("nav");dark=d.optBoolean("dark");String font=d.optString("font");Typeface face=Typeface.DEFAULT;try{if(font.equals("serif"))face=Typeface.SERIF;else if(font.equals("graphite"))face=Typeface.createFromAsset(c.getAssets(),"www/themes/fonts/BarlowCondensed-SemiBold.ttf");else if(font.equals("playful"))face=Typeface.createFromAsset(c.getAssets(),"www/themes/fonts/Fredoka.ttf");}catch(RuntimeException ignored){}heading=face;}
 int color(String key)throws Exception{return Color.parseColor(data.getString(key));}
 static ThemePalette get(Context c,String id){try{java.io.InputStream in=c.getAssets().open("www/themes/catalog.json");java.io.ByteArrayOutputStream out=new java.io.ByteArrayOutputStream();try{byte[] b=new byte[4096];int n;while((n=in.read(b))!=-1)out.write(b,0,n);}finally{in.close();}JSONArray entries=new JSONArray(out.toString("UTF-8"));JSONObject selected=entries.getJSONObject(0);for(int i=0;i<entries.length();i++)if(id.equals(entries.getJSONObject(i).optString("id")))selected=entries.getJSONObject(i);return new ThemePalette(c,selected);}catch(Exception e){throw new IllegalStateException("Bundled theme catalog unavailable",e);}}
 static ThemePalette load(Context c){return get(c,Scheduler.settings(Store.load(c)).optString("appTheme","sakura"));}
 void window(Window w){w.setStatusBarColor(bg);w.setNavigationBarColor(nav);w.getDecorView().setSystemUiVisibility(dark?0:View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR|View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);}
 void button(Button b){b.setBackgroundTintList(ColorStateList.valueOf(accent));b.setTextColor(onAccent);b.setTypeface(heading);}
}
