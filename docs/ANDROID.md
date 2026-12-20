# Android apps

Counter and Kitchen, downloaded from `/applis.html`. Each shows the live page of the site and prints tickets itself:
it scans the shop's network for printers (port 9100), then a background service takes the shop's tickets from the
order server and sends them to the chosen printer. Orders stay on the order server, shared by every tablet.
- Page changes need no new app. Changes in `android/` do: raise `VERSION` in `android/build.sh`, build, deploy.
- Signing key: `~/.mamaboon-android/`, not in the repo. Keep a copy, installed apps cannot be updated without it.
- The server address is built into the app (`MB_DOMAINE` in `build.sh`): a new address needs a new app.
- Limits: ESC/POS network printers only (no USB or Bluetooth), Android 8 or later, no iPad version. The app cannot
  see that the paper has run out. Tested with a simulated printer, not yet on a tablet with a real one.
