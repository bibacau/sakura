# Sakura 1.9.0 alarm appearance

Settings → Appearance → Full-screen alarm appearance offers Midnight Blossom and Cozy Dreams, independent of the six planner themes. The selection is saved with the existing version-1 planner backup. Unknown/legacy choices use Midnight Blossom. Before the first unlock, the minimal Direct Boot snapshot deliberately contains no appearance preference; Midnight Blossom is used until credential-protected storage is available.

Both designs use real Android text and buttons over clean illustrated backgrounds. Time and date come from the original scheduled occurrence; overdue details show lateness. Locked phones continue to hide private titles. Dismiss and upward swipe stop ringing and keep the occurrence for check-back. Done and Snooze use the existing completion and five-minute scheduling actions. The notification retains its three actions. Screen-off dismissal and existing permission safeguards are unchanged.

The former swipe/full-screen notice has moved out of Home and Timers into Settings → Full-screen alarm settings. Like other settings sections, it starts collapsed with an arrow. Review opens a scrollable, theme-aware sheet with separate permission descriptions, status badges and phone-settings buttons; returning refreshes these statuses without closing the sheet. Honor guidance appears on Honor/Huawei devices. Website visitors receive the Android setup explanation instead of unusable Android permission controls.

## Artwork and edit specifications

Mode: built-in image_gen image editing, one edit per user-supplied reference. No fallback CLI. Original reference images are retained as preview thumbnails; runtime backgrounds remove fixed sample UI so scheduled details and controls remain live.

- Midnight source: `codex-clipboard-b0034618-73dd-405a-a54c-f1b177e413fc.png`. Final workspace asset: `dist/themes/alarms/midnight-background.png`.
- Cozy source: `codex-clipboard-4b39ac72-c6ab-4c0d-82f6-7b97cbda7dc1.png`. Final workspace asset: `dist/themes/alarms/cozy-background.png`.

Prompt set / final edit specifications:

1. Preserve the supplied portrait midnight cherry-blossom sky, lake, mountains, luminous ring, colors, composition and illustration style. Remove all fixed lock icons, SAKURA branding, ALARM RINGING, 07:00, date, Morning focus, alarm icons, buttons and button surfaces, Dismiss/Done/Snooze labels, arrows and swipe instructions. Reconstruct the underlying artwork seamlessly. Keep the central ring clear for live time/date/title and the bottom 30% quiet for real controls. No new text or interface elements; opaque portrait background.
2. Preserve the supplied portrait cream-and-peach watercolor cat/rabbit/clouds/moon/blossoms artwork and pale central circle, including the existing pets, paw prints and composition. Remove all fixed lock icons, SAKURA branding, ALARM RINGING, 07:00, date, Morning focus, buttons and button surfaces, alarm/check/clock icons, labels, arrows and swipe instructions. Reconstruct the underlying soft watercolor seamlessly. Keep the central circle clear for live time/date/title and the bottom 30% quiet for real controls. No new text or interface elements; opaque portrait background.

## Verification and limits

Run `setup-build.ps1` for JavaScript, scheduling, backup, calendar and gesture-policy checks plus a signed APK. Run `test-android.ps1 -Serial emulator-5558 -Mode displaySetup`, `-Mode alarmStyles` and `-Mode overlay` for the Settings sheet, native illustrated alarm actions and secure lock-screen regression suite respectively. Tests preserve the emulator planner and restore it afterward; secure-lock tests remove their temporary PIN in cleanup. Release test results are recorded in the delivery report.

APK version 1.9.0 / code 13 uses the existing Sakura signing certificate (SHA-256 `ede2f8be247039210bf7c4d3e8f205bfb0912849cc240bd65c239f012b3b4794`). Android 8+ remains the minimum. Physical Honor behavior is not verified here. Android Force stop continues to disable delivery until reopening Sakura; neither artwork nor display permissions bypass that restriction.
