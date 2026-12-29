package com.sakura.planner;
import android.app.job.*;import android.content.*;
/** Alarm-access revocation kills the process and cancels alarms without a revoke broadcast.
 * A persisted, OS-managed job eventually restores the inexact fallback; it never rings directly. */
public class RecoveryJob extends JobService {
 static final int ID=73421;
 static void install(Context c){try{if(!Store.unlocked(c))return;JobScheduler jobs=c.getSystemService(JobScheduler.class);if(jobs.getPendingJob(ID)==null)jobs.schedule(new JobInfo.Builder(ID,new ComponentName(c,RecoveryJob.class)).setPersisted(true).setPeriodic(15*60*1000L).build());}catch(Exception e){android.util.Log.w("Sakura","Recovery maintenance unavailable",e);}}
 @Override public boolean onStartJob(JobParameters params){Scheduler.restore(this,"PERIODIC_RELIABILITY_CHECK");return false;}
 @Override public boolean onStopJob(JobParameters params){return true;}
}
