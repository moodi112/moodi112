# Payment integrity correction — internal development review

Status: UNAPPROVED DEVELOPMENT PATCH. OmanEvents HOLD remains in effect.

Audited baseline: `main` at `a400c4bf32aab53944a2df4abd77cb7e4303db8f` (31 October 2026, Muscat). PR #7 remains separate and unchanged. These findings concern code behavior; they do not establish production exposure, fraudulent transactions, or exploitation.

## Corrected paths

| Path | Correction |
| --- | --- |
| `checkout.confirmPayment` | Always rejects. Client assertions cannot mark orders paid or increment inventory. |
| `checkout.createOrder` | Validates published status, separate event sales approval, event/tier association, activity, sale window, integer quantities, per-order limits and available capacity. Creates order, items and attendee records in one transaction. Uses integer baisas for totals. |
| `checkout.createThawaniSession` | Requires order ownership and an approved redirect origin. Binds one provider attempt under an order lock. Charges the discounted order total. Unconfigured providers fail closed. |
| `checkout.verifyThawaniPayment` | Rejects simulation; checks persisted session association and retrieves provider evidence. Requires matching session ID, order reference, amount, currency and paid status. No fallback to a different session or assumed success. |
| `checkout.createPayPalOrder` / `capturePayPalOrder` | Require ownership, persist the PayPal/order association and validate completed capture evidence against it. Retrieval recovers an existing capture after retries; provider POSTs use stable idempotency keys. |
| `admin.recheckThawaniOrder` | Uses the same verification and transactional confirmation as customer callbacks. Admin privileges do not substitute for provider payment evidence. |
| QR lookup/check-in and Google Wallet | Refuse ticket admission/issuance for unpaid orders; pending attendee records are not valid admission. Apple Wallet already required payment. |
| `db.confirmVerifiedPayment` | Locks order, event and tiers; rechecks associations and inventory. Commits paid state, tier/event counters, promo usage and PayPal capture state together. Duplicate confirmations return without repeating updates. |

## Release and testing controls

- Checkout remains disabled unless `CHECKOUT_ENABLED` is explicitly `true`. No environment settings were changed by this patch.
- `CHECKOUT_EVENT_IDS` must separately contain the approved event IDs. `upcoming` or `live` status alone does not approve sales. The allowlist is empty by default. No event IDs were approved by this work.
- `CHECKOUT_ORIGIN` defaults to `https://omanevents.live`; the server rejects client-supplied alternatives. Isolated tests may explicitly select a localhost origin.
- Guest checkout requires a `JWT_SECRET` of at least 32 bytes. Creation grants a two-hour signed, HttpOnly, SameSite=Lax cookie scoped to `/api/trpc`. The signed-in order owner can use their authenticated session. Order IDs or references alone confer no payment access.
- Public payment procedures never accept simulated success. The retained simulation helper requires `NODE_ENV=test`, `PAYMENT_SIMULATION_ENABLED=true`, Thawani test mode and a non-production Vercel environment. Its sessions cannot confirm orders.
- The review branch disables Vercel Git deployments in `vercel.json` for `security/verified-payment-confirmation` only, following https://vercel.com/docs/project-configuration/git-configuration. CI is test-only.

## Validation evidence

Local validation before PR creation:

- `corepack pnpm install --frozen-lockfile --ignore-scripts` succeeded with the repository-pinned pnpm version.
- `pnpm check` passed.
- `pnpm test`: 208 passed, 15 skipped. Eight test files passed; the isolated MySQL test file was skipped locally because no MySQL server was available.
- The new unit/API/provider tests cover forged confirmation, simulation, provider failure, wrong sessions/references/amounts/currencies, repeated callbacks, cancelled/refunded states, admin verification, order ownership, approved origins, discounted totals, inactive/cross-event tiers and unpublished/unapproved events.
- Eight new MySQL tests exercise simultaneous callback confirmation, competing final-ticket sales, rollback after an inventory update, safe order creation, concurrent session binding, persisted evidence mismatch and legitimate discounted confirmation with exactly-once promo usage.
- CI supplies an isolated MySQL 8 service to run these eight tests. Until its result is recorded, transaction/concurrency execution is unverified. The seven pre-existing optional DB tests remain skipped without `DATABASE_URL`.

The MySQL suite only accepts a localhost `PAYMENT_TEST_DATABASE_URL` with the database prefix `omanevents_payment_test`. It creates and drops a random isolated database and uses no external payment services. Its fixture reuses tracked DDL and supplies the existing `avg_rating` and `review_count` columns missing from that DDL history. This is fixture setup, not a production migration.

## Remaining review boundaries

- No live/UAT provider transaction, browser redirect flow, deployed build, production configuration, database engine or existing transaction history was inspected or exercised. Provider interaction is mocked in automated tests.
- Atomicity requires transactional MySQL tables (InnoDB). Confirm the deployed schema/engine before any separately approved release.
- Pending orders do not reserve inventory. If tickets sell out or sales approval changes after provider payment, confirmation fails closed and leaves the order pending for manual payment reconciliation/refund. No automatic refund or reservation system is introduced.
- Existing guest orders created before signed checkout cookies were issued cannot obtain a new payment session merely by presenting their reference. Recovery requires verified ownership; this patch deliberately provides no anonymous recovery bypass.
- A second provider attempt on the same order is rejected. After a failed/expired attempt, a new checkout or controlled reconciliation is required.
- Existing paid records are not retroactively reverified. Ticket email/SMS delivery remains best effort after commit; exactly-once delivery/crash recovery would require an outbox and is outside this correction.
- No merge, deployment, publication, payment activation or change to PR #7 is authorised by this patch or its test results.
