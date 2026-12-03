# Tafole: Business Overview

> **Remove the waiting, not the waiter.**

## 1. The problem
Sit-down restaurants in South Africa lose money and goodwill in the gaps between a guest wanting something and a waiter noticing. Guests wait to be greeted, wait to order, wait for the bill, and spend much of the visit trying to catch someone's eye. Waiters are stretched across too many tables and run back and forth to the kitchen. Orders get written on paper, mis-heard or lost.

- **Who has it:** guests, waiters, kitchen staff and owners of independent and small-group restaurants.
- **How often:** every service, every table.
- **What it costs today:** slower table turnover, mis-keyed or lost orders that have to be re-made, unhappy guests and tired staff. The size of that cost differs from restaurant to restaurant, so the pilot (section 6) measures a baseline before Tafole goes live, using the metrics in section 4.

## 2. The customer
- **User:** guests (no install, no account) and restaurant staff (waiter, kitchen, manager).
- **Payer:** the restaurant owner or manager, who is also the one who feels the cost of slow service.
- **Initial segment:** independent, owner-run restaurants with 10-40 tables, mostly in Gauteng, that have no integrated ordering system.

## 3. The solution (one sentence)
Tafole lets guests scan a QR code at their table to order, call their waiter or ask for the bill, while the kitchen sees orders live and the waiter stays in charge of the experience.

## 4. Impact and how we measure it
Everything below comes from timestamps and statuses the app already stores. Items marked "dashboard" are on the manager's analytics page today.

| Outcome | Metric | Where it comes from |
|---|---|---|
| Guests wait less to be helped | Median time from a guest calling the waiter or asking for the bill until a waiter answers | `service_requests` timestamps (dashboard) |
| Orders reach the kitchen faster | Median time from a guest placing an order until the waiter confirms it | `orders` timestamps (dashboard) |
| Kitchen is predictable | Median time from confirmation until the kitchen marks the order ready | `orders` timestamps (dashboard) |
| Fewer lost or mis-keyed orders | Cancelled orders per 100 orders | Order status (stored; not yet on the dashboard) |
| Owner sees the shape of service | Orders per day and busiest hours | Dashboard |

**Pilot baseline.** Before Tafole goes live, the pilot restaurant measures the same things by hand for two or three services: a stopwatch on how long a table waits to be helped and to get its order in, and a tally of re-made orders. After 30 days with Tafole, the dashboard figures are compared with that baseline. Until then, the app reports its own numbers and makes no claim about improvement.

## 5. Business model
- **Subscription per restaurant, billed monthly, no commission on orders.**
  - Starter: 1 location, up to 15 tables, 3 staff logins (draft price: R599/month).
  - Standard: up to 40 tables, unlimited staff, analytics (draft price: R1,199/month).
  - Free 30-day pilot for the first restaurants.
- **Why flat, not commission:** restaurants already resent percentage fees. A predictable cost in rand is an easy yes, and the margin comes from low infrastructure cost per restaurant.
- **Prices are hypotheses to test in the pilot.** Some global QR-ordering tools list from about £10 per venue per month (see section 7), so R599 only holds if the waiter and kitchen workflow, the request-response data and local onboarding are worth the difference to an owner. The pilot tests exactly that: would the owner pay, and how much.

## 6. Go-to-market: first 100 restaurants
1. **Pilot (1-3):** one restaurant free for 30 days. Case study with before/after numbers.
2. **Direct outreach (10-30):** walk-ins and demos at independent restaurants in one Johannesburg area, using the case study.
3. **Referrals and community (30-60):** restaurant owner WhatsApp groups, hospitality associations and the pilot owner's network.
4. **Partnerships (60-100):** POS resellers and food-and-beverage suppliers who already visit restaurants.
5. **Content:** short videos of the "no waiting" experience for Instagram and TikTok.

## 7. Competition
Checked on 3 December 2026 from the vendors' own pages and software directories (links under Sources). QR table ordering is not a new idea, so Tafole does not compete on that alone.

| Alternative | What it is | Where Tafole is different |
|---|---|---|
| Paper menus and flagging down a waiter (the status quo) | Most independent restaurants | No visibility into how long anyone waits, and orders are written and re-keyed by hand |
| Restaurant POS with waiter devices, such as Table by Yoco | An all-in-one system for orders, staff and payments on a single device | The guest orders and follows their order themselves, can call the waiter, and the owner gets response-time data. Tafole is the guest-facing layer, not a till replacement |
| QR payment and order-ahead apps, such as Zapper | Payment-led. Zapper's Order Ahead has guests browse and order through the Zapper app | Guests need no app and no account. Tafole does not depend on a payment provider |
| Global QR-ordering software (for example TableFlow, Tablewise, EnuMenu and Café QR, all listed on Capterra South Africa; Mr Yum launched locally in 2020) | The same core idea, built for generic markets. Some are priced in pounds or euros, and Café QR lists from £9.99 per venue per month | A waiter-in-the-loop flow (the waiter confirms before the kitchen sees an order), request tracking with response-time metrics, billing in rand and local onboarding. Tafole does **not** beat the cheapest of these on price |
| Waiter handhelds | Speed up the waiter | Do nothing for the guest waiting to be seen |

**Why Tafole:** it is built around the waiter instead of replacing them, so staff stay in control of every order. Guests need no install and no account. The owner sees how quickly staff respond, not only what sold. Pricing is flat, in rand, with no commission. The honest weak spot is price against the cheapest global tools, which is why section 5 treats it as something to test.

**What Tafole does not do yet:** payments (guests still pay the way they do today), dish photos, and email invites for new staff. Payments are the obvious next step, and a partnership with a local provider is more realistic than building one.

## 8. Why me
I work in business development, so I understand selling to business owners, and I'm training as a software engineer, so I can build and iterate on the product myself.

## 9. Day-one Must features
1. QR ordering at the table (guest, no install)
2. Call waiter / request bill
3. Live kitchen display
4. Waiter table view
5. Manager console (menu, tables, QR codes, staff)

See [`docs/PRD.md`](docs/PRD.md) for details.

## Sources
- Table by Yoco: https://yoco.com/table
- Zapper Order Ahead: https://www.zapper.com/?p=10396
- Mr Yum launching in South Africa (2020): https://ventureburn.com/2020/12/new-innovative-digital-table-ordering-solution-for-sa-restaurants-launches/
- TableFlow: https://www.capterra.co.za/software/1104184/TableFlow
- Tablewise: https://www.capterra.co.za/software/1102292/Tablewise
- EnuMenu: https://www.capterra.co.za/software/1085630/EnuMenu
- Café QR (price per venue per month): https://www.capterra.co.za/software/1243391/Cafe-QR

