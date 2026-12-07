# Public Community UX refinement — October 17, 2026

Branch: `codex/raffle-auction-makeover` (verified). Existing working-tree work was preserved. No commit, push, merge, deployment, database changes, or location merging occurred.

## Implementation

The existing Community page now uses the public-channel purple design, responsive About hero, paragraph-preserving expandable description, optional validated YouTube/Vimeo story video without autoplay, and clear View Locations / Explore Campaigns actions. Missing content has honest empty states. Existing Community media and Photos/Videos/All controls remain.

Locations has searchable cards alongside the existing Leaflet/OpenStreetMap map, stacked on smaller screens. Search matches organization name and public address/city/state locally, updates counts and markers, and clears selection when filtered away. Stable membership IDs link cards, markers, selected styling, and safe text-only popups. Card selection zooms to its coordinates; marker selection highlights and scrolls to its card. The map and cached markers are reused; resize, filtering, tab switching, teardown, and retries manage their lifecycle. Map bounds use actual coordinates with capped zoom. The list remains usable when the map or tiles fail.

About/Locations retain their existing fragment IDs, with case-insensitive matching for the application's lowercased browser-history URLs. Keyboard arrow/Home/End tab navigation and Enter selection, visible focus, named controls, and responsive layouts are included. A scoped map height rule overrides an existing global `#map` height conflict without changing other maps.

Supporting cards below both tabs use existing community spotlight relationships and verified public campaign metadata from the dashboard or existing campaign-info endpoint. Unverified/private campaigns are omitted. Existing campaign destinations and green fundraising meters, including hidden-total behavior, remain. No invented Get Involved or directions destination was added. View Location retains the existing member-organization campaign destination using the local router and safe new-tab attributes.

## Files changed for this request

- `src/app/pages/newui-components/community/community-home/community-home.component.ts`
- `src/app/pages/newui-components/community/community-home/community-home.component.html`
- `src/app/pages/newui-components/community/community-home/community-home.component.css`
- `src/app/pages/newui-components/community/community-home/community-presentation.ts` (new pure normalization, eligibility, search, and video helpers)
- `src/app/pages/newui-components/community/community-main/community-main.component.html` (outlet remains available for loading/error states)
- `src/app/pages/newui-components/new-ui-header/new-ui-header.component.ts` (one-line spinner cleanup on dashboard failure, necessary to unblock retry)
- `tools/test-community-presentation.cjs` (new)
- `tools/verify-community-refinement.cjs` (new)
- `tools/verify-community-browser.cjs` (updated fixtures for real campaign identity/public visibility and supported video)
- This report.

Reused: existing CommunityHome/CommunityMain, CommunityService, CampaignService, CommonService, public header/footer, shared channel-showcase CSS, CampaignFundraisingMeter, and Leaflet/OpenStreetMap. No new Angular component, API, package, route, or backend model was introduced. Web2.0 Community contracts/security patterns were inspected; no framework migration was attempted.

## Data findings and limitations

The live HurttDemo Community contains three memberships. Two Lake Forest entries have distinct IDs (`2344bf7b-2f6b-4282-8057-8b97a9460cdc` and `8c746b4b-19d2-485c-af7a-b2d166d60072`) but the same organization/address. This is stored membership duplication or intentional separate membership, not duplicate rendering. Both remain. Only repeated identical IDs in an API response are deduplicated for display.

All three current memberships are marked private and have null coordinates. Their organization identities and existing links remain; private street addresses and coordinates are not exposed. No automatic geocoding or guessed city pins are used. Publishing valid location coordinates through existing management/data workflows is required for real pins. Nearby locations can overlap at a broad map zoom; list selection zooms to the chosen location. No clustering dependency was added.

The live local page was checked using read-only browser traffic: three location cards, zero invented markers, three supporting campaigns, and no runtime errors. Screenshot evidence is in the workspace `evidence/community-oct17` folder. Map-provider tiles and video playback remain external services; fixture tests replace their content and do not certify provider uptime.

## Validation

- 16 Community presentation/map logic checks passed.
- Existing Community fundraising-meter regression passed, including campaign-info fallback and hidden totals.
- Existing Community browser regression passed at desktop/tablet/mobile widths.
- Expanded browser suite covers five widths (320, 375, 768, 1024, 1440), About content/media/missing fields, campaign visibility/navigation, list/map synchronization, duplicate IDs versus distinct same-name records, valid/missing/invalid/private coordinates, search/clear/no-results, map reuse, keyboard tabs and selection, Back/reload/deep links, map initialization failure/retry, one/many/no locations, API failures/retry, and empty states.
- Production Angular build passed during implementation; final verification results are appended below.
- `git diff --check` passed (Git reports normal LF/CRLF conversion notices).
- Lint was attempted: the project has no configured lint target.

Not executed: real donations/payments, database writes, production deployment, exhaustive screen-reader or physical-device testing, and external map/video uptime tests. Other channels' full purchase suites were not rerun because this request changes Community presentation and a single shared error cleanup; existing unrelated channel changes in the branch were preserved.

No unrelated channel redesign was intentionally modified for this request. The shared header error cleanup is explicitly documented above.

## Final verification

Final production build passed, exit 0, hash `f8128b102e7aeb11`. All seven expanded browser scenario groups passed against that production bundle with zero runtime errors. The same suite also passed against localhost:4203. Existing Campaign presentation regression passed after the shared header error cleanup. Build warnings remain the existing CommonJS optimization notices (sweetalert2/file-saver/Leaflet) and `legend+*` critical CSS selector warning. No deployment occurred.
