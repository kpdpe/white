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
const detailItem={require_shipping_address:true,storefront_item_id:'product-0',storefront_id:'fixture-0',name:'Relief Hoodie (Unisex)',price:60,description:'Warm, durable pullover hoodie supporting community relief.',image_url:'/assets/images/event-sideimage.png',has_attributes:true,manage_inventory:true,storefront_item_attributes:[{name:'Size',storefront_item_attribute_id:'size',fields:[{label:'Medium',available:true,description:'Medium hoodie'},{label:'Large',available:true,description:'Large hoodie'}]}],inventory_field_items:[{key_values:[{key:'Size',value:'Medium'}],number_on_hand:10},{key_values:[{key:'Size',value:'Large'}],number_on_hand:0}]};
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
      else if (url.pathname.endsWith('/user/qa-buyer/profile')) data={
        first_name:'Alex',last_name:'Rivera',email:'alex@example.test',
        shipping_addresses:[{name:'Alex Rivera', address:{street_1:'123 Main Street',city:'Dallas',state:'Texas',postal_code:'75201',country_code:'US'}}]
      };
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
      else if(url.pathname.endsWith('/store/checkout')) {
        checkoutRequest = route.request().postDataJSON();
        return route.fulfill({status:503, contentType:'application/json', body:JSON.stringify({message:'Fixture retry'})});
      }
      else if(url.pathname.endsWith('/store/checkout/items')) data=[detailItem];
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
  await context.addInitScript(() => localStorage.setItem('ProductCart',JSON.stringify({organization_id:'fixture-org',products:[{storefront_item_id:'product-0',storefront_id:'fixture-0',name:'Relief Hoodie (Unisex)',price:60,quantity:1,temp_id:'qa-cart',attributes:[{name:'Size',storefront_item_attribute_id:'size',selectedData:{label:'Medium'}}]}]})));
  await page.goto(origin+'/shop/store/checkout?organizationid=fixture-org&qrcode_id=qa-track');
  await page.locator('.cart-summary').waitFor();
  assert.match(await page.locator('.cart-summary').innerText(),/\$60.00/);
  await page.getByRole('button',{name:'Increase quantity for Relief Hoodie (Unisex)',exact:true}).click();
  assert.match(await page.locator('.cart-summary').innerText(),/\$120.00/);
  await page.getByRole('button',{name:'Decrease quantity for Relief Hoodie (Unisex)',exact:true}).click();
  assert.equal(await page.getByRole('button',{name:'Decrease quantity for Relief Hoodie (Unisex)',exact:true}).isDisabled(),true);
  await page.getByRole('checkbox',{name:'Include Relief Hoodie (Unisex) in checkout'}).uncheck();
  assert.match(await page.locator('.cart-summary').innerText(),/\$0.00/);
  await page.getByRole('checkbox',{name:'Include Relief Hoodie (Unisex) in checkout'}).check();
  await page.getByRole('button',{name:'Continue as guest',exact:true}).click();
  await page.getByText('Contact Information',{exact:true}).waitFor();
  const pay = page.locator('.cart-summary .primary');
  await pay.click();
  await page.locator('input[formcontrolname=firstName]:focus').waitFor({timeout:3000});
  for (const [key,value] of Object.entries({firstName:'Alex',lastName:'Rivera',email:'alex@example.test',shippingAddress:'123 Main Street',city:'Dallas',zipCode:'75201'})) {
    await page.locator('[formcontrolname='+key+']').fill(value);
  }
  await page.locator('select[formcontrolname=state]').selectOption('TX');
  for(const width of [375,390,768,1024,1280,1440,1920]) {
    await page.setViewportSize({width,height:1000});
    await page.evaluate(()=>{document.activeElement.blur();window.scrollTo(0,0);});
    await page.screenshot({path:path.join(evidence,'cart-'+width+'.png'),fullPage:true});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow '+width);
    assert.ok(await pay.isEnabled());
    await pay.click({trial:true});
  }
  const response = page.waitForResponse(res=>res.url().endsWith('/store/checkout'),{timeout:5000});
  await pay.click();
  await response;
  assert.equal(checkoutRequest.shipping_address.name,'Alex Rivera');
  assert.equal(checkoutRequest.shipping_address.address.country_code,'US');
  assert.equal(checkoutRequest.shipping_address.address.state,'TX');
  assert.equal(checkoutRequest.email,'alex@example.test');
  assert.equal(checkoutRequest.order_items.length,1);
  await page.locator('select[formcontrolname=countryCode]').selectOption('CA');
  await page.getByText('Province',{exact:false}).first().waitFor({timeout:3000});
  await page.locator('[formcontrolname=zipCode]').fill('12345');
  assert.ok(await page.locator('[formcontrolname=zipCode].ng-invalid').count());
  await page.locator('[formcontrolname=zipCode]').fill('M5V 2T6');
  assert.ok(await page.locator('[formcontrolname=zipCode].ng-valid').count());
  await page.getByRole('checkbox',{name:'Include Relief Hoodie (Unisex) in checkout'}).uncheck();
  assert.equal(await page.locator('[formcontrolname=shippingAddress]').count(),0);
  assert.ok(await pay.isDisabled());
  await page.getByRole('button',{name:'Remove Relief Hoodie (Unisex)'}).click();
  await page.getByText('Your shopping cart is empty.').waitFor({timeout:3000});
  await page.evaluate(()=>localStorage.setItem('account',btoa(JSON.stringify({id:'qa-buyer',token:{value:'fixture'}}))));
  await page.reload();
  await page.locator('.signed').waitFor({timeout:5000});
  assert.equal(await page.locator('[formcontrolname=firstName]').inputValue(),'Alex');
  assert.equal(await page.locator('[formcontrolname=lastName]').inputValue(),'Rivera');
  assert.equal(await page.locator('[formcontrolname=state]').inputValue(),'TX');
  assert.ok(await page.locator('[formcontrolname=email]').isDisabled());
  for(const width of [390,1440]){
    await page.setViewportSize({width,height:1000});
    await page.locator('.store-checkout').screenshot({path:path.join(evidence,'signed-'+width+'.png')});
  }
  await page.getByLabel('Saved shipping address').selectOption('Create Shipping Profile');
  assert.ok(await page.locator('[formcontrolname=firstName]').isEnabled());
  assert.deepEqual(errors,[]);
  console.log('PASS: seven widths, selected totals, quantity, validation focus, guest shipping, Canada, empty cart.');
})().catch(error=>{console.error(error);process.exitCode=1;}).finally(async()=>{await browser?.close();server.close();});
