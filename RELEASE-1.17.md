# Sakura 1.17.0

All Android drawer and heads-up notifications use native standard text templates, showing the plan title and description without a themed background, custom RemoteViews or large image. The shared small blossom remains the Android status icon. Notification-only alerts use new versioned message channels with one 180ms vibration pulse, no music, looping service or full-screen intent. Same-event refreshes do not alert again, and notification-only events cannot generate profile escalation followups, including pending entries retained from older releases. Explicit separate reminders and recurring occurrences remain scheduled.

Music mode retains continuous music and vibration with alarm controls; vibration mode uses the same alarm/full-screen path without music. Existing Android permissions and presentation settings still apply. Reminder-only Dismiss continues to preserve the main alarm. Website notifications likewise contain text without image/icon assets and notification-only delivery creates no escalation followups.

Application ID, signing certificate, plan data and backup formats are preserved. Version code 23; local website port 4173.
