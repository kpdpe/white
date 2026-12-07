# Native order payment in WhiteLabel

## Source and scope
Ported the Events payment contract from `GoGiveAnywhere.Intake-migration`, branch `development` (sanitized source based on Intake's development branch). The Events combined ticket/sponsorship checkout now renders `app-order-payment` directly instead of embedding the Intake application. Stripe Elements still hosts sensitive card fields.

The reusable component accepts a `PaymentOrder` and emits `paymentSubmitted`; it does not own channel routing or load channel-specific orders. Other channels can reuse it by adapting their server-loaded order and selecting their verified transaction type and QR-code type. Only Events is wired in this change; other channels retain their current payment routes.

## Preserved Intake contracts
- POST `/give/onetime`; Events uses transaction_type 5001 and qrcode_type ticket.
- GET `/organization/{organizationId}/coverfees/{transactionType}`.
- POST `/{payerAccountId}/wallet`, filtering charge cards to Ready status.
- New card tokenization, saved-card payment, optional saving for identified payers, optional fee coverage, Apple Pay/Google Pay when supported by Stripe/browser/domain, no-payment orders, and requires_action continuation using the same payment intent.
- Order amount and payer identity are derived from the server order. Attribution action/email IDs and sponsor username are carried forward.
- Fee formula retains Intake's card fee, transaction fee, and markup components, rounded to cents.

## Confirmation and recovery
Only an order response with Paid status and the expected organization/order advances Events to Confirmation. A successful payment submission alone does not navigate. Pending orders resume on reload. A session marker prevents resubmission after a successful or uncertain request, including after reload; explicit declines and authentication errors permit retry. No card data or payment intent secrets are stored in browser storage or logged.

The same-order external Intake link remains available as a recovery option. The full Intake iframe is removed. Fee-loading failures disable payment instead of estimating fees. Existing order-status polling remains active during payment and is cleaned up on navigation.

## Configuration
`@stripe/stripe-js` uses the same 8.4.0 package generation as Intake. Only Stripe publishable keys were copied: test key for development/stage, live key for production, matching the existing API environments. No private AWS or Stripe credentials are imported.

Wallet availability requires the usual Stripe account/domain setup. A deployed-host smoke test with Stripe test mode is still required to verify domain registration and live authentication; isolated tests do not establish those conditions. No live charges are performed by the test scripts.

## Validation
- `node tools/test-order-payment.cjs`: fee math, payloads, new/saved cards, zero-dollar orders, authentication, declines, API failures, duplicate attempts, reload, wallets, cleanup.
- Existing Events discovery, sponsorship checkout, and confirmation regression scripts.
- Angular compiler and production build.
- `tools/verify-events-browser.cjs`: mocked Stripe and APIs, native checkout, decline/retry, fee amount, reload, responsive widths, and Paid-only confirmation navigation.

Validation results (2026-10-16): 16 native payment checks, 27 Events regressions, 56 sponsorship checkout checks, confirmation helpers, Angular template compilation, production build, and isolated browser scenarios passed. Native checkout screenshots were inspected at 320px and 1440px. Existing CommonJS and critical-CSS selector build warnings remain. No live payment was submitted.
