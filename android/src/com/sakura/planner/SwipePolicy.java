package com.sakura.planner;
/** Distances are dp and velocity is dp/second. Horizontal/downward gestures never dismiss. */
final class SwipePolicy {
 static boolean upward(float dx,float dy){return dy<0&&-dy>Math.abs(dx)*1.15f;}
 static boolean accept(float dx,float dy,float velocityY){return upward(dx,dy)&&(dy<=-48||(dy<=-24&&velocityY<=-600));}
}
