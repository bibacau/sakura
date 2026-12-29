# Alert modes and signed reminders — Sakura 1.16.0

Every plan, birthday, timer and repetitive alarm offers exactly three delivery modes:

- Music + vibration + notification
- Vibration + notification
- Notification only

Every custom reminder has a separate selector: inherit the plan's mode or choose one of the three modes. Birthdays without an explicit choice default to notification only, including reminders inherited from older backups. Explicit birthday choices remain editable. Other existing records without a saved mode use the existing sound/vibration preferences; newly saved choices are explicit and take precedence over those defaults.

Offsets accept signed whole numbers in days, hours, minutes and seconds. Positive is before the occurrence; zero is at the occurrence; negative is after the occurrence. For example, -15 minutes delivers 15 minutes after. The limit remains 366 days in either direction. Days follow calendar days in the saved timezone, including across daylight-saving changes. The explanation appears directly below the existing reminder help.

Notification mode posts a message-style notification with one brief 180 ms vibration and no music, looping alarm service or full-screen takeover. When delivered unlocked it uses a heads-up-eligible high-importance channel; while locked/asleep it uses a drawer-only default-importance channel. Collapsed content is title plus relative/actual timing; expanded content adds the longer description and Dismiss. Vibration-only timers use the existing alarm controls and vibration without starting music. Ordinary plan reminders use Android notification channels with the appropriate sound/vibration properties. Phone notification permissions, user-edited channel settings, DND and manufacturer policies still apply.

Reminder Dismiss is scoped to that exact reminder and never cancels or completes the main occurrence. Notification-mode main alerts also expose Dismiss only. Ringing main alerts keep Done and Snooze; main completion cancels remaining reminders for that occurrence. Snooze and escalation retain the mode of the reminder they follow. Delivery tokens still prevent duplicate notifications for the same occurrence/time. The actual original event deadline is not moved when using a negative offset.

Version-1 JSON backups retain task `alertMode` and each reminder's optional `alertMode`. The three enum values are `music`, `vibrate`, and `notification`; an empty reminder choice inherits. The minimum Direct Boot snapshot includes these delivery enums and signed timing offsets, while private titles/descriptions remain excluded. Unknown values from backups are rejected before replacing saved data.

## Verification

`setup-build.ps1` runs JavaScript and native scheduling/backup/mode checks and signs the APK with the existing key. `test-android.ps1 -Mode alertModeUi` exercises saving all creation paths. `-Mode alertModes` checks real notification channel properties, music/vibration service state, birthday defaults and delivery of an after-event override after dismissing the main alert. `-Mode overlay` retains the secure lock-screen and swipe regression suite. Run device tests only on a disposable emulator; they restore fixtures and remove their temporary test PIN.

The release report in outputs records verified results separately from physical-phone checks. Android Force stop still prevents delivery until reopening the app. Website reminders still require the website open, and vibration support depends on the browser/device.
