# Campaign alignment: Raffle, Auction, Classes, Store

## Discovery comparison

| Area | Campaign reference | Existing channel overviews | Result |
| --- | --- | --- | --- |
| Outer card/grid | `ChannelDetailLayoutComponent`, shared layout CSS | Already imported | Retained one primary card, two lower cards, measured equal desktop heights |
| Hero | `public-featured.css`, existing media URL and badge | Already shared | Retained image/video and top-left corner treatment |
| Description | `BalancedDescriptionComponent` | Already shared | Retained expansion and measurement; preserve HTML paragraph breaks |
| Highlights | `ChannelHighlightsComponent`, Campaign impact presentation | Generic impact fallback | Channel-specific data, optional compact mode, no fabricated metrics |
| QR/share | Campaign uses a backend QR image and existing sharing | Shared access component had no image or generator | Opt-in local generation in the same shared component, using the exact share URL |
| Actions | Campaign icon/text/chevron tiles and brand tokens | Plain links | Token-based tiles retaining routes, query parameters, and eligibility guards |
| Mobile | Campaign grid | Impact/share preceded body | Requested channel order: hero, details, actions, highlights/share |

## Reuse and scope

Reused `ChannelDetailLayoutComponent`, `BalancedDescriptionComponent`, `ChannelHighlightsComponent`, `ChannelActionPanelComponent`, `ChannelShareComponent`, and `ChannelQrAccessComponent`. Campaign templates/styles and banners are unchanged. Event and other unrequested pages keep the default shared-component behavior. The parent group border remains zero.

`channel-showcase.component.{ts,html}` owns Raffle/Auction overviews. `new-ui-class.component.{ts,html}` owns Classes. `showcase-detail-alignment.css` is imported only by these components, uses existing `--ga-*` tokens, and adapts Campaign tile/navigation geometry. No new hex colors, global themes, framework, or generated hero images.

## Channel data and actions

- Raffle Highlights: actual prize count, configured-zone drawing date, existing starting price helper, beneficiary when supplied. Bundles remain inside the existing ticket picker; sponsor action requires eligible packages. No donation action is fabricated without a supported configuration/route.
- Auction Highlights: loaded public item count, existing closing date helper, existing status. Browse & Bid/Browse Items follows current eligibility; no-items auctions have no bidding action. Existing admission and sponsorship actions remain. Buy Now and terms stay on eligible item pages. Overview/Items/Details navigation reuses existing routes/content; no invented Rules content.
- Class Highlights: duration, location, existing loaded availability status. Register Now uses the existing class-detail route and `register` guard. Full, closed, no-upcoming and unavailable states use the current view model. Schedule/other-session links remain available under existing conditions. No waitlist is invented. Backend recurrence, capacity, UTC/IANA formatting and checkout remain untouched.

- Store Highlights: loaded catalog product count, shipping-address requirement only when every listed product requires it, and configured beneficiary. Shop Now/Browse Products preserve existing catalog guards. No pickup, revenue, planning target, donation, or fulfillment claims are fabricated. Product variants, cart, tax/fees and checkout are unchanged. `new-ui-shop.component.{ts,html}` imports the same scoped style adapter.

## QR implementation

The repo contained no client QR generator; Campaign only displayed its API-provided image. Added one generator (`qrcode` 1.5.4, TypeScript definitions) to the existing shared access component. Raffle/Auction/Class/Store opt in; other channels do not. Generation is browser-only, lazy-loaded, cancelled logically on input changes/destruction, and falls back to the existing public link on failure. No URL is sent to a third-party QR service. QR encodes the existing share URL including its existing tiny-link/tracking behavior; closed classes still point to the public overview.

API reference: https://github.com/soldair/node-qrcode#es6es7

## Validation

- Raffle presentation: 15 checks passed.
- Auction presentation: 22 checks passed; bidding rules and marketplace checks passed.
- Class presentation: 25 checks passed; past/invalid/future cart-date guard passed.
- Raffle layout/sharing/navigation and QR destination checks passed at five widths; ticket/bundle cart, order identity/confirmation, and payment/cover-fees/3DS fixtures passed.
- Auction layout/sharing/navigation and QR destination checks passed at five widths; isolated bid submission/recovery fixtures passed.
- Campaign regression passed (eight action configurations, five widths, equal card heights, description, QR and handoffs).
- Standard lint command: unavailable because no Angular lint target exists.
- Standard Angular test command: failed before execution because `karma-jasmine` is absent.
- Browser and SSR builds passed. Final cosmetic ordering build hashes are recorded below.
- Store presentation: 17 checks passed; QR/layout, product navigation, variant/stock states and cart fixtures passed.
- Classes: QR/layout, schedule/status/availability fixtures and real calendar selection passed.
- Unified showcase and catalog regressions passed, including unchanged Event layout and the intentionally absent Store Highlights for an empty catalog with no beneficiary.
- QR fixture checks compare every generated module against the exact existing share-link destination, including its query parameters.
- Desktop 1440px and mobile 375px previews use the local build with read-only live staging data; Campaign is included as the unchanged reference. Preview captures were produced before deployment.

Tests never submit live payments, bids, registrations, or sharing messages. Fixtures cover supported contracts; they do not assert unsupported waitlist/donation/auction-wide Buy Now behavior. Existing npm dependency audit findings were not remediated as part of this UI change.

## Files changed

- Shared overview: `src/app/shared/channel-showcase/channel-showcase.component.ts`, `.html`, and new `showcase-detail-alignment.css`.
- Shared access/sharing: `src/app/shared/channel-detail/channel-qr-access.component.ts`, `src/app/shared/channel-showcase/channel-share.component.ts`, `.html`, and `src/app/shared/public-featured/public-featured-share.css`.
- Highlights: `src/app/shared/channel-detail/channel-highlights.component.ts` (opt-in compact mode).
- Classes: `src/app/pages/newui-components/new-ui-class/new-ui-class.component.ts`, `.html`.
- Stores: `src/app/pages/newui-components/new-ui-shop/new-ui-shop.component.ts`, `.html`.
- Dependencies: `package.json`, `package-lock.json`.
- Tests: presentation tests for raffle/auction/class/store; corresponding refinement browser fixtures; raffle purchase fixture corrected to select bundles explicitly; unified showcase/catalog expected headings/mobile order; new `tools/assert-channel-qr.cjs`.

## Remaining limitations

Standard lint/Karma setup needs separate repository maintenance. Unsupported donation/waitlist/auction-level Buy Now entry points are deliberately omitted. Full live payment, settlement, refund, and fulfillment operations were not performed; transaction checks use intercepted fixtures. Closed store/raffle discovery retains the current API filtering rather than introducing new routes. The local previews document the build before deployment.

Final browser build: 07fd1b48fd0b6b3b. Screenshot gallery: ../evidence/channel-overview-alignment/index.html (workspace-level).
Final SSR build: 76b8944813ebcb5c. Both final builds passed; existing selector/CommonJS warnings remain.

