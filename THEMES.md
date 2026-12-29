# Sakura 1.8 themes

Choose Settings → Appearance and tap a preview. Sakura Midnight remains the default. Added Graphite Pulse, Moss & Stone, Cozy Cats, Forest Friends and Ocean Buddies. Choices apply immediately, persist locally, and travel with schema-1 JSON backups. Existing backups without a theme keep Sakura Midnight. Unknown theme IDs fall back safely.

App themes cover navigation, cards, task lists, calendar, creation popups, quick timer, stopwatch and native alarm colors/buttons. Widget templates retain their independent widget setting. Before the first unlock after a reboot, the alarm uses Sakura Midnight; only minimal alarm information remains in device-protected storage.

## Artwork and fonts

Three original transparent watercolor illustrations were generated with the built-in image tool and bundled for offline use. The attached user designs guided the visual direction; the working screens are normal interactive UI rather than screenshots.

Prompt set:
- Cozy Cats: A wide 3:1 transparent watercolor strip, one sleepy orange tabby and one cream-white cat resting on cream cushions, sage foliage and warm orange paw accents, clean silhouette and generous breathing room, no text, no interface, soft hand-painted storybook style.
- Forest Friends: A wide 3:1 transparent watercolor strip with a friendly fox and bear beside books on the left, a white rabbit, woven basket and oak stump on the right, sage leaves and russet accents, clean transparent space between groups, no text, no interface, gentle woodland storybook style.
- Ocean Buddies: A wide 3:1 transparent watercolor strip with a penguin hugging a blue book, a smiling baby seal and a happy blue whale, aqua waves, bubbles and coral accents, clean silhouette, no text, no interface, bright friendly storybook style.

Bundled outputs: dist/themes/cozy-cats.png, dist/themes/forest-friends.png and dist/themes/ocean-buddies.png. Source image outputs were generated in C:/Users/LenovoX13/.codex/generated_images/01a17793-9626-7c20-a613-06e7c6b717ef/.

Barlow Condensed and Fredoka are bundled from the official google/fonts repository under the SIL Open Font License; their licenses are included beside the fonts in dist/themes/fonts/. Moss & Stone uses the system serif font.

## Verification

54 JavaScript tests passed, including six new theme tests covering fallback, palette contrast, shared native palette, offline assets, backups and save failure rollback. 59 existing native JVM assertions passed. 122 emulator theme assertions passed on Android 15/API 35: all six choices, preference persistence/reload, preserved plans, native inset backgrounds and status-icon contrast, alarm button text, offline artwork, timer controls and task popups. Android 15 draws transparent system bars; the surrounding frame supplies the matching color.

Browser inspection at 390×844 and 1280×900 confirmed theme switching, loaded artwork/fonts, task popup styling, persistence, and no horizontal overflow. No browser console errors were recorded. Physical-phone checks and the full alarm reliability matrix were not repeated for this visual update.

APK: 1.8.0, version code 11. Same signing certificate as previous releases: ede2f8be247039210bf7c4d3e8f205bfb0912849cc240bd65c239f012b3b4794.
