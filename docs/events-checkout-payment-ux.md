# Events Checkout & Payment UX

Branch: codex/campaign-page-makeover. Existing work preserved; no branch operations, push or deployment.

Reuses the shared Web2.0-derived public header/footer, Events purchase progress and metadata, OrderPaymentComponent and OrderPaymentService, and existing order-status endpoint. Changes are scoped to Events checkout; other channel flows are unchanged.

The backend order response supplies ticket lines, sponsorship purchase, and the authoritative order amount (including backend adjustments). The summary does not reconstruct the payable amount from line prices. Fees and payment button share the payment component calculation. Existing backend fee configuration is used with the existing Intake formula. There is no server final-quote endpoint in this contract; frontend fee calculation remains the existing behavior, not a new backend-calculated quote. No API added. Do not copy the inconsistent example amounts from the mockup.

Wallet buttons remain capability-detected Stripe controls; no fake Apple Pay, Google Pay or Link tabs. Saved cards, 3DS, zero-dollar orders, existing fee coverage and payment processing are preserved.

Cart snapshot is saved before the backend-created order's items are removed. Edit/Back restores it only before a payment attempt or after a definitive failure. Busy, pending, unknown and reload-locked attempts cannot edit or use the alternate payment link. Older orders without a restorable snapshot retain order-status/help access. The snapshot is removed after confirmed Paid. This does not cancel the abandoned unpaid backend order; no cancellation API exists in the current flow.

The earlier backend issue (guest ticket generation missing payer account ID and stale order-status cache) is outside this UX change and still requires backend resolution. Never infer payment success from an attempt marker.

Validation uses mocked API and Stripe responses; no real charge, webhook replay, push or deployment. Live wallet availability and final payment fulfillment require a deployed-host test after the backend issue is fixed.

## Verification results

- Production build and Angular compiler passed (existing CommonJS / critical-CSS warnings).
- 17 native payment checks, 56 sponsorship checks, 27 Events checks passed.
- Isolated browser suite passed: payment at 320, 768, 1024, 1440; ticket-only/sponsorship-only/mixed summaries; payer-cover toggle with identical sidebar/button totals; Back to Cart restoration; decline/retry; pending lock; reload recovery; server-Paid confirmation transition. Existing Events/confirmation regressions passed too.
- Screenshots reviewed at desktop and mobile sizes. Stripe controls and backend responses are fixtures; no real charge was made.

## Files changed for this request

- src/app/pages/event/new-event-checkout/new-event-checkout.component.ts
- src/app/pages/event/new-event-checkout/new-event-checkout.component.html
- src/app/pages/event/new-event-checkout/new-event-checkout.component.css
- src/app/shared/order-payment/order-payment.component.ts (defer pending notification to avoid view-init change detection errors)
- tools/test-order-payment.cjs
- tools/verify-events-browser.cjs
- docs/events-checkout-payment-ux.md
