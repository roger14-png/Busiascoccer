# Busia Soccer Android

This is the native Android client, built with Kotlin/Jetpack Compose and a Java tournament engine. The React app remains available in the repository during the migration.

The Android client currently supports category-specific team registration, group fixture generation, score entry, group standings, automatic Round of 16 qualification, and knockout progression. Tournament data is stored locally on the device.

Authentication, AI assistance, and iOS are not yet part of this Android milestone. The web application remains in place during the migration.

## Build

Open this `android` directory in Android Studio with JDK 17 and Android SDK 35 installed, then run the `app` configuration. The command-line build is:

```sh
./gradlew :app:assembleDebug
```

Run the Java engine tests with:

```sh
./gradlew :app:testDebugUnitTest
```
