# Sakura JSON Import Guide — versions 1 and 2

Import plans in Settings → Keep your plans safe → Import plans. Paste JSON or select a `.json` / `.sakura.json` file, Preview, review each entry and its checkbox, then press **Implement selected plans**. Preview, Edit and Cancel do not save, schedule, request permissions or start countdowns. Import merges selected entries atomically; it never replaces the planner. Backup restore remains a separate feature.

## Version compatibility

Version **1** is unchanged: `date_only` and `date_time` long-term plans, with required `date` and `reminders`. Every old example remains bundled. Version **2** accepts those identical entries plus `timer`, `repetitive` and `birthday`. Use v2 for any collection with the new types. Both versions use the same stable external identities, so moving an unchanged long-term entry from v1 to v2 does not duplicate it. Native backups remain version 1 and preserve every existing task, preferences, history and private import metadata. These external collections are not backups. `sakura-plans.schema.json` validates both formats; `sakura-plans.v1.schema.json` is the original standalone schema.

## Root fields (all required)

- `format`: exactly `"sakura-plans"`.
- `version`: integer `1` or `2`.
- `collection_id`: stable 1–120-character ID, starting with a letter or digit; remaining characters letters, digits, `.`, `_`, `-`.
- `collection_name`: nonblank plain text, maximum 180 characters.
- `timezone`: IANA name recognized on the device, e.g. `"Asia/Kuala_Lumpur"`, `"America/New_York"` or `"UTC"`. Numeric offsets are rejected.
- `plans`: 1–500 entries. Every `entry_id` must be unique within the collection.

Unknown fields are rejected at every level. Do not add comments, executable code, URLs for sounds, internal IDs, timestamps, `tasks`, settings, completion data or notification permissions. Text is always displayed as text, never HTML.

## Common entry fields

Required: `entry_id` (same ID rules as collection_id), `type` (exact names below), `title` (nonblank, maximum 180 characters).

Optional on every type:

| Field | Values / default |
| --- | --- |
| `description` | Plain text, maximum 4,000 characters; default empty string |
| `alert_mode` | `music` = music + vibration + notification; `vibrate` = vibration + notification; `notification` = notification only. Omit to inherit Sakura settings, except birthdays default to notification only. |
| `sound` | `inherit`, `system`, `blossom`, `aurora`, `marimba`, `starlight`, `sunrise`, `pulse`; default inherit, preserving the phone-selected sound. No arbitrary URI/URL or custom file import. |
| `escalate` | Boolean; default true, using the existing notification profile and escalation interval. No invented escalation scheduler. |

These are the existing app modes: they do not override Android volume, permissions, Do Not Disturb or manufacturer restrictions.

## Type fields and supported combinations

| Exact type | Required in addition to common fields | Optional type-specific fields | Destination |
| --- | --- | --- | --- |
| `date_only` | `date`, `reminders` | `time` omitted or null; `repeat` | Long-term |
| `date_time` | `date`, `time`, `reminders` | `repeat` | Long-term |
| `timer` | `timer` object | None | Short-term timers |
| `repetitive` (weekly / dates) | `date`, `time`, `schedule` object | `reminders`, `paused` | Repetitive alarms |
| `repetitive` (interval) | `schedule` object | `reminders`, `paused` | Repetitive alarms |
| `birthday` | `date` | `reminders`, `repeat` | Birthdays |

Dates are real `YYYY-MM-DD` dates, year 0001–9999. Calendar alarm `time` is 24-hour `HH:mm`. Date-only plans and birthdays use the Settings date-only reminder hour at import and retain that resolved anchor. Birthday defaults: `alert_mode:"notification"`, yearly repeat `{ "unit":"years", "every":1, "count":0 }`, reminder rows 3 days before, 1 day before and at the event. Override mode, sound, reminder rows or repeat if desired. Birthday `time` is forbidden.

### Short-term timers — no recurrence or remind-me-before

Duration example:

```json
{"entry_id":"tea","type":"timer","title":"Tea","timer":{"mode":"duration","value":5,"unit":"minutes"}}
```

`value` is a positive integer; `unit` is seconds / minutes / hours / days. Total duration must be 1 second–366 days. **Starts only at successful Implement confirmation**, not file selection, parsing or preview. Preview shows its proposed start/deadline and warns that actual start is confirmation time. Re-previewing does not run it. A failed atomic save starts nothing.

Fixed-target example:

```json
{"entry_id":"depart","type":"timer","title":"Leave","timer":{"mode":"target","date":"2026-11-30","time":"17:45:30"}}
```

Target `time` accepts `HH:mm` or `HH:mm:ss`. It resolves in the collection timezone once; successful implementation preserves that original target, including seconds. Delayed confirmation never creates a new waiting period. A target that becomes past during review requires a fresh preview. Already-past targets are clearly marked and start unselected; explicitly selecting them saves the original deadline for check-back and suppresses old alerts.

Timers reject root `date`, `time`, `reminders`, `repeat`, `paused` and `schedule`. Each has one at-deadline reminder, using the timer’s alert mode. They do not gain recurrence or offset options.

After implementation, both timer styles use Sakura’s existing elapsed-time clock: Android monotonic time handles wall-clock changes within a boot; a stored wall deadline is the explicit reboot fallback because elapsed time resets on reboot. Browser timers use the existing page monotonic clock and persisted wall deadline after reload. The imported target is retained privately for provenance; the runtime deadline follows these existing clock rules. Changing the phone clock across power-off cannot be measured perfectly. Force stop blocks delivery until reopening; this importer does not bypass it. Browser closed-tab alarms require the Android app.

Reimporting unchanged entries never restarts a timer. A reviewed title/description/mode/sound-only update retains its current runtime deadline and clock. Changing duration or target starts a new reviewed schedule only on Implement; once alarm history exists, import-as-new is required to preserve history. Restarting a timer manually is an edit that blocks Undo.

### Repetitive alarms

`paused` defaults false and must be boolean. No root `repeat` or `timer` field. Reminders default to one at-event row. Finite `count` includes the first eligible occurrence, integer 0–999,999; **0 means unlimited**, subject to a finite included-date list. Pausing suppresses delivery without shifting the cadence; elapsed paused occurrences are skipped, not queued.

Weekly schedule (1=Monday, …, 7=Sunday):

```json
{"mode":"weekly","weekdays":[1,2,3,4,5],"include_dates":["2026-12-05"],"exclude_dates":["2026-12-01"],"count":10}
```

`weekdays` defaults all seven days; unique integer values only. Empty weekdays require a nonempty include_dates list. Both date lists default empty. Included dates add exceptions, excluded dates remove occurrences. Lists are unique, each up to 1,000 real dates. A date in both lists is rejected. Root `date` and `time` set the original schedule anchor; only eligible dates on or after it count. Missed dates do not shift this anchor or finite repeat count.

Selected dates schedule:

```json
{"mode":"dates","include_dates":["2026-11-30","2026-12-02","2026-12-04"],"exclude_dates":[],"count":0}
```

Requires nonempty include_dates and root date/time. Weekdays are forbidden. Only eligible included dates on or after the anchor are scheduled.

Existing elapsed interval alarm:

```json
{"mode":"interval","value":2,"unit":"hours","count":0}
```

Positive integer value and seconds / minutes / hours / days, total 1 second–366 days. Root date/time, weekdays and date lists are forbidden. First occurrence starts one interval after Implement, with proposed timing shown during preview. Uses Sakura’s existing elapsed interval alarm model, recurrence, pause/resume and clock recovery. Calendar rules cannot be combined with elapsed intervals.

### Reminder rows (all except timer)

```json
[{"when":"before","value":15,"unit":"minutes","alert_mode":"vibrate"},{"when":"at","value":0,"unit":"seconds"},{"when":"after","value":5,"unit":"minutes","alert_mode":"notification"}]
```

1–100 rows if supplied. `when`: before / at / after. `value`: positive integer for before/after, exactly 0 for at. `unit`: days / hours / minutes / seconds. Each offset at most 366 days. Use `after` with a **positive** number in JSON (the app maps it to its internal negative offset); negative JSON values are invalid. Duplicate instants, including equivalent units, are rejected. Optional per-row `alert_mode` overrides the entry. Nonzero birthday offsets default to notification-only even if the main birthday alarm uses music; other offsets inherit the main alarm. Nonzero-offset alerts offer only Dismiss, which never completes, snoozes or cancels their parent alarm. Modes cannot be combined into duplicate rows for one instant.

### Long-term / birthday repeat

`repeat` is `{ "unit":"none", "every":1, "count":0 }` or unit hours / days / weeks / months / years, integer every 1–9,999 and count 0–999,999. All three fields required when repeat is supplied. Omit for a single long-term event; omit for yearly birthday default. `none` always means one event and normalizes every/count to 1/0. For repeating units, 0 means unlimited. Month ends and leap days follow Sakura’s existing calendar clamping. Use the repetitive type for weekday and included/excluded-date rules.

## Timezones, limits and safe implementation

The original resolved timezone anchor is saved. Calendar recurrence uses the existing zone-aware scheduler; elapsed intervals use the existing elapsed model. Nonexistent DST first times reject; ambiguous first times show both instants and require explicit confirmation of the earlier offset. No silent guess of the later offset. Preview lists up to four upcoming occurrences; paused previews label that no alerts are active. First calendar occurrence / fixed timer target may not be more than 366 days ahead; duration limits are measured from confirmation. Example files use November/December 2026 and must be adjusted when stale.

Input limit 1 MiB, depth 30; 500 entries; total saved 10,000 entries and 10 MiB planner. Unsafe object keys (`__proto__`, `constructor`, `prototype`) reject. No remote references are fetched. The JSON schema describes structural constraints; Sakura additionally checks real IANA zones, DST gaps/overlaps, equivalent offset duplicates, overlapping exception lists, horizons, identity and destination resource limits. Errors identify the entry and field; valid entries remain reviewable while invalid rows cannot be implemented.

Past one-offs and exhausted schedules start unselected. Import skips reminders due on/before implementation, so an old collection cannot produce a catch-up flood. A future after-reminder for an older occurrence can still fire. Existing unrelated missed alarms keep their current recovery policy. Imported alarms become active only after the successful atomic save. Permissions remain the user’s existing Android/browser permissions.

## Duplicate protection, privacy and Undo

Keep collection_id and entry_id stable. Identical reimports are skipped even after backup/restart and elapsed clock rebasing. Changed entries start unselected and show field comparisons with explicit Update or Import as new. Similar manual entries are flagged as possible duplicates. Missing entries never delete existing plans. Schedule changes with occurrence history require Import as new; title/mode-only changes preserve history. Stale previews reject if reviewed entries/preferences changed.

Android commits the private planner and minimal Direct Boot alarm snapshot as one journaled transaction, rolls both back on failure and recovers interrupted commits. Website builds an independent candidate and performs one localStorage write; a quota or stale-tab failure leaves saved plans unchanged. Import collection IDs, names, descriptions, private timing configuration and Undo provenance stay credential-protected; Direct Boot receives only the existing minimum alarm information.

Undo reverses only the last successful import, keeps unrelated changes and blocks if affected entries were edited, restarted, delivered or acknowledged. It does not rewind running clocks. Restored elapsed deadlines remain original and past reminder recovery is suppressed to avoid floods. Backup export/import preserves provenance and Undo protections.

## Import Kit contents

`Sakura-Import-Kit.zip` includes this guide, `PROMPT-FOR-GPT.md`, both schemas, all original v1 examples and these complete v2 collections:

- v2-date-only; v2-date-time.
- v2-timer-duration; v2-timer-target.
- v2-repetitive-weekly; v2-repetitive-dates (paused); v2-repetitive-interval.
- v2-birthday.
- mixed-all-types: all eight variants in one collection.

Files are in `import-examples/<name>.sakura.json`. Use the corresponding example as a concrete template. Adjust dates and stable IDs; never modify application internals to import a plan.

In the editor, new non-birthday plans start with only a lighter locked main alarm row at 0. Optional reminder rows can be added. Birthdays keep their 3-day / 1-day defaults, notification-only unless explicitly customized. Editing a legacy plan adds the locked main row if missing. Existing/imported custom offsets are preserved; import schema versions remain unchanged.

Notification mode (`notification`) now means a message-style notification with one brief vibration and no alarm music/loop. Android delivers it through a heads-up-eligible channel when unlocked and a drawer-only channel while locked/asleep, subject to system settings. Its expanded notification offers Dismiss. This presentation change does not alter JSON enum names, imported deadlines or reminder identity.
