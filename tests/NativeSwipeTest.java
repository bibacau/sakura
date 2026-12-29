package com.sakura.planner;
public class NativeSwipeTest {
 static int checks;static void ok(boolean value,String label){if(!value)throw new AssertionError(label);checks++;}
 public static void main(String[] args){ok(!SwipePolicy.accept(0,0,0),"tap is not dismissal");ok(!SwipePolicy.accept(0,60,700),"downward swipe is not dismissal");ok(!SwipePolicy.accept(80,-30,-900),"horizontal swipe is not dismissal");ok(!SwipePolicy.accept(0,-23,-1500),"tiny fast movement does not dismiss");ok(SwipePolicy.accept(0,-30,-900),"short upward fling dismisses");ok(!SwipePolicy.accept(0,-30,-100),"short slow movement remains available");ok(SwipePolicy.accept(0,-48,-10),"deliberate upward drag dismisses");ok(!SwipePolicy.accept(45,-48,-900),"mostly diagonal movement is rejected");ok(!SwipePolicy.accept(0,-30,900),"reverse velocity is rejected");ok(SwipePolicy.accept(5,-80,0),"long swipe accepts before crossing system edge");System.out.println("Native swipe tests: "+checks+" assertions passed.");}
}
