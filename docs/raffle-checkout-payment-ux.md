# Raffle checkout and payment UX

## Branch and preservation
Current branch `codex/raffle-auction-makeover`, verified before edits along with the dirty working tree. Previous public-channel, auction and raffle changes retained. No branch changes, pushes, merges, deployments, migrations or backend source edits.

## Architecture discovered
- The actual public repository is Angular 15, not Angular 22. Existing standalone components and separate template/style files were retained; no framework migration.
- Web2.0 supplies the administrative raffle/prize models and branding reference. Existing public Event checkout already embeds `OrderPaymentComponent`; raffle uses the same component through `ChannelPaymentComponent`.
- Existing raffle details/cart/order pages and RaffleService remain. Both `drawing_level=event` and `drawing_level=prize` are supported. Cart `raffle_prize_id` maps to checkout `prize_id`; backend verifies ownership. Bundle quantities and entry quantities remain distinct.
- Carts remain organization-scoped and channel-scoped. Raffle entries plus eligible sponsorships are supported; arbitrary Event/Store/Class/Raffle cross-channel merging is not introduced.
- Server `RaffleManager.OrderRaffleTicketAsync` validates open/drawing boundary, prize ownership, bundle availability and authoritative bundle pricing. Current bundle contract has no ticket stock/per-purchase maximum or dedicated sales-opening timestamp. Existing public closing gates and disclosure text are retained; no invented age/geography/date eligibility rules.
- `OrderPaymentComponent` uses Stripe Elements, tokenized payment methods, eligible saved cards and supported Apple/Google payment-request wallets. Fee inputs come from the existing coverfees endpoint (card + channel + markup, rounded to cents); request uses amount plus payer_cover_amount. 3DS continues the same intent. Pending/unknown results persist the existing payment marker and block repeats. ChannelPayment polls authoritative order state before routing to confirmation.
- PayPal Commerce is in the existing hosted Intake/provider flow, not in this embedded payment component. The existing recovery link is retained. No unsupported PayPal radio/button or copied provider integration was added.
- PayRaffle completes only successful transaction states, marks payment state and calls existing CreateOrderTicketsAsync. Payment can be marked paid before ticket issuance finishes. Stable bundle entry IDs and backend retry handling remain untouched.

## Changes
- Added reusable standalone `PurchaseProgressComponent` with five steps across raffle details, cart, payment and confirmation. The first label changes between Choose Raffle and Select Prize based on actual allocation.
- Reused the public banner identity on raffle payment and the existing shared footer. Raffle payment has a responsive two-column layout; on narrow screens the summary precedes secure payment. Styles are scoped to raffle so other channels retain their layout.
- Added saved-contact review alongside secure payment. Editing remains through the existing cart/contact workflow, before an unresolved payment attempt; no new contact-update or payment endpoint.
- Corrected raffle order-summary bundle unit prices (bundle_price, not per-entry price), quantities, entries per bundle and total entries. Prize details resolve from the existing public API and remain separate from persisted allocation identity. Drawing dates use shared organization timezone mapping and UTC fallback. Other summary channels retain their prior mapping.
- Summary fees and total still bind directly to the same shared payment component values used for the payment action/payload. The illustrative mockup fee percentage is not used.
- Confirmation distinguishes paid-but-issuance-pending from fully issued entries. Missing ticket numbers show a preparation state and refresh action, not completed entry issuance. Added masked contact email. Refresh remains read-only.

## Files
New: `src/app/shared/order-payment/purchase-progress.component.{ts,html,css}`, `tools/verify-raffle-checkout.cjs`, this report.
Updated: `channel-payment.component.{ts,html,css}`, `order-summary.component.{ts,html}`, raffle module, raffle details template, raffle checkout component/template, raffle order component/template, existing summary and raffle-purchase tests.
Shared payment engine, payment services/contracts, provider code, webhook handlers and drawing/issuance implementations were not modified.

## Limits and accurate totals
The persisted raffle order response exposes base `total_amount`, not a separate fee-inclusive captured receipt amount. Confirmation continues to label the paid order amount and explicitly notes separate processing fees; it does not fabricate a receipt total from transient browser fee choices. A supported captured-total field/receipt lookup would be needed for a fee-inclusive final receipt. No new API was created.
Hosted PayPal and live Stripe/PayPal settlement were not exercised. Offline provider-boundary tests and browser mocks do not prove live merchant configuration, webhook delivery, or production ticket issuance. These are retained integration capabilities, not newly implemented ones.

## Test results
Final commands and outcomes recorded below after execution. Browser tests intercept API mutations; no real orders, payments, tickets or notifications are created.
- `node tools/test-order-payment.cjs`: passed 17 shared payment safety checks.
- `node tools/test-channel-payment.cjs`: passed channel routing and amount validation checks.
- `node tools/test-order-summary.cjs`: passed existing channel and new raffle bundle/prize/date assertions.
- `node tools/verify-raffle-purchase.cjs`: passed allocation, bundle/cart, intercepted order creation, confirmation states, refresh, availability and five viewport widths.
- `node tools/verify-raffle-checkout.cjs`: passed mocked Stripe authentication, fees on/off, payload/button/summary totals, duplicate suppression, decline/cancel/pending/network handling, reload recovery, paid-before-issuance and five viewport widths.
- Offline PlatformPaymentAPI SponsorshipPaymentRegression harness: passed 147 checks, including provider capture boundaries, PayPal amount/merchant validation, mixed sponsorship orders and stable entry IDs on retries. No live provider calls or backend edits.
- Final production build passed: hash `5c4b226399fe4921` (2026-10-17). Existing dependency optimization and selector warnings remain.
- Final raffle checkout browser rerun passed, including the purple banner regression assertion and saved item-name fallback coverage.
- `node tools/verify-channel-payment-browser.cjs`: passed all four channel payloads, authoritative amounts, fee toggles, responsive layouts, duplicate/reload protection, pending/unknown/canceled and organization mismatch locks.
- Reviewed desktop and mobile screenshots under `artifacts/raffle-checkout/payment-1440.png` and `payment-375.png`; five tested widths (1440, 1024, 768, 375, 320) have no horizontal overflow.
- Changes remain uncommitted on the existing branch. No push, merge, deployment or real financial transaction was performed.
