# Armory Forge

A Halo-style armor customizer for Android, made for personal fun. It runs offline on Android 7.0 and up, and was built for the B130DL on Android 10.

You can customize two character types:

- **Spartan-style supersoldier.** Pick a helmet, chest, shoulders, arms and legs, then set the primary, secondary and detail colors and the visor tint.
- **Elite-style alien warrior.** Pick a helmet, chest, shoulders, arms and legs, then set the primary and secondary colors, the energy-glow color and the skin tone.
- **Shared by both.** An emblem (a symbol and a backing, each with its own color), armor effects (Embers, Arc, Frost, Spirit, Starfall), randomize, photo mode, a service name and tag, and up to 40 saved loadouts.

All armor, characters, emblems and sounds are original works made for this app. It is not affiliated with Microsoft, 343 Industries or Halo Studios.

## Install on the phone (sideload)

1. Download `release/ArmoryForge-1.0.apk` to the phone. You can get it from GitHub in the phone's browser, or copy it over USB.
2. Open the file. If Android blocks it, allow **Install unknown apps** for the app you opened it from (your browser or file manager).
3. Launch **Armory Forge**. Tap the screen, then choose **Customize Spartan** or **Customize Elite**. The phone's Back button closes dialogs and returns to the menu.

## Build from source

Requires JDK 17+ and the Android SDK (platform 34).

```
./gradlew assembleRelease   # -> app/build/outputs/apk/release/app-release.apk
```

The UI is plain HTML, CSS and JS in `app/src/main/assets/www/`, shown in a fullscreen WebView. Open `index.html` in a desktop browser to preview changes quickly. The armor art is in `js/parts.js`: each part is a list of vector paths, drawn for the left half and mirrored.
