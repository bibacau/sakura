package com.sakura.planner;
import android.content.*;import android.media.*;import android.net.Uri;import android.os.*;import org.json.*;
final class AlarmMusic {
 static MediaPlayer preview;static Ringtone previewRing;static Handler handler=new Handler(Looper.getMainLooper());
 static boolean builtin(String id){return id.matches("blossom|aurora|marimba|starlight|sunrise|pulse");}
 static String choice(JSONObject task,JSONObject settings){String id=task==null?"":task.optString("alarmSound");return id.isEmpty()?settings.optString("alarmSound","system"):id;}
 static Uri uri(Context c,JSONObject settings,String id){if(builtin(id))return Uri.parse("android.resource://"+c.getPackageName()+"/raw/sound_"+id);if(id.equals("custom")&&Store.unlocked(c)&&settings.has("alarmSoundUri"))return Uri.parse(settings.optString("alarmSoundUri"));return RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM);}
 static MediaPlayer asset(Context c,String id,boolean loop)throws Exception{MediaPlayer player=new MediaPlayer();try{android.content.res.AssetFileDescriptor fd=c.getAssets().openFd("www/sounds/"+id+".wav");try{player.setDataSource(fd.getFileDescriptor(),fd.getStartOffset(),fd.getLength());}finally{fd.close();}player.setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).setContentType(AudioAttributes.CONTENT_TYPE_MUSIC).build());player.setLooping(loop);player.prepare();player.start();return player;}catch(Exception e){player.release();throw e;}}
 static void stopPreview(){handler.removeCallbacksAndMessages(null);if(preview!=null){try{preview.stop();}catch(Exception ignored){}preview.release();preview=null;}if(previewRing!=null){previewRing.stop();previewRing=null;}}
 static void preview(Context c,String id){stopPreview();try{if(builtin(id))preview=asset(c,id,false);else{previewRing=RingtoneManager.getRingtone(c,uri(c,Scheduler.settings(Store.load(c)),id));if(previewRing!=null)previewRing.play();}handler.postDelayed(AlarmMusic::stopPreview,8000);}catch(Exception e){android.util.Log.w("Sakura","Sound preview unavailable",e);}}
}
