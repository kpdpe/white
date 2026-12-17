const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const ts = require('typescript');
const rx = require('rxjs');
const operators = require('rxjs/operators');
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
const decorator = () => () => {};
function load(file, dependencies = {}) {
  const exports = {};
  vm.runInNewContext(ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, experimentalDecorators: true }
  }).outputText, { exports, require: name => dependencies[name] || {}, console, URL, URLSearchParams,
    window: { location: { href: '' } } }, { filename: file });
  return exports;
}
(async () => {
  await import(pathToFileURL(path.resolve('node_modules/@angular/compiler/fesm2015/compiler.mjs')).href);
  const forms = await import(pathToFileURL(path.resolve('node_modules/@angular/forms/fesm2015/forms.mjs')).href);
  const helper = load('src/app/services/print-on-demand.ts');
  const { normalizePodCountry, parsePodOptions, isPodProduct } = helper;
  const shipments = helper.podShipmentSummaries([{ status: 'fulfilled', tracking_urls: ['https://tracking.example/1', 'javascript:alert(1)', 'http://tracking.example/1', 'https://user:pass@tracking.example/1'] }]);
  assert.equal(shipments[0].status, 'Shipped');
  assert.deepEqual(Array.from(shipments[0].tracking), ['https://tracking.example/1']);
  assert.equal(helper.podShipmentSummaries(null).length, 0);

  assert.equal(normalizePodCountry(' gb '), 'GB');
  assert.equal(isPodProduct({ print_on_demand: { variants: { other: 'sku' } } }), true);
  assert.equal(isPodProduct({}), false);
  const response = (item, country, provider = 'printful') => ({ storefront_item_id: item, country_code: country,
    print_on_demand: true, selected_provider: provider, options: provider ? [{ provider, country_code: country, priority: 1 }] : [] });
  assert.equal(parsePodOptions(response('pod', 'GB'), 'pod', 'GB').selected_provider, 'printful');
  assert.throws(() => parsePodOptions(response('pod', 'US'), 'pod', 'GB'));
  assert.throws(() => parsePodOptions({ ...response('pod', 'GB'), options: [] }, 'pod', 'GB'));
  assert.throws(() => parsePodOptions({ error: 'disabled' }, 'pod', 'GB'));
  const { ValidatorService: validator } = load('src/app/_helpers/validator.service.ts', { '@angular/core': { Injectable: decorator } });
  const { NewCheckoutComponent } = load('src/app/pages/shop/new-checkout/new-checkout.component.ts', {
    '@angular/core': { Component: decorator, ViewChild: decorator }, '@angular/forms': forms, rxjs: rx,
    'rxjs/operators': operators, '../../../services/print-on-demand': helper,
    '../../../_helpers/validator.service': { ValidatorService: validator },
    '../../../../environments/environment': { environment: { paymentIntakeUrl: 'https://example.invalid/' } }
  });
  const { FormGroup, FormControl, FormArray } = forms;
  function page(products = [{ storefront_item_id: 'pod', name: 'T-shirt', isSelected: true, isPrintOnDemand: true, quantity: 1 }]) {
    const value = Object.create(NewCheckoutComponent.prototype);
    Object.assign(value, { organizationid: 'org', podKey: '', podAvailability: 'idle', podMessage: '', podAvailableItems: [], checkoutSubmitting: false,
      form: new FormGroup({ products: new FormArray(products.map(item => new FormGroup(Object.fromEntries(Object.entries(item).map(([key, data]) => [key, new FormControl(data)]))))),
        contactInfo: new FormGroup(Object.fromEntries(Object.entries({ firstName: '', lastName: '', name: 'Customer', email: 'test@example.com', shippingAddress: '10 Example St', shippingAddress2: 'Flat 2', city: 'London', state: '', zipCode: 'SW1A 1AA', countryCode: ' gb ', phoneNumber: '+44 20 7946 0000', notes: '' }).map(([key, data]) => [key, new FormControl(data)]))) }),
      storeService: { getPrintOnDemandOptions: (org, item, country) => rx.of(response(item, country)) },
      spinnerService: { show() {}, hide() {} }, authService: { isUserLoggedIn: () => false },
      toastMessage: { Error() {} }, handleErrors: { HandleError() {} },
      promoCodeForm: new FormGroup({ promo_code: new FormControl('') }), discountCategoryItems: [],
      checkIfChidlFormInvalid: () => false, showErroFormErroMessage() {} });
    return value;
  }
  const buyer = page([]);
  buyer.userProfileData = { email: 'buyer@example.com' };
  buyer.resetContactInfoFormGroup();
  const contact = buyer.getContactForm();
  contact.patchValue({ email: '' });
  assert.equal(contact.valid, true, 'Account checkout accepts blank contact fields');
  contact.patchValue({ email: 'bad' });
  assert.equal(contact.invalid, true, 'Optional email still validates format');
  buyer.onGuestCheckout();
  for (const key of ['firstName', 'lastName', 'email']) {
    assert.equal(contact.get(key).hasError('required'), true, key + ' required for guests');
  }
  let value = page();
  value.validationOnShippingRequirements();
  assert.equal(value.form.valid, true, 'GB postal code and optional province accepted');
  let posted;
  value.storeService.checkout = (_, request) => { posted = request; return rx.throwError(() => ({ status: 503 })); };
  value.onCheckout();
  assert.equal(posted, undefined, 'No order is created before availability succeeds');
  await delay(300);
  assert.equal(value.podAvailability, 'available');
  assert.deepEqual(Array.from(value.podAvailableItems), ['T-shirt'], 'Checkout exposes product names without supplier identities');
  value.onCheckout();
  assert.equal(posted.shipping_address.address.country_code, 'GB');
  assert.equal(posted.shipping_address.address.street_2, 'Flat 2');
  assert.equal(posted.order_items[0].provider, undefined, 'Client does not choose authoritative provider');
  assert.equal(value.checkoutSubmitting, false, 'Failed order request permits retry');
  value.form.get('contactInfo.countryCode').setValue('US');
  value.validationOnShippingRequirements();
  assert.equal(value.form.get('contactInfo.zipCode').valid, false);
  assert.equal(value.form.get('contactInfo.state').valid, false);
  assert.equal(value.podCheckoutBlocked(), true, 'Changing country invalidates prior success immediately');
  value = page([{ storefront_item_id: 'local', name: 'Local', isSelected: true, isPrintOnDemand: false, quantity: 1, require_shipping_address: false }]);
  value.refreshPodAvailability();
  value.validationOnShippingRequirements();
  assert.equal(value.podCheckoutBlocked(), false, 'Local-only cart does not require POD API');
  assert.equal(value.isShippingRequired, false);
  value.authService.isUserLoggedIn = () => true;
  value.accountInfo = { id: 'individual' };
  value.selectShippingAddress = 'Home';
  value.form.get('contactInfo.phoneNumber').setValue('123');
  posted = undefined;
  value.storeService.checkout = (_, request) => { posted = request; return rx.throwError(() => ({ status: 503 })); };
  value.onCheckout();
  value.userProfileData = { email: 'account@example.com', first_name: 'Joe' };
  value.getContactForm().patchValue({ firstName: '', lastName: '', name: '', email: '' });
  posted = undefined;
  value.onCheckout();
  assert.equal(posted.email, 'account@example.com', 'Blank contact email uses the account email');
  value.getContactForm().patchValue({ firstName: 'Sam', email: 'other@example.com' });
  value.onCheckout();
  assert.equal(posted.email, 'other@example.com', 'Explicit confirmation email takes precedence');
  assert.equal(posted.save_address, false, 'Non-shipping purchases do not update the account profile');
  value.form.get('products').at(0).get('require_shipping_address').setValue(true);
  value.form.get('contactInfo.phoneNumber').setValue('2025550100');
  value.form.get('contactInfo.state').setValue('CA');
  value.form.get('contactInfo.zipCode').setValue('90210');
  value.onCheckout();
  assert.equal(posted.save_address, false, 'Existing shipping profile is not rewritten');
  value.selectShippingAddress = 'Create Shipping Profile';
  value.onCheckout();
  assert.equal(posted.save_address, true, 'A new shipping profile is still saved');
  value.userProfileData = { email: 'test@example.com', shipping_addresses: [] };
  value.userShippingAddress = [{ name: 'Home', phone: '2025550100', address: { street_1: '10 Main St', city: 'City', state: 'CA', postal_code: '90210' } }];
  value.onShippingProfileChange({ value: 'Home' });
  assert.equal(value.form.get('contactInfo.name').value, 'Home', 'Saved profile loads without a rendered dropdown ViewChild');
  assert.equal(value.form.get('contactInfo.shippingAddress').value, '10 Main St');
  value = page();
  const stale = new rx.Subject();
  value.storeService.getPrintOnDemandOptions = () => stale;
  value.refreshPodAvailability();
  await delay(300);
  value.form.get('contactInfo.countryCode').setValue('CA');
  value.storeService.getPrintOnDemandOptions = (_, item, country) => rx.of(response(item, country, null));
  value.refreshPodAvailability();
  stale.next(response('pod', 'GB'));
  stale.complete();
  assert.equal(value.podAvailability, 'checking', 'Stale country response cannot enable payment');
  await delay(300);
  assert.equal(value.podAvailability, 'unavailable');
  value.storeService.getPrintOnDemandOptions = () => rx.throwError(() => new Error('offline'));
  value.refreshPodAvailability(true);
  await delay(300);
  assert.equal(value.podAvailability, 'error');
  assert.equal(value.podCheckoutBlocked(), true);
  value.form.get('products').at(0).get('isSelected').setValue(false);
  value.refreshPodAvailability();
  assert.equal(value.podCheckoutBlocked(), false, 'Deselecting the POD item clears its gate');
  value.ngOnDestroy();
  value = page([]);
  value.cartProducts = [{ storefront_id: 'store', storefront_item_id: 'pod', quantity: 1, attributes: [], temp_id: 'line' }];
  value.checkoutFormChanges = value.form.valueChanges.subscribe(() => {
    value.validationOnShippingRequirements();
    value.refreshPodAvailability();
  });
  value.setFormData([{ storefront_item_id: 'pod', name: 'T-shirt', price: 25, print_on_demand: { variants: { printful: '123' } } }]);
  await delay(300);
  assert.equal(value.podAvailability, 'available', 'Fresh product metadata identifies POD even when the cart predates it');
  value.form.get('products').at(0).get('quantity').setValue(2);
  assert.equal(value.podAvailability, 'checking', 'Quantity changes propagate through the FormArray and recheck availability');
  value.ngOnDestroy();
  value = page([
    { storefront_item_id: 'local', name: 'Local', isSelected: true, isPrintOnDemand: false, quantity: 1 },
    { storefront_item_id: 'pod', name: 'T-shirt', isSelected: true, isPrintOnDemand: true, quantity: 1 },
    { storefront_item_id: 'pod2', name: 'Mug', isSelected: true, isPrintOnDemand: true, quantity: 1 }
  ]);
  const checked = [];
  value.storeService.getPrintOnDemandOptions = (_, item, country) => { checked.push(item); return rx.of(response(item, country, item === 'pod2' ? null : 'printful')); };
  value.refreshPodAvailability();
  await delay(300);
  assert.deepEqual(checked.sort(), ['pod', 'pod2']);
  assert.equal(value.podCheckoutBlocked(), true, 'One unavailable POD item blocks a mixed cart');
  value.ngOnDestroy();
  console.log('POD checkout regression checks passed: international validation, request contract, legacy carts, cancellation, failure gating and retry.');
})().catch(error => { console.error(error); process.exitCode = 1; });
