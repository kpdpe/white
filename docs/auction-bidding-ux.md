# Auction item and bid result UX

## Scope
Current branch: `codex/raffle-auction-makeover`. Existing dirty working tree preserved. Only the standard public auction item page, its existing `/auction/success/:auctionid` result page, a presentation helper, focused tests and this report changed. No backend writes, migrations, branch changes, deployment or real bid submissions.

## Discovery before implementation
- Reused `AuctionService` GET item/list and POST item methods, existing AuctionsMain purple banner and public layout/footer. Web2.0 auction service interfaces and existing public channel styles informed presentation. No new route or API.
- `PlatformAuctionAPI/AuctionAPIService/AuctionManager.cs::BidItemAsync` accepts `contact_info` and `bid_price`. There is no Auto Bid maximum or mode contract. The old Auto Bid form ignored the entered maximum and sent an ordinary bid. The revised page exposes standard bidding only; silent auctions retain their separate existing flow.
- Backend checks strictly greater than current price, absolute multiples of the configured increment, and UTC end time. It does not enforce start_price as a minimum. UI mirrors the existing amount validation in integer cents, labels starting price separately, and refreshes public data before submission. Backend remains authoritative. No new bidding algorithm.
- Existing frontend required email only. First/last names and phone remain optional; known signed-in profile values prefill without overwriting typed fields. Email and optional phone validation improved.
- Public history includes other bidders' contact details. The redesigned pages never request or render that history, private maxima, winner contacts or reserve values.
- Item model supports one image, category, description, condition and terms. No gallery/location/fulfillment promises invented.
- Current item/event contracts have no explicit timezone field. Shared organization-zone helper includes Windows/IANA mapping and UTC fallback. Shared parser follows Web2.0's documented UTC convention for offsetless legacy timestamps; no stored dates changed. Invalid/default dates hidden. Item status reevaluates each second without a misleading zero countdown.

## Essential backend limitations (not changed)
The POST Lambda returns generic `{status, code, success}` with no bid identifier. Its manager can silently do nothing if the item cannot be read or no bid ID is produced, yet the Lambda returns success. A bid can also be stored before the subsequent item update fails. Consequently neither generic success nor a transport/server failure proves the bid's final state. There is no secure guest attempt-status endpoint or idempotency reference in the inspected contract. The history endpoint cannot safely establish ownership and is not used for recovery.

The UI therefore does **not** display “Bid Successfully Placed” or a leading-bidder claim. Generic acknowledgment displays “Bid verification needed”; ambiguous responses and communication failures remain unknown. Explicit validation/authorization rejection permits a corrected attempt. Unknown/pending attempts disable repeat submission, including after refresh, using a session-scoped record keyed by organization/auction/item (amount, masked email, timestamp and state only). Storage failure prevents a request from being sent. Direct visits without that record show a safe unavailable state. Session evidence is not server proof and cannot recover across browsers or cleared storage. Organizers must verify pending requests. A backend acknowledgment/status contract is required before a genuine accepted/leading confirmation or safe unresolved retry can be delivered; no engine/concurrency changes were made in this UX task.

## Presentation
Two columns on desktop, stacked image/details → status/amount/closing/form → optional terms on mobile. Purple actions, neutral status pills, inline errors, touch-sized controls and visible focus. Confirmation is a centered 720px card with actual item details, submitted amount, masked contact email, closing time, truthful next steps and context-preserving navigation. Existing winner payment/notification behavior is unchanged; no email delivery promises added.

## Validation
See `tools/verify-auction-bidding.cjs` for isolated browser fixtures; all API requests in these tests are intercepted and no real bid is posted. Build/test results are recorded below after execution.

Final validation: production build passed (hash 855e45eff7a9b595); focused bid-rule/timezone checks passed; all 19 existing auction presentation checks passed; isolated browser regression passed at 320, 375, 768, 1024 and 1440 pixels. Tested invalid amounts, stale minimum refresh without input replacement, explicit rejection, generic acknowledgment, masked result persistence on refresh, unknown-result duplicate blocking, direct navigation and closed auctions. Desktop item and mobile result screenshots visually reviewed. Existing CommonJS/stylesheet build warnings remain. No live bids were submitted.
