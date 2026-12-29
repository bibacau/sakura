package com.sakura.planner;
import android.content.Context;import android.view.*;import android.widget.LinearLayout;
/** Owns its gesture so reaching the status-bar edge cannot swallow an accepted dismissal. */
final class AlarmSwipeLayout extends LinearLayout {
 float startX,startY;boolean dragging,fired,cancelled;final Runnable dismiss;final float density;VelocityTracker velocity;long lastSample=-1;
 AlarmSwipeLayout(Context c,Runnable action){super(c);dismiss=action;density=c.getResources().getDisplayMetrics().density;setOrientation(VERTICAL);}
 void begin(MotionEvent e){resetVisual();startX=e.getRawX();startY=e.getRawY();dragging=fired=cancelled=false;if(velocity!=null)velocity.recycle();velocity=VelocityTracker.obtain();lastSample=-1;sample(e);}
 void sample(MotionEvent e){if(velocity!=null&&lastSample!=e.getEventTime()){MotionEvent raw=MotionEvent.obtain(e);raw.offsetLocation(e.getRawX()-e.getX(),e.getRawY()-e.getY());velocity.addMovement(raw);raw.recycle();lastSample=e.getEventTime();}}
 void resetVisual(){setTranslationY(0);setAlpha(1);}
 void fire(){if(fired||cancelled)return;fired=true;resetVisual();dismiss.run();}
 void releaseTracker(){if(velocity!=null){velocity.recycle();velocity=null;}}
 @Override public boolean onInterceptTouchEvent(MotionEvent e){int action=e.getActionMasked();if(action==MotionEvent.ACTION_DOWN)begin(e);else sample(e);if(action==MotionEvent.ACTION_POINTER_DOWN){cancelled=true;resetVisual();}if(action==MotionEvent.ACTION_MOVE&&!cancelled){float dx=(e.getRawX()-startX)/density,dy=(e.getRawY()-startY)/density;if(dy<-12&&SwipePolicy.upward(dx,dy)){dragging=true;return true;}}return super.onInterceptTouchEvent(e);}
 @Override public boolean onTouchEvent(MotionEvent e){int action=e.getActionMasked();if(action==MotionEvent.ACTION_DOWN){begin(e);return true;}sample(e);if(action==MotionEvent.ACTION_POINTER_DOWN){cancelled=true;resetVisual();return true;}float dy=(e.getRawY()-startY)/density,dx=(e.getRawX()-startX)/density;if(action==MotionEvent.ACTION_MOVE){if(!cancelled&&dy<-12&&SwipePolicy.upward(dx,dy))dragging=true;if(dragging&&!fired&&!cancelled){setTranslationY(Math.min(0,dy*density));setAlpha(Math.max(.4f,1+dy*density/Math.max(1,getHeight()*2f)));if(SwipePolicy.accept(dx,dy,0))fire();}return true;}if(action==MotionEvent.ACTION_UP){float speed=0;if(velocity!=null){velocity.computeCurrentVelocity(1000);speed=velocity.getYVelocity()/density;}if(dragging&&SwipePolicy.accept(dx,dy,speed))fire();else if(!dragging&&!cancelled&&!fired)performClick();resetVisual();dragging=false;releaseTracker();return true;}if(action==MotionEvent.ACTION_CANCEL){resetVisual();dragging=false;cancelled=true;releaseTracker();return true;}return true;}
 @Override protected void onDetachedFromWindow(){releaseTracker();super.onDetachedFromWindow();}
 @Override public boolean performClick(){return super.performClick();}
}
