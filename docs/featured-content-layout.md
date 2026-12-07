# Cross-channel featured content layout

## Branch and scope
Verified branch: `codex/raffle-auction-makeover`. Existing uncommitted channel, About, Community, Contact and shared-style changes were inspected and preserved. No branch creation/switch, commit, merge, push or deployment occurred. This turn changes presentation only; no backend API, persistence model, route, authentication, checkout, pricing, scheduling, inventory or payment implementation was modified.

## Discovery and architecture
Inspected the six WhiteLabel featured implementations and Web2.0 public marketing layouts, theme tokens and shared/channel-share-link helper. Web2.0's shared link helper targets persisted management short links; the existing WhiteLabel public sharing components already preserve channel URL fallback behavior, so they remain authoritative here. No common six-channel featured component existed. Raffles and Auctions share ChannelShowcaseComponent; Campaign, EventCard, Classes and Stores own their respective templates.

Added two small component-scoped shared stylesheets rather than a component with channel business logic. Existing templates opt into a common three-region grid: media, information/actions, sharing. There is one functional sharing instance. DOM order is media → information/actions → sharing, preserving mobile reading/tab order. On desktop/tablet, information spans two rows at right, with sharing directly below the content-sized image row at left. Sharing never uses an auto top margin or absolute positioning. Mobile below 768px uses normal DOM order.

Existing public header and exact EventsPublicFooterComponent remain unchanged. Existing purple/green colors, cards, content widths, typography, actions and source images remain. Artwork uses contain to avoid losing embedded text. Campaign keeps a 16:10 media region, Events approximately 1.65, and other channels 16:9; image height no longer depends on right-column height. Badges and video controls stay with media. Social labels remain visible, controls wrap rather than clip, and targets are 36px on desktop/44px on mobile or coarse pointers.

## Channel changes
- Classes: reference implementation; top media, left sharing, existing recurrence/session/capacity/registration/details unchanged.
- Campaigns: moved the existing sharing markup plus status/manual-copy fallback together; retained handlers, QR position, mission/details/updates tabs, meter, donation/recurring/sponsor actions and media dialog.
- Events: moved the single EventShare instance after the information region; retained Facebook Like iframe and all platforms. Ordinary card sharing keeps its original padding. Fixed a live narrow-screen location select intrinsic-width overflow caused by long real venue names; no filtering behavior changed.
- Raffles: shared showcase adopts layout; prize teaser, drawing date, bundle price, purchase and sponsor controls retained.
- Auctions: same showcase layout; status, bid/item metadata, browsing, tickets and sponsor controls retained.
- Stores: same layout while preserving catalog/fulfillment state, Shop Now, details and product links.

## Files touched in this turn
Shared presentation:
- src/app/shared/public-featured/public-featured.css (new)
- src/app/shared/public-featured/public-featured-share.css (new)
- src/app/shared/channel-showcase/channel-showcase.component.html and .ts
- src/app/shared/channel-showcase/channel-share.component.ts

Channel templates and style imports:
- src/app/pages/newui-components/campaign/campaign-landing-page/campaign.component.html and .ts
- src/app/pages/newui-components/new-ui-class/new-ui-class.component.html and .ts
- src/app/pages/newui-components/new-ui-shop/new-ui-shop.component.html and .ts
- src/app/pages/newui-components/new-ui-events/event-card.component.html, .ts and .css
- src/app/pages/newui-components/new-ui-events/event-share.component.ts
- src/app/pages/newui-components/new-ui-events/new-ui-events.component.css

Validation/report:
- tools/check-featured-layout.cjs (new)
- tools/verify-class-refinement.cjs
- tools/verify-store-refinement.cjs
- tools/verify-raffle-refinement.cjs
- tools/verify-auction-refinement.cjs
- tools/verify-campaign-browser.cjs
- tools/verify-events-browser.cjs
- docs/featured-content-layout.md (new)

The TypeScript edits in this turn only add stylesheet imports. Larger working-tree TypeScript diffs existed before this task.

## Executed validation
- Initial production build passed: 42fbe96a9a73ad7f. Final build after the Events select fix recorded below.
- All existing presentation checks passed: Classes 24, Stores 16, Raffles 13, Auctions 19, Events 33 (105 total), plus the Campaign presentation suite.
- All six existing isolated browser suites passed. They exercise channel data/eligibility, search/filter states, details, share/copy URLs, and existing routes. Campaign donation/recurring/sponsor navigation, Event ticket/sponsor/cart/paid-only confirmation behavior, Raffle detail/purchase entry and sponsorship, Auction browsing/bid route parameters, Class registration link and schedule states, and Store catalog/product-detail navigation were covered with fixtures. No real transactions or messages occurred.
- Reusable featured assertions exercise 320/375/768/1024/1440 widths, top alignment, media/share adjacency, one sharing region, mobile keyboard order after actions, copy-link identity, expanded long descriptions, long titles, missing optional data and missing-image fallbacks.
- Existing Store test fixture incorrectly returned a bare store for the detail endpoint; corrected it to the existing `{storefront: ...}` API envelope. No Store application logic changed.
- Layout measurements now wait for production styles/fonts; initial pre-styles measurements were unreliable. Existing CDN resources are allowed in the opt-in fixture run, while all API data remain intercepted.
- git diff --check passed. Lint attempted; no lint target is configured. Existing CommonJS warnings remain.

## Limits
External social posting, real payments/orders, backend deployment, every provider's remote service, physical touch devices and screen-reader certification were not performed. Automated navigation/transaction checks use isolated fixtures. Artwork/photo fit preserves complete source content; low-resolution source photos remain low resolution. No new image assets or inferred focal-point data were introduced. No platforms were added or removed. About, Community, Contact and the footer were not intentionally changed in this turn.

## Final production and live verification
Final production build passed with hash `286e69fe02976a87` after the Events location-filter width correction. Read-only local checks passed for all six real channel pages at 1440, 768 and 375 pixels (18 checks), with zero page runtime errors and no horizontal overflow. No write operations were allowed; Classes schedule/availability reads were permitted. Desktop/mobile screenshots and live measurements are stored under `C:/Users/Joe/Documents/ChatGPT/White Label/evidence/featured-oct17`.

The six fixture suites expose `FEATURED_LAYOUT_CHECK=1` to enable the common assertions, and `FEATURED_LAYOUT_ONLY=1` to run only those assertions. The opt-in test checks Facebook URL identity as well as copy-link identity and preserves the existing eight providers plus Copy Link. Public social windows are intercepted rather than posted to.

Final-bundle featured-only assertions passed for all six channels, including Facebook URL identity, Copy Link identity, existing badge, all nine controls, five viewport widths and mobile keyboard ordering.
