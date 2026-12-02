# MamaBoon Gourmet

Website for a Vietnamese market and trattoria, in French, under the MamaBoon brand.

## 1. WHY

MamaBoon's current sites present the restaurant menu. They do not let a customer browse or collect Vietnamese groceries.

| Customer request | Current MamaBoon site | MamaBoon Gourmet (this project) |
|---|---|---|
| "I want to cook bo bún at home" | Dish description and a link to order the dish | A basket of 5 ingredients, added in one click |
| "Do you sell fish sauce?" | No grocery search | Search finds it with or without accents (`nuoc mam`) |
| "What will lunch for two cost, and which allergens?" | Read each dish and add it up | Meal builder shows the total and the listed allergens |
| "Order from Sophia, not Antibes" | Separate links | One shop picker changes hours, phone and order link everywhere |

## 2. WHAT

A French and English site (MamaBoon Traiteur as the default page, MamaBoon Market, épicerie, product, trattoria, basket, order, shops, story, legal pages) with a small order server and an admin page (Shift + A).

- **Épicerie (MamaBoon Market, opening February 2027)**: 147 example products in 8 aisles. Prices are **placeholders**, except ramen (2.50 € given by MamaBoon). "Produits bio" are examples; certification to confirm.
- **Idées de Recettes** (`recettes.html`, data in `js/recettes.js`): 10 Vietnamese classics not on the menu; each has a full recipe page (`?r=`: ingredients, steps), then the basket already filled; adds the Market ingredients in whole packs and lists what to buy at the butcher, fishmonger or market nearby (Google Maps links, copy button). `PARTENAIRES_BIO` in `catalogue.js` holds the partner links (empty: mamaboon.fr names none). Quantities are home suggestions **to validate**.
- **Product photos**: `assets/produits/` (Wikimedia Commons and Flickr, free licences, authors in `credits-photos.html`). Gift boxes show the photos of their contents.
- **Four formulas** (2 Dec 2026, `FORMULES`): Petit midi 9 €, Midi Bánh mì 12.40 / 13.40 / 14.40 €, Midi Cơm 18 €, Midi Boon Saïgon 20.49 €. Prices are sums of the menu prices, except Petit midi. The seven other ready-made menus (`IDEES`) are in "Composer mon repas", with the budget calculator and meal composer. With Sophia selected, Midi Bánh mì comes first.
- **Add-on**: Mama Mango Coco at +3.50 € with a formula (4.50 € alone), one per formula, checked by the server (`AJOUT`). It is on sale when the dessert is.
- **Team menus, both shops** (`MENUS_EQUIPE`): the four formulas for 4, 6, 8 or 10 people, each person picks one, 10 % off, plus extra soft drinks at the same discount (one per person at most, no beer), and extra starters and desserts (one each per person; Mama Mango Coco at its 3.50 € formula price). A team calculator sits under "Composer mon repas" (people, budget per person, formula, starter, dessert, extra drink on by default, Auto), with the mixed team list under it. Recipe pages show the YouTube logo on the video link and a Google map of markets near the chosen shop. The percentage (0 to 50) is set in the admin, Paiements tab; the server computes the price and refuses other team sizes. The Sophia 12-meal offer is separate and has no extra discount.
- **Site (audience, admin)**: cookie-free tracker in `site.js` (pages, clicks with the clicked element, active time, scroll depth, origin, language, screen) → `/api/suivi` → `suivi/YYYY-MM.jsonl` (no IP, daily-salted visitor id, 13 months, robots and the logged-in owner skipped). Admin tab with visits, pages, origins, languages, devices, most clicked buttons and a click heatmap drawn over the live page (desktop / mobile), plus demo data. Public pages may be framed by the site itself (`frame-ancestors 'self'`) for the heatmap.
- **One page per menu** (owner, 2 Dec 2026): `index.html` Traiteur Gourmet (carousel + full menu), `business.html` Menu Business (Ticket Resto, Composer mon repas, Menus Équipe, team calculator), `croisiere.html` Menu Yacht Club, `market.html` Boon Market (all products, categories fixed at the top). The Traiteur Gourmet carousel is the only shared part; links to another menu's anchors are rewritten to its page.
- **By shop** (`data-pour` + `body[data-boutique]`): Sophia Antipolis shows Traiteur Gourmet, Menu Business and the Market; Antibes shows Traiteur Gourmet and Menu Yacht Club.
- **Menu Yacht Club** (yacht menu, Antibes only, own menu entry) (Menu Business), announced as coming soon (`YACHT_BIENTOT = true`: "Bientôt" badges, carousel slide, pre-request): owner's menu (`CROISIERE`: Apéro Croisière 49 € / 43 € alcohol-free, Planche 29 €, Boon du Port 21 €, Coffret Yacht 87 €, Saïgon Mule 10 €, Virgin 7 €, oysters and lobster by catch; prices to test) plus two sets for four with champagne (prawn & coriander, spiny lobster tapas; price on request), as a pre-request form: people, day, time, delivery on board (Port Vauban, Port Gallice or another Antibes port) or pick-up in Antibes, boat, contact; prepares an e-mail to the shop or copies the request. Minimum, delivery price and time are confirmed by the shop. Nothing stored.
- **Cost-saver badges** ("Économie"): on the team offer slide (up to, and per team size), the team list total and the team calculator total; amount = full menu prices − team prices.
- **Recipes** start at 4 people (quantities and basket packs follow the number). "À Sophia Antipolis" opens `boutiques.html?b=sophia` (that shop only).
- **Languages**: French and English are our own texts. Spanish, Russian, German, Italian and 35 others are machine translations by Google Translate, loaded only after the visitor chooses one and never on the basket, order, sign-up and admin pages (those show English).
- **Team lunch, Sophia Antipolis** (`EQUIPE`, hidden since 2 Dec 2026: `DEJEUNER_EQUIPE = false`, replaced by the team menus): chicken, pork or tofu, 12.50 € excl. VAT per person, 12 meals minimum, ordered the day before. The form prepares an e-mail to the shop; nothing is stored, the shop confirms. Delivery price, contents and capacity per slot: **to be given by MamaBoon**.
- **Menu layout** (`CARTE_VUE`): bánh mì, boons, cơm (two), then Spécialités (Hanoï beef, phở, dish of the day). Cơm Hoï An stays in the composer.
- **Admin**: orders, sales (Ventes), payment providers, products (price, photo, texts, on sale). Sales are closed until the owner opens them.
- **Ventes (sales analytics, admin)**: best and least sold dishes, menus and formulas, channels, shops, hours, weekdays, day or month timeline, where site customers came from (`?utm_source=` / `?src=qr-…`, Google, Instagram…), a shop summary (today, this week, month, quarter, year, since the start), with comparison to the previous period. Data = the site's own orders + CSV files exported from Zelty or Uber Eats (column mapping with preview, duplicates ignored; their exact export formats are not known yet) + a "Données de démonstration" switch (invented sales since June 2025, clearly labelled). **AI analyst**: the owner's own OpenAI or Anthropic key (encrypted, model chosen from the provider's list), receives only the totals shown, 80 questions a day.
- **MamaBoon Traiteur**: the full Antibes menu (starters, boons, bánh mì, cơm, desserts, drinks) with the Zelty prices and allergens of 29 Nov 2026, plus the dishes shown only on the other MamaBoon sites. mamaboon.fr/menu shows different prices for several dishes. Ordering goes to the existing Zelty pages.
- **Not included**: stock, customer accounts, delivery, order e-mails, refunds (done at the provider). No payment provider is connected yet. Until sales open, the basket sends no order; dishes are ordered on Zelty.

- **Orders**: `COMMANDES_ZELTY = false` (30 Nov 2026): the site takes payment once a provider is connected and sales are opened in the admin. Until then the basket sends customers to Zelty (dishes must be picked again there). Prices are those of Antibes; Sophia's differ.
- **Orders into Zelty**: code ready through HubRise "Zelty Bridge" (admin, Zelty tab), switched off. Tested against a simulator only; needs a HubRise account, the Zelty key pasted in HubRise, the menu codes, and one real test order.
- **Phones** (up to 620 px): short header, 4 core buttons, folded menu, bottom bar; badges in the footer. Computers keep the full page.
- **App**: installable app (PWA) for Android, iPhone and computer, from the "Télécharger l’app" button. Not in the app stores. Opens offline with the last pages seen; orders need a connection.
- **Delivery**: Uber Eats link in the basket (Antibes; none known for Sophia). Zelty only shows takeaway. `UBER_PAR_ANTIBES` (on) shows the Antibes link to Sophia customers. "Vider le panier" empties the basket after a confirmation. An order paid here is not delivered by Uber: that needs Uber Direct, not built.
- **Basket order block**: pick-up in shop (card payment here, or Zelty while sales are closed), with Uber Eats delivery under it.
- **Order form preview**: `panier.html?apercu=commande` shows the on-site order form and both delivery choices while sales are closed; it sends nothing.
- **Desserts**: can be chosen here since 30 Nov 2026; the basket warns that Zelty does not list them.
- **Tastings and offers**: e-mail sign-up with consent and unsubscribe; list and CSV in the admin. The site sends no e-mails.

## 3. SO WHAT

- Customers who eat on site can also buy ingredients and gifts (*draft target: Antibes and Sophia Antipolis customers*).
- Grocery and gift boxes as a second source of revenue (*draft, no figures yet*).
- The existing Zelty ordering stays in place.

## 4. HOW

Plain HTML, CSS and JavaScript, plus `server/server.mjs` (Node 22, no dependency). No build step, fonts are local. Prices are computed on the server; cards are typed on the provider page; a payment counts only after the server checks it with the provider. Tests: `node server/test.mjs`.

| File | Role |
|---|---|
| `js/catalogue.js` | All content: shops, aisles, products, menu. Edit this to change a price. |
| `js/art.js` | Packaging drawings in the MamaBoon ink style |
| `js/site.js` | Header, footer, basket, filters, search, meal builder |
| `css/site.css` | Design. Colours come from the logo: `#033217`, `#bad709`, `#fcefd0` |
| `assets/logo-fr.webp` | French logo used on the site (full size: `logo-mamaboon-gourmet-fr.png`) |

- **Real photo**: add `'product-id': 'assets/file.jpg'` to `PHOTOS` in `catalogue.js` and it replaces the drawing.
- **Layout**: gourmet-market pattern (shop bar, search, aisle menu, filtered category pages, menu page). Annam Gourmet's shop blocks automated reading, so this was not compared page by page with it. No Annam text or image is used.
- **Limitations**: example catalogue; supplier allergens to complete; pickup by day, no time slot; payment providers tested against simulators only; legal pages to be reviewed.
- **Scale-up plan (draft)**: real catalogue, stock per shop, delivery.

## 5. WHAT NOW

Open `index.html` in a browser, or:

```bash
cd ~/mamaboon-demo && MB_SECRET=$(openssl rand -hex 32) MB_STATIC=gourmet MB_DATA=/tmp/mb PORT=8993 node server/server.mjs
```

Then visit http://127.0.0.1:8993/. Try searching `nuoc mam`, switch the shop to Sophia, and compose a meal.

Live: https://mamaboon-gourmet.100-31-100-157.sslip.io/ . Update it with `bash ~/mamaboon-demo/deploy-gourmet.sh`, undo with `bash ~/mamaboon-demo/deploy-gourmet.sh rollback`.

Investor ask: *placeholder, to be defined.*

## 6. WHAT NEXT

- **Now**: validate the logo wording, catalogue and prices.
- **Next**: connect a payment provider, product photos, order e-mails.
- **Later**: delivery, stock per shop, Vietnamese version.

**Build it with us**: *roles to be defined*. Contact: [Instagram](https://www.instagram.com/mamaboon/), [mamaboon.fr](https://mamaboon.fr/).
