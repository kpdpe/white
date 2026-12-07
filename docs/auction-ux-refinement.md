# Public Auctions UX refinement — October 17, 2026

## Scope and branch

Verified branch: `codex/raffle-auction-makeover`. Existing Campaign, Events, Raffles, meter, and test modifications were present before this work and preserved. No branch change, reset, commit, push, merge, release, or deployment was performed. The target application uses Angular 15; the implementation follows its existing standalone component/module routing architecture rather than migrating it to Angular 22.

## Delivered experience

- Preserved the existing public header, organization banner, Featured Auction, More Auctions, pagination, and exact shared footer.
- Featured artwork uses contain sizing and a fallback; title/description, status, start/closing information, location, actual public item count, and actions have consistent spacing.
- Browse & Bid uses the existing catalog route when the auction has a presently biddable preview item. Upcoming auctions use Browse Items. An empty item response does not advertise bidding.
- Up to three actual public items appear below the featured auction, in deterministic item-ID order. Cards show actual starting prices, public current bid summaries, item-specific deadlines, and existing open/silent bid navigation. No fabricated items, popularity ranking, or prices.
- Current bids require a positive bid count from the existing bid-summary endpoint. Silent items never request or display these summaries. Reserve prices, bidder details, and winner contact data are never rendered.
- Direct bid links are omitted for future/expired/unavailable items; preview records with administrative draft/hidden/canceled/closed states are excluded. Unknown administrative states are not promoted to public previews. Legacy items with an empty state returned by the public endpoint remain supported.
- Event admission is discovered using the existing ticket-types endpoint for this auction identity and the shared ticket presentation eligibility helper. Standalone auctions without purchasable ticket types omit the action. No synthetic event relationship or new purchase route was added.
- Existing auction-specific sponsorship navigation is shown for available packages with remaining inventory.
- More Auctions has responsive three/two/one-column cards, image fallbacks, wrapping titles, concise descriptions, aligned actions, status, closing dates, and public item counts.
- Featured sharing stays a full purple icon row. Card Share controls expand the existing nine options, support Escape/focus return and outside click/focus dismissal, and wrap without clipping. Existing providers and auction-specific copy/share URL generation are reused.
- Search remains case-insensitive, intersects location and Live/Upcoming filters, resets pagination, and has accurate counts and clear-filter controls. Featured auction is excluded from the grid. Live auctions sort first by closing instant; upcoming auctions follow by start instant. Deterministic ID tie breaks avoid unstable ordering.
- Compact one-auction, no-match, no-auction, item-loading/error/retry, and API error/retry states are included.

## Reuse and files

Existing `ChannelShowcaseComponent` and `ChannelShareComponent` were extended with Auction-scoped presentation. No new Angular component, service, API, database, or design system was introduced.

Changed for this task:

- `src/app/shared/channel-showcase/channel-showcase.component.ts`
- `src/app/shared/channel-showcase/channel-showcase.component.html`
- `src/app/shared/channel-showcase/channel-showcase.component.css`
- `src/app/shared/channel-showcase/channel-share.component.ts`
- `src/app/shared/channel-showcase/channel-share.component.html`
- `tools/test-raffle-presentation.cjs` — adjusted the auction stub for new real item loading; retained raffle assertions.
- `tools/verify-raffle-refinement.cjs` — replaced obsolete assertions that Auction retained its pre-makeover action with channel-isolation assertions.

Added:

- `src/app/shared/channel-showcase/auction-presentation.ts` — pure presentation helpers for status, deterministic ordering, public previews, and distinguishing bid amounts.
- `tools/test-auction-presentation.cjs`
- `tools/verify-auction-refinement.cjs`
- This report.

Reused existing `AuctionService`, public item and bid-summary endpoints, `EventService`, CommonService sponsorship service, current Router paths/query parameters, EventShare provider handlers, timezone/date utilities, existing card patterns, public banner/navigation/footer, and purple brand styles. Raffle share styling remains an opt-in on the shared component; Auction now opts into that same presentation without changing Raffle behavior.

## Discovery, dates, and business boundaries

Reviewed Web2.0's auction service/model, auction editor and item models; WhiteLabel's catalog and open/silent route selection; and PlatformLibrary's `AuctionItem` model and `AuctionOperation`.

The manager's `drawing_datetime` field is labeled Draw Date Time. Existing public discovery treats it as a closing boundary, with `event_end_datetime` as an additional boundary. This presentation preserves that convention and existing eligibility filtering; it does not rewrite stored dates or redefine backend closure. Item `end_datetime` remains independently displayed and checked for direct preview links. No explicit auction or associated-event display timezone was exposed by these models. Organization timezone is therefore used, including existing supported Windows-to-IANA mapping; missing, invalid, whitespace, or unsupported values fall back to explicit UTC. Existing suffixless timestamp UTC parsing remains unchanged. DST conversion is tested.

The API/discovery currently shows open, unexpired records. This change does not widen that scope to historical or canceled records or add an Ended filter backed by an administrative API. Ended/canceled states are covered by pure-helper tests, and records that expire while the page is open lose direct preview bidding eligibility. A local 30-second timer updates presentation without polling APIs. No arbitrary Closing Soon threshold or countdown was invented.

Item requests are cached per organization/revision and limited to the selected auction and visible cards. Bid summaries are requested only for the selected auction's up to three non-silent preview items. Stale organization responses cannot overwrite current data. Prices are snapshots; existing bid screens/backend continue to determine accepted bids, increments, winners, and payments.

**Existing backend limitation:** `PlatformLibrary/AuctionModel/AuctionOperation.cs`, `ThrowIfNotAllowAsync`, rejects the stored Closed state; its former timestamp comparison is commented out. This UX work does not establish or certify end-to-end backend enforcement of every start/end boundary. No bidding-engine or status-transition code was changed. A separate backend audit would be needed to verify all live handlers and scheduled transitions.

No Buy Now field/workflow was identified in the inspected auction item model/routes; none was invented. Reserve values remain private. Existing bid placement, minimum increments, concurrent processing, winners, notification, checkout, payment, refunds, and fulfillment were left unchanged.

## Validation

Executed:

- Angular `ngc --noEmit`: passed before final build.
- Auction presentation tests: 19 checks passed (statuses, deadlines, silent privacy, amount semantics, missing fields, deterministic order, timezone/DST, visible-record caching, route variants, pagination).
- Raffle presentation: 13 checks passed.
- Active channel eligibility: 15 checks plus unset .NET date cases passed.
- Events regression: 33 checks passed.
- Native payment tests: 17 checks passed, without network or payments.
- Channel payment regression: passed.
- Sponsorship checkout regression: 56 checks passed.
- Auction browser fixture suite on localhost: passed at 320, 375, 768, 1024, and 1440 pixels, with no document overflow or browser exceptions. Covered one/many/no items, one/many/no auctions, long titles/descriptions, missing images, silent/open URLs, current/starting bid separation, tickets/sponsorship, standalone/upcoming auctions, sharing keyboard/mobile behavior, filters, pagination, timezone fallback, and API retries.
- Final production build: passed, hash `253ccc5ab7e90192` (October 17, 2026).
- Final production-browser Auction fixture suite: passed all seven scenario groups, with no browser exceptions. Screenshots/results: `C:\Users\Joe\Documents\ChatGPT\White Label\evidence\auction-oct17-production`.
- Raffle browser regression after Auction changes: passed all eight scenario groups. Evidence: `C:\Users\Joe\Documents\ChatGPT\White Label\evidence\raffle-after-auction`.
- `git diff --check`: passed during implementation.
- `ng lint`: unavailable; project has no lint target. No new lint dependency was installed.

Not executed: real bid submissions, real payment transactions, concurrent live bidding, winner settlement, refund/dispute processing, notifications, fulfillment, production backend enforcement, or live historical auction browsing. Browser suites intercept API traffic and do not purchase, bid, or send messages. Reserve/Buy Now inputs are exclusion tests, not claims that a Buy Now workflow exists.

Existing production-build warnings concern CommonJS dependencies (sweetalert2, file-saver, leaflet) and critical CSS selector `legend+*`.

No unrelated channel was intentionally modified by this task. Shared-component changes preserve the earlier Raffles behavior and are checked with its browser/unit regression suites. No push, merge, or deployment occurred.
