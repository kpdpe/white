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
const detailItem={storefront_item_id:'product-0',storefront_id:'fixture-0',name:'Relief Hoodie (Unisex)',price:60,description:'Warm, durable pullover hoodie supporting community relief.',image_url:'/assets/images/event-sideimage.png',has_attributes:true,manage_inventory:true,storefront_item_attributes:[{name:'Size',storefront_item_attribute_id:'size',fields:[{label:'Medium',available:true,description:'Medium hoodie'},{label:'Large',available:true,description:'Large hoodie'}]}],inventory_field_items:[{key_values:[{key:'Size',value:'Medium'}],number_on_hand:10},{key_values:[{key:'Size',value:'Large'}],number_on_hand:0}]};
const errors = [];
const results = [];
let browser;
(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const origin = 'http://127.0.0.1:' + server.address().port;
  browser = await chromium.launch({ channel: 'msedge', headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  await context.route('**/*', async route => {
    const url = new URL(route.request().url());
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
      else if(url.pathname.endsWith('/storeitems/product-0')) data=detailItem;
      else if(url.pathname.endsWith('/stores/fixture-0')) data={storefront:{storefront_id:'fixture-0',name:'Relief Merch Store'}};
      else if(url.pathname.includes('/storeitems/store/')) { if(apiError)return route.fulfill({status:503,contentType:'application/json',body:'{}'}); data=scenario==='zero'?[]:events.map((e,i)=>({...e,storefront_item_id:'product-'+i,name:i===2?'Relief Hoodie with a deliberately long product name':('Relief Product '+(i+1)),price:20+i})); }
      else if(url.pathname.endsWith('/classes')) data=events.slice(0,5).map((e,i)=>({...e,description:e.description.repeat(3),class_id:e.event_id,display:true,start_date:e.event_datetime,end_date:'2028-01-01',class_start_time:e.event_datetime,schedule:{frequency:'weekly',by_day:['Monday']},campaign_id:'qa-campaign',instructor:'QA instructor'}));
      else if(url.pathname.endsWith('/stores')) data={storefronts:events.slice(0,5).map(e=>({...e,description:e.description.repeat(3),storefront_id:e.event_id,campaign_id:'qa-campaign'}))};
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
  const entry=origin+'/shop/products/fixture-0/detail/product-0?organizationid=fixture-org&qrcode_id=qa-track';
  await page.goto(entry);
  await page.locator('.product-detail-layout').waitFor();
  await require('./assert-inner-channel-branding.cjs')(page,'app-new-productdetail','.detail-store','.detail-content','.add-cart,.continue-shopping');
  for(const width of [375,768,1024,1440]) {
    await page.setViewportSize({width,height:1000});
    await page.screenshot({path:path.join(evidence,'product-detail-'+width+'.png'),fullPage:true});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow '+width);
  }
  assert.equal(await page.getByRole('button',{name:'Decrease quantity'}).isDisabled(),true);
  await page.getByRole('button',{name:'Add to Cart',exact:true}).click();
  await page.getByText('Please select Size',{exact:true}).waitFor();
  await page.getByText('Large',{exact:true}).click();
  assert.equal(await page.getByRole('button',{name:'Out of stock',exact:true}).isDisabled(),true);
  await page.getByText('Medium',{exact:true}).click();
  await page.getByRole('button',{name:'Increase quantity'}).click();
  assert.equal(await page.getByRole('spinbutton',{name:'Quantity'}).inputValue(),'2');
  await page.getByRole('button',{name:'Add to Cart',exact:true}).click();
  const carts=await page.evaluate(()=>Object.values(localStorage).map(value=>{try{return JSON.parse(value);}catch{return null;}}).filter(value=>value?.products));
  if(!carts.length) console.log(await page.evaluate(()=>({errors:[...document.querySelectorAll('.text-danger,.detail-error,.stock-message,.swal2-container')].map(e=>e.textContent),form:document.querySelector('form').className,invalid:[...document.querySelectorAll('.ng-invalid')].map(e=>({tag:e.tagName,cls:e.className,value:e.value})),storage:Object.keys(localStorage)})));
  assert.equal(carts.length,1);
  assert.equal(carts[0].products[0].quantity,2);
  assert.equal(carts[0].products[0].price,60);
  assert.equal(carts[0].products[0].attributes[0].selectedData.label,'Medium');
  assert.equal((await page.locator('.detail-cart span').innerText()).trim(),'1');
  assert.match(await page.locator('.checkout-link').getAttribute('href'),/shop\/store\/checkout/);
  assert.match(await page.locator('.checkout-link').getAttribute('href'),/qrcode_id=qa-track/);
  await page.getByRole('button',{name:'Continue shopping'}).click();
  await page.waitForURL(/products\/fixture-0\?/);
  detailItem.has_attributes=false;detailItem.manage_inventory=false;detailItem.image_url='';
  await page.goto(entry);await page.locator('.product-detail-layout').waitFor();
  assert.equal(await page.locator('.attribute-box-production-option').count(),0);
  assert.equal(await page.locator('.detail-image > i').count(),1);
  assert.equal(await page.getByRole('button',{name:'Add to Cart',exact:true}).isEnabled(),true);
  assert.deepEqual(errors,[]);
  results.push('Product detail: four responsive widths, quantity controls, required options, sold-out variant, cart quantity/price/attributes and count, checkout and shopping links; no runtime errors.');
  console.log(results.join('\n'));
  fs.writeFileSync(path.join(evidence,'product-detail-results.json'),JSON.stringify({results,errors},null,2));
})().catch(error=>{console.error(error);process.exitCode=1;}).finally(async()=>{await browser?.close();server.close();});
