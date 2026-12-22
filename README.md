# OUTPOST-PIXEL-QUEST-ANDROID
OUTPOST PIXEL QUEST Android APK Cloud Build

# OUTPOST: PIXEL QUEST — Android project (com.rixop.outpostpixelquest)

Kotlin + WebView app. The complete game (HTML, CSS, JavaScript, sprites, sounds, 10 maps / 550 levels, touch controls, social links) is bundled in `app/src/main/assets/` and runs fully offline.

The manifest declares `android.permission.INTERNET`, and it is needed only for online features (accounts, friends, 1v1 duels, co-op). Single Player makes no network requests and keeps working with airplane mode on.

**Status (Phase 6, Dec 2026):** the debug APK has NOT been built in the development environment. That environment has no Android SDK, and it cannot reach `dl.google.com` or `maven.google.com`. Build it on your own machine with the steps below. Online features also need `js/net/config.js` to point at a real HTTPS (`wss://`) server. The placeholder `REPLACE_ME_SERVER_URL` disables them.

Game source: copied from the latest `/home/claude/outpost` (only change: the service worker is not registered inside the app, and the bundled assets are used instead).

## Build on Chromebook (Linux / Crostini)

1. Install JDK 17:
   `sudo apt update && sudo apt install -y openjdk-17-jdk unzip`
2. Install Android Studio for Linux from https://developer.android.com/studio (download the Linux .tar.gz, extract it, run `bin/studio.sh`). Finish the setup wizard so it installs the Android SDK.
3. In Android Studio: **More Actions > SDK Manager**, and install **Android SDK Platform 35**, **Build-Tools 35.0.0**, and **Platform-Tools**.
4. Open this folder (`OutpostPixelQuest`) with **File > Open**. Let Gradle sync finish. Android Studio writes `local.properties` for you. Gradle 8.11.1 is downloaded automatically.
5. Create a release signing key (keep this file safe, you need it for every future update):
   `keytool -genkeypair -v -keystore ~/outpost-release.jks -alias outpost -keyalg RSA -keysize 2048 -validity 10000`
6. Copy `keystore.properties.example` to `keystore.properties` in this folder and fill in your passwords. Set `storeFile` to the path of your key, relative to this project folder. Example: if the key is in the folder above this project, use `../outpost-release.jks`. Use an absolute path if you prefer.
7. Build the release APK:
   `./gradlew assembleRelease`
   Output: `app/build/outputs/apk/release/app-release.apk`
   (A debug build without a keystore: `./gradlew assembleDebug` -> `app/build/outputs/apk/debug/app-debug.apk`)

## Install on your Android phone

- Phone: Settings > About phone > tap "Build number" 7 times. Then Settings > Developer options > enable **USB debugging**.
- Connect by USB and run: `adb install -r app/build/outputs/apk/release/app-release.apk`
- Or copy the APK to the phone and open it (allow "Install unknown apps" for your file manager).

## Test checklist

- Launches in landscape, fullscreen (no status bar).
- Works with airplane mode on (no internet).
- Play, Continue, Store, Maps, Settings, Achievements all open.
- On-screen buttons (left, right, down, attack, jump) work with touch.
- Back button pauses the game (same as Esc).
- Close the app, reopen it: saved coins, levels and stars are still there.
- Tapping an Instagram or YouTube link on the home screen opens the browser or app.

## Known differences from the browser version

- Browser "fullscreen" toggle: the app is always fullscreen.
- "Rotate your device" overlay is not needed: the app is locked to landscape.
- Offline service worker cache: not needed, the game is bundled.
- Back button in menus does nothing (the game's menus have on-screen Back buttons). Use the Home button to leave the app.

## Status (22 Dec 2026): Render server connected, CI APK built

- Server URL: `https://outpost-server-0whs.onrender.com` (`js/net/config.js`, mirrored in the bundled assets).
- Debug APK built by GitHub Actions run `51029292905` on commit `c154109`: `app-debug.apk`, 2,395,582 bytes, package `com.rixop.outpostpixelquest`, targetSdk 35, INTERNET permission. Artifact `outpost-pixel-quest-debug-apk`.
- **Not verified on a device.** The deployed server could not be reached from the development sandbox, so online login, Player ID, friends, duels and co-op against the Render server are untested.
- **Open issue:** the mobile emulation check "multi-touch (hold right + tap jump)" fails intermittently when `serverUrl` is set (3 of 5 fresh runs failed; 0 of 4 failed with the placeholder). The root cause is not isolated. Treat multi-touch input as unverified until it is fixed.

