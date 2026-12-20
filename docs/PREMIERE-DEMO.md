# The first demo (early December 2026)

Kept for the record: this is the README of the first static demo. The current project is described in the main README.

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
