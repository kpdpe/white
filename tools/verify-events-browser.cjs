/* Isolated browser fixtures: never sends API traffic, payments, or messages. */
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = path.resolve(__dirname, '..');
const dist = path.join(root, 'dist/createjustice/browser');
const evidence = process.env.EVENTS_EVIDENCE_DIR || path.join(root, 'artifacts/events-makeover');
fs.mkdirSync(evidence, { recursive: true });
const mime = { '.js': 'application/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.woff': 'font/woff' };
const server = http.createServer((req, res) => {
  const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  let file = path.resolve(dist, '.' + pathname);
  if (!file.startsWith(dist + path.sep) && file !== dist) { res.writeHead(403).end(); return; }
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(dist, 'index.html');
  res.setHeader('Content-Type', mime[path.extname(file)] || 'application/octet-stream');
  fs.createReadStream(file).pipe(res);
});
const channels = ['campaign', 'event', 'raffle', 'auction', 'class', 'store'];
const profile = { organization_id: 'fixture-org', organization_display_name: 'Browser QA Organization', account_type: 'organization',
  organization_logo: '', geo_info: { time_zone_name: 'America/Los_Angeles' },
  available_services: channels.map(Key => ({ Key, Value: true })),
  available_service_info: channels.map(name => ({ name, available: true, banner_title: name === 'event' ? 'Events' : name, banner_icon: '/assets/images/Newui-image/events.webp' })),
  storefronts: [{ storefront_id: 'fixture-store', open: true }], personalization_settings: { selected_footer_layout: 'Default', footer_columns: {} } };
const events = Array.from({ length: 15 }, (_, index) => ({ event_id: 'fixture-' + index, open: true,
  name: index === 2 ? 'Browser QA event with a deliberately long title to verify wrapping and action placement' : 'Browser QA Event ' + (index + 1),
  description: 'Isolated test data for responsive layout, event discovery, and purchase navigation. No real event or purchase is represented. '.repeat(index === 2 ? 12 : 1),
  event_datetime: '2027-05-' + String(10 + index).padStart(2, '0') + 'T18:00:00Z',
  event_end_datetime: index === 3 ? null : '2027-05-' + String(10 + index).padStart(2, '0') + 'T21:00:00Z',
  image_url: index === 1 ? '' : '/assets/images/event-sideimage.png',
  location_name: index === 3 ? '' : 'QA venue', location: index === 3 ? {} : { city: index % 2 ? 'Irvine' : 'Tustin', state: 'CA' },
  campaign_name: 'QA campaign', recurring_settings: null }));
let scenario = 'many';
let apiError = false;
let checkoutRequest = null;
let orderStatus = 'Paid';
let orderFailure = false;
let failCheckout = true;
let paymentRequestBody=null;
let failPayment=true;
let orderKind='mixed';
const stripeFixture=`window.Stripe=function(){return {_registerWrapper(){},registerAppInfo(){},elements(){return {create(kind){return {mount(host){const el=typeof host==='string'?document.querySelector(host):host;el.textContent='Secure '+kind+' fixture';},on(event,callback){if(event==='change')callback({complete:true});},destroy(){}};}};},paymentRequest(){return {canMakePayment:async()=>null};},createPaymentMethod:async()=>({paymentMethod:{id:'pm_browser_fixture'}}),handleCardAction:async()=>({paymentIntent:{id:'pi_browser_fixture'}})};};`;
const ticket = { ticket_type_id: 'qa-ticket', event_id: 'fixture-0', available: true, name: 'QA admission', price: 10, quantity_available: 10, number_on_hand: 10, min_allowed: 1, max_allowed: 10, has_price_categories: false, eventDetail: events[0] };
const packages = [{ sponsorship_package_id: 'fixture-package', event_id: 'fixture-0', event_type: 'ticket', name: 'QA Silver Sponsor', description: 'Fixture package', price: 100, included_admissions: 4, benefits: ['Recognition at the event'], available: true, quantity_available: 2, quantity_remaining: 2 }, { sponsorship_package_id: 'sold-out', event_id: 'fixture-0', event_type: 'ticket', name: 'QA Sold-out Sponsor', price: 200, available: false, quantity_available: 2, quantity_remaining: 0 }];
const errors = [];
const results = [];
let browser;
(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const origin = process.env.EVENTS_TEST_ORIGIN || 'http://127.0.0.1:' + server.address().port;
  browser = await chromium.launch({ channel: 'msedge', headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  await context.route('**/*', async route => {
    const url = new URL(route.request().url());if(process.env.FEATURED_LAYOUT_CHECK && ['cdn.jsdelivr.net','fonts.gstatic.com','cdn.syncfusion.com'].includes(url.hostname) && route.request().method()==='GET') return route.continue();
    if(url.hostname === 'fonts.googleapis.com') return route.fulfill({contentType:'text/css',body:''});
    if (url.origin === origin) return route.continue();
    if(url.hostname === 'js.stripe.com') return route.fulfill({contentType:'application/javascript',body:stripeFixture});
    if (['stage.givenow.gogiveanywhere.com','givenow.gogiveanywhere.com'].includes(url.hostname)) return route.fulfill({ contentType: 'text/html', body: '<h1>Fixture payment form</h1><p>No real payment is made.</p>' });
    if (url.hostname === 'cdnjs.cloudflare.com' && url.pathname.includes('/jquery/')) {
      return route.fulfill({ contentType: 'application/javascript', path: path.join(root, 'node_modules/jquery/dist/jquery.min.js') });
    }
    if (url.hostname === 'cdn.jsdelivr.net' && url.pathname.includes('/bootstrap-icons@') && process.env.EVENTS_ICON_FIXTURE) {
      const relative = url.pathname.includes('/fonts/') ? 'fonts/' + path.basename(url.pathname) : 'bootstrap-icons.css';
      return route.fulfill({ path: path.join(process.env.EVENTS_ICON_FIXTURE, relative) });
    }
    if (url.hostname === 'api.gogiveanywhere.com') {
      let data = [];
      if (url.pathname.endsWith('/give/onetime')) { paymentRequestBody=route.request().postDataJSON(); data=failPayment?{status:'failed'}:{status:'succeeded'}; }
      else if(url.pathname.includes('/coverfees/')) data={charge_card_fee:{per_transaction_percent:2.9,per_transaction_amount:.3},transaction_type_fee:{per_transaction_percent:4}};
      else if (url.pathname.endsWith('/dashboard/info')) data = profile;
      else if (url.pathname.endsWith('/sponsorship/packages')) data = packages;
      else if (url.pathname.endsWith('/tickets')) {
        if (apiError) return route.fulfill({ status: 503, contentType: 'application/json', body: '{}' });
        data = scenario === 'zero' ? [] : scenario === 'one' ? [events[0]] : events;
      } else if (url.pathname.endsWith('/tickettypes')) data = url.pathname.includes('fixture-2/') ? [] : [ticket];
      else if (url.pathname.endsWith('/checkout/items')) data = [{ticket_type: ticket, ticket_event: events[0]}];
      else if (url.pathname.endsWith('/ticket/event/checkout')) {
        checkoutRequest = route.request().postDataJSON();
        return route.fulfill({ status: failCheckout ? 503 : 200, contentType: 'application/json', body: JSON.stringify(failCheckout ? { message: 'QA checkout failure' } : { ticket_order_id: 'qa-order' }) });
       } else if (url.pathname.endsWith('/ticket/event/order/qa-order')) {
        if (orderFailure) return route.fulfill({ status: 503, contentType: 'application/json', body: '{}' });
        data = { owner: 'QA Organization', owner_id: 'fixture-org', order: { order_number: 'QA-123', date: '2026-10-15T21:34:00Z', status_state: orderStatus, email: 'qa@example.test', total_amount: 120, sponsorship_purchase: { sponsorship_package_id: 'fixture-package', event_id: 'fixture-0', package_name: 'QA Silver Sponsor', quantity: 1, unit_price: 100, base_amount: 100, included_admissions: 4 } }, purchased_items: [{ quantity: 2, price: 10, ticket_type: ticket, ticket_event: events[0], tickets: { '1': { ticket_number: 'QA-TICKET', ticket_url: 'https://tickets.example.test/qa.pdf' } } }] };
      }
      if (url.pathname.endsWith('/ticket/event/order/qa-order') && orderKind !== 'mixed') {
        if(orderKind === 'ticket') { delete data.order.sponsorship_purchase; data.order.total_amount=20; }
        if(orderKind === 'sponsor') { data.purchased_items=[]; data.order.total_amount=100; }
      }
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(data) });
    }
    return route.abort();
  });
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  if (process.env.CART_MATRIX) return await require('./checkout-matrix.cjs')({page, origin, events, ticket, packages, evidence, errors});
  const entry = origin + '/event/fixture-0?organizationid=fixture-org&qrcode_id=qa-track';
  await page.goto(entry);
  if(process.env.FEATURED_SWITCH_ONLY) {
    const featured=page.locator('.event-card.featured');
    const toggle=featured.getByRole('button',{name:'View Details',exact:true});
    await toggle.waitFor();
    assert.equal(await toggle.getAttribute('aria-expanded'),'false');
    await toggle.click();
    assert.equal(await toggle.getAttribute('aria-expanded'),'true');
    await page.locator('.events-grid h3 a').first().click();
    await page.waitForURL('**/event/fixture-1?**');
    await toggle.waitFor();
    assert.equal(await toggle.getAttribute('aria-expanded'),'false');
    assert.equal(await featured.locator('.full-details').count(),0);
    await toggle.click();
    await page.locator('.events-grid .event-media a').first().click();
    await page.waitForURL('**/event/fixture-0?**');
    await toggle.waitFor();
    assert.equal(await toggle.getAttribute('aria-expanded'),'false');
    await page.goto(entry+'#event-information');
    await toggle.waitFor();
    assert.equal(await toggle.getAttribute('aria-expanded'),'false');
    await toggle.click();
    assert.equal(await toggle.getAttribute('aria-expanded'),'true');
    assert.deepEqual(errors,[]);
    console.log('PASS: event title/image switches and legacy fragment load stay collapsed; explicit View Details opens details.');
    return;
  }
  if(process.env.FEATURED_LAYOUT_CHECK) await require('./check-featured-layout.cjs')(page, 'event', entry, events[0], evidence);
  if(process.env.FEATURED_LAYOUT_ONLY) return;

  await page.locator('.events-grid app-event-card').first().waitFor();
  await page.getByText('Checking tickets…', { exact: true }).waitFor({ state: 'hidden' }).catch(() => {});
  assert.equal(await page.locator('.events-hero .organization-label').innerText(), profile.organization_display_name);
  assert.equal(await page.locator('.events-hero h1').innerText(), 'Events');
  assert.equal(await page.locator('.events-grid app-event-card').count(), 6);
  assert.equal(await page.getByRole('link', { name: 'Purchase Package', exact: true }).count(), 1);
  assert.equal(await page.getByText('Tickets unavailable', { exact: true }).count(), 1);
  results.push('Six-card grid, selected featured event, conditional sponsor and unavailable tickets');
  for (const width of [320, 375, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.screenshot({ path: path.join(evidence, 'events-' + width + '.png'), fullPage: true });
    const layout = await page.evaluate(() => ({ width: innerWidth, scroll: document.documentElement.scrollWidth,
      columns: getComputedStyle(document.querySelector('.events-grid')).gridTemplateColumns.split(' ').length }));
    if (layout.scroll > width + 1) console.log(await page.evaluate(() => [...document.querySelectorAll('body *')]
      .filter(element => element.getBoundingClientRect().right > innerWidth + 1)
      .map(element => ({ tag: element.tagName, class: element.className, right: element.getBoundingClientRect().right, width: element.getBoundingClientRect().width, display: getComputedStyle(element).display })).slice(0, 25)));
    assert.ok(layout.scroll <= width + 1, 'Horizontal overflow at ' + width + ': ' + layout.scroll);
    assert.equal(layout.columns, width < 640 ? 1 : width < 1024 ? 2 : 3);
    results.push(width + 'px: no horizontal overflow; ' + layout.columns + ' columns');
  }
  for (const width of [1440, 375]) {
    await page.setViewportSize({width,height:1000});
    const card = page.locator('.events-grid app-event-card').first();
    const toggle = card.locator('.tile-share-trigger');
    await toggle.click();
    assert.equal(await page.locator('.tile-share-grid button:visible').count(), 9);
    await page.getByRole('dialog').getByRole('button', {name:'Share on Facebook',exact:true}).focus();
    await page.keyboard.press('Tab');
    assert.equal(await page.getByRole('dialog').getByRole('button', {name:'Share on Instagram',exact:true}).evaluate(el => el === document.activeElement), true);
    await page.keyboard.press('Escape');
    assert.equal(await toggle.getAttribute('aria-expanded'), 'false');
    assert.ok(await toggle.evaluate(el => el === document.activeElement));
  }
  results.push('Header sharing popover exposes all providers on desktop/mobile with keyboard access');
  const mediaHeights = await page.locator('.events-grid .event-media').evaluateAll(elements => elements.map(el => el.getBoundingClientRect().height));
  assert.ok(Math.max(...mediaHeights) - Math.min(...mediaHeights) <= 1, 'Missing-image fallback matches image height');
  const search = page.getByRole('searchbox', { name: 'Search events' });
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  assert.match(await page.locator('.pagination-row').innerText(), /Page 2 of 3/);
  await search.fill('Event 15');
  assert.equal(await page.locator('.events-grid app-event-card').count(), 1);
  assert.match(await page.locator('.pagination-row').innerText(), /Showing 1–1 of 1/);
  await page.getByRole('combobox', { name: 'Location', exact: true }).selectOption('Irvine, CA');
  assert.equal(await page.locator('.events-grid app-event-card').count(), 0);
  await page.getByRole('button', { name: 'Clear filters' }).click();
  assert.equal(await page.locator('.events-grid app-event-card').count(), 6);
  results.push('Paging, full-response search, intersecting location filter, reset and no-match state');
  assert.equal(await page.locator('.event-card.featured .event-media img').evaluate(el => getComputedStyle(el).objectFit), 'cover');
  assert.equal(await page.locator('.events-grid .event-summary').first().evaluate(el => getComputedStyle(el).webkitLineClamp), '3');
  const featured = page.locator('app-event-card').first();
  const ticketUrl = await featured.getByRole('link', { name: 'Get Tickets', exact: true }).getAttribute('href');
  const sponsorUrl = await featured.getByRole('link', { name: 'Purchase Package', exact: true }).getAttribute('href');
  assert.match(ticketUrl, /\/event\/eventdetail\/fixture-0/); assert.match(ticketUrl, /qrcode_id=qa-track/);
  assert.match(sponsorUrl, /\/event\/package-purchase\/fixture-0/); assert.match(sponsorUrl, /organizationid=fixture-org/);
  results.push('Ticket and sponsorship links retain event, organization and tracking context');
  await page.setViewportSize({ width: 375, height: 850 });
  assert.equal(await featured.locator('.share-options button:visible').count(), 9);
  await page.evaluate(() => { window.open = url => { window.__sharedUrl = url; return null; }; });
  await featured.getByRole('button', { name: 'Share on Facebook', exact: true }).click();
  assert.match(await page.evaluate(() => window.__sharedUrl), /fixture-0/);
  results.push('All eight share providers plus copy-link visible in one row; correct event URL');
  await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { configurable: true,
    value: { writeText: async value => { window.__copiedUrl = value; } } }));
  await featured.getByRole('button', { name: 'Copy event link', exact: true }).click();
  assert.match(await page.evaluate(() => window.__copiedUrl), /fixture-0/);
  await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { configurable: true,
    value: { writeText: async () => { throw new Error('Clipboard denied for QA'); } } }));
  await featured.getByRole('button', { name: 'Copy event link', exact: true }).click();
  await page.getByRole('textbox', { name: 'Event link', exact: true }).waitFor();
  assert.match(await page.getByRole('textbox', { name: 'Event link', exact: true }).inputValue(), /fixture-0/);
  await page.getByRole('button', { name: 'Done', exact: true }).click();
  results.push('Copy-link success and clipboard-denied selectable-link fallback');
  await featured.locator('button[aria-label="View Details"]').click();
  assert.equal(await featured.locator('details').getAttribute('open'), '');
  assert.match(await featured.locator('.full-details').innerText(), /PDT/);
  results.push('Keyboard-accessible full details and timezone formatting');
  await page.setViewportSize({width:375,height:1000});
  await page.getByRole('button', { name: 'Open navigation menu', exact: true }).waitFor({state:'visible'});
  await page.getByRole('button', { name: 'Open navigation menu', exact: true }).focus();
  await page.keyboard.press('Enter');
  assert.equal(await page.getByRole('button', { name: 'Close navigation menu', exact: true }).getAttribute('aria-expanded'), 'true');
  await page.getByRole('button', { name: 'Close navigation menu', exact: true }).press('Enter');
  results.push('Mobile tenant navigation is keyboard accessible');
  await page.locator('.events-grid app-event-card').first().getByRole('link', { name: 'View Details', exact: true }).click();
  await page.waitForURL(/event\/fixture-1/);
  await page.locator('.event-card.featured button[aria-label="View Details"]').waitFor();
  assert.equal(await page.locator('.event-card.featured button[aria-label="View Details"]').getAttribute('aria-expanded'),'false');
  assert.match(await page.locator('.event-card.featured h2').innerText(), /Event 2/);
  results.push('Card selection retains event URL and starts with details collapsed');
  await page.goto(origin + ticketUrl);
  await page.locator('app-new-event-detail app-event-metadata').waitFor();
  assert.equal(await page.locator('app-event-purchase-header').count(), 1);
  await require('./assert-inner-channel-branding.cjs')(page,'app-new-event-detail','.event-metadata i','.ticket-config','.purchase-primary,.purchase-outline,.cart-link');
  await page.getByLabel('Quantity', { exact: true }).fill('2');
  await page.getByRole('button', { name: 'Add to Cart', exact: true }).click();
  await page.goto(origin + sponsorUrl);
  await page.locator('app-package-purchase').waitFor();
  await page.locator('.package-option').first().waitFor();
  await require('./assert-inner-channel-branding.cjs')(page,'app-package-purchase','.package-title i','.package-option','.purchase-primary,.purchase-outline','borderTopColor');
  assert.equal(await page.locator('app-events-public-footer').count(), 1);
  assert.equal(await page.getByRole('button', { name: 'Sold out', exact: true }).isDisabled(), true);
  await page.getByRole('button', { name: 'Select Package', exact: true }).click();
  await page.goto(origin + '/event/ticket/checkout?organizationid=fixture-org');
  await page.getByRole('heading', { name: 'Shopping cart (2 items)', exact: true }).waitFor();
  assert.match(await page.locator('.order-summary').innerText(), /\$120.00/);
  for (const width of [320, 375, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true, 'Cart overflow at ' + width);
    await page.screenshot({ path: path.join(evidence, 'cart-' + width + '.png'), fullPage: true });
  }
  await page.getByRole('button', { name: 'Proceed to Checkout', exact: false }).click();
  await page.getByRole('button', { name: 'Continue Guest Check Out', exact: true }).click();
  await page.getByLabel('Payer name').fill('QA Buyer');
  await page.getByLabel('Sponsor name').fill('QA Sponsor');
  await page.locator('#event-checkout-email').fill('qa@example.test');
  await page.getByRole('button', { name: 'Continue to Payment', exact: true }).click();
  await page.waitForFunction(() => !document.querySelector('.payment-continue:disabled'));
  assert.equal(checkoutRequest.order_items[0].quantity, 2);
  assert.equal(checkoutRequest.sponsorship_checkouts[0].sponsorship_package_id, 'fixture-package');
  assert.equal(await page.getByRole('heading', { name: 'Shopping cart (2 items)', exact: true }).count(), 1);
  await page.screenshot({ path: path.join(evidence, 'checkout-1440.png'), fullPage: true });
  results.push('Combined cart totals, sold-out sponsorship, quantity, guest details, request contract, and failed-payment preparation retain cart');
  failCheckout = false; orderStatus = 'Pending';
  await page.getByRole('button', { name: 'Continue to Payment', exact: true }).click();
  await page.getByRole('button', {name:'Pay $128.58',exact:true}).waitFor();
  await page.waitForFunction(()=>!document.querySelector('.complete-payment:disabled'));
  assert.match(page.url(), /checkout/);
  assert.match(await page.locator('.order-summary').innerText(), /QA Silver Sponsor/);
  assert.match(await page.locator('app-order-summary .grand-total').innerText(), /128.58/);
  assert.equal(await page.getByRole('button',{name:'Back to cart',exact:true}).isEnabled(),true);
  await page.locator('input[name="coverFees"]').uncheck();
  await page.getByRole('button',{name:'Pay $120.00',exact:true}).waitFor();
  assert.match(await page.locator('app-order-summary .grand-total').innerText(), /120.00/);
  await page.locator('input[name="coverFees"]').check();
  const paymentHref = await page.getByRole('link', { name: 'Open payment recovery in a new tab' }).getAttribute('href');
  assert.equal(new URL(paymentHref).searchParams.get('orderid'), 'qa-order');
  await page.reload();
  await page.getByRole('button', {name:'Pay $128.58',exact:true}).waitFor();
  await page.waitForFunction(()=>!document.querySelector('.complete-payment:disabled'));
  for (const kind of ['ticket','sponsor','mixed']) {
    orderKind=kind; await page.reload();
    await page.getByRole('button',{name:kind==='ticket'?'Pay $21.68':kind==='sponsor'?'Pay $107.20':'Pay $128.58',exact:true}).waitFor();
    assert.equal(await page.locator('.summary-item').count(),kind==='mixed'?2:1);
  }
  await page.getByRole('button',{name:'Back to cart',exact:true}).click();
  await page.getByRole('heading',{name:'Shopping cart (2 items)',exact:true}).waitFor();
  await page.getByRole('button',{name:'Proceed to Checkout',exact:false}).click();
  await page.getByRole('button',{name:'Continue Guest Check Out',exact:true}).click();
  await page.getByLabel('Payer name').fill('QA Buyer');
  await page.getByLabel('Sponsor name').fill('QA Sponsor');
  await page.locator('#event-checkout-email').fill('qa@example.test');
  await page.getByRole('button',{name:'Continue to Payment',exact:true}).click();
  await page.getByRole('button',{name:'Pay $128.58',exact:true}).waitFor();
  for (const width of [320, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    await page.evaluate(()=>window.scrollTo(0,0));
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(evidence, 'native-payment-' + width + '.png'), fullPage: true });
  }
  assert.equal(await page.locator('iframe[title="Secure event payment"]').count(),0);
  await page.getByLabel('Name on card').fill('QA Buyer');
  await page.getByLabel('ZIP code').fill('92612');
  await page.getByRole('button',{name:'Pay $128.58',exact:true}).click();
  await page.getByText('Your payment was not completed. Check your payment method and try again.',{exact:true}).waitFor();
  assert.equal(paymentRequestBody.payment_source_id,'pm_browser_fixture');
  assert.equal(paymentRequestBody.transaction_type,5001);
  assert.equal(paymentRequestBody.transaction_type_id,'qa-order');
  assert.equal(paymentRequestBody.payer_cover_amount,8.58);
  assert.equal(paymentRequestBody.card,null);
  failPayment=false;
  await page.getByRole('button',{name:'Pay $128.58',exact:true}).click();
  await page.getByRole('heading',{name:'Checking your payment status',exact:true}).waitFor();
  assert.equal(await page.getByRole('button',{name:'Back to cart',exact:true}).isEnabled(), false);
  assert.equal(await page.locator('.new-card').isVisible(),false);
  assert.equal(await page.getByRole('link',{name:'Open payment recovery in a new tab'}).count(),0);
  assert.match(page.url(),/checkout/);
  orderStatus = 'Paid';
  await page.waitForURL('**/event/event-order/qa-order?organizationid=fixture-org');
  assert.match(await page.locator('[aria-label="Purchase progress"] [aria-current="step"]').innerText(), /4.*Confirmation/s);
  assert.equal(await page.locator('[aria-label="Purchase progress"] .done').count(), 3);
  results.push('Native payment handles decline/retry, submits tokenized card and fees, resumes after reload, and advances only after the order API returns Paid');
  await page.getByRole('heading', { name: 'Your order has been completed!' }).waitFor();
  assert.match(await page.locator('app-event-order-confirmation').innerText(), /QA Silver Sponsor/);
  for (const width of [320, 375, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true, 'Confirmation overflow at ' + width);
    await page.screenshot({ path: path.join(evidence, 'order-' + width + '.png'), fullPage: true });
  }
  await page.getByRole('button', { name: 'View / Print Tickets', exact: false }).click();
  assert.equal(await page.getByRole('link', { name: /QA-TICKET/ }).getAttribute('href'), 'https://tickets.example.test/qa.pdf');
  await page.getByRole('button', { name: 'View Sponsorship Details', exact: false }).click();
  assert.match(await page.locator('#sponsorship-details').innerText(), /Recognition at the event/);
  const calendarDownload = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Add to Calendar', exact: false }).click();
  assert.equal((await calendarDownload).suggestedFilename(), 'giveanywhere-events.ics');
  await page.getByRole('button', { name: 'Share This Event', exact: false }).click();
  await page.locator('#order-sharing app-event-share').waitFor();
  orderStatus = 'Pending'; await page.reload();
  await page.getByRole('heading', { name: 'Order status: Pending' }).waitFor();
  await page.getByRole('button', { name: 'View / Print Tickets', exact: false }).click();
  assert.equal(await page.getByRole('link', { name: /QA-TICKET/ }).count(), 0);
  assert.match(await page.locator('[aria-label="Purchase progress"] [aria-current="step"]').innerText(), /3.*Checkout & payment/s);
  orderFailure = true; await page.reload(); await page.getByRole('heading', { name: 'We couldn’t load this order.' }).waitFor();
  orderFailure = false; orderStatus = 'Paid'; await page.getByRole('button', { name: 'Try again', exact: true }).click();
  await page.getByRole('heading', { name: 'Your order has been completed!' }).waitFor();
  results.push('Confirmation responsive at five widths; paid-only ticket links, sponsorship details, calendar download, sharing, pending status, and error retry');
  await page.goto(origin + '/event/ticket/checkout?organizationid=fixture-org');
  await page.getByRole('heading', { name: 'Your event cart is empty.' }).waitFor();
  await page.goto(origin + ticketUrl);
  await page.getByLabel('Quantity', { exact: true }).fill('1');
  await page.getByRole('button', { name: 'Add to Cart', exact: true }).click();
  await page.goto(origin + '/event/ticket/checkout?organizationid=fixture-org');
  await page.getByRole('button', { name: 'Clear cart', exact: true }).click();
  await page.locator('.clear-prompt').getByRole('button', { name: 'Clear cart', exact: true }).click();
  await page.getByRole('heading', { name: 'Your event cart is empty.' }).waitFor();
  results.push('Confirmation displays returned order and sponsorship; explicit clear-cart confirmation works');
  for (const routePath of ['/event/eventdetail/fixture-0', '/event/package-purchase/fixture-0']) {
    await page.goto(origin + routePath + '?organizationid=fixture-org');
    await page.locator('.selection-panel').waitFor();
    for (const width of [320, 768, 1440]) {
      await page.setViewportSize({ width, height: 1000 });
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true, routePath + ' overflow ' + width);
      await page.screenshot({ path: path.join(evidence, (routePath.includes('package') ? 'sponsor-' : 'tickets-') + width + '.png'), fullPage: true });
    }
  }
  results.push('Ticket and sponsorship selection responsive at 320, 768, and 1440 pixels');
  await page.goto(entry);
  scenario = 'one'; await page.reload(); await page.locator('.event-card.featured').waitFor();
  assert.equal(await page.locator('.events-grid app-event-card').count(), 0);
  scenario = 'zero'; await page.reload(); await page.getByRole('heading', { name: 'No upcoming events' }).waitFor();
  assert.equal(await page.locator('app-event-card').count(), 0);
  scenario = 'many'; apiError = true; await page.reload(); await page.getByRole('alert').waitFor();
  apiError = false; await page.getByRole('button', { name: 'Try again', exact: true }).click();
  await page.locator('.events-grid app-event-card').first().waitFor();
  results.push('Zero/one/many events and API error/retry');
  await page.goto(entry + '&embedded=1'); await page.locator('.event-card.featured').waitFor();
  assert.equal(await page.locator('.events-grid').count(), 0);
  assert.equal(await page.locator('footer:visible').count(), 0);
  results.push('Embedded view hides listing and footer');
  assert.deepEqual(errors, [], 'Browser runtime errors');
  fs.writeFileSync(path.join(evidence, 'browser-results.json'), JSON.stringify({ results, errors, fixtureOnly: true }, null, 2));
  const oldFailure = path.join(evidence, 'browser-failure.json');
  if (fs.existsSync(oldFailure)) fs.unlinkSync(oldFailure);
  console.log(results.join('\n'));
})().catch(error => { console.error(error); fs.writeFileSync(path.join(evidence, 'browser-failure.json'), JSON.stringify({ error: String(error), errors, results }, null, 2)); process.exitCode = 1; })
  .finally(async () => { await browser?.close(); server.close(); });
