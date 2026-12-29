package com.sakura.planner;

import android.app.*;
import android.content.*;
import android.os.*;
import android.service.notification.StatusBarNotification;
import org.json.*;

final class AndroidTodoTest extends AndroidPlanImport {
    AndroidTodoTest(Instrumentation instrumentation, Context context) {
        super(instrumentation, context);
    }

    void runTodos(Bundle result, boolean browser) throws Exception {
        JSONObject original = Store.load(c);
        String webOriginal = null;
        try {
            Store.write(c, new JSONObject(Store.EMPTY), true);
            Scheduler.schedule(c);
            a = (MainActivity) i.startActivitySync(new Intent(c, MainActivity.class)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
            waitFor("typeof state!=='undefined' && typeof todoPage==='function'");
            if (browser) {
                webOriginal = js("localStorage.getItem('sakura-v1')");
                js("localStorage.removeItem('sakura-v1')");
                i.runOnMainSync(() -> {
                    a.web.removeJavascriptInterface("Android");
                    a.web.reload();
                });
                waitFor("typeof native!=='undefined' && native===false");
            }
            js("location.hash='calendar'");
            waitFor("!!document.querySelector('[data-calendar-pane=todos]')");
            js("document.querySelector('[data-calendar-pane=todos]').click()");
            yes("!!document.querySelector('#todo-list')", "Calendar switches to to-dos");

            js("chooseNew('timer')");
            yes("document.querySelector('#editor').open&&document.querySelector('#task-form').elements.timerMode.value==='clock'&&!document.querySelector('#timer-clock-fields').hidden", "Plus short timer opens specific-time setup");
            yes("getComputedStyle(document.querySelector('#editor-title')).userSelect==='none'&&getComputedStyle(document.querySelector('#task-form').elements.title).userSelect==='text'", "Interface labels cannot select while form text stays editable");
            js("document.querySelector('#close-editor').click()");
            create("First to-do", 4, true);
            create("Second to-do", 3, false);
            yes("state.tasks.length===2&&state.tasks.every(t=>t.kind==='todo')", "To-dos saved through editor");
            yes("state.tasks[0].reminders.length===21&&!state.tasks[0].repeat.unit", "Twenty reminders saved with a single deadline");
            yes("state.tasks[1].alertMode==='music'&&state.tasks[1].reminders.length===1", "Default is main music alarm only");
            yes("!!document.querySelector('#todo-list time')", "Deadline visible in collapsed row");
            js("document.querySelector('#todo-list summary').click()");
            yes("document.querySelector('#todo-list details').open&&document.querySelector('.todo-details').textContent.includes('Notes for First')", "Expanded details show the description");
            js("document.querySelector('#todo-sort').value='due';document.querySelector('#todo-sort').dispatchEvent(new Event('change'))");
            yes("document.querySelector('.todo-title').textContent==='Second to-do'", "Due date ordering");
            js("document.querySelector('#todo-sort').value='custom';document.querySelector('#todo-sort').dispatchEvent(new Event('change'))");
            yes("document.querySelector('.todo-row time').getBoundingClientRect().left>document.querySelector('.todo-title').getBoundingClientRect().left", "Deadline stays beside the title at phone width");
            js("document.querySelectorAll('#todo-list details').forEach(item=>item.open=false)");
            dragFirstTodoDown();
            try { waitFor("document.querySelector('.todo-title').textContent==='Second to-do'"); }
            catch(AssertionError failure){ throw new AssertionError("Touch drag events: "+js("window.todoDragEvents"),failure); }
            ok(true,"Touch dragging changes custom order");
            js("document.querySelector('[data-todo-grip]').dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowDown',bubbles:true}))");
            yes("document.querySelector('.todo-title').textContent==='First to-do'", "Keyboard grip also reorders");
            js("document.querySelector('[data-todo-grip]').dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowDown',bubbles:true}))");
            js("load();render()");
            yes("document.querySelector('.todo-title').textContent==='Second to-do'&&state.settings.todoOrder[0]===state.tasks[1].id", "Custom order persists in storage");
            js("document.querySelector('[data-todo-check]').click()");
            yes("document.querySelector('.todo-title').textContent==='First to-do'&&document.querySelector('.todo-row:last-child').classList.contains('todo-done')", "Checked to-do moves below open items");
            yes("(()=>{const row=document.querySelector('.todo-done'),line=getComputedStyle(row,'::after');return line.left==='0px'&&line.right==='0px'&&line.borderTopStyle==='solid'&&Number(getComputedStyle(row.querySelector('.todo-title')).opacity)<1})()", "Checked row has a full-width line and faded title");
            js("selected=state.tasks[1].date;month=new Date(selected+'T12:00:00');document.querySelector('[data-calendar-pane=calendar]').click()");
            yes("document.querySelector('.day.selected').classList.contains('occupied')&&document.querySelector('.todo-done .todo-title').textContent==='Second to-do'", "Completed deadline stays on the calendar");

            js("selected=todoDateOffset(5);month=new Date(selected+'T12:00:00');render()");
            yes("!document.querySelector('.day.selected').classList.contains('occupied')&&!document.querySelector('.todo-row')", "Recurring reminders create no calendar tasks after the deadline");
            js("selected=state.tasks[0].date;month=new Date(selected+'T12:00:00');render()");
            yes("document.querySelectorAll('.calendar-category .todo-row').length===1", "The deadline day contains only the main task");
            js("location.hash='today'");
            waitFor("!!document.querySelector('[data-category=plans] summary')");
            js("document.querySelector('[data-category=plans] summary').click();render()");
            yes("!document.querySelector('details[data-category=plans]').open", "Home group stays folded through refresh");

            js("location.hash='calendar';calendarPane='todos';render();openEditor('todo');window.undatedForm=document.querySelector('#task-form');undatedForm.elements.title.value='No deadline task';undatedForm.elements.noDeadline.checked=true;updateTodoForm(undatedForm);undatedForm.requestSubmit()");
            yes("!document.querySelector('#editor').open&&state.tasks.some(t=>t.noDeadline&&t.title==='No deadline task')", "Undated task saves through editor");
            yes("document.querySelector('#todo-list').textContent.includes('No deadline')&&document.querySelectorAll('[data-todo-grip]').length===3", "Undated task renders with draggable order");
            js("load();render()");
            yes("state.tasks.find(t=>t.noDeadline).reminders.length===0&&Planner.next(state.tasks.find(t=>t.noDeadline))===null", "Undated task reloads without scheduled alarms");
            js("window.undatedId=state.tasks.find(t=>t.noDeadline).id;openEditor('todo',undatedId);undatedForm=document.querySelector('#task-form');undatedForm.elements.noDeadline.checked=false;undatedForm.elements.date.value=todoDateOffset(2);undatedForm.elements.time.value='16:30';updateTodoForm(undatedForm);undatedForm.requestSubmit()");
            yes("!document.querySelector('#editor').open&&Number.isFinite(Planner.base(state.tasks.find(t=>t.id===undatedId)))", "Undated task can gain a deadline");
            js("quickTimer(3600,'Popup timer');window.popupTimerId=state.tasks.find(t=>t.title==='Popup timer').id;window.timerView=view;openTimer(popupTimerId)");
            yes("document.querySelector('#editor').open&&view===timerView&&document.querySelector('#task-form').elements.kind.value==='timer'", "Timer edit opens a separate popup");
            js("document.querySelector('#task-form').elements.timerMinutes.value='10';document.querySelector('#task-form').elements.timerHours.value='0';document.querySelector('#task-form').requestSubmit()");
            yes("!document.querySelector('#editor').open&&state.tasks.filter(t=>t.id===popupTimerId).length===1&&state.tasks.find(t=>t.id===popupTimerId).deadline>Date.now()", "Popup edit updates the existing timer");
            js("openEditor('birthday');window.birthdayForm=document.querySelector('#task-form');birthdayForm.elements.title.value='Midnight birthday';birthdayForm.elements.date.value=todoDateOffset(3);birthdayForm.requestSubmit()");
            yes("!document.querySelector('#editor').open&&state.tasks.find(t=>t.title==='Midnight birthday').time==='00:00'&&state.tasks.find(t=>t.title==='Midnight birthday').alertMode==='notification'", "Birthday defaults to notification at midnight");
            js("view='settings';render()");
            yes("document.querySelector('.coming-widget').getBoundingClientRect().width<=document.documentElement.clientWidth", "Widget preview fits the phone");
            if (!browser) {
                JSONObject ringing=fixture(System.currentTimeMillis()-1000,"").put("kind","timer").put("deadline",System.currentTimeMillis()-1000);
                Store.write(c,new JSONObject(Store.EMPTY).put("tasks",new JSONArray().put(ringing)),true);
                a.consumeNotification(new Intent().setAction("OPEN_REMINDER").putExtra("alarmId","todo-delivery").putExtra("alarmIndex",0));
                ok("DISMISS".equals(Store.task(Store.load(c),"todo-delivery").optString("lastAction")), "Notification tap dismisses timer and keeps its record");
                testDelivery();
            }
            result.putString("result", checks + (browser ? " browser-mode" : " Android") + " to-do assertions passed");
        } finally {
            if (browser && webOriginal != null) {
                if (webOriginal.equals("null")) js("localStorage.removeItem('sakura-v1')");
                else js("localStorage.setItem('sakura-v1'," + webOriginal + ")");
            }
            if (a != null) i.runOnMainSync(() -> a.finish());
            c.getSystemService(NotificationManager.class).cancelAll();
            Store.write(c, original, true);
            Scheduler.schedule(c);
        }
    }

    private void dragFirstTodoDown() throws Exception {
        js("window.todoDragEvents=[];for(const type of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture']){"
            + "document.addEventListener(type,e=>{const hit=document.elementFromPoint(e.clientX,e.clientY);todoDragEvents.push([type,e.target.className,hit?.closest('[data-todo-row]')?.querySelector('.todo-title')?.textContent,e.clientX,e.clientY]);},true)}");
        JSONArray points=new JSONArray(js("(()=>{const rows=document.querySelectorAll('[data-todo-row]');"
            + "rows[0].scrollIntoView({block:'center',behavior:'instant'});"
            + "const from=rows[0].querySelector('.todo-title').getBoundingClientRect(),to=rows[1].getBoundingClientRect();"
            + "return [from.left+from.width/2,from.top+from.height/2,to.left+to.width/2,to.top+to.height*0.8].map(p=>p*devicePixelRatio);})()"));


        float startX=(float)points.getDouble(0), startY=(float)points.getDouble(1);
        float endX=(float)points.getDouble(2), endY=(float)points.getDouble(3);
        SystemClock.sleep(250);
        long start=SystemClock.uptimeMillis();
        android.view.MotionEvent.PointerProperties finger=new android.view.MotionEvent.PointerProperties();
        finger.id=0; finger.toolType=android.view.MotionEvent.TOOL_TYPE_FINGER;
        for(int step=0;step<=13;step++){
            float position=Math.min(1f,step/12f);
            int action=step==0?android.view.MotionEvent.ACTION_DOWN:step==13?android.view.MotionEvent.ACTION_UP:android.view.MotionEvent.ACTION_MOVE;
            android.view.MotionEvent.PointerCoords point=new android.view.MotionEvent.PointerCoords();
            point.x=startX+(endX-startX)*position; point.y=startY+(endY-startY)*position; point.pressure=1; point.size=1;
            android.view.MotionEvent motion=android.view.MotionEvent.obtain(start,SystemClock.uptimeMillis(),action,1,
                new android.view.MotionEvent.PointerProperties[]{finger},new android.view.MotionEvent.PointerCoords[]{point},
                0,0,1,1,0,0,android.view.InputDevice.SOURCE_TOUCHSCREEN,0);
            i.runOnMainSync(() -> a.web.dispatchTouchEvent(motion));
            motion.recycle();
            if (step == 0) {
                SystemClock.sleep(450);
                yes("!!document.querySelector('.todo-lifted')&&!!document.querySelector('#todo-list.todo-reordering')",
                    "Holding a task title lifts that task and dims the list");
            }
            SystemClock.sleep(20);
        }
    }

    private void create(String title, int days, boolean repeat) throws Exception {
        js("document.querySelector('[data-new=todo]').click();window.todoForm=document.querySelector('#task-form');"
            + "todoForm.elements.title.value=" + JSONObject.quote(title) + ";todoForm.elements.description.value=" + JSONObject.quote("Notes for " + title) + ";"
            + "window.todoDateOffset=n=>{const d=new Date();d.setDate(d.getDate()+n);return localDate(d);};"
            + "todoForm.elements.date.value=todoDateOffset(" + days + ");"
            + (repeat ? "todoForm.elements.todoIntervalEvery.value='15';todoForm.elements.todoIntervalStart.value='300';"
                + "todoForm.elements.useTodoInterval.checked=true;todoForm.elements.keepTodoAlarms.checked=true;updateTodoForm(todoForm);" : ""));
        if (repeat) yes("todoForm.elements.todoAfterDone.value==='vibrate'&&!document.querySelector('#todo-after-done').hidden", "Post-completion controls expand with vibration selected");

        if (repeat) {
            yes("document.querySelector('#todo-reminder-preview').textContent.includes('20 upcoming reminders')", "Editor previews the reminder count");
            js("window.savedConfirm=window.confirm;window.confirm=message=>{window.todoWarning=message;return false};todoForm.requestSubmit()");
            yes("document.querySelector('#editor').open&&state.tasks.length===0", "Cancel keeps the editor open without saving");
            yes("todoWarning.includes('20 upcoming reminders')&&todoWarning.includes('every 15 minutes')&&todoWarning.includes('deadline')", "Confirmation gives the count, interval and deadline");
            js("window.confirm=()=>true;todoForm.requestSubmit();window.confirm=window.savedConfirm");
        } else {
            js("window.savedConfirm=window.confirm;window.confirm=()=>{throw Error('Unexpected confirmation')};todoForm.requestSubmit();window.confirm=window.savedConfirm");
        }
        yes("!document.querySelector('#editor').open", "Editor saves and closes");
    }

    private void testDelivery() throws Exception {
        long now = System.currentTimeMillis(), due = now + 10500;
        JSONObject task = fixture(due, "");
        Store.write(c, new JSONObject(Store.EMPTY).put("tasks",new JSONArray().put(task)), true);
        Scheduler.schedule(c);
        js("view='calendar';calendarPane='todos';refreshFromNative();document.querySelector('[data-todo-check]').click()");
        ok(Store.task(Store.load(c),"todo-delivery").optLong("todoDoneAt") > 0, "Checking writes native completion");
        SystemClock.sleep(Math.max(1,due - System.currentTimeMillis() + 700));
        ok(notice() == null && AlarmService.active == null, "Checked task suppresses real reminder and deadline alarms");
        ok(Store.task(Store.load(c),"todo-delivery").optLong("anchorAt") == due, "Suppression preserves the native deadline");

        now = System.currentTimeMillis();
        JSONObject keep = fixture(now + 10000, "vibrate").put("todoDoneAt", now);
        Store.write(c, new JSONObject(Store.EMPTY).put("tasks",new JSONArray().put(keep)), true);
        Scheduler.schedule(c);
        Notification reminder = await(true);
        ok("vibrate".equals(reminder.extras.getString("alertMode")), "Completed reminder delivers in selected vibration mode");
        reminder.actions[0].actionIntent.send();
        Notification main = await(false);
        ok("vibrate".equals(main.extras.getString("alertMode")), "Completed deadline delivers in selected vibration mode");
        ok(AlarmService.active != null && AlarmService.active.music == null && AlarmService.active.tone == null, "Vibration override plays no music");
        main.actions[0].actionIntent.send();
    }

    private JSONObject fixture(long due, String afterDone) throws Exception {
        return new JSONObject().put("id","todo-delivery").put("title","To-do delivery test").put("kind","todo")
            .put("date",java.time.LocalDate.now(java.time.ZoneOffset.UTC).toString()).put("time","09:00")
            .put("anchorAt",due).put("zoneId","UTC").put("revision",System.currentTimeMillis())
            .put("alertMode","music").put("todoAfterDone",afterDone).put("escalate",false)
            .put("reminders",new JSONArray().put(new JSONObject().put("value",0).put("unit","seconds"))
                .put(new JSONObject().put("value",5).put("unit","seconds").put("alertMode","notification")))
            .put("repeat",new JSONObject().put("unit","").put("every",1).put("count",0));
    }

    private Notification notice() {
        for (StatusBarNotification entry : c.getSystemService(NotificationManager.class).getActiveNotifications())
            if ("todo-delivery".equals(entry.getNotification().extras.getString("planId"))) return entry.getNotification();
        return null;
    }

    private Notification await(boolean reminder) {
        long end = SystemClock.elapsedRealtime()+20000;
        while (SystemClock.elapsedRealtime()<end) {
            Notification found=notice();
            if (found!=null && found.extras.getBoolean("reminderOnly")==reminder) return found;
            SystemClock.sleep(100);
        }
        throw new AssertionError("Expected "+(reminder ? "pre-reminder" : "main")+" to-do alert");
    }
}
