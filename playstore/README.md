# Google Play: Glorify & Enjoy: Westminster (Android)

The Android app is in `android/`. It shows the same pages as the iPhone app (the website in `docs/`, bundled so it works offline) inside the same three tabs.

## What you do on the Google side

1. **Create a developer account**: https://play.google.com/console/signup
   - Choose a **personal** account (or an organization account if your church has a D-U-N-S number).
   - Pay the one-time $25 fee, and verify your identity with a government ID. Google says this can take a few days.
   - Google also checks you can use an Android phone: install the **Play Console** app on an Android phone and sign in once. If you have no Android phone, ask a friend for a few minutes on theirs.
2. **Create the app**: Play Console › Create app
   - App name: `Glorify & Enjoy: Westminster`. Language: English (United States). App, not game. Free.
3. **Closed test (new personal accounts must do this before going public)**
   - You need **at least 12 people** who stay opted in to the test for **14 days in a row**. Friends and church members with Android phones are ideal. Collect their Gmail addresses.
   - Play Console › Test and release › Testing › Closed testing › Create track. Add the testers' emails as a list.
   - Upload `app-release.aab` (see Building, below), save, and send it for review. Share the opt-in link with your testers.
   - After 14 days, apply for production access (Play Console › Dashboard). Google asks a few questions about the test.
4. **Production**: create a production release with the same (or newer) bundle, and send it for review. Reviews usually take a few days.

Android updates are like iPhone updates: build a new bundle with a higher `versionCode`, upload, review.

## Store listing (Play Console › Grow users › Store presence › Main store listing)

| Field | Value |
|---|---|
| App name (30) | Glorify & Enjoy: Westminster |
| Short description (80) | Learn the catechisms as a family, with the Scottish Psalter and its tunes. |
| App icon | `playstore/icon-512.png` |
| Feature graphic | `playstore/feature-graphic.png` (1024 × 500) |
| Phone screenshots | the six in `playstore/screenshots-phone/` (1080 × 2160), in order |
| Category | Books & Reference |
| Tags | Reference, Religion |
| Contact email | an address you are happy to show publicly |
| Website | https://confessionalpresbyterian.com/ |
| Privacy policy | https://confessionalpresbyterian.com/privacy/ |

**Full description (4000):** use the Description from `appstore/listing.md`, unchanged. It already ends with the credit line for Jonathan Levi; keep it.

## App content forms (Play Console › Policy and programs › App content)

- **Privacy policy**: https://confessionalpresbyterian.com/privacy/
- **Ads**: No, the app has no ads.
- **App access**: All functionality is available without special access.
- **Content rating**: fill in the questionnaire, category *Reference, News, or Educational*. Answer No to everything. Expected rating: Everyone.
- **Target audience**: 13 and over (choosing younger ages adds the Families policy requirements). Not designed for children.
- **Data safety**: *Does your app collect or share any of the required user data types?* **No.** Progress, saved tunes and settings stay on the phone. (The app has no internet permission at all.)
- **Government app**: No. **Financial features**: None. **Health**: No. **News app**: No.

## Building (for Claude or anyone with the tools)

- Tools: Java 21 (Temurin) and the Android SDK, in `~/Library/Java` and `~/Library/Android/sdk`.
- `python3 tools/build_app_web.py` copies the website into the app (both iPhone and Android).
- The upload key is in `~/Documents/Westminster Android upload key/`. Copy its `keystore.properties` into `android/`. **Back up that folder.** If it is lost, Google can reset the upload key, but that takes days.
- Before each new upload, raise `versionCode` (and `versionName`) in `android/app/build.gradle.kts`.
- Build: `cd android && JAVA_HOME=$(ls -d ~/Library/Java/JavaVirtualMachines/jdk-21*/Contents/Home) ./gradlew bundleRelease`
- Upload: `android/app/build/outputs/bundle/release/app-release.aab`. A copy of the first bundle (1.0, build 1) is also in the upload key folder.
