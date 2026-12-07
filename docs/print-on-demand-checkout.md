# Print-on-demand Store checkout

Branch: `codex/pod-checkout-integration`, continuing the existing `codex/print-on-demand-checkout` implementation. Scope is WhiteLabel Store checkout only.

The checkout refreshes product metadata from the existing checkout-items API and detects POD from `print_on_demand.variants`. Cart-local metadata does not determine fulfillment. A selected POD item always requires a shipping address, country and email, and does not use local inventory limits.

POD recipients can enter an ISO two-letter destination country, international phone, optional address line 2 and international postal code. US ZIP validation remains for US POD shipments and legacy local shipments. State/province is required for US and CA POD destinations; other providers remain responsible for their own authoritative address validation. Saved profile country, province and address line 2 are retained. Older profiles without a country require explicit country entry for POD rather than silently assuming US.

Each unique selected POD item is checked using:

`GET /organization/{organizationid}/storeitems/{itemid}/print-on-demand-options?country_code=GB`

Pending, failed, malformed and unsupported responses block checkout before order creation/payment navigation. All POD items must be eligible, including in mixed carts. Delivery availability is displayed per item; supplier identities remain internal to GiveAnywhere. Changes to country, selection or quantity immediately invalidate the old result and cancel stale requests. Requests are debounced and time out after 15 seconds; failures have a retry action. Local-only carts do not require this endpoint.

Checkout sends normalized `shipping_address.address.country_code` and POD `street_2` through the existing `/store/checkout` contract. It does not send a provider override or credentials. The backend chooses the provider again and validates the full request. Double-clicks during order creation are blocked; failed order requests restore retry. The payment redirect now uses the configured environment instead of a hard-coded stage import.

## Release prerequisites

- Deploy the new gateway route to DEV/Prod with the existing `runwayAlias` stage variable before releasing the POD checkout UI.
- Ensure checkout-items/catalog responses include the deployed POD product metadata.
- Configure `cloud_services.print_on_demand` in the existing platform AppConfig, including the platform-managed encrypted provider token and environment-specific store ID, and deploy the AppConfig-aware checkout, options and worker Lambdas. Verify worker queue/stream infrastructure before accepting paid POD orders.
- Availability is a country/provider eligibility check, not a shipping-rate or delivery-date quote. This change does not introduce a new shipping fee or tax calculation. Merchants must establish pricing/charges before launch.
- Verify one controlled order end to end in DEV, then release through the normal production pipeline. No live orders, payments or deployments were performed in this task.

## Validation

- `node tools/check-pod-checkout.cjs`: regression checks using actual Angular forms and RxJS, with mocked service calls. Covers request payload, international validation, legacy carts, mixed carts, stale response cancellation, quantity refresh, failure gating and retry.
- `node node_modules/@angular/compiler-cli/bundles/src/bin/ngc.js -p tsconfig.app.json`: TypeScript and Angular template compilation.
- `node node_modules/@angular/cli/bin/ng.js build --configuration production`: production build; existing dependency optimization warnings remain.
- Isolated browser fixture checks at 1440px and 390px: supported country, unsupported country, disabled payment progression, no horizontal overflow and no JavaScript errors with public styles/scripts loaded. No backend requests were sent. Local screenshots/results are in ignored `tmp/pod-browser`. The local preview shows the existing Syncfusion trial-license banner.

The checkout changes are additive; legacy local checkout, promotions, account/guest flows and the payment handoff are retained. The full legacy test suite was not used as a release gate; the focused regression runner and application compilation validate this change.
