# Public Raffles UX refinement — 2026-10-17

## Branch and scope

Verified branch: `codex/raffle-auction-makeover`. Existing uncommitted Campaign, Events, Teams, global styling, documentation and test changes were inspected and preserved. No branch change, push, merge, release or deployment.

The target public app uses Angular 15, while Web2.0 uses newer Angular conventions. This work preserves the target Angular architecture and module routing; it introduces no framework upgrade, inline template or inline style.

## Reuse and files

Reused ChannelShowcaseComponent, ChannelShareComponent/EventShareComponent provider handlers, RaffleService prize/list endpoints, existing sponsorship service/workflow, the organization timezone helper and mappings from Events, shared public header, organization banner, and shared public footer. No new Angular components or APIs were needed.

Updated:
- `src/app/shared/channel-showcase/channel-showcase.component.ts`, `.html`, `.css`
- `src/app/shared/channel-showcase/channel-share.component.ts`, `.html`

Added:
- `src/app/shared/channel-showcase/raffle-presentation.ts` — pure listing-only bundle/status/prize/sort helpers.
- `src/app/shared/channel-showcase/channel-share.component.css` — opt-in raffle disclosure styles, using existing purple branding.
- `tools/test-raffle-presentation.cjs`
- `tools/verify-raffle-refinement.cjs`
- This delivery report.

Raffle-specific styles/branches and the default-false `rafflePresentation` input preserve Auctions. No Campaign, Events, Store, Class, checkout, payment, order confirmation or backend source was changed during this task.

## UX implementation

Featured Raffle retains image-left/content-right desktop presentation and stacked mobile layout. Artwork uses contain to preserve embedded text; no reliable photo/artwork discriminator exists in the API, so no automatic crop is attempted. Broken and missing raffle images use the existing fallback. More Raffles uses the Events 3/2/1-column breakpoints, equal image ratios, three-line descriptions, wrapping titles, aligned action areas and full details through the existing route.

Prizes come from the same public prize API already used by Raffle Details. Featured shows the first named public prize, approved image and actual returned prize count; cards show a prize teaser when available. Empty public prize responses render no invented content. Requests are limited to the featured and current-page records, cached per organization/load, and guarded against stale organization responses.

`Buy Raffle Tickets` and `View Prizes & Details` both retain the existing `/raffle/:raffleid/detail` experience. Full bundle selection remains there. Recent purchases and winners are still available through the featured activity disclosure. Eligible raffle sponsorships retain `/raffle/package-purchase/:moduleid` with existing attribution query parameters.

Starting price is the minimum real eligible bundle price, never price per entry. Bundle IDs/names, availability, positive integer entries and positive cent-precision prices follow the existing backend RaffleTicketBundle contract. Unavailable bundles do not advertise a starting price or purchase CTA. Existing single-entry raffles without bundles use their actual legacy price; missing prices are not coerced to zero. Listing presentation does not recreate cart quantity logic, inventory mutations, eligibility authorization or payments.

Featured sharing retains the full purple icon row; More Raffles uses the requested compact Share disclosure. All eight existing providers and Copy Link remain. Native Tab navigation, Escape focus restoration, outside-click/focus-leave dismissal, wrapping controls and touch targets keep options accessible without clipped popovers. URLs remain raffle-specific.

Existing case-insensitive search and location filtering are reused, with clear/reset and accurate result counts. More Raffles sorts by the actual drawing instant before pagination, with deterministic ID tie breaking and missing drawing dates last. The selected featured raffle is excluded from grid counts. No unsupported status filter was invented.

## Schedule and legacy findings

Inspected Web2.0 RaffleRecord/RafflePrize, raffle-edit fields/save serialization, Event/GeoInfo and RaffleTicketBundle backend models, EventOperation, RaffleOperation, public RaffleService and existing detail/cart logic.

- Actual fields are `event_datetime`, `event_end_datetime`, `drawing_datetime`, `open`, `raffle_bundles` and organization `geo_info.time_zone_name`.
- The current contract has **no distinct ticket-sales opening/closing date fields**. The UI labels drawing and event start/end separately. It does not mislabel the drawing as sales closing or infer opening from event start.
- Existing `channelRecords` remains the authoritative local eligibility filter: API open flag plus existing end/drawing/recurrence boundaries, including .NET unset-date handling. Completed/closed raffles absent from the `/raffles/open` endpoint remain absent. No invented statuses, canceled flags or eligibility claims were added.
- Bundles expose availability, entries and price; no separate bundle remaining-inventory field exists in the inspected model. Disabled bundles are called unavailable rather than falsely claiming they sold out. Server-side purchase validation remains unchanged.
- No explicitly configurable raffle or parent-event timezone was found. Event GeoInfo may be geocoded from an address, so it is deliberately not treated as an explicit schedule-zone override.
- Organization IANA/Windows timezone uses the existing resolver. Missing/invalid/unsupported zones display explicit UTC. Intl handles DST and midnight conversion.
- Existing Web2.0/WhiteLabel formatting explicitly treats suffixless backend timestamps as UTC. Raffle editing serializes Date controls; backend request/storage DateTime handling does not establish every historical record’s intended local time. The existing parser and stored values are unchanged. No browser/IP/address inference or migration.

## Validation and limits

Executed: 13 raffle presentation checks, active-listing boundary checks, 33 Events checks, 17 native-payment checks, channel-payment checks and 56 sponsorship checkout checks. Raffle browser fixtures passed at 320, 375, 768, 1024 and 1440px: prizes/counts, bundle and legacy prices, unavailable bundles, missing images, long content, chronological sorting, search/filter/paging/counts, sharing/copy and keyboard/mobile behavior, existing prize/ticket/sponsorship routes, organization timezone fallback/mapping, one/zero/many records, API failure/retry, embedded view and Auction isolation. No browser runtime errors. Fixtures intercept external API requests and do not make real purchases or publish social posts.

Evidence: `C:/Users/Joe/Documents/ChatGPT/White Label/evidence/raffle-oct17/browser-results.json` and adjacent screenshots. Final production build result is recorded at task completion.

Not executed: real charges/settlement, real social-network publication, a manual screen-reader audit or reconciliation of all historical database records. Distinct sales-opening/closing schedules, parent/raffle explicit zone overrides and bundle-specific remaining inventory cannot be tested as separate features because those fields/workflows are not exposed by the current contract. Existing closed/expired/disabled cases are tested without fabricating those features. Lint is unavailable because this repository has no Angular lint target (confirmed in the preceding Events task); no lint dependency was installed.

Final production build passed: `eb96e36b448d8736`. The complete raffle browser fixture suite also passed against that production build with zero runtime errors. Production evidence: `C:/Users/Joe/Documents/ChatGPT/White Label/evidence/raffle-oct17-production/browser-results.json`. Existing CommonJS optimization warnings (sweetalert2, file-saver, leaflet) and the existing `legend+*` critical-CSS warning remain. `git diff --check` passed.
