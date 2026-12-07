# Public Events UX refinement — 2026-10-17

Branch: `codex/raffle-auction-makeover`. Existing Campaign, Teams, global CSS and campaign test changes were present before this task and preserved. No push, merge or deployment.

## Reuse and scope

Reused EventCardComponent, EventMetadataComponent, EventShareComponent, existing organization Events and sponsorship services, MainLayout shared public header/footer and existing routes. Web2.0 source inspected: shared site-footer, EventRecord, event-edit.page, event-datetime, event-time-zone and its tests. No new Angular components, API endpoints, database fields or dependencies.

Events-only opt-in inputs (`listing`, `fullRow`) keep existing shared-component defaults for other channels and checkout. No other channel templates or global styles changed by this task.

## Presentation and availability

Single-image cards use contain because the API has no reliable photo/artwork classification; this deliberately preserves embedded artwork. Existing missing/broken-image fallback remains. Three-line previews retain the entire description in View Details. Existing 3/2/1-column layout, equal-height flex cards and aligned action areas remain.

The user's later screenshot superseded the original compact Share-control specification: all Events cards now show the requested brand-purple square icon row, with white symbols, tight spacing and all eight providers plus Copy Link. Rows wrap instead of clipping; coarse-pointer devices get 44px targets. Existing URLs and sharing handlers are unchanged. Other channels retain default styling.

Venue summaries prefer actual city/state. Missing or explicitly unconfirmed venue names use “Venue to be announced”; other names are limited visually to two lines. Full venue/address data remains in details.

Ticket CTA eligibility mirrors existing ticket selector stock/minimum/maximum rules. Sponsorship CTAs use the existing eligible-package predicate instead of merely checking whether a package record exists. Checkout revalidation is unchanged.

Upcoming records sort by parsed start instant before pagination, with numeric event-ID tie breaking and invalid dates last. Featured selection retains its existing selected-event/first-record convention and is excluded from filtered counts. Existing case-insensitive search, location filtering, clear/reset, loading/error/retry and empty states are reused. No Event Type, Past or Grid/List filters existed on this page, so none were invented.

## Timezone investigation and legacy handling

- EventRecord and backend Event/TicketEvent models expose timestamps but no event-specific timezone. Therefore no speculative override field is introduced.
- Organization zone is `geo_info.time_zone_name`. Valid IANA IDs are accepted; Windows IDs use generated .NET TimeZoneInfo Windows-to-IANA mappings (CLDR mapping, generated 2026-10-17). Unsupported identifiers fall back to explicit UTC.
- Web2.0 `event-time-zone.ts` and the pre-existing WhiteLabel helper explicitly document suffixless backend event timestamps as UTC. That established parser is preserved unchanged.
- Web2.0 `event-datetime.ts` combines date/time controls and serializes via `toISOString()`. Backend Create/Update requests use DateTime and EventOperation copies request timestamps; generic FormatValue normalization treats unspecified Kind as UTC for display.
- These paths do not prove every historical record represents the organizer’s intended local time. No stored timestamp, DateTimeKind or legacy interpretation is rewritten. Incorrectly authored historical records require individual investigation.
- Intl converts instants with DST-aware abbreviations; no browser/address/IP timezone inference. Existing shared timezone helpers remain unchanged for other channels.

## Validation

See final task report for executed production build, Events unit checks, isolated browser scenarios and checkout regression results. Browser fixtures never charge cards or contact real API services. Live payment settlement and exhaustive historical-record reconciliation are outside this presentation task. No Angular lint target is configured in angular.json.

## Files in this refinement

Under `src/app/pages/newui-components/new-ui-events/`:
- Updated `event-card.component.ts`, `.html`, `.css`.
- Updated `event-metadata.component.ts`, `.html`, `.css` (opt-in listing presentation).
- Updated `event-share.component.ts`, `.html`, `.css` (opt-in sharing presentation).
- Updated `new-ui-events.component.ts` (sorting and sponsorship eligibility).
- Added `event-listing-presentation.ts` and `event-windows-zones.ts` (pure helpers/data).

Tests: `tools/test-events-makeover.cjs`, `tools/verify-events-browser.cjs`. Documentation: this file.

Executed behavioral checks: 33 Events checks, 17 native payment checks, channel-payment checks, 56 sponsorship checkout checks, event confirmation checks and campaign presentation checks passed. `ng lint` was attempted and cannot run because the project has no lint target. Production build warnings remain for existing CommonJS dependencies (sweetalert2, file-saver, leaflet) and the existing `legend+*` critical-CSS selector.

Final production build passed: hash `3f58b9e5c3a8bde7`. Existing warnings listed above; no new build error.

Final local-browser fixture suite passed at 320, 375, 768, 1024 and 1440px, with zero runtime errors: purple icon styling and keyboard access; artwork/fallback dimensions; no horizontal overflow; filtering/pagination; ticket and sponsorship routes; full details; clipboard success/fallback; mobile header; mixed-cart preparation; simulated decline/retry; paid-only confirmation; receipt/ticket/calendar interactions; API retry; one/zero/many events; embedded view. Evidence: `C:/Users/Joe/Documents/ChatGPT/White Label/evidence/events-oct17-dev/browser-results.json` and screenshots in that directory.

Not executed: real payment settlement, actual social-network posting, a manual screen-reader audit, or reconciliation of every legacy database record. Event-specific timezone override is not testable because no such field exists in the current models. Existing payment unit regressions and mocked browser flows passed; no real API writes or charges were performed by the browser fixtures.
