# Alarm displays in Sakura 1.8.1

An upward swipe on Sakura’s own ringing banner dismisses and silences the alarm, keeps the timer uncompleted for check-back, and removes the active ringing screen. Done completes the occurrence (one-off entries are cleaned up after 24 hours); Snooze schedules five minutes. All three actions remain in the unlocked notification.

The custom banner needs Display over other apps. Android’s system heads-up banner is a separate UI; simply hiding that banner upward does not deliver a dismissal callback. Without overlay access, use the notification’s Dismiss action. The timer screen now shows the missing permission rather than implying that the system banner has the custom behavior.

A locked alarm uses Android’s full-screen notification permission and a high-priority alarm channel. The full-screen activity is immersive, remains over the keyguard without unlocking it, and hides private plan text. The normal full-screen notification path works without overlay permission. When overlay access is also allowed, the service can retry a still-invisible lock-screen activity once; the retry is restricted to an actually ringing alarm and still requires notification and full-screen access. Denied full-screen access keeps the notification actions instead of forcing a launch.

Unlocking no longer automatically closes an already ringing full-screen alarm. If you leave that screen while unlocked, its hidden activity does not block the custom banner. Only actual alarm actions or the requested screen-off dismissal stop ringing.

Android may show a one-time full-screen tutorial. Its Got it button belongs to Android; the app does not disable or bypass it. The emulator tests explicitly acknowledge this tutorial and wait for the actual alarm window to become visible and focused before injecting gestures.

## Honor and other phones

The app uses public Android APIs and supports Android 8+. Different manufacturers add background controls. Honor’s own alarm guidance says to enable Auto-launch, Secondary launch and Run in background. Sakura shows this guidance for Honor/Huawei devices and links to its phone app settings. These controls cannot be silently granted by Sakura.

Sources: [Honor alarm troubleshooting](https://www.honor.com/uk/support/content/en-us00409667/), [Honor lock-screen notifications](https://www.honor.com/ae-en/support/content/en-us00445086/), [Android full-screen permission](https://source.android.com/docs/core/permissions/fsi-limits), [Android activity launch rules](https://developer.android.com/guide/components/activities/secure-bal).

## Verification

54 JavaScript tests and 69 native JVM assertions pass, including ten gesture-policy checks. 146 Android emulator assertions passed in the alarm display suite. The device suite checks real short swipes, ignored tap/horizontal/downward movements, all banner buttons, screen-off dismissal, a locked/off display, a locked/on display, the full physical window and hidden bars, locked alarm buttons, full-screen operation without overlay access, denied full-screen access, and the retained timer/snooze/completion state. A further 15 Android assertions passed on the final signed APK for the missing-permission notice and native settings dialog. Locked cases use a temporary test PIN and remove it in cleanup. The final APK also restores the existing exact-alarm warning on Home; its native classes.dex hash is identical to the build that passed the 146-check alarm suite.

Physical Honor hardware is not connected to this workspace; manufacturer behavior is not claimed verified on a real Honor phone. Android Settings → Force stop still disables delivery until the app is reopened.

