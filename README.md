## Latest: 1.18.0

Notifications include Now/before/after status, time – date and description, with the selected theme’s app logo. Notification-only vibration is one 350ms pulse; this is a Sakura setting, not a claimed universal Honor default.

Android notifications now use normal system text styling with title and description, without themed cards or large images. Notification-only alerts vibrate once and do not escalate; music and vibration modes retain the full alarm experience.

# Sakura 1.18.0

Android-first personal planner with a companion website. Android 8+ (API 26 minimum), target API 35, application ID com.sakura.planner, version code 22. This signed update preserves the existing signing key, plans and schema-1 backups.

## This update

Notification mode now behaves like a message: heads-up eligible while unlocked, drawer-only while locked/asleep, one brief vibration, no music or looping alarm. Collapsed cards show only the title and timing; expanded cards add the longer description and Dismiss. Same-event redraws do not alert again. See [message notification details](RELEASE-1.16.md).

## Shared templates

All six themes use the same notification templates and typography. Compact, heads-up, expanded, custom swipe-banner and website dialog presentations share a type-icon column, timing hierarchy, original-event metadata and control order. Repetitive alarms use the bell-clock, date/date-time plans the app calendar, birthdays a cake and short-term timers a stopwatch. A transparent blossom small icon is shared across themes for Android status notifications. See [notification template details](RELEASE-1.15.md).

## Previous reminder protections

Nonzero before/after reminders now offer Dismiss only. Dismissal is scoped to the delivered reminder and cannot complete, snooze, acknowledge or remove its main alarm; stale notification actions are harmless. Reminders honor music/vibration/notification modes. Birthday reminders default to notification only independently of the birthday main mode; other reminders follow their main alarm unless overridden. New non-birthday plans have only a lighter locked at-event row, with optional reminders added explicitly. Existing custom offsets are retained. See [reminder release details](RELEASE-1.14.md).

## Preserved importer

The safe JSON importer supports date-only and precise long-term plans, duration and fixed-target short-term timers, calendar and elapsed repetitive alarms, and birthdays. Version-1 external files remain valid; version 2 adds the new types without changing backup format. Every type maps into Sakura’s existing models, clocks and sections.

Settings → Keep your plans safe → Import plans retains separate Input → Preview → Implement steps, explicit review/selection, external identity duplicate detection, atomic save, private provenance and protected Undo. Duration timers begin only on confirmation; fixed targets stay original; title-only timer updates retain their run. Paused alarms, date exceptions, counts, alert modes, named sounds and per-reminder modes are supported where applicable. Short-term timers reject recurrence and offset options.

See [release details](RELEASE-1.13.md), [exact import format](dist/SAKURA-IMPORT-GUIDE.md), [AI generation prompt](dist/PROMPT-FOR-GPT.md) and [combined schema](dist/sakura-plans.schema.json). The Import Kit includes both schemas and all 26 complete examples, including a mixed collection. Themes, widget designs and the Settings credit remain intact.

## Build and verify

Run `setup-build.ps1` from this project directory. It runs JavaScript/JVM checks, regenerates the Import Kit, builds the APK and verifies signing certificate/package metadata. It reuses the existing sibling toolchain and private signing key; do not commit the key.

Run `test-android.ps1 -Serial emulator-5558 -Mode planImport` or `-Mode planImportWeb` on a disposable emulator for native and website import integration checks. Tests restore the original planner afterward. `tests/validate-import-schema.py` independently checks Draft 2020-12 schema/example validity using the existing sibling validation library.

`npm run preview` serves the website at http://127.0.0.1:4173/. The hosted site is https://sakura-midnight-planner-1026.bibacauu.chatgpt.site/ and the APK download page is /download.html. Open phone downloads in Chrome if ChatGPT’s embedded browser cannot save them.
