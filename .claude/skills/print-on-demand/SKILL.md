---
name: print-on-demand
description: Linking an outside supplier that makes and ships what the app sells — Printful, Printify, Gelato, Lulu, Zendrop, Supliful, a Shopify store, a print lab, a dropshipping or fulfilment partner. Use when the app builder asks to "connect Printful", "sell print-on-demand merch", "dropship", "import my supplier's products", "send orders to my supplier", "send paid orders to the print lab", "fulfilment", "show tracking on the order", or to hold orders and send them in a batch on a set date. Covers whose supplier account it is, bringing the supplier's products into the app, sending every paid order once with retries, and shipping status back on the order. Load it before writing any code that calls a supplier's API, and before answering whether Stencil connects to one.
metadata:
  agents: [chat, builder]
---

# Suppliers, print-on-demand and print labs

Stencil has **no built-in supplier connector** — no Printful, Printify, Shopify or lab entry
to switch on. Say that plainly, then offer what does work: the app talks to the supplier's
own API from its server code, built once in the shape below. The app builder (or each
selling app user) owns the supplier account, and the supplier bills them for every order
the app sends. Build it only when the app builder asks for it.

Read the supplier's current API docs before writing a call (`createFetch`); never write an
endpoint, field or webhook format from memory. A supplier with no public API (many local
labs) gets the same order flow ending in an admin export, and you say so before building.

## 1. Whose supplier account

Decide this first; it fixes where the credential lives. One or the other, never both.

- **The app builder's own store** — one account for the whole app. The supplier's API key
  is an **app secret** (`PRINTFUL_API_KEY`), read with `secret(env, "PRINTFUL_API_KEY")` in
  `*.server.ts` code only. Never ask for the value in chat and never store it in a table.
- **Each selling app user has their own account** (a marketplace, an Etsy-seller tool) —
  app user connections: load the `member-connections` skill. A supplier that
  `memberConnectionStatus` does not list is registered with `addCustomProvider`, and the
  app calls it with `createConnections(env).as(sellerUserId).request(slug, …)`. The supplier's
  client id and secret are entered **once**, in the secure form that tool returns — never
  also as app secrets, which a connection does not read.
  - A connection renews by itself only when the supplier hands back a refresh token. Ask
    for the scope that grants one when its docs name it; when it issues none, tell the app
    builder that sellers will have to reconnect when their link lapses.
  - A supplier that gives each seller only a personal API key, with no OAuth, keeps that
    key sealed in the app's own table (CLAUDE.md, "Keys, tokens and secrets the app keeps").

## 2. Which checkout takes the money

The supplier never takes the buyer's payment; Stencil payments do, and the order row is
what ties the two together.

- **The app builder's own store** uses the `payments` skill: `buy(request, context,
  { productId, reference: order.id })`. One checkout is one product at quantity one, at the
  price set with `setOneTimePrice`, so make one one-time product per price point (a tee, a
  hoodie); size and colour are supplier variants chosen on the order row, not separate
  products. A catalog of hundreds of differently priced items does not fit this: say so.
- **A selling app user's store** uses the `selling` skill's own-catalog path:
  `sellerCheckout` with `reference: order.id` and `amountCents` read from the stored row.
- Checkout collects no shipping address. Price items with shipping included, or (sellers
  only) add one flat shipping line from the seller's stored settings through `extraLines`.
  Never quote a live shipping rate or compute tax in the app.

## 3. Products in

An admin-only (or seller-only) **"Sync from <supplier>"** action — a button, plus a daily
recurring action when the app builder wants prices kept in step:

- Upsert the supplier's products and variants into the app's own table, keyed by the
  **supplier's variant id** — never by name, never a blind insert. Store the supplier's
  cost (`costCents`) beside the app's price.
- **Refuse a price below cost.** A variant whose price is under its cost (plus the flat
  shipping cost, when the supplier states one) is not offered for sale and is flagged on
  the admin page; saving such a price in the app is refused with the two numbers shown.
  Run the same check after every sync, since a supplier's cost can rise.
- A variant the supplier dropped is marked unavailable, never deleted: old orders point at it.
- Page through the supplier's list and respect its rate limit; a sync cut off part-way
  resumes on the next run because every write is an upsert.

## 4. Orders out

**The order exists before the payment.** The buy page collects the shipping address
(name, lines, city, region, postcode, country, and a phone number only if the supplier
requires one), validates it on the server, creates an `orders` row — `status: "pending"`,
the variant, the address, the buyer's email, the seller when there is one — and only then
opens checkout with `reference: order.id`. Only the buyer, the seller and admins can read
an order's address.

**Sending is one server function, called from a recurring action** (the
`recurring-actions` skill; `*/5 * * * *` is the fastest it runs). **Never send from the
success page alone**: a buyer who closes the tab has paid, and nobody ships.

1. **Mark paid.** For each `pending` order ask the payments service, not the page. A
   handler has no route `context`, so build one: `const context = { cloudflare: { env } }
   as AppContext`. Then `isReferencePaid(context, order.id)` on the app builder's own
   store; for a seller, the sale in `listSellerSales(request, context, { sellerUserId,
   includeCard: false })` whose `reference` is the order id and whose `status` is `paid`.
   Claim `pending` → `paid`. A `false` or a missing sale proves nothing; leave it pending.
   A seller's sale never arrives as a `purchase.completed` event, so never wait for one.
2. **Claim, then send.** Claim `paid` → `sending` (stamp `sendingAt`, add one to
   `attempts`), and post the order only on a returned row. Pass the app's order id as the
   supplier's own idempotency field (Printful, Printify and Lulu call it `external_id`), so
   a repeat can never make a second parcel. A supplier with no such field is asked "do you
   already have this order?" before any repeat.
3. **Success** → `sent`, saving the supplier's order id. **Failure** → back to `paid` with
   a short `lastError` code; it goes again on the next run. A `sending` row older than 15
   minutes was cut off mid-run and is retried the same way.
4. **After 5 failed attempts** the order becomes `needs_attention`: it stops retrying,
   shows at the top of the admin orders page with its last error and a **Send again**
   button (the same function), and the app builder is told once, by email and an in-app
   notification (the `email` and `in-app-notifications` skills). A seller's order tells
   that seller.
5. A seller whose connection answers `needs_reauth` is not a failed attempt: leave their
   orders `paid`, show "Reconnect <supplier>" on their dashboard and notify them once.

A run is cut off after about 30 seconds: take the oldest 20 orders and leave the rest to
the next run. Refunding a sale does not cancel what was sent; say so.

**Hold and send in a batch** (a photo lab, a weekly print run) is the same function with a
date test: each seller keeps a `nextBatchAt`, the run sends only paid orders of sellers
whose date has passed, then moves the date on. A **Send batch now** button calls it by
hand. In an order that mixes printed and digital items, only the printed lines wait; the
digital ones are delivered at once.

## 5. Status back

- **The supplier signs its deliveries** → a `webhookAction` route (the `webhooks` skill)
  with the secret as `<SUPPLIER>_WEBHOOK_SECRET`. Find the order by the supplier's order
  id, write the status (`shipped`, `delivered`, `cancelled`) and the tracking link, and key
  the write on the delivery's event id.
- **It does not sign them** → no open route. The sending run also reads the status of each
  `sent` order from the supplier and writes the same fields.
- The buyer sees status and tracking on their order page, and the seller or admin on the
  orders page. A tracking link is shown as a link, never fetched by the app.

## Never

- Log a buyer's name, address, email or phone, a webhook payload, or the API key — in
  `console.*`, an error message or `lastError`. Log the order id and the supplier's status code.
- Describe orders as "sending automatically" while the app is unpublished. Recurring
  actions run only on the Published app; in the App preview the admin's **Send again** /
  **Send batch now** buttons are how it is tested.
## What to tell the app builder

1. Where the key goes: More → Settings → Secrets under the exact name (it changes nothing
   until the app is published again), or for sellers the App user connections form.
2. Every order the app sends is charged by the supplier to their (or the seller's) supplier
   account, and a test order is a real one unless the supplier has a test mode they turn on.
3. Orders go out within about five minutes of payment (or on the batch date) once the app
   is published, and a failed one shows on the orders page after five tries.
4. The webhook address and secret name, with the four points the `webhooks` skill lists.

## Chat Agent

A build: hand it to the Builder Agent naming the supplier, whose account it is, and
per-order or batch sending. Never ask for the API key in chat; open the secure box with
`requestSecret`. `addCustomProvider` and `setOneTimePrice` are your steps, in the conversation.
