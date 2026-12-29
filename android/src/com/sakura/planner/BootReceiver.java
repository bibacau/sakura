package com.sakura.planner;
import android.content.*;
public class BootReceiver extends BroadcastReceiver {@Override public void onReceive(Context c,Intent i){Scheduler.restore(c,i.getAction());RecoveryJob.install(c);}}
