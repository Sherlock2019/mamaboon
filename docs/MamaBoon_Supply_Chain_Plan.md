# MamaBoon Supply Chain Plan

**For:** the chef (Sophia central kitchen), the Sophia and Antibes shop teams, and the Boon Brain administrator.
**Status:** pilot plan, updated 5 December 2026. Figures marked *assumption* or *illustrative* must be replaced with measured values before they become permanent settings.
**In the app:** Admin › Atelier › **stratégie recommandée** (V6, the only strategy; V5 was removed on 5 December 2026). The page opens with **"À faire aujourd'hui"**: each action, who does it, the deadline and its button, problems first.

**The goal in one line:** store sales of good food never stop, with the fewest refill trips, the fewest working days at the central kitchen, and 7 days of ingredients at the central kitchen for every dish of both stores.

---

## Summary

**Goal:** keep the best-selling (A) dishes available during every scheduled service, with the least waste, stock and driving. One chef produces and drives.

| | Rule |
|---|---|
| Sites | **Sophia** = central kitchen + shop (Mon–Fri, 9:00–17:00). **Antibes** = shop (Tue–Sat, 11:30–15:30 and 17:30–21:00, **closed Monday**). |
| Kitchen days and trips | Chosen **automatically by the calendar optimiser** (step 2): the fewest trips, then the fewest kitchen days, that leave no service without fresh dishes. With 48 h dishes: **kitchen Mon, Tue, Wed, Fri (4 days instead of 5)** and **Antibes trips Tue, Wed, Fri (3 instead of a delivery every open day, 5)**. The old Tue + Fri rhythm left Antibes Thursday uncovered. A calendar the administrator saves by hand still wins. Trips leave after 08:00. |
| How many days, from sales? | The number of kitchen days and trips is set by **shelf life** and opening calendars; sales volume sizes the **batches**. On 5 December 2026 neither live server had recorded sales (no web orders, no till import), so batch sizes still use demo figures (Sophia ≈ 99 portions/day, Antibes ≈ 66–86). |
| Sophia supply | Small batches every kitchen day, moved to the shop as an internal transfer, not a trip. |
| Shop stock | Known at any moment: **expected = last confirmed count + refills received − till and online sales − logged removals**. Each evening count splits the gap into explained (removals) and unexplained (theft, unrecorded sales), which stays open for review. |
| Before a refill | For each store: can the stock on hand last until the next planned refill? If not, the refill is re-planned (deliver before that day 08:00). |
| Unit of stock | Shared **components** (marinated beef, marinated chicken, crispy pork, nems in pieces, cooked rice, vermicelli, crudités, sauces) made once for every dish that uses them. |
| Batch life | **2 days by default**, set per dish by the chef on its sheet. Counted in **hours** from 08:00 to the end of each service (Antibes lunch 15:30, dinner 21:00; Sophia 17:00). Tuesday 08:00 → Thursday 21:00 = **61 h**, so a 48 h dish cannot cover Thursday from Tuesday. |
| Backup | **One selling day** for **A dishes**: the first open day hit if the next refill were missed (closed days skipped). Produced only when the batch still keeps that day. **Nothing is stored at Antibes**, so otherwise it is an alert with the latest time to act. |
| Out-of-date stock | Portions that no longer keep are listed "to remove" (logged as a loss); those on their last day are "sell first". |
| Ingredient buffer | **7 days** of production of every dish for both stores, for every ingredient, + the supplier's lead time. Fresh items are flagged to check they keep 7 days. |
| Rounding | Round up to a full batch only if the surplus can be sold before its use-by time; otherwise make the exact quantity. |
| Suppliers | Dry, frozen, packaging: **one weekly order**. Fresh produce: **two receipts, Tuesday and Friday**, the morning of production. |
| Steering | Each shop confirms what it received. Every Monday: availability of A dishes, waste, trips, usable stock. Decide after a **2-week pilot**. |

---

## 1. Menu → components

### 1.1 Shared components per dish (verified quantities)

Quantities per serving come from the app's baseline batch sheets (`gourmet/js/fiches.js`), which are the owner's "Menu Gourmet" starting points. **They are still to be tested by the Sophia kitchen.** Shelf lives are the sheets' current values in days; the chef must confirm them in hours.

| Dish (Gourmet / Business) | Shared components per serving | Prepared at | Storage | Final assembly |
|---|---|---|---|---|
| Boon Hanoï | Marinated beef 90 g · 2 pork nems · cooked vermicelli 150 g · crudités 85 g · herbs 8 g · peanuts 10 g · nuoc-chấm 35 ml | Sophia | Chilled; nems and sauce kept apart | Shop, to order |
| Bánh mì Hanoï | Marinated beef 85 g · ½ baguette · pickles 25 g · crudités 20 g · herbs 4 g · house sauce 18 g | Sophia (beef, pickles, sauce) | Chilled; bread ambient | Shop, **to order** |
| Cơm Hanoï | Marinated beef 100 g · cooked rice 180 g · rice sauce 15 ml | Sophia | Chilled | Shop, to order |
| Boon Hoï An | Marinated chicken 90 g · 2 pork nems · vermicelli · crudités · herbs · peanuts · nuoc-chấm | Sophia | Chilled | Shop |
| Bánh mì Hoï An (Midi Bánh mì) | Marinated chicken 85 g · bread · pickles · crudités · herbs · sauce | Sophia | Chilled | Shop, to order |
| Cơm Hoï An, Cơm Sadec | Marinated chicken 100 g · rice 180 g · crudités 60 g · rice sauce 20 ml | Sophia | Chilled | Shop |
| Poulet mariné | Marinated chicken 120 g | Sophia | Chilled | Shop |
| Boon Saïgon (Midi Boon Saïgon) | **Crispy roast pork** 90 g · 2 pork nems · vermicelli · crudités · herbs · peanuts · nuoc-chấm | Sophia | Chilled; crisp the skin last | Shop |
| Bánh mì Saïgon (Midi Bánh mì) | Crispy roast pork 85 g · bread · pickles · crudités · herbs · sauce | Sophia | Chilled | Shop, to order |
| Cơm Saïgon (Midi Cơm) | **Lacquered pork** 100 g · rice 180 g · crudités 60 g · soy sauce 20 ml | Sophia | Chilled | Shop |
| 3 nems de porc · Nems en cornet | **3 pork nems** · nuoc-chấm 30 ml (cornet 25 ml) | Sophia | Chilled raw or fried (see 1.3) | Fried/finished per service |
| 3 nems végétaliens | **3 tofu nems** · vegetable sauce 30 ml | Sophia | As pork nems | As pork nems |
| Boon Dalat | 2 tofu nems · white tofu 50 g · smoked tofu 50 g · vermicelli · crudités · herbs · peanuts · vegetable sauce | Sophia | Chilled | Shop |
| Bánh mì Dalat (Midi Bánh mì) · Cơm Dalat (Midi Cơm) · Salade fraîcheur (tofu) | Smoked tofu 85–100 g · bread or rice or crudités | Sophia | Chilled | Shop |
| Phở · Cơm Baie Halong | Phở broth + rice noodles + sliced beef · bò kho (braised beef) | Sophia | Separate recipes | Selected days or preorder |
| Petit midi (Bánh bao), Pâté chaud, desserts, drinks | Own sheets | Sophia / resale | Own storage | Shop |

### 1.2 What this means

- **Marinated beef** serves 3 dishes (Boon, Bánh mì, Cơm Hanoï). **Marinated chicken** serves 5 (Boon, Bánh mì, Cơm Hoï An, Cơm Sadec, Poulet mariné): the sheets already use **one chicken base** for all of them. The chef still has to confirm that Cơm Sadec uses the same marinade.
- **Crispy roast pork** (Boon and Bánh mì Saïgon) and **lacquered pork** (Cơm Saïgon) stay **two components** until the chef decides otherwise.
- **Nems are counted in pieces**, pork and tofu apart. The 3 meat Boons each use 2 pork nems; Boon Dalat uses 2 tofu nems. So one nem shortage stops the nem starters **and** four Boons.
- **Components that can stop many dishes at once:** pork nems (5 dishes), crudités (most dishes), herbs (Boons, Bánh mì, salads, phở, mojito), cooked vermicelli (all Boons), cooked rice (all Cơm), bread (all Bánh mì), nuoc-chấm (meat Boons, nems). Protect these first.

### 1.3 How each item is made

| Item | Approach |
|---|---|
| Bánh mì, Boons, Cơm | **Assemble to order** in the shop from chilled components. |
| Cooked rice, cooked vermicelli | **Small batches per service** (validated process). |
| Crudités, herbs | **Small dated batches**, by service; keep whole produce whole as long as possible. |
| Marinated beef / chicken, crispy pork, lacquered pork, sauces, pickles | **Batch at Sophia** on production days, sized to the next supply. |
| Pork and tofu nems | Batch at Sophia. **Test a frozen reserve** for each if the process and finish allow. |
| Phở, Cơm Baie Halong | **Selected days or preorder**, by sales. |
| Desserts, pâté chaud | **Small series**. |
| Allergen check | "3 nems végétaliens" shows **"poisson"** on the menu, and so does the batch-sheet note. Check the filling, the sauce and the declaration before reusing this name in menus or at the till. |

**Priority dishes:** Boon Brain classes each dish A, B or C from real till sales: A = the dishes that make 80 % of revenue, per shop. *No real sales are loaded yet*, so the A list cannot be stated here. The demo data's A list is not real.

---

## 2. Stock and replenishment rules

### 2.1 What is tracked

For each ingredient, component and dish: **site, batch, quantity, unit, production date and time, usable-until time, destination**.

For fresh produce, track **whole** and **prepared** stock separately (for example whole lettuce and cut crudités), each with its own usable time. Plan herbs and cut vegetables **per service**, using the **measured yield** after trimming and sorting.

**Antibes local preparation:** if the team and equipment allow, Antibes cuts herbs and crudités on site from whole produce. *To check:* staff time, cold storage, a prep surface.

### 2.2 Forecast

- **Per shop, per weekday:** the same weekday over the last 4 weeks, on opening days only. Boon Brain also applies seasonality and the owner's peaks.
- **Per service:** split once real till data by hour is available. *Until then the plan works per day.*
- **Preorders** (website orders, team lunches) are reserved and counted **once**.
- **Stock-out days** are flagged so that low sales caused by an empty shelf do not lower the next forecast. *Not automated yet.*

### 2.3 Using stock

- **Earliest expiry first** for every service.
- Count stock and confirmed inbound transfers **only if they will be there and usable for that service**.
- **Minimum** = shortage alert before the next possible supply. **Maximum** = what is needed until the next possible supply + the targeted buffer.
- **Shelf life:** use each recipe's **validated** shelf life, capped by the Atelier's internal limit (3 days, a setting) when that is shorter. A transfer or delivery **keeps the batch's original use-by time**. Time at Sophia, transport and time in the shop all count.

### 2.4 Monday–Thursday vs Tuesday–Friday

| | Monday + Thursday (current V5 rule) | **Tuesday + Friday (pilot)** |
|---|---|---|
| Antibes open on delivery day | **No**: closed on Monday; someone must open to receive | Yes, both days |
| Fresh produce | Arrives Tuesday/Friday, a day after production | **Same morning** as production |
| Chef | Mon and Thu at Sophia | Tue and Fri at Sophia; Sophia still served daily |
| Antibes days per delivery | Mon → Wed (Mon closed), Thu → Sat | **Tue → Thu**, **Fri → Sat** |
| Longest life needed | Thu 08:00 → Sat 21:00 = 61 h | Tue 08:00 → Thu 21:00 = **61 h** |
| Verdict | Only if someone can receive on Monday and batches cover the services | **Recommended** |

**Still to check:** Antibes receiving access before opening, the chef's timetable (production, cooling, packing, driving), the van's cold chain.

### 2.5 When a batch does not last: the 48-hour case

*Illustrative.* A component that keeps **48 h** is ready **Tuesday 08:00**. Thursday's last service ends at **21:00**, which is **61 h** later. Thursday is not covered.

| Option | Effect on Thursday | Cost |
|---|---|---|
| **Finish in the shop** (validated process): ship the base, roll or assemble in Antibes | Covered | Shop staff time, equipment |
| **Frozen base** suited to the dish, thawed Wednesday evening | Covered | Freezer space, thawing process |
| **Direct supplier drop** of the fragile item (herbs, bread) at Antibes | Covered | Supplier minimum, delivery fee |
| Offer the dish **only some services** (e.g. not Thursday evening) | Partly lost sales | Lost margin |
| **Third chef trip** | Covered | Full trip cost + chef time |

**Order of choice:** try the first four before a third trip. If none works for an **A** dish, test another delivery slot before adding a trip.

---

## 3. Supplier ordering

### 3.1 Cycles

| Category | Cycle | Note |
|---|---|---|
| Dry goods, frozen, packaging, consumables | **One weekly order** (order day is a setting) | Cover until the next receipt + lead time. Count packaging. |
| Fresh produce, herbs | **Two receipts: Tuesday and Friday**, morning of production | Confirm the basket before each supplier's cut-off. |
| Bread, very fragile items | Shorter cycle or **direct drop** at Antibes where justified | Only if it saves a trip without raising waste. |

### 3.2 From forecast to basket

1. Sales forecast per shop → **production per component** (dish quantities × component per serving), with A components first.
2. Production per component → **ingredients**. Batch sheets are written for 10 servings: quantity × servings ÷ 10.
3. Ingredients → **basket**:

```
Gross ingredient requirement = net recipe requirement ÷ measured usable yield
Suggested purchase quantity  = gross requirement + justified buffer
                               − usable on-hand stock
                               − confirmed inbound available in time
```

Floor the result at zero, then apply the **pack size** and the **minimum order**. If an ingredient may expire or arrive mid-cycle, evaluate the need **per service**. **Flag pack rounding that creates avoidable waste.** Boon Brain flags a fresh pack more than 25 % above the need: reduce the pack or change the slot.

**Worked example (crudités, illustrative):**

| | kg |
|---|---|
| Net to serve | 1.6 |
| Measured yield | 80 % |
| Gross = 1.6 ÷ 0.80 | 2.0 |
| − usable stock | 0.5 |
| − due in time (before the service) | 0.5 |
| **To buy, before rounding** | **1.0** |

A delivery due **after** the service does not reduce the need.

### 3.3 Supplier table (to fill)

The app holds demo suppliers only. *Every value below is to be filled from real supplier terms.*

| Item | Order unit | Pack size | Price | Minimum order | Order deadline | Lead time | Delivery days | Delivered to | Approved substitute |
|---|---|---|---|---|---|---|---|---|---|
| Beef (bavette, Galice) | kg | TBD | TBD | TBD | TBD | TBD | TBD | Sophia | TBD |
| Chicken thigh (organic) | kg | TBD | TBD | TBD | TBD | TBD | TBD | Sophia | TBD |
| Pork belly with skin | kg | TBD | TBD | TBD | TBD | TBD | TBD | Sophia | TBD |
| Pork shoulder (lacquered) | kg | TBD | TBD | TBD | TBD | TBD | TBD | Sophia | TBD |
| Minced pork (organic) | kg | TBD | TBD | TBD | TBD | TBD | TBD | Sophia | TBD |
| Rice paper, vermicelli, rice, sauces | pack | TBD | TBD | TBD | TBD | TBD | weekly | Sophia | TBD |
| Tofu, smoked tofu (organic) | kg | TBD | TBD | TBD | TBD | TBD | TBD | Sophia | TBD |
| Herbs, salad, vegetables | kg | TBD | TBD | TBD | TBD | TBD | Tue, Fri | Sophia (+ Antibes drop?) | TBD |
| Baguettes (label rouge) | piece | TBD | TBD | TBD | TBD | TBD | TBD | Sophia / Antibes | TBD |
| Packaging | carton | TBD | TBD | TBD | TBD | TBD | weekly | Sophia | TBD |

### 3.4 Approval and receipt

- **Approval:** the Boon Brain administrator confirms each basket and its payment method. Nothing is ordered without that confirmation.
- **At receipt:** the person receiving records accepted quantities, rejected items (and why), shortages and substitutions. In the app, "Reçue" adds the stock and the invoice. *Rejections and substitutions are not separate fields yet: note them on the order.*

---

## 4. Boon Brain workflow and pilot

### 4.1 Flow (Atelier, 6 steps in plain words)

**How it is explained in the app:** a card "Comment ça marche" asks 6 questions in order: how much is left, how much we will sell, how much to deliver, how much to cook, what to buy, deliver and check. Each question has three boxes (*On part de › Le calcul › Résultat*) and one running example (Bò bún at Antibes). The Atelier user guide shows the same circuit as a coloured **cycle circle**.

0. **À faire aujourd'hui**: the day's actions, who, deadline, button; problems first (out-of-date stock, a store that cannot wait, shortages in the 7-day plan, open count gaps).
1. **Compter (count)**: expected stock per dish and store = last count + received − sold − removals. Sales and removals count only after the count (by time when known), so a late or retried till import never deducts twice; identical lines count once. A refill counts on the shelf only once the store confirms it; before that it is "on the way". Evening count → total gap = explained + unexplained; unexplained stays open until closed with its cause. Form to log a removal (waste, staff meal, other). An unexplained shortfall also raises a red **🚩 Inventaire manquant** flag in Boon Brain (Pilotage) until it is closed. *Refunds are not handled yet.*
2. **Calendrier**: opening days of both stores, kitchen days, trips, supplier receipts. The optimised calendar is used by default and the gain is shown (kitchen days and trips saved).
3. **Assez jusqu'à la livraison ? (enough until the next refill?)**: first, can each store wait for its next refill (stock now vs sales until then)? If not, "Livrer maintenant". Then coverage per service within the batch life, the one-day backup for A dishes, and grouped alerts with the latest time to act.
4. **Cuisiner (cook)**: next kitchen day's production, A dishes first, shared bases once. **7-day plan**: for each kitchen day, needs of both stores → ingredients (each shared ingredient allocated once, A first) → confirmed orders arriving before prep → chef hours vs the schedule. Shortages: day, dish, where, service, cause, act before.
5. **Acheter (buy)**: the basket is the **shopping list for suppliers**: the chef prepares it, the administrator approves it, then the order leaves. Target: 7 days of ingredients + lead time.
6. **Vérifier (check)**: stores confirm receipts; 4 pilot figures; decision after 2 weeks.

The scenario demo was replaced by the explainer above (owner: the scenarios were confusing). A live demo with the real buttons remains as a small link; nothing is saved.

**Components are deducted once:** at the recorded assembly, or at the sale when assembly happens at order time.

**Discrepancies:** a receipt gap is recorded when the store confirms what it received (only the received quantity enters the shelf). Count gaps not explained by logged removals stay **open for review** with their history.

### 4.2 Worked example: nems for one Antibes delivery (illustrative)

| Dish | Forecast | Pork nems each | Pieces |
|---|---|---|---|
| 3 nems de porc | 12 | 3 | 36 |
| Boon Hoï An | 18 | 2 | 36 |
| Boon Saïgon | 14 | 2 | 28 |
| Boon Hanoï | 10 | 2 | 20 |
| **Need** | | | **120** |
| − usable in Antibes | | | 24 |
| + targeted buffer (A dishes) | | | 12 |
| **To ship** | | | **108** |

The pork nem sheet makes **30 pieces** per batch, so the production multiplier is **108 ÷ 30 = 3.6**. Every ingredient of the sheet is multiplied by 3.6 (yield included). That is one filling and one rolling session for the starter and the three Boons.

### 4.3 Weekly calendar and owners

| Day | Kitchen (Sophia), owner: chef | Shops | Boon Brain, owner: administrator |
|---|---|---|---|
| **Monday** | Count critical ingredients and components. Small batch for Sophia. Prepare labels and packaging for Tuesday. | Sophia open; Antibes closed. | **Monday review** with the chef. Confirm Tuesday's fresh basket before the cut-off. Weekly dry/frozen order. |
| **Tuesday** | Fresh receipt. Produce Sophia's batch + Antibes Tue→Thu. Cool, pack, leave after 08:00. | Antibes receives before opening, confirms quantities. | Check receipts. |
| **Wednesday, Thursday** | Small batches for Sophia. Reserve components for confirmed preorders. Order Friday's fresh produce in time. | Antibes uses earliest expiry first, checks cover until Friday. | Watch the ⏱ and shortage alerts. |
| **Friday** | Fresh receipt. Produce Sophia's batch + Antibes Fri→Sat. Leave after 08:00. | Antibes confirms receipt. Sophia ends the week with short batches. | Check receipts. |
| **Saturday** | — | Antibes assembles per service; at closing, counts critical components and confirms losses and usable stock. | — |

**Opening checklist (each shop):** confirm what arrived; count usable portions of A components; set aside expired or doubtful batches; check that preorders are reserved.

**Closing checklist (each shop):** count usable components; record losses with a cause (quality, damaged, past use-by, surplus); note shortages and the service in which they happened.

### 4.4 Minimum traceability data

Batch id · product · quantity · date and time made · use-by time · destination · checks at dispatch and at receipt (temperature, quantity) · who.

Storage, transport and validated shelf lives are set by the **food-safety plan (PMS)**. Check with the **DDPP des Alpes-Maritimes** which approval or exemption applies to the Sophia → Antibes flow.

### 4.5 Two-week pilot scorecard

*Targets are pilot settings, not permanent values.*

| Indicator | Measure | Pilot target |
|---|---|---|
| Availability of A dishes | Service minutes where A dishes are sellable ÷ minutes they are scheduled, per shop. *The app measures it at the moment the page is opened; minute-level tracking needs till data by hour.* | ≥ 98 % |
| Ingredient waste by cost | Cost of losses ÷ (cost of goods sold + cost of losses) | At or below the reference period |
| Stock coverage | Usable portions per A component at closing, in services covered, per shop and day | ≥ 1 service |
| Chef time | Hours of production, packing and driving per week | Measured, compared with before |
| Antibes trips | Trips, door-to-door minutes, km | 2 per week |

**Decision rules after two weeks:**
- **Keep two trips** if A availability and waste are at the expected level.
- **Move a delivery day** if one day keeps running short while another has surplus, and both the shop and the chef can take the new slot.
- **Add a supplier drop** (herbs, bread) if fragile items cause the shortages and the drop costs less than the lost margin.
- **Add a third trip** only if a recurring shortage is traced to its component, service and cause, and the margin of recovered sales plus avoided waste exceeds the full cost of the trip.

### 4.6 Missing inputs for permanent quantities

1. Real till sales per shop, ideally with the time of sale (for the per-service split).
2. Validated shelf life of each component and dish, **in hours**, with the use-by rules after opening or thawing.
3. Measured yields (trimming, sorting, cooking) for herbs, vegetables and meats.
4. Supplier terms: pack sizes, prices, minimum orders, cut-offs, lead times, delivery days, substitutes.
5. Antibes receiving access before opening, cold storage and preparation equipment.
6. The chef's timetable, cooling capacity and van cold chain.
7. Confirmation that one chicken marinade serves all the Hoï An dishes and Cơm Sadec.
8. The vegan nems allergen ("poisson").
