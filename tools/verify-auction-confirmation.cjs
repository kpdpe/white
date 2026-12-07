/* Isolated browser fixtures: never sends API traffic, payments, or messages. */
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = path.resolve(__dirname, '..');
const dist = path.join(root, 'dist/createjustice/browser');
const evidence = process.env.EVENTS_EVIDENCE_DIR || path.join(root, 'artifacts/auction-confirmation');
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
  orderKind='sponsor'; packages[0].event_type='auction';
  await page.goto(origin+'/checkout/payment/auction/qa-order?organizationid=fixture-org');
  await page.waitForURL('**/auction/sponsorship-order/qa-order?organizationid=fixture-org');
  await page.getByRole('heading',{name:'Your order has been completed!',exact:true}).waitFor();
  assert.match(await page.locator('main.order-main').innerText(),/Auction Sponsorship Package/);
  assert.equal(await page.getByRole('link',{name:'Back to events',exact:false}).count(),0);
  assert.equal(await page.getByRole('link',{name:'Back to auctions',exact:false}).getAttribute('href'),'/auction?organizationid=fixture-org');
  await page.reload();
  await page.getByText('Auction Sponsorship Package',{exact:true}).waitFor();
  for(const width of [375,1440]){
    await page.setViewportSize({width,height:1000});
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Overflow '+width);
    await page.screenshot({path:path.join(evidence,'auction-confirmation-'+width+'.png'),fullPage:true});
  }
  await page.getByRole('link',{name:'Back to auctions',exact:false}).click();
  await page.waitForURL('**/auction?organizationid=fixture-org');
  orderStatus='Pending';
  await page.goto(origin+'/auction/sponsorship-order/qa-order?organizationid=fixture-org');
  await page.getByRole('heading',{name:'Order status: Pending',exact:true}).waitFor();
  orderFailure=true;await page.reload();
  await page.getByRole('heading',{name:'We couldn’t load this order.',exact:true}).waitFor();
  assert.equal(await page.getByRole('link',{name:'Back to auctions',exact:false}).getAttribute('href'),'/auction?organizationid=fixture-org');
  orderFailure=false;orderStatus='Paid';packages[0].event_type='ticket';
  await page.goto(origin+'/event/event-order/qa-order?organizationid=fixture-org');
  await page.getByText('Event Sponsorship Package',{exact:true}).waitFor();
  assert.equal(await page.getByRole('link',{name:'Back to events',exact:false}).getAttribute('href'),'/event?organizationid=fixture-org');
  orderKind='ticket';await page.reload();
  await page.getByRole('button',{name:'View / Print Tickets',exact:false}).waitFor();
  assert.equal(await page.getByText('Auction Sponsorship Package',{exact:true}).count(),0);
  assert.deepEqual(errors,[]);
  console.log('PASS: paid auction redirect, sponsorship labels, refresh, return navigation, mobile/desktop layout, pending/error states, event sponsorship and event ticket regressions.');
})().catch(error=>{console.error(error);process.exitCode=1;}).finally(async()=>{await browser?.close();server.close();});

