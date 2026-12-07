# Events public UX makeover

Base: `codex/sponsorship-checkout-frontend`, `0b34a25d10874d03b94a75b3f03f13308cc5d258`.
New branch: `events-page-makeover`. Angular remains 15.2.10.

## Discovery and reuse plan

The public implementation is GoGiveAnywhere.WhiteLabel. Web2.0 is read-only branding reference.
Its public `site-header`, `site-footer`, `routes.model.ts` and root theme tokens supply the
1240px container, gutters, ink/muted/purple colors, typography, footer content and breakpoints.
Its Angular version cannot be imported directly into this Angular 15 application. A local
Events-only footer adapter uses website URLs rather than creating cross-app router coupling.
The tenant header retains organization identity, availability-driven navigation and account flows.
Organization-customized footers remain authoritative rather than losing configured links.

Read-only comparison covered Campaign (`campaign-landing-page`), Store (`new-ui-shop`),
Raffle, Auction and Class components. They share CommonService, tenant query parameters,
image presentation and sharing patterns, but have distinct business logic. None is migrated.

| Existing contract | Reuse |
| --- | --- |
| EventService.getOrganizationEvents | Complete organization-scoped response; existing open/end-date visibility |
| EventService.getOrganizationEventTicketTypes | Existing `available` flag; cards request only visible events |
| CommonService.getOrganizationSponsorshipPackages | Existing package availability and remaining quantity rules |
| `/event/eventdetail/:eventid` | Existing ticket selection, quantities and checkout entry |
| `/event/package-purchase/:moduleid` | Existing sponsorship purchase flow and authorization context |
| CommonService.getTinyUrl | Existing short links, with per-event canonical fallback and tracking query parameters |
| MainLayout / NewUiHeader | Existing tenant identity and channel navigation |
| Web2.0 event-time-zone.ts | UTC storage convention, organization geo_info timezone, explicit UTC fallback |

New event-card, event-metadata and event-share components remove duplication between the
featured event and cards. Keep ticket eligibility and purchase routing in the Events wrapper.
For future channel adoption, extract the card shell and share provider presentation only after
reviewing those channels' URL/visibility contracts; do not move their business rules into this component.

## Behavior decisions

The selected eligible event remains the featured event. With no selected eligible event, the
first eligible API record is the existing product fallback. No new persistence field or invented
featured flag is introduced. Featured is excluded from the six-item paginated grid.
Search covers names, descriptions and locations in the complete loaded response; location options
derive from that response. Search/location changes reset pagination. No API paging contract exists.
Past events remain excluded by existing public rules. No ungrounded type/status filters or inert
grid/list buttons are added. Filters apply to the additional events; the featured event stays visible.

Full details are disclosed on the existing `/event/:eventid` page. `#event-information` opens
the details from a card. The misleadingly named existing `eventdetail` route remains the ticket
selector; no checkout is duplicated or redesigned. Event video, recurrence, campaign proceeds,
full description, venue and address remain accessible in the details disclosure.

Facebook, Instagram, Threads, X, WhatsApp, email (Outlook/Gmail), TikTok and Nextdoor remain
available. Instagram/Threads/TikTok use copy-and-open instructions, not unsupported share intents.
Clipboard failure presents a selectable link. Each card owns its URL, avoiding selected-event
state leakage. Compact screens use a keyboard-accessible disclosure with Escape support.

## Validation

Commands run from the WhiteLabel repository:

| Command | Outcome |
| --- | --- |
| `node node_modules/@angular/cli/bin/ng.js build --configuration development` | Passed; existing CommonJS optimization warnings for SweetAlert2, file-saver and Leaflet |
| `node node_modules/typescript/bin/tsc --project tsconfig.app.json --noEmit` | Passed |
| `node node_modules/@angular/compiler-cli/bundles/src/bin/ngc.js -p tsconfig.app.json --noEmit` | Passed, including strict Angular template checking |
| `node tools/test-events-makeover.cjs` | 25 checks passed: eligibility, dates/DST, sponsorship inventory, filtering, pagination, cancellation, tenant isolation, errors/retry and route-scoped footer |
| `node tools/check-sponsorship-checkout.cjs` | All 38 existing sponsorship checkout checks passed |
| `node tools/check-pod-checkout.cjs` | Existing store/POD checkout regression checks passed |
| `node node_modules/@angular/cli/bin/ng.js lint` | Unavailable: no lint target configured |
| `node node_modules/@angular/cli/bin/ng.js test --watch=false --browsers=ChromeHeadless` | Unavailable: `karma` is not installed |
| `node node_modules/@angular/cli/bin/ng.js run createjustice:server:development` | Incomplete: bundle generated, command stalled; stopped the task-owned process. This is not a passing SSR result. |
| `git diff --check` | Passed |

`tools/verify-events-browser.cjs` runs isolated browser fixtures against the actual Angular build.
It intercepts API calls and blocks third-party services; local jQuery and icon fixtures supply existing
static dependencies. It does not perform a live purchase, post, or send email. It checks the grid at
320/375/768/1024/1440px, horizontal overflow, search/location/pagination, empty/error/retry states,
per-event share URLs, disclosure keyboard handling, copy-link fallback, deep links, and existing
purchase entry pages. Screenshots use explicitly labeled QA data, never production mock data.

Run it with `PLAYWRIGHT_MODULE` pointing to an installed Playwright module and `EVENTS_ICON_FIXTURE`
pointing to a directory containing Bootstrap Icons **1.11.3** (`bootstrap-icons.css`, `fonts/`).
`EVENTS_EVIDENCE_DIR` selects an output directory. It uses headless Microsoft Edge and a temporary
loopback server, both closed when the run finishes.

## Manual QA before release

1. Open `/event?organizationid=<real DEV organization>` and an existing `/event/<id>` deep link.
   Verify the organization's identity and enabled channel links; the requested Events icon appears
   next to the banner message. Check a configured custom footer as well as the default footer.
2. Confirm actual photos, full descriptions, recurrence, optional venue/end time, organization timezone,
   and an event with video. Use a published event with no photo and one with a long title.
3. Exercise search plus location, clear filters, and next/previous pages. Featured stays above the grid
   and is not duplicated. Closed/ended records must remain excluded under existing API visibility.
4. Open ticket and sponsor CTAs on featured and regular events. Verify sold-out/disabled packages,
   ticket quantities/categories, promo codes, payer fees and existing cart/return paths using DEV records.
   Run processor sandbox confirmation tests using the team's approved payment test procedure.
5. Check all eight share providers with signed-in test accounts, plus clipboard-denied fallback.
   Instagram/Threads/TikTok require manual paste/upload. Check server-generated previews and Facebook
   Like authentication independently; isolated tests intentionally do not contact those providers.
6. At all five requested widths, keyboard-tab through navigation, controls, details, sharing and paging.
   Confirm mobile navigation and configured organization footer links remain reachable.
7. Smoke-test organization landing and Campaign, Store, Raffle, Auction and Class navigation with real
   DEV data. Event creation/edit lives outside this public repository and was not modified or live-tested.

## Changed files

- `src/app/app.module.ts`: imports the local standalone footer adapter.
- `src/app/components/main-layout/main-layout.component.{ts,html,css}`: Events-only shell/footer selection and scoped header styling.
- `src/app/components/events-public-footer/events-public-footer.component.{ts,html,css}`: Web2.0 public footer adapter.
- `src/app/pages/newui-components/new-ui-header/new-ui-header.component.{ts,html}`: opt-in Events keyboard/ARIA attributes; other channels keep the default behavior.
- `src/app/pages/newui-components/new-ui-events/event.module.ts`: declares Events presentation components.
- `src/app/pages/newui-components/new-ui-events/events-main.component.{ts,html,css}`: public banner, organization breadcrumb, existing Events icon and content shell; purchase banners retained.
- `src/app/pages/newui-components/new-ui-events/new-ui-events.component.{ts,html,css}`: featured/listing orchestration, filtering, paging and request states.
- `src/app/pages/newui-components/new-ui-events/event-card.component.{ts,html,css}`: reusable featured/grid presentation and purchase entry links.
- `src/app/pages/newui-components/new-ui-events/event-metadata.component.{ts,html,css}`: shared optional metadata and timezone formatting.
- `src/app/pages/newui-components/new-ui-events/event-share.component.{ts,html,css}`: per-event existing providers, accessible disclosure and safe copy fallback.
- `src/app/pages/newui-components/new-ui-events/event-presentation.ts`: visibility-preserving presentation helpers.
- `src/app/pages/event/new-event-detail/new-event-detail.component.{html,css}`: informational metadata/sharing and content width only; form/checkout TypeScript unchanged.
- `tools/test-events-makeover.cjs`, `tools/verify-events-browser.cjs`: regression and isolated browser verification.
- `docs/events-page-makeover.md`: this implementation and QA report.

## Scope and remaining limits

No backend schema, endpoint, checkout/payment calculation, event creation/edit, or other channel
implementation was changed. Web2.0 and backend sources were read only; all product edits are in
WhiteLabel. Angular and Syncfusion versions/license configuration are unchanged. The user reported
that the transient Syncfusion trial banner disappeared; no suppression or licensing change was made.

Status/type filters are intentionally omitted because the existing public response/visibility contract
does not support them as shown in the illustration. UTC is explicitly shown when organization timezone
metadata is unavailable. Sponsor availability is advisory; the existing purchase flow remains the
authority for current stock, pricing, admission entitlements and authorization.

Live processor confirmation, authenticated provider sharing/previews, and full real-data cross-channel
smoke tests remain manual validation. The existing Karma/lint setup and stalled SSR build are reported
above rather than treated as passes. Nothing was pushed, merged, or deployed.

Purchase continuation: see [Events purchase makeover](events-purchase-makeover.md) for the subsequent ticket, sponsorship, cart and checkout work. Its scope and validation supersede the purchase-page limitations in this initial listing report.

