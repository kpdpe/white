# Events overview alignment

## Discovery and implementation

| Campaign presentation reused | Event-specific behavior retained |
| --- | --- |
| ChannelDetailLayoutComponent and its responsive grid | Existing event routes, selected-event discovery, and public eligibility |
| BalancedDescriptionComponent | Event description, metadata, recurrence, and video details |
| ChannelHighlightsComponent, compact mode | Real event date in the configured organization timezone, location, ticket availability, and beneficiary |
| ChannelShareComponent and ChannelQrAccessComponent | Event public URL, organization/tracking query parameters, tiny URL resolution, existing sharing destinations and copy fallback |
| ChannelActionPanelComponent and shared action-tile styles | Ticket selection, sponsorship packages, inventory, cart, fees, tokenized payment, and confirmation |

The featured detail has one outer card and two lower cards. Desktop lower boundaries and heights match; CTA tiles retain natural heights. The parent around highlights/sharing has no visible border and surfaces remain white. Mobile order is hero, details, actions, then compact highlights and sharing. Listing tiles remain compact discovery cards using the same Event component.

The old generic impact panel is replaced by zero to four real highlights. Missing values are omitted; no meaningful data hides the panel. QR generation uses the already-installed qrcode dependency, encodes the exact informational Event link, and retains a text link. It never links directly to checkout. The action panel uses existing availability results and sponsorship rules; unavailable tickets remain informational and sold-out sponsorship remains disabled under the existing rules.

The Events header and organization palette are unchanged. Shared adapter additions are scoped to Events. Separately authorized About Us correction replaces its hard-coded purple banner with saved header background/text variables, including the organization name. No global palette or backend code changed.

## Changed files

- `src/app/pages/newui-components/new-ui-events/event-card.component.ts` and `.html`: highlights, shared presentation, navigation, supporting beneficiary and action tiles.
- `src/app/shared/channel-showcase/showcase-detail-alignment.css`: scoped Events adapter, mobile order, hero image fit.
- `src/app/shared/channel-showcase/channel-share.component.ts` and `.html`: Events opt-in to existing generated QR presentation.
- `src/app/pages/about/about.component.css`: separately requested personalized banner.
- `tools/test-events-makeover.cjs`, `tools/verify-events-browser.cjs`, `tools/verify-unified-showcase.cjs`: data, responsive, exact QR destination and transaction regression checks; stale test selectors/contracts updated to the existing application.
- `tools/test-personalization.cjs`, `tools/verify-about-refinement.cjs`: current derived palette expectations and dark/light About Us banner coverage.

## Validation

Executed: 35 Events data checks, personalization checks, event-confirmation checks, responsive unified layout checks at 375/768/1440, and the full isolated Events browser suite at 320/375/768/1024/1440. Browser coverage includes discovery, ticket/sponsor routes, copy fallback, keyboard use, cart quantities, fees, declined/retried payment, reload recovery, paid-only confirmation, calendar download, zero/one/many events and embedded views. All transaction traffic is intercepted test data; no live purchases or messages were sent.

Browser and SSR staging builds pass with existing CommonJS/selector warnings. `ng lint` cannot run because the project has no lint target. `ng test --watch=false --browsers=ChromeHeadless` cannot start because karma-jasmine is missing. These toolchain gaps were not changed as part of the layout work.

## Dependencies and limits

Existing public eligibility filters closed, ended, and invalid-end events before rendering. This change preserves those rules. Cancellation, distinct registration-deadline states, and a public closed-event information view are not invented from dates or undocumented fields. Ticket availability comes from the existing ticket-type rules. Donation and schedule actions are omitted because no supported Event-specific entry point is configured in this view. Sponsor admission-claim flows were not modified or exercised by these layout tests.

HurttDemo has no currently eligible public event: its open records are ended or have invalid sentinel end dates. Deployment visual review therefore uses a clearly labeled browser-only preview of a real public record with its end-date eligibility adjusted locally. No API data is changed. Live release identity and the About Us personalized banner can be verified without fixtures. The change is shared across organizations, but every tenant is not individually tested.
