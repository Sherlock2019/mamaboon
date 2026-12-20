# MamaBoon — Website Rebuild

## Quickstart (MamaBoon Gourmet: site, counter and kitchen apps)
```bash
./start.sh         # site, admin, counter, kitchen on http://127.0.0.1:8990, with local test data
./start.sh stop
node server/test-cuisine.mjs   # apps, e-mails and printing (needs Node, Python 3 and a JDK)
bash android/build.sh          # both Android apps -> gourmet/applis/*.apk (needs the Android SDK, platform 36)
bash deploy-gourmet.sh         # tests, then blue/green deploy; "rollback" puts the previous copy back
```

### Android apps (`android/`)
Counter and Kitchen, downloaded from `/applis.html`. Each shows the live page of the site and prints tickets itself:
it scans the shop's network for printers (port 9100), then a background service takes the shop's tickets from the
order server and sends them to the chosen printer. Orders stay on the order server, shared by every tablet.
- Page changes need no new app. Changes in `android/` do: raise `VERSION` in `android/build.sh`, build, deploy.
- Signing key: `~/.mamaboon-android/`, not in the repo. Keep a copy, installed apps cannot be updated without it.
- The server address is built into the app (`MB_DOMAINE` in `build.sh`): a new address needs a new app.
- Limits: ESC/POS network printers only (no USB or Bluetooth), Android 8 or later, no iPad version. The app cannot
  see that the paper has run out. Tested with a simulated printer, not yet on a tablet with a real one.

The rest of this file describes the first demo.

Static multi-page demo rebuilding mamaboon.com per the site audit. No build step — plain HTML/CSS/JS, deployable anywhere.

## Structure
```
mamaboon-demo/
├── index.html          New design (default) — lighter natural green, FR/EN toggle
├── old-design.html     Previous audit-based design, preserved as-is
├── our-story.html       Dedicated "Notre Histoire" page with full founder/team narrative
├── assets/
│   ├── IMAGES-MANIFEST.md   which file goes where + how to update photos
│   ├── logo.png
│   ├── pho-closeup.jpg / pho-story.jpg
│   ├── boon-saigon.jpg / banh-mi.png / bubble-tea.png
│   ├── frederic-nguyen-tran.jpg / yann.jpg / isabelle.jpg
│   └── (com-saigon.jpg, com-baie-halong.jpg, mama-riz-coco.jpg,
│        mocktails.jpg, vietnam-chez-vous.jpg — awaiting originals)
└── README.md
```

## Template switcher
Both `index.html` and `old-design.html` (and the dropdown on `our-story.html`) include a
**Template ▾** selector in the nav — switching pages is instant, no reload logic beyond
`window.location.href`.

## Live
- New design: `http://13.229.182.186/mamaboon/`
- Old design: `http://13.229.182.186/mamaboon/old-design.html`
- Our Story: `http://13.229.182.186/mamaboon/our-story.html`

## Updating images
See `assets/IMAGES-MANIFEST.md` — replace a file with the same name, no HTML edits required.

## Deploying
Served by nginx on the existing EC2 host at `/var/www/mamaboon/`, mapped via the
`location /mamaboon/ { alias /var/www/mamaboon/; }` block in
`/etc/nginx/sites-enabled/default`. To redeploy after local edits:
```bash
rsync -az --delete mamaboon-demo/ ubuntu@13.229.182.186:/tmp/mamaboon-incoming/
ssh ubuntu@13.229.182.186 "sudo rsync -a --delete /tmp/mamaboon-incoming/ /var/www/mamaboon/ && sudo chown -R www-data:www-data /var/www/mamaboon && rm -rf /tmp/mamaboon-incoming"
```

## Content sourcing note
The live mamaboon.com returns 503 (WAF/server issue) as of this rebuild. Text content was
recovered from Wayback Machine snapshots of mamaboon.com/mamaboon.fr; 9 real photos were
recovered directly from mamaboon.fr (images route, unaffected by the .com WAF). Five photo
slots (see manifest) are placeholders pending the client's originals.
