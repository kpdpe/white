# Events purchase experience

Implemented on `events-page-makeover`, continuing from the committed sponsorship checkout branch.
Reference: GiveAnywhere Event Cart Experience Infographic (1).png.

## Experience

- Shared purchase heading, four-step progress indicator, ticket/sponsorship navigation, and consistent Events header/footer.
- Ticket types displayed as selectable cards. Existing price categories, quantity limits, required additional-information modal, and cart storage are reused.
- Event sponsorship packages displayed as cards with real descriptions, benefits, included admissions, quantity selection, and visible sold-out/unavailable states. The existing package/cart writer is reused.
- Tickets and sponsorships share the existing organization-scoped EventCart. Cart review separates the item groups, shows actual subtotals, permits quantities/removal/selection, and confirms Clear cart.
- Checkout is an explicit next step. Existing sign-in, guest email, sponsor/payer fields and promo-code logic are retained. Duplicate submission is blocked while creating the order; API failures retain the cart and unlock retry.
- Order confirmation uses returned order status and item details, including sponsorships. It does not claim payment succeeded merely because an order exists. Failed order loads offer retry.
- Purchase views use the same Events colors, buttons, spacing, mobile layout and Web2.0 footer adapter. Organization custom footers and embedded suppression remain intact.

## Existing payment contract

WhiteLabel creates the combined order and redirects to the configured `environment.paymentIntakeUrl`. Card entry, processor fees, fee coverage, saved payment methods, and payment confirmation remain owned by that existing payment application. No raw card fields or estimated fees were invented in WhiteLabel, and no live payment was attempted.

The API accepts one sponsorship package type per checkout; multiple quantities of that package can accompany tickets. This limit is stated before selection and preserved in validation. Individual ticket additional information uses the existing configured event/ticket forms; sponsorship admissions remain separate. No unsupported per-attendee data fields or promised admission-delivery workflow were introduced.

The existing successful order-creation handoff clears submitted cart lines; post-redirect payment cancellation behavior is unchanged. Real processor sandbox success/cancellation/decline must be verified through the existing payment application before release.

## Scope

Other channel page implementations remain unchanged. Shared package purchase retains its original raffle/auction template and defaults; new quantity selection and presentation are Events-only. Shared sponsor contact has an optional quantity-editor input that defaults to the old behavior for other callers. Angular, dependencies, licensing and payment contracts are unchanged.

## Validation

- Angular development build and template compiler.
- Sponsorship checkout regression harness extended for requested quantities, capacity limits, invalid quantities, one-package contract, duplicate submission, and failure retention.
- Existing Events and POD regression checks.
- Isolated Edge fixtures cover combined cart totals, sold-out packages, quantity controls, guest/sponsor fields, checkout request contract, failure retention, confirmation, explicit clear cart, and responsive views. All network requests are intercepted; fixture orders and payment requests never reach a real API.

See the final task report for executed check results. Before release, verify authenticated checkout, real price categories/additional forms, promo codes, custom organization footers, and the hosted payment flow with the team's approved sandbox data.

Nothing committed, pushed, merged, or deployed.

## Executed results

Development build and Angular template compilation passed. All 46 sponsorship checkout checks, 27 Events checks, and the existing POD checks passed. The isolated Edge suite passed with no browser runtime errors, including cart widths 320/375/768/1024/1440 and ticket/sponsorship widths 320/768/1440. Screenshots were visually reviewed. A final CSS specificity correction gives disabled sponsorship buttons a neutral appearance.

The build reports existing CommonJS warnings for SweetAlert2, file-saver and Leaflet. Lint/Karma and SSR were not rerun; see the initial makeover report for their setup limitations. Real processor and authenticated account testing remains manual.

