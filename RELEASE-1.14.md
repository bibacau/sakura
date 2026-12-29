# Sakura 1.14.0 — reminder controls and main-alarm safety

Nonzero reminder offsets (before or after an event) now have only Dismiss across Android notifications, the custom banner, full-screen alarm scenes and the website dialog. Music and vibration reminders use the existing foreground alarm service at the reminder's own scheduled time, rather than being downgraded to a regular notification simply because the main deadline is still ahead.

Reminder dismissal uses the exact delivered event key. It never writes main occurrence completion, cleanup, snooze, acknowledgement or last-action fields. A stale reminder PendingIntent cannot stop or cancel the later main alarm. Opening a reminder notification dismisses only that reminder. Swipe, screen-off and defensive legacy Done/Snooze calls for an active reminder all use reminder dismissal. Offset alerts do not create main-alarm escalation records.

Birthday offsets with no explicit override default to notification-only even if their main alarm is music. Other offset reminders inherit their main alarm. Per-reminder custom modes remain available. The main alarm retains its normal Dismiss / Done / Snooze behavior and selected alert mode.

New editor-created non-birthday plans/repetitive alarms start with only the at-event main alarm. Birthday defaults remain 3 days before, 1 day before and at the event. The main row is lighter, marked Locked, and its amount/unit/removal/mode controls cannot be changed. Editing an old plan without a main row inserts one; existing custom offsets are retained. Added optional rows start at 10 minutes, with inherited main mode or notification-only birthday default. A custom zero offset is rejected because the locked main row already covers it.

The browser's main alarm can interrupt an ignored reminder; the reminder dialog no longer blocks main-deadline polling. Notification-only reminders still remain silent, and clicking a stale browser notification for a deleted plan is ignored. The import preview and guide explain the birthday reminder default; schema versions and backups remain compatible.

Application ID com.sakura.planner, version code 20, signing key, schema-1 backups, themes, widget settings and Settings credit are preserved. The local website remains on port 4173. The Import Kit is refreshed with the updated explanation. Emulator and build checks are recorded separately from physical-phone verification in the delivery report.
