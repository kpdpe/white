# Unified public channel layout

## Source and boundaries

Initially implemented in the local release snapshot at 1bcd0b92c395ddf847c1bc1c78ae05355ed137b7; subsequently three-way merged into the actual WhiteLabel2.0 repository on codex/unified-channel-staging, based on the deployed staging revision 6d89fa95e2c4f04c12af205e60d86f87ba061c10. Existing staging branding, General Fund location, raffle bundle and accepted auction-bid fixes are preserved. No backend, payment service or API contract changes are part of this work.

## Discovery inventory

| Responsibility | Existing implementation | Shared presentation | Channel-specific behavior |
| --- | --- | --- | --- |
| Campaign / General Fund | `pages/newui-components/campaign/campaign-landing-page/campaign.component.*` | Outer grid, highlights, lower cards | `CampaignService`, QR donation, recurring, sponsor, pledge, progress settings |
| Raffle / Auction | `shared/channel-showcase/channel-showcase.component.*` | Existing shared showcase, hero, description, actions | Raffle and auction services, eligibility helpers, price/bundle helpers, bidding status |
| Event | `pages/newui-components/new-ui-events/event-card.component.*` | Featured detail presentation | Ticket state, sponsorship availability, metadata and registration routes |
| Store | `pages/newui-components/new-ui-shop/new-ui-shop.component.*` | Store overview and lower cards | Catalog state, inventory, product variants and product/cart routes |
| Class / Workshop | `pages/newui-components/new-ui-class/new-ui-class.component.*` | Class overview and lower cards | Schedule loading, recurrence, session availability, registration routes |
| Hero | Existing channel templates and `shared/public-featured/public-featured.css` | Layout and slot placement | Original URLs, image failures, video handlers and badges |
| Sharing | `ChannelShareComponent`, `EventShareComponent`, campaign handlers | Existing controls retained | Provider URLs, metadata, copy-link feedback and attribution |
| QR | Campaign API-provided `qrcode_url` | Display-only `ChannelQrAccessComponent` | No second generator; no assumed QR field on other channels |
| Checkout | Existing raffle detail, auction item, event detail, product detail and class registration components | Not shared by this refactor | All calculations, restrictions, validation, carts, payments and confirmations remain owned by their channel |

## Composition

`ChannelDetailLayoutComponent` is an attribute component on the existing article. It projects existing content and marks the card for the shared grid stylesheet. `ChannelHighlightsComponent` accepts typed icon/label data; `ChannelActionPanelComponent` projects existing eligible controls; `ChannelQrAccessComponent` displays a supplied QR asset and destination without generating either.

The shared stylesheet is imported into each owning component, so selectors remain Angular-scoped. It introduces no color values or typography family. Existing campaign tokens (`--ga-*`), channel styles, personalization variables, button classes and Bootstrap icons retain their meaning. Existing 767/768, 991 and 575 pixel breakpoints are reused.

Desktop uses two columns with an independent media/highlights stack and a shared lower grid row. Lower containers stretch equally; controls retain content height. Mobile orders media, details, actions, highlights, and sharing. Descriptions grow naturally.

## Data limitations

Every featured campaign detail shows the Featured Campaign badge and an impact panel beneath its image, including mobile. Explicit author-supplied impact bullet lists take priority; otherwise a deterministic presentation adapter maps phrases in the published description to relevant service/activity labels. Sparse content falls back to a campaign-named support message rather than invented outcomes. The user-approved Hurtt General Fund reference labels remain scoped to that organization and campaign. Donation Now buttons retain logo green; One-Time Gift retains organization branding.

No verified QR image field or channel-specific QR generation endpoint was found on the other public channel records. Their existing attributed share destination is preserved as an open-page link. Supplying a real channel QR asset requires a verified existing data source or a separately reviewed API extension; no synthetic QR is substituted.

The existing campaign selection convention uses the first public campaign as the default featured item; there is no separate featured flag in the inspected model.

## Validation

Results and screenshots are recorded after execution. The repository's lint target is missing. Its standard Angular test target currently fails because `karma-jasmine` is absent from the locked dependencies; these are existing tooling limitations.

## Channel integration

- Campaign and General Fund retain their tabs, sponsored QR overrides, original donation URL resolver, social handlers and fundraising meter. The latest master prompt's donation-acceptance rule takes precedence: `give_now` controls one-time giving. The three optional flags retain all eight combinations, and only enabled secondary controls render. Recent gift amounts are also hidden when `show_details` is false.
- Raffle keeps `canBuy`, bundle pricing, public prize filtering, sponsor eligibility and ticket routes. The purchase form still owns bundles and quantities. Auction keeps lifecycle checks, public-item filters, bidding routes and admission/sponsorship eligibility.
- Event keeps ticket loading/error/unavailable states, sponsorship sold-out controls, metadata, details expansion and video. Small discovery cards retain their previous presentation.
- Store keeps `canShop`/`canBrowse`, inventory and variant logic; expanded store details now stay inside the outer card. Product selection and cart screens retain their existing workflows.
- Class highlights use the saved instructor, existing next-session calculation and duration. Registration still uses the existing schedule and availability state. Closed registration has a status message rather than a newly enabled action.

## Executed regression checks

- Development Angular builds passed for the campaign, shared showcase, remaining channels and final control grouping.
- Final production build passed (hash `0d0bfa55d83f23ee`). Existing CommonJS optimization warnings and the existing critical-CSS `legend+*` warning remain.
- Campaign browser fixtures passed eight optional-CTA combinations, 320/375/768/1024/1440 widths, lower-card alignment, mobile order, long-description expansion, impact availability, QR enlargement, tabs, hidden totals, no-goal/zero-gift behavior, selection and existing donation handoffs.
- Raffle/auction/event browser fixtures passed shared-card structure, desktop/tablet/mobile overflow checks, equal lower-card heights, query attribution and Facebook sharing.
- Final production browser fixtures also passed class/store responsive structure and unavailable-state checks. Store product detail checks passed at four widths, including required options, sold-out variants, quantities, cart price/attributes and navigation.
- The existing raffle purchase browser suite passed shared/prize-specific entries, bundle quantities, cart add/edit, order identity, paid/pending/failed confirmation, unavailable bundles, closed sales, legacy timezone handling and five responsive widths. All request writes were intercepted by the fixture.
- Existing functional suites passed: 33 event checks, 13 raffle checks, 22 auction presentation checks, 15 auction marketplace checks, 24 class checks, 16 store checks, 17 payment checks, plus auction bidding, class-cart date guards, order-summary mappings, campaign presentation and four-channel payment-state checks.
- The raffle/class/payment test harnesses contained stale Angular decorator stubs, and the class harness omitted an existing constructor argument. Their harnesses were corrected; transaction source was not changed.
- Browser requests are isolated fixtures. No actual donation, bid, purchase, email, or social post was submitted. Real device QR scanning and live payment providers were not exercised.

## Changed files

Presentation source:

- `src/app/shared/channel-detail/channel-detail-layout.component.ts`
- `src/app/shared/channel-detail/channel-detail-layout.css`
- `src/app/shared/channel-detail/channel-highlights.component.ts`
- `src/app/shared/channel-detail/channel-action-panel.component.ts`
- `src/app/shared/channel-detail/channel-qr-access.component.ts`
- `src/app/shared/channel-detail/description-preview.ts`
- `src/app/shared/shared.module.ts`
- `src/app/shared/channel-showcase/channel-showcase.component.ts` and `.html`
- `src/app/shared/channel-showcase/channel-share.component.ts` and `.html`
- `src/app/pages/newui-components/campaign/campaign-landing-page/campaign.component.ts` and `.html`
- `src/app/pages/newui-components/campaign/campaign-landing-page/campaign-balanced-branding.css`
- `src/app/pages/newui-components/new-ui-events/event-card.component.ts` and `.html`
- `src/app/pages/newui-components/new-ui-events/event-share.component.html`
- `src/app/pages/newui-components/new-ui-shop/new-ui-shop.component.ts` and `.html`
- `src/app/pages/newui-components/new-ui-class/new-ui-class.component.ts` and `.html`

Validation: `tools/test-campaign-presentation.cjs`, `tools/test-raffle-presentation.cjs`, `tools/test-class-presentation.cjs`, `tools/test-channel-payment.cjs`, `tools/verify-campaign-redesign.cjs`, `tools/verify-unified-showcase.cjs`, `tools/verify-unified-catalogs.cjs`, and this report.

## Visual artifacts and remaining work

Screenshots are in `White Label/evidence/unified-channel-layout`: `redesign-{320,375,768,1024,1440}.png` for Campaign/General Fund and `unified-{raffle,auction,event,class,shop}-{375,768,1440}.png` for the other channels. These use isolated fixture records and existing repository images; they are not screenshots of live organization content. Desktop event/campaign/raffle and mobile store layouts were visually reviewed in addition to browser geometry assertions.

The universal QR-image requirement remains dependent on an authoritative non-campaign QR source. No new API field, fake QR, or second generator was added. Existing transaction-selection screens (raffle ticket selection, auction item bidding, event tickets, product configuration, class registration) retain their previous layout and logic; this change standardizes the channel overview/detail surfaces that lead into them. No live provider transaction, real-device scan, exhaustive screen-reader audit, commit, push, or deployment was performed.

All seven channel detail layouts now show a channel-specific Featured label and the shared Your Support Makes an Impact panel beneath the image. Raffles, auctions, events, stores, and classes derive impact labels from their selected record's published description using the same adapter as campaigns. When no recognized content exists, a support message names that specific record. This behavior is organization-independent; it does not reuse another organization's mission. On mobile, the impact panel follows the image before the description and action cards.

Adaptive descriptions now use a shared BalancedDescriptionComponent in all seven detail layouts. On desktop, it measures the image/impact stack and remaining body content, then finds a whole-word preview that fits the available height. Progress visibility, responsive width, fonts, and asynchronous detail changes trigger recalculation. Expanded descriptions remain complete, short content stays natural, and mobile uses a readable eight-line preview rather than equal-height columns. A three-line minimum protects readability when non-description details already exceed the image stack. Hidden campaign progress no longer leaves an explanatory placeholder. QR/access/share cards and the campaign QR copy panel now use a white background independent of organization banner color.

The impact and QR/share sections are now grouped inside one white rounded panel beneath the image. Impact content sits above an inset bordered QR/access/share card. The image and grouped panel occupy the left column; the right-hand support actions align with the inset card. The shared layout reserves enough space for essential channel metadata without shrinking descriptions below their readable minimum. On mobile, the image and complete group stack before the description and support actions. No QR targets, payment actions, or channel eligibility rules change.

Desktop QR/share and support cards now use the same measured natural content height, matching both top and bottom edges. Measurements reset before recalculation so cards can shrink as well as grow when available actions or content change. Mobile keeps natural heights. Layout tests enforce matching heights and top edges within two pixels.
