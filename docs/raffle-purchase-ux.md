# Raffle prize and ticket purchase UX

## Branch and scope
`codex/raffle-auction-makeover`; branch verified before edits. All pre-existing uncommitted changes preserved. No branch operations, pushes, deployments, backend changes or database migrations.

Modified frontend files:
- `src/app/pages/raffle/raffle-detail/raffle-detail.component.ts`, `.html`, `.css`
- `src/app/pages/raffle/order/order.component.ts`, `.html`, `.css`
- New `src/app/pages/raffle/raffle-purchase.css`
- New `tools/verify-raffle-purchase.cjs`

## Discovery and reused architecture
Reviewed Web2.0's raffle service interfaces, public-channel presentation helpers, Auction Item layout, RaffleDetail, Checkout, Order, RaffleService, CommonService cart methods, `raffle-bundle-cart.ts`, ChannelPayment, and server RaffleManager/RaffleTicketBundle/RaffleEventTicket/RaffleTicketOrder contracts.

Reused the existing `/raffle/:raffleid/detail`, `/raffle/order/checkout`, `/checkout/payment/raffle/:orderid`, and `/raffle/confirm/order/:orderid` routes. Shared public header, purple banner and footer remain unchanged. Bundle eligibility, date parsing and organization timezone mapping use existing shared helpers. Existing cart APIs, cart-line matching, checkout payload builder, payment verification and order lookup remain in use. No separate cart or new API was introduced.

## Entry model
Both models are implemented by the backend:
- `drawing_level=event`: shared raffle entries; checkout rejects a prize ID. The prize selector is explicitly described as browsing, and cart lines contain no selected prize ID.
- `drawing_level=prize`: entries belong to a specific prize. Cart retains `raffle_prize_id`; existing checkout maps it to `prize_id`; backend validates that prize belongs to the raffle. Bundle ID and quantity survive this mapping. Confirmation resolves the corresponding prize through the existing public prizes endpoint. If unavailable, it labels prize-specific entries without substituting another prize.

No backend enhancement is required for prize-level allocation. Prize names/images are current public metadata, since the order response does not snapshot a prize name. Entry identity comes from the persisted order, not the currently selected prize.

## UX
Responsive two-column prize and ticket-selection layout; stacked on mobile. Single image with fallback, optional video retained, description, estimated value, sponsor, drawing date and expandable restrictions. Multiple prizes use a labeled selector. Missing unsupported claim fields are omitted.

Bundle selector shows real bundle name, entries and price. Quantity uses positive whole numbers, entry count is bundle quantity times entries per bundle, and subtotal uses integer cents. Invalid quantities do not add cart lines. Existing matching cart lines still merge; cart-added feedback explicitly requires checkout before purchase. View cart uses the existing checkout. Organization identity comes from route context rather than depending on delayed branding data.

No bundle stock or per-purchase maximum exists in the inspected RaffleTicketBundle contract. The UI uses its `available` flag and validates safe numeric quantities; it does not invent stock limits. Prize `available_quantity` is prize award inventory, not ticket inventory. Existing backend eligibility remains authoritative. Existing public listing closing boundaries are respected; drawing and event-end sales-closing times are labeled separately. Event start is not treated as an invented ticket-sale opening gate.

Current raffle/event contracts expose no dedicated timezone. Existing organization Windows/IANA mapping applies; invalid/missing zones fall back explicitly to UTC. Existing legacy offsetless timestamps are interpreted as UTC. No dates are modified.

## Confirmation and privacy
Order lookup runs on direct visits/refresh, with owner mismatch rejected when owner ID is present. Only server `status_state=paid` shows purchased wording. Ordered/pending/unknown and failed states never show purchase success or issued ticket numbers. Paid lines show entries, bundle quantity, drawing date and actual ticket numbers when supplied. Missing issuance data is described as unavailable rather than fabricated. Sponsorship lines remain visible. No donor contact details are rendered in the new summary.

The order API exposes `total_amount`, not a separate fee-inclusive captured payment total. The summary labels it “Paid order amount” after payment and explains that separate processing fees are not included. It does not invent a captured amount. Existing payer-cover-fees, Stripe/PayPal, idempotency, payment polling, ticket issuance and winner notifications are unchanged. No promise of winning or unverified email delivery.

## Verification and limitations
The isolated browser suite intercepts all platform API calls, including order creation. It covers prize/raffle allocation, bundles, cart editing and payment-status presentation without real purchases. Results follow below.

Live Stripe/PayPal processing, real ticket issuance and winner notification delivery are not executed by this frontend task. Paid/ticket responses in browser verification are fixtures; they do not prove live issuance. These backend workflows were inspected and left untouched.

Final results: production build passed (f5380756ab69e6ab). All 13 existing raffle presentation checks passed. The new isolated browser suite passed shared/prize allocation, single/multiple prizes, bundle and legacy pricing, invalid/multiple quantities, cart add/edit, order POST prize/bundle identity, paid/failed/pending states, refresh without duplicate order creation, unavailable bundles, closed sales, legacy UTC and overflow checks at 320/375/768/1024/1440 pixels. Existing raffle browser regression also passed listing, sharing, filtering, detail/sponsorship navigation, timezone fallback, error retry and channel isolation. Desktop prize and mobile confirmation screenshots visually reviewed. Existing build dependency warnings remain; no compilation errors. Live payment processors, real entry issuance and notification delivery were not executed.
