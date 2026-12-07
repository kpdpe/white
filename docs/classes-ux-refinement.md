# Classes & Workshops UX refinement — October 17, 2026

## Branch and scope

Verified branch: `codex/raffle-auction-makeover`. Earlier Campaign, Events, Raffles, Auctions, fundraising meter, and regression-tool changes were already uncommitted and preserved. No branch changes, resets, commits, pushes, merges, releases, or deployments were performed.

The target WhiteLabel application is Angular 15. Its existing component/module architecture and routes were retained; no Angular migration was attempted. This is a public listing presentation update. Class management, persistence, scheduling engine, registration calendar, cart, checkout, payment, and confirmation code were not modified.

## Delivered UX

- Preserved first-record/requested-record featured selection, canonical class URLs, organization context, public banner/header, and the existing shared public footer.
- Featured class retains image-left/details-right on desktop and stacks on mobile. Existing images use contain sizing with accessible missing/broken-image fallbacks, and the existing video experience remains available.
- Displays actual description, next upcoming API occurrence, schedule summary, duration when unambiguous, location, pricing, and session-specific availability.
- Register for Class appears only after an upcoming session has verified capacity. A full next session does not advertise registration; other-session and details access remain available.
- Actual dates are shown in the expandable full-details panel alongside instructor, full description, venue/address, and disclaimer when supplied. View Schedule keeps the existing classdetail route; no new scheduling backend or public route was introduced.
- Three/two/one-column More Classes cards have consistent artwork, wrapping titles, concise descriptions, metadata, aligned actions, and compact sharing. The featured class is excluded. The existing component's page size of three is retained and pagination is now rendered explicitly.
- Search, location, one-time/recurring, and upcoming/no-upcoming filters intersect. Ordering uses the next actual session instant, with unknown/exhausted schedules last and deterministic class-ID ties. Counts reflect filtered records.
- Clean loading, unpublished/empty, no-match, exhausted schedule, full session, schedule-failure/retry, and list-failure/retry states.
- Full purple social row on the featured class; compact Share menus on other cards. Reuses all existing provider handlers, Copy Link, keyboard Escape/focus return, outside click/focus dismissal, and mobile wrapping. URLs use class_id and preserve organization/tracking context. Class title, description, Open Graph, and Twitter metadata are retained.

## Files

Modified for this task:

- `src/app/pages/newui-components/new-ui-class/new-ui-class.component.ts`
- `src/app/pages/newui-components/new-ui-class/new-ui-class.component.html`
- `src/app/pages/newui-components/new-ui-class/new-ui-class.component.css`
- `src/app/pages/newui-components/new-ui-class/class.module.ts`
- `src/app/shared/channel-showcase/channel-share.component.ts`
- `tools/verify-class-booking-browser.cjs` (optional test-origin override only)

Added:

- `src/app/pages/newui-components/new-ui-class/class-listing-presentation.ts`
- `tools/test-class-presentation.cjs`
- `tools/verify-class-refinement.cjs`
- `tools/class-recurrence-checks/ClassRecurrenceChecks.csproj`
- `tools/class-recurrence-checks/Program.cs`
- `tools/class-recurrence-checks/.gitignore`
- This report.

No new Angular component, API, database schema, or design system was introduced. The existing NewUiClassComponent was retained and its old duplicate markup, unused slider code, and duplicated sharing implementations were replaced with the established shared presentation approach. ChannelShare gained a Class opt-in and class-specific identity handling; Auctions and Raffles retain their existing behavior. The new pure helper isolates class-specific presentation without importing Event ticketing or inventory logic.

## Schedule source, recurrence, and performance

Discovery covered Web2.0's ClassService, class editor and class-schedule helpers; WhiteLabel's ClassService/registration calendar; PlatformClassAPI's schedule/availability/checkout handlers; and PlatformLibrary ClassSchedule, ClassRecurrence, ClassOperation, and ActiveClass models.

The listing reuses `ClassService.getSchedule` and its existing iCal.NET-backed endpoint. It never expands RRULEs in JavaScript or adds fixed UTC day/week increments. Modern recurrence queries start at the current instant; legacy structured-schedule queries retain the original start anchor to avoid shifting an INTERVAL/COUNT schedule to the query date. The backend modern utility caps occurrence generation at 500. The client consumes at most 500 returned dates and refuses legacy counts above 500, rather than causing a large legacy expansion. API calls time out after 15 seconds, run with schedule concurrency three, and cache derived information for the organization/load revision. Navigation/filtering does not regenerate schedules; tenant changes and destruction cancel requests. A local minute timer advances cached next-session information without schedule polling.

One-time responses are date containers: the stored UTC class clock is combined with the actual scheduled calendar date, matching existing class-domain conventions. Dates that have already started are never offered as upcoming. Stored class start/end calendar boundaries are respected. No historical dates or recurrence rules are rewritten.

Legacy structured daily/weekly schedules are summarized only when straightforward; complex monthly/positional rules and authoritative RRULE strings use Custom schedule. RRULE text is not interpreted with substring matching, and no misleading natural-language simplification is attempted.

Existing availability responses are matched by class ID and UTC calendar date: ActiveClass stores `dtClass.Date`, not the entire start timestamp. Known canceled/closed occurrence dates are removed from the preview and the next returned occurrence is checked, with a maximum of three rejected-session lookaheads. After that, the UI shows Schedule unavailable instead of assuming a valid future session. Full sessions remain visible with their accurate status; being full is not cancellation.

## Timezones and legacy behavior

Display timezone precedence is actual `schedule.time_zone`, then the organization timezone, then explicit UTC. Existing Windows-to-IANA mappings and date formatting are reused. Invalid, empty, whitespace, unsupported, and missing identifiers fall through safely. Browser location/IP is never used. Backend UTC instants are rendered in the resolved zone; the existing server engine's local-wall-clock recurrence behavior across DST is tested directly.

Legacy date-only and clock-container semantics remain UTC-compatible with the existing domain. The legacy server recurrence branch has historical behavior including query-date anchoring and server-local conversion; this task does not migrate or redefine it. Modern configured-zone schedules use the existing timezone-aware ClassRecurrence path.

## Price and registration

PlatformClassAPI checkout creates one signup line per selected class date, using Class.Price multiplied by participant quantity. Listing prices therefore say per participant, per session. Explicit zero is Free; missing/invalid prices are omitted. No full-series pricing configuration was found or invented. Duration uses the actual start/end clocks only when the difference is positive and unambiguous; missing/overnight-ambiguous duration is omitted rather than assuming an hour.

Availability uses the same existing API as registration and only for visible/featured records. It does not infer remaining seats from max_capacity or apply Event ticket rules. The existing endpoint may materialize an ActiveClass date record while checking availability; no seats are reserved and no payment/signup is submitted. Counts are snapshots and registration continues to perform its existing checks. Missing/failed/ambiguous capacity does not produce a Register button.

No supported registration-open/close date fields, full-series prices, or explicit online/hybrid classification were found in the inspected Class model. Those states are not fabricated. Supplied venue/location labels are displayed as-is; missing addresses never imply an online class, and no meeting link is exposed.

## Important existing limitations

- The inspected ClassSchedule/recurrence engine does not expose EXDATE/RDATE storage or processing. The domain validator rejects those rule keys. The frontend preserves only dates actually returned by the schedule API and does not synthesize excluded/added dates. End-to-end EXDATE/RDATE support is not claimed.
- The existing registration calendar contains its own legacy daily/weekly/monthly date generation. It does not consume the modern RRULE occurrence list for rendering. View Schedule and registration navigation are preserved, but parity for every advanced modern recurrence is not certified by this visual update. Changing that calendar/recurrence processing is explicitly outside this task's backward-compatibility scope.
- A schedule or timezone that the backend cannot resolve produces a safe unavailable state; the frontend does not manufacture dates to compensate.
- Historical no-future published classes remain reviewable with no upcoming registration action. Hidden/unpublished classes remain excluded.
- Advanced online/hybrid modes, registration windows, and full-series pricing were not implemented because the inspected public model does not support them.

## Validation

Executed:

- Angular template/type compilation: passed.
- Class presentation/component tests: 24 checks passed, including one-time future/past, returned recurrence dates, COUNT/UNTIL exhaustion, DST formatting, class/organization/legacy timezone precedence, price/duration, per-date capacity, full/closed/canceled states, bounded canceled-session lookahead, cached requests, filtering/pagination, retries, concurrency, and stale-tenant cancellation.
- Existing server ClassRecurrence source tests: 8 checks passed for daily, weekly DST wall-clock preservation, monthly first Saturday, interval anchoring, COUNT, UNTIL, one-time future/past, and explicit EXDATE/RDATE rejection. These compile the existing source with iCal.NET 5.1.2, without editing backend files.
- Existing class expired-cart guard passed.
- Native payment tests: 17 passed; channel payment and confirmation checks passed. No real payment made.
- Events: 33 passed; Auctions: 19 passed; Raffles: 13 passed.
- Class browser suite on localhost: passed six groups covering desktop/tablet/mobile, internal card clipping, actual metadata, price/capacity, missing images, long text, share URLs/focus, filters/pagination/cache, details, timezone precedence, error/retry, one/no classes, and embedded mode.
- `ng lint`: unavailable because this project has no configured lint target. No new lint dependency was installed.
- `git diff --check`: passed during implementation.

Final production build passed: hash `2b46e190a5883779`. Production-build browser suites passed for Classes (six groups), Auctions (seven groups), and Raffles (eight groups), with zero runtime errors in fixture scenarios. The existing registration calendar browser regression passed at four widths, including date selection; no registration was submitted. Evidence is saved under the workspace `evidence/class-oct17-production`, `evidence/auction-after-class`, `evidence/raffle-after-class`, and `evidence/class-booking-after-makeover` directories. Existing build warnings are CommonJS optimization warnings for sweetalert2/file-saver/leaflet and the `legend+*` critical-CSS selector warning.

The recurrence harness can be rerun with:

```powershell
dotnet run --project tools/class-recurrence-checks/ClassRecurrenceChecks.csproj -p:ClassLibraryRoot=E:/GiveAnywhere/Platform/PlatformLibrary
```

Not executed: real registration submissions, real payments, production mutations, live backend deployment verification, unsupported EXDATE/RDATE end-to-end behavior, advanced calendar parity, or unsupported series/online/hybrid/registration-window configurations. Fixtures containing backend-returned dates validate presentation, not server support for unmodeled recurrence features.

No unrelated channel page was intentionally modified. No push, merge, or deployment occurred.
