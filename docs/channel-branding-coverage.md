# Channel branding coverage

Identity accents use the existing organization header-background setting and the shell's readable ink, pale fill, border, and contrasting text variables. The overrides are confined to named overview/catalog/detail/selection components. Purchase CTA classes, cart and checkout components, payment forms, and success/error/availability states are excluded.

| Channel | Pages covered | Verification |
| --- | --- | --- |
| Campaign | Overview, featured badge, supporting message, highlights, catalog cards | Shared overview/identity checks and Campaign responsive regression |
| General Fund | Same Campaign renderer with the fund's record | Separate deployed record capture and identity/action checks |
| Raffle | Overview, prize/ticket selection, allocation information, selection progress, sponsorship | Raffle purchase fixtures: bundles, quantities, cart, paid/pending/failed states; dark/light identity isolation |
| Auction | Overview, catalog, bid item metadata/panels, sponsorship; legacy silent-auction description | Auction bidding fixtures: stale/invalid bids, rejection, duplicate prevention, closed state; dark/light isolation. Legacy silent-auction description selector inspected separately |
| Event | Overview, ticket selection, selected ticket, metadata, ticket/sponsor tabs, selection progress, sponsorship packages | Full Events browser fixtures: tickets, sponsors, cart, fees, decline/retry, confirmation; dark/light isolation |
| Class | Overview and booking information panel, class metadata, section labels | Calendar selection and responsive booking fixture; dark/light isolation |
| Store | Overview, catalog, product information/options surrounding panel and identity label | Catalog/product/cart fixtures; required variants, quantities, stock and cart content; dark/light isolation |

Transaction buttons retain their existing GiveAnywhere colors. The new accent selectors never target checkout/confirmation component roots. The hosted giving app is separate and is not changed. Existing banner purple/green stripes, responsiveness and equal-height lower cards remain intact. No API/data model/registration/payment behavior is changed.

Production preparation also corrects the server build environment replacement: both browser and SSR production bundles must use environment.prod.ts. Stage continues using environment.stage.ts. The currently deployed production revision is an ancestor of this release, so approved staging changes preserve its features.
