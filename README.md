# MamaBoon Gourmet and Boon OS

Website, counter, kitchen and back office for a Vietnamese caterer with two shops on the French Riviera, Antibes and
Sophia Antipolis. **Boon OS** is the back office: orders, stock, central kitchen, staff, accounts and customers in one place.

## WHY

A small restaurant group usually runs on separate tools: one for online orders, one for the till, a spreadsheet for stock,
paper for the kitchen. Nobody sees the whole picture, and someone copies figures by hand.

A general AI assistant does not solve this alone. It cannot see the shop's orders or stock, so it answers in general
terms, or makes up a plausible figure.

| Request | A general AI assistant, without the shop's data | Boon OS and its AI team |
|---|---|---|
| "What did we spend this month?" | Cannot know; asks for the figures or estimates | The total, the lines behind it, the file it was read from, and a warning when an entry looks like a duplicate |
| "Prepare the supplier order" | A plausible list with invented quantities | Quantities from stock and recipes; when a count or supplier is missing, no order and the list of what is missing |
| "What is urgent today?" | Generic restaurant advice | Today's alerts in order: stock running out, overdue bills, batches near their date, applications waiting |
| "Can a customer order for tonight?" | A guess | Opening hours, slot capacity and stock checked by the server |

The middle column describes how such assistants typically behave without access to the data; it is not a benchmark.

## WHAT

| Part | What it does |
|---|---|
| **Website** | Menus, online ordering with time slots, delivery zones, MamaBoon Club, French and English. Three versions, chosen in the back office |
| **Kiosk** | The website's order screen for a tablet in the shop |
| **Counter app** | Today's orders, mixed payments, order number for the customer |
| **Kitchen app** | Every order from every channel, moved from received to ready |
| **Pickup screen** | Order numbers being prepared and ready |
| **Boon OS (back office)** | My Boon Plan (short, mid and long-term goals per shop or for all, SMART checks with a one-tap fix, suggested goals ranked by gain per hour of work, one action plan per goal, a 20/80 action generator with ready-to-send messages, KPIs worked out backwards), Boon Brain (alerts and results), orders, stock and recipes, central kitchen (Atelier), club, accounts, site settings, architecture page |
| **Ticket printing** | Kitchen and customer tickets on a network printer in the shop |

A separate, private project, MamaBoon Team, adds eight AI team members who read the shop's data without customer contact
details. They prepare drafts; the owner approves them.

**What it is not:** a certified cash register (French law requires a certified till), and not a system that works without internet.

## SO WHAT

- One list of orders, whatever the channel, so nothing is typed twice.
- Both shops and the central kitchen see the same stock.
- Problems show before they cost money: shortages, overdue bills, products near their date.
- An update never takes the site offline, and the previous version stays ready.

> **Draft, to be confirmed by the owner.** Target users: independent restaurants and caterers with 2 to 10 shops.
> Expected savings: _to be measured in the two shops_. Price: _to be decided_.

## HOW

### Architecture

```mermaid
flowchart LR
  subgraph Shop["In the shop (Wi-Fi + internet)"]
    POS[Counter app]
    KDS[Kitchen app]
    PICK[Pickup screen]
    KIOSK[Kiosk]
    PRN[(Ticket printer)]
  end
  subgraph Cloud["In the cloud"]
    subgraph EC2["MamaBoon server"]
      NGINX[nginx]
      AB["Order server, copies A and B"]
      DATA[(Data files)]
      PG[(PostgreSQL copy)]
      TEAM[MamaBoon Team]
    end
    BACKUP["Backup server, another EC2, on standby"]
    CLAUDE[Claude]
    MAIL[E-mail]
    PAY["Online payment (not active yet)"]
  end
  CUST[Customers] --> NGINX
  POS & KDS & PICK & KIOSK <-->|HTTPS| NGINX
  NGINX --> AB --> DATA
  DATA -->|every 5 min| PG
  EC2 -->|copy at each release| BACKUP
  AB -->|figures, no contact details| TEAM
  TEAM <--> CLAUDE
  AB --> MAIL
  AB -.-> PAY
  POS & KDS -->|local network, port 9100| PRN
```

The apps never talk to each other: each one goes through the server. Only printing stays on the shop's network. The server
cannot reach a printer inside a shop, so it prepares the ticket and an app in the shop fetches it and prints it.
**Without internet, no order goes in or out and no new ticket prints.**

### Where things are

| Path | Content |
|---|---|
| `gourmet/` | Website, apps and back office: plain HTML, CSS and JavaScript, no build step |
| `gourmet/js/gestion.js` | Boon Brain, stock, Atelier, staff and accounts rules |
| `gourmet/js/architecture.js` | The architecture page of the back office |
| `server/server.mjs` | Order server and back-office API, Node.js without dependencies |
| `server/v2.mjs`, `cuisine.mjs`, `impression.mjs` | Slots and stock, kitchen and counter, tickets |
| `server/equipe.mjs` | Read-only data for the AI team |
| `server/sante.mjs` | Live health of every app, printer and service; fault e-mails; check before opening |
| `server/routines.mjs`, `gourmet/js/routines.js` | Opening, closing and weekly stock checklists of the kitchen and counter apps |
| `server/themes.mjs`, `gourmet/js/theme.js`, `gourmet/assets/themes/` | Seasonal themes: dates, garlands, video carousel, flight, music ([details](docs/V2.md)) |
| `server/quotidien.mjs` | Daily sales e-mail, weekly breakdown report, list of routines |
| `ops/paris.sh` | Standby server in Paris: copy, rehearse, go live, go back |
| `server/test*.mjs` | Tests; a failure blocks the release |
| `android/` | Counter and Kitchen Android apps ([details](docs/ANDROID.md)) |
| `db/` | PostgreSQL copy of the data ([details](db/README.md)) |
| `docs/` | Design notes, and the [first demo of December 2026](docs/PREMIERE-DEMO.md) |

### Configuration

Keys and settings are entered in the back office or in the server's environment file. They are never in this repository.

### Health, checklists and fixed routines

All of it follows each shop's opening hours and runs at fixed times, without AI.

| When | What |
|---|---|
| Every minute | Faults: red on the Architecture page and on the team page, e-mail after 3 minutes with a diagram |
| One hour before opening | E-mail: everything ready, or what to check. Opening checklist in the Kitchen and Counter apps |
| 30 minutes before closing | Closing checklist in both apps |
| One hour after closing | E-mail with the day's sales of the shop; same figures in Comptabilité |
| First opening day of the week | Stock check, dates and condition, in the Kitchen app |
| Monday 07:30 | Breakdowns of the last 7 days |
| Every day | Full copy to the Paris standby server, which is then switched off |

### Standby server in Paris

`ops/paris.sh` copies the live server to an identical one in France, normally off. `ops/paris.sh essai` rehearses,
`ops/paris.sh golive --oui` makes it the shop. Orders taken since the last daily copy are lost if the main server dies.

### Releases

`deploy-gourmet.sh` runs every test, starts the new version beside the live one, checks it, then switches the traffic.
`deploy-gourmet.sh rollback` puts the previous version back.

### Limitations

- Online card payment is built but not active yet.
- Printing was tested with a simulated printer, not yet with a real one. Network printers only.
- Part of the back-office data is demo data; results and forecasts are not reliable until real figures replace it.
- The main server cannot announce its own death: an outside watcher is still needed for that.
- The temperature limits of the checklists are usual values, to be confirmed with the shop's hygiene plan.
- One server does all the work. The backup server, on another EC2, is started by hand and holds the data of the last release,
  not the orders taken since.

### How it was built

By the owner with Claude Code, one feature per release, each covered by tests.

### Business scale-up plan

> **Draft.** 1. Prove it in the two shops with real sales. 2. Add a certified till and online payment. 3. Offer it to other
> caterers, then to franchise shops.

## WHAT NOW

Requirements: Linux or WSL, Node.js 22 or later, `curl`. The apps' tests also need Python 3 and a JDK.

```bash
git clone https://github.com/Sherlock2019/mamaboon.git
cd mamaboon
./start.sh          # prints the addresses; uses its own local test data
./start.sh stop
```

First things to try: place an order on the site, move it forward in the kitchen app, then watch it in the back office.
Change the first administrator password before putting any copy online.

```bash
node server/test.mjs && node server/test-v2.mjs && node server/test-cuisine.mjs && node server/test-bonus.mjs
```

> **For investors (draft).** Amount: _to be decided_. Use: certified till, online payment, pilot in other shops.

## WHAT NEXT

| Now | Next | Later |
|---|---|---|
| Real sales and stock in both shops, first real ticket printer | Online payment, receipts with company details, allergens | Certified till, work through an internet cut, other restaurants |

**Build it with us.** Useful skills: Node.js, Android, restaurant operations, French till certification.
Contact: [open an issue](https://github.com/Sherlock2019/mamaboon/issues).

Licence: see [LICENSE](LICENSE).
