#!/usr/bin/env bash
# Builds and signs the five Android apps, without Gradle: aapt2, javac, d8, apksigner.
#   bash android/build.sh                  -> gourmet/applis/MamaBoon-{Caisse,Cuisine,Tickets,Borne,Retrait}.apk
#   bash android/build.sh borne retrait    -> only these
# The signing key is in ~/.mamaboon-android (never in the repo). Keep a copy: without it, installed apps cannot be updated.
# New app version: raise VERSION. Page changes need no new app, the app shows the live site.
set -euo pipefail
VERSION=4 # 4: the counter app may use the camera (QR codes of the tickets, 30 Dec 2026)
ICI="$(cd "$(dirname "$0")" && pwd)"; SDK="${ANDROID_SDK_ROOT:-$HOME/Android/Sdk}"; BT="$SDK/build-tools/36.0.0"; JAR="$SDK/platforms/android-36/android.jar"
DOMAINE="${MB_DOMAINE:-fr.com.15-237-116-247.sslip.io}"; SORTIE="$ICI/../gourmet/applis"; CLES="$HOME/.mamaboon-android"
[ -f "$JAR" ] && [ -x "$BT/aapt2" ] || { echo "Android SDK not found in $SDK (platform 36, build-tools 36.0.0)"; exit 1; }
if [ ! -f "$CLES/mamaboon.jks" ]; then
  mkdir -p "$CLES"; chmod 700 "$CLES"; (umask 077; head -c 24 /dev/urandom | base64 | tr -d '/+=\n' > "$CLES/mot-de-passe")
  keytool -genkeypair -keystore "$CLES/mamaboon.jks" -storetype PKCS12 -alias mamaboon -keyalg RSA -keysize 4096 -validity 10950 -dname "CN=MamaBoon" -storepass:file "$CLES/mot-de-passe" 2>/dev/null; chmod 600 "$CLES/mamaboon.jks"
fi
mkdir -p "$SORTIE"
construire() { # flavour, name, address, page, screen for customers (true/false)
  local T; T=$(mktemp -d); mkdir -p "$T"/res/{values,mipmap-xxxhdpi,mipmap-anydpi-v26,drawable,drawable-nodpi} "$T"/{gen,classes,dex}
  cat > "$T/res/values/v.xml" <<EOF
<resources><string name="nom">$2</string><string name="site">https://$3</string><string name="page">$4</string><bool name="public_">$5</bool><string name="version">$VERSION</string><color name="vert">#033217</color>
<style name="Appli" parent="android:Theme.Material.Light.NoActionBar"><item name="android:statusBarColor">@color/vert</item><item name="android:navigationBarColor">@color/vert</item><item name="android:windowBackground">@color/vert</item></style></resources>
EOF
  echo '<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="24dp" android:height="24dp" android:viewportWidth="24" android:viewportHeight="24"><path android:fillColor="#fff" android:pathData="M6,2h12v5H6z M4,8h16a2,2 0 0 1 2,2v7h-4v5H6v-5H2v-7a2,2 0 0 1 2,-2z M8,14v6h8v-6z"/></vector>' > "$T/res/drawable/ic_ticket.xml"
  echo '<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android"><background android:drawable="@color/vert"/><foreground><inset android:inset="14%" android:drawable="@drawable/ic_plein"/></foreground></adaptive-icon>' > "$T/res/mipmap-anydpi-v26/ic.xml"
  cp "$ICI/../gourmet/assets/$1-192.png" "$T/res/mipmap-xxxhdpi/ic.png"; cp "$ICI/../gourmet/assets/$1-512.png" "$T/res/drawable-nodpi/ic_plein.png"
  "$BT/aapt2" compile --dir "$T/res" -o "$T/res.zip"
  cp "$ICI/AndroidManifest.xml" "$T/AndroidManifest.xml"
  if [ "$1" = caisse ]; then sed -i '0,/<uses-permission /s//<uses-permission android:name="android.permission.CAMERA"\/><uses-feature android:name="android.hardware.camera" android:required="false"\/><uses-feature android:name="android.hardware.camera.autofocus" android:required="false"\/>\n  <uses-permission /' "$T/AndroidManifest.xml"; grep -q permission.CAMERA "$T/AndroidManifest.xml" || { echo "camera permission not added"; exit 1; }; fi
  "$BT/aapt2" link -o "$T/a.apk" -I "$JAR" --manifest "$T/AndroidManifest.xml" --java "$T/gen" --rename-manifest-package "fr.mamaboon.$1" --min-sdk-version 26 --target-sdk-version 34 --version-code $VERSION --version-name "$VERSION" "$T/res.zip"
  javac -nowarn -source 11 -target 11 -encoding UTF-8 -classpath "$JAR" -d "$T/classes" $(find "$ICI/src" "$T/gen" -name '*.java') 2> "$T/javac.log" || { cat "$T/javac.log"; exit 1; }
  "$BT/d8" --release --min-api 26 --lib "$JAR" --output "$T/dex" $(find "$T/classes" -name '*.class')
  (cd "$T/dex" && python3 -c 'import zipfile; zipfile.ZipFile("../a.apk","a",zipfile.ZIP_DEFLATED).write("classes.dex")')
  "$BT/zipalign" -f 4 "$T/a.apk" "$T/b.apk"
  "$BT/apksigner" sign --ks "$CLES/mamaboon.jks" --ks-pass "file:$CLES/mot-de-passe" --out "$T/c.apk" "$T/b.apk"
  "$BT/apksigner" verify --min-sdk-version 26 "$T/c.apk"
  install -m 644 "$T/c.apk" "$SORTIE/MamaBoon-${2#MamaBoon }.apk"; rm -rf "$T"
  "$BT/aapt2" dump badging "$SORTIE/MamaBoon-${2#MamaBoon }.apk" | grep -E "^package|^application-label:|launchable"
}
ECRANS="${MB_ECRANS:-mamaboon.${DOMAINE#fr.com.}}" # kiosk.… and pickup.…
for a in ${@:-caisse cuisine tickets borne retrait}; do case "$a" in
  caisse) construire caisse "MamaBoon Caisse" "new-mamaboon-pos.$DOMAINE" /admin.html false;;
  cuisine) construire cuisine "MamaBoon Cuisine" "new-mamaboon-kitchenapp-v3.$DOMAINE" /admin.html false;;
  tickets) construire tickets "MamaBoon Tickets" "new-mamaboon-pos.$DOMAINE" /tickets.html false;;
  borne) construire borne "MamaBoon Borne" "kiosk.$ECRANS" / true;;
  retrait) construire retrait "MamaBoon Retrait" "pickup.$ECRANS" /retrait.html true;;
  *) echo "unknown app: $a"; exit 1;; esac; done
ls -l "$SORTIE"
