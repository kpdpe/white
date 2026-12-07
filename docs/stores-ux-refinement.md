# Public Stores UX makeover — October 17, 2026

## Branch, scope, and preservation

Verified branch: `codex/raffle-auction-makeover`. The working tree already contained uncommitted Campaigns, Events, Raffles, Auctions, Classes, shared styling, and test/report changes. They were preserved. No branch was created, switched, renamed, merged, rebased, or reset. No commit, push, release, or deployment was performed.

This is an incremental public Store listing update. Existing Store administration, publication, product administration, cart, mixed-cart handling, inventory management, fulfillment, payment, fees, and confirmation implementations were not edited. The target WhiteLabel app uses Angular 15.2.10; its module architecture was retained rather than importing Angular 22-only patterns from Web2.0.

## Delivered experience

- Featured Store remains first, using the existing requested-store/first-response-record selection. More Stores excludes that record and preserves API order.
- Desktop image-left/content-right presentation, purple Featured Store badge, complete contained artwork, concise description with Show More/Less, and actual associated campaign name.
- Prominent Shop Now when the existing catalog reports a product configuration with available purchasing options. Empty, unavailable, unknown, loading, and failed catalogs have distinct messages. Unknown and made-to-order catalogs use Browse Products without asserting immediate stock.
- View Store Details preserves `/shop/:storeid`. The existing page is also the Store detail route; there is no separate detail endpoint route to invent. Its complete description is available in a labeled, expandable panel using the `store-details` fragment. Cards link to this same route.
- Up to three real Featured Products directly below the featured store, including images/fallbacks, descriptions, actual prices, availability summaries, supported fulfillment information, and View Product links. No Add to Cart shortcut was added.
- Shop All Products uses `/shop/products/:storeid`; each preview uses `/shop/products/:storeid/detail/:storeitemid`. Organization and tracking query parameters are preserved.
- More Stores uses aligned three/two/one-column cards, descriptions clamped to three lines, missing/broken-image fallbacks, Shop Now or Browse Products when applicable, View Store, and compact sharing.
- Case-insensitive Store name/description search, clear action, an actual associated-campaign filter when multiple campaign names exist, accurate result counts, page reset on filtering, and explicit pagination using the existing page size of three.
- Full purple sharing on the featured store and compact, keyboard-operable sharing on cards. Existing providers and Copy Link are retained, with Store-specific `/shop/:id` URLs, tiny URLs, organization/tracking context, mobile wrapping, Escape/focus return, and outside dismissal.
- Published-empty, product-empty, search-empty, list/API failure and retry, product failure and retry, loading, and embedded states.

## Reuse and discovery

Inspected Web2.0 StoreService/Storefront/StoreItem/StoreAttribute models, Store item editing and inventory serialization, print-on-demand publishing models, and its site header/footer. Compared the WhiteLabel Store service, product listing/detail, attribute selection, cart/checkout, Store routing and main layout, and established channel styling/sharing. Also inspected PlatformLibrary StoreFront, StoreFrontItem, attribute models, StoreOperation association/catalog mapping, and PlatformStoreAPI StoreManager checkout pricing/POD boundaries.

Reused:

- Existing `NewUiShopComponent`, ShopModule, ShopMainComponent, and all public Store routes.
- `StoreService.getOrganizationStores` and `getOrganizationStoresItems` (the existing store-scoped association catalog).
- `CommonService` navigation, tiny URLs, and existing Store-Dashboard attribution behavior.
- Shared `channel-showcase.component.css`, matching the established public channel layout, typography, buttons, cards, and spacing. Store-only overrides live in the Store component stylesheet; the shared stylesheet was not edited for this task.
- Existing `ChannelShareComponent`, which inherits established provider behavior from EventShareComponent. Added only Store opt-in/identity handling.
- Existing `isPodProduct` helper and shared text normalization.
- Exact existing public shell: `MainLayoutComponent` supplies `app-new-ui-header` and `app-events-public-footer`; `ShopMainComponent` supplies the Store banner. No footer, header, or branding links were recreated.

No new Angular component, product service, API, database schema, cart workflow, or design system was introduced. A small pure presentation helper was added to summarize existing product configuration for display and keep that logic independently testable.

## Product selection, prices, inventory, and fulfillment

The store-scoped product association response is the existing public catalog source. The inspected product model has no independent public/published or featured/display-order property. Store publication remains `open === true`. Products not associated with the selected store are not requested or invented. The preview deduplicates real item IDs and sorts by case-insensitive name, then ID, selecting the first three. It does not claim popularity or administrator-assigned featuring.

Actual numeric, nonnegative `price` is displayed in USD, consistent with the existing product page and checkout. Missing or invalid prices are omitted. Explicit zero remains $0.00. Server checkout uses the product's price, not an attribute field amount or POD production cost. The inspected attribute model has no independent variant sale-price field. No unsupported range, discount, tax, shipping amount, or fee is synthesized.

Inventory summaries are read-only; all selections and purchases still go through the existing product and checkout pages:

- Explicitly disabled inventory tracking and valid selectable configuration can show Available/Options available; missing tracking configuration is not treated as unlimited stock.
- Attribute inventory uses existing `inventory_field_items`, matching configured available attribute labels. Hidden/unavailable option stock does not imply available variants.
- Zero eligible stock shows Out of stock. Stock below a configured minimum purchase quantity shows Unavailable. Missing/malformed/unmatched inventory shows Check availability.
- The existing catalog mapping does not reliably populate scalar `number_on_hand` for products without attributes. Such tracked products conservatively show Check availability; the listing does not infer sold-out or available from the default zero.
- Existing `print_on_demand.variants` configuration shows Made to order only for a compatible single-mapped-variant configuration. Delivery availability is explicitly deferred to the existing country/provider checkout check. No immediate-stock or shipping-date promise is made.
- `require_shipping_address` supports the literal Shipping address required teaser. It is not expanded into a delivery guarantee. False/missing does not imply pickup or digital delivery.
- Public but out-of-stock products may be viewed in previews with their status; no direct purchase shortcut is provided. A store with no catalog products hides the preview entirely and retains details access.

Catalog requests are lazy for the featured store and current cards, cached for the current organization/load, and limited to three concurrent requests per load batch. Each has a 15-second timeout. Organization reloads and component destruction cancel requests and invalidate stale responses. Filtering/pagination reuses loaded catalogs rather than repeatedly querying them.

## Files changed in this task

Modified:

1. `src/app/pages/newui-components/new-ui-shop/new-ui-shop.component.ts`
2. `src/app/pages/newui-components/new-ui-shop/new-ui-shop.component.html`
3. `src/app/pages/newui-components/new-ui-shop/new-ui-shop.component.css`
4. `src/app/pages/newui-components/new-ui-shop/shop.module.ts`
5. `src/app/shared/channel-showcase/channel-share.component.ts` — additive Store support, preserving prior channel opt-ins.

Added:

1. `src/app/pages/newui-components/new-ui-shop/store-listing-presentation.ts`
2. `tools/test-store-presentation.cjs`
3. `tools/verify-store-refinement.cjs`
4. `docs/stores-ux-refinement.md`

The old listing's duplicated sharing handlers and unused/commented slider markup were replaced by the shared components. Product detail, product listing, cart, checkout, payment, confirmation, API services, and backend files were not modified.

## Validation actually executed

- Angular template/type compilation passed.
- Production build passed: final hash `8ded972bb6b2b486` (October 17, 2026).
- 16 new Store presentation/component checks passed: pricing, variants, hidden option inventory, missing/malformed inventory, minimum quantity, POD configuration, shipping semantics, association/order/dedup, Store publication, filtering/page reset, cached calls, empty/error/retry, cancellation, and per-batch concurrency.
- New isolated Store browser suite passed seven groups: real previews/metadata/routes/footer; 320/375/768/1024/1440 layouts; contained artwork; missing/broken images; long content; all sharing providers and mobile/keyboard behavior; search/filter/counts/pagination/cache; existing detail/catalog/product routes; one/many/no products; out-of-stock; one/many/no published stores; retry; and embedded mode. No runtime errors.
- Existing product listing browser suite passed four responsive widths, pagination, full-list search, no-match reset, store switching, routes, and empty/error/retry states.
- Existing product detail browser suite passed four widths, required option selection, sold-out option gating, quantity controls, cart addition with correct quantity/price/attributes, and checkout/shopping links.
- Existing Store cart browser suite passed four widths, selected totals, quantity controls, item selection, and guest contact form. No order was submitted.
- Existing print-on-demand checkout regression checks passed for international validation, request contracts, legacy carts, cancellation, failure gating, and retry.
- 17 native payment checks passed; channel payment and confirmation checks passed. These are isolated tests, not real charges.
- Shared-component browser regressions passed for Classes (six groups), Auctions (seven groups), and Raffles (eight groups), including each channel's specific sharing URLs and existing navigation.
- `git diff --check` passed.
- `ng lint` was attempted; the project has no configured lint target. No lint dependency was installed.
- Read-only live local verification at `localhost:4203/shop` rendered Earthquake Relief Merch Store with three real product previews and no runtime errors. Non-read requests were blocked during this check. Desktop and mobile fixture screenshots plus the live desktop screenshot were visually reviewed.

Evidence under `C:/Users/Joe/Documents/ChatGPT/White Label/evidence/`:

- `stores-oct17/` — new listing browser results and five-width screenshots.
- `stores-live-desktop.png` — real local Store page.
- `store-products-after-makeover/`, `store-detail-after-makeover/`, `store-cart-after-makeover/` — unchanged shopping workflow checks.
- `class-after-stores/`, `auction-after-stores/`, `raffle-after-stores/` — shared-component regressions.

## Limitations and tests not executed

- No separate product publication flag exists in the inspected public StoreItem model. Store association/publication and POD publishing remain existing backend concerns; the UI does not add a new publishing lifecycle. Real administrator publishing/unpublishing was not performed.
- Different per-variant prices, explicit pickup, digital-delivery modes, and delivery-date promises are not supported by the inspected public contract and were not fabricated. Tests verify that unrelated variant price-like fields do not override the authoritative product price; they do not claim per-variant pricing support.
- Scalar tracked inventory is incomplete in the current catalog response as described above. No backend fix or migration was introduced.
- Inventory and provider availability remain snapshots; no real purchase, stock reservation, fulfillment order, provider call, Stripe/PayPal charge, or production mutation was performed. Existing server-side/cart checks were preserved, not independently certified as a comprehensive inventory-enforcement audit.
- No broad legacy Karma suite, live payment/provider certification, deployment verification, or administration end-to-end suite was executed.
- Existing build warnings remain: CommonJS optimization warnings for sweetalert2/file-saver/leaflet and the `legend+*` critical-CSS selector warning.
- The prior public listing rendered every More Stores result despite having page-size state. This update renders that existing size of three explicitly, with filtered counts and navigation.

No unrelated channel page was intentionally modified. The only shared functional change is additive Store identity/presentation support in ChannelShare, covered by the channel browser regressions. No push, merge, or deployment occurred.
