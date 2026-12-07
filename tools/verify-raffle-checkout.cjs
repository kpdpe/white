/* Isolated browser fixtures: never sends API traffic, payments, or messages. */
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = path.resolve(__dirname, '..');
const dist = path.join(root, 'dist/createjustice/browser');
const evidence = process.env.RAFFLE_EVIDENCE_DIR || path.join(root, 'artifacts/raffle-checkout');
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

const channels=['campaign','event','raffle','auction','class','store'];
const profile={organization_id:'fixture-org',organization_display_name:'Raffle QA Organization',account_type:'organization',geo_info:{time_zone_name:'America/Los_Angeles'},available_services:channels.map(Key=>({Key,Value:true})),available_service_info:channels.map(name=>({name,available:true,banner_title:name,banner_icon:'/assets/images/Newui-image/events.webp'})),personalization_settings:{selected_footer_layout:'Default',footer_columns:{}}};

const stripeFixture=`window.Stripe=function(){return {_registerWrapper(){},registerAppInfo(){},elements(){return {create(kind){return {mount(host){const el=typeof host==='string'?document.querySelector(host):host;el.textContent='Secure '+kind+' fixture';},on(event,callback){if(event==='change')callback({complete:true});},destroy(){}};}};},paymentRequest(){return {canMakePayment:async()=>null};},createPaymentMethod:async()=>({paymentMethod:{id:'pm_browser_fixture'}}),handleCardAction:async()=>({paymentIntent:{id:'pi_browser_fixture'}})};};`;

let state='ordered',paymentState='failed',issued=false,authRound=0,posts=[];let browser;const errors=[];
const event={event_id:'r1',name:'Community Raffle',drawing_level:'prize',drawing_datetime:'2099-11-12T18:00:00Z'};
const response=()=>({owner_id:'fixture-org',order:{ticket_order_id:'o1',order_number:'R-123',status_state:state,total_amount:40,contact_info:{first_name:'Test',last_name:'Donor',email:'test@example.com'},event_tickets:[{event_id:'r1',event,prize_id:'p1',bundle_id:'b1',bundle_name:'Five entries',bundle_quantity:2,entries_per_bundle:5,bundle_price:20,price:4,quantity:10,line_total:40,tickets:issued?Array.from({length:10},(_,i)=>({ticket_number:'T-'+i})):[]}]}});
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const origin='http://127.0.0.1:'+server.address().port;
 browser=await chromium.launch({channel:'msedge',headless:true});const context=await browser.newContext({viewport:{width:1440,height:1100}});
 await context.route('**/*',async route=>{
  const url=new URL(route.request().url());
  if(url.hostname==='js.stripe.com')return route.fulfill({contentType:'application/javascript',body:stripeFixture});
  if(url.hostname==='api.gogiveanywhere.com'){
   let data=[];
   if(url.pathname.endsWith('/dashboard/info'))data=profile;
   else if(url.pathname.endsWith('/raffles/orders/o1'))data=response();
   else if(url.pathname.endsWith('/prizes'))data=[{raffle_prize_id:'p1',name:'Island Vacation',image_url:'/assets/images/event-sideimage.png'}];
   else if(url.pathname.includes('/coverfees/'))data={charge_card_fee:{per_transaction_percent:2.9,per_transaction_amount:.3},transaction_type_fee:{per_transaction_percent:4}};
   else if(url.pathname.endsWith('/give/onetime')){
    posts.push(route.request().postDataJSON());
    if(paymentState==='network')return route.abort('failed');
    data=paymentState==='authentication'?(authRound++===0?{status:'requires_action',details:{payment_intent_client_secret:'secret-fixture',payment_intent_id:'pi-fixture'}}:{status:'succeeded'}):{status:paymentState};
   }
   return route.fulfill({contentType:'application/json',body:JSON.stringify(data)});
  }
  if(url.hostname==='fonts.googleapis.com')return route.fulfill({contentType:'text/css',body:''});
  return route.continue();
 });
 const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));const url=origin+'/checkout/payment/raffle/o1?organizationid=fixture-org';
 async function ready(){await page.goto(url);await page.getByRole('button',{name:'Pay $43.06',exact:true}).waitFor();await page.getByPlaceholder('Full name',{exact:true}).fill('Test Donor');}
 await ready();await page.getByText('Island Vacation',{exact:true}).waitFor();assert.match(await page.locator('app-order-summary').innerText(),/Total entries: 10/);assert.match(await page.locator('app-order-summary').innerText(),/Bundles: 2 × \$20.00/);assert.match(await page.locator('app-purchase-progress [aria-current="step"]').innerText(),/Checkout & Payment/);
 assert.match(await page.locator(".channel-banner").evaluate(el=>getComputedStyle(el).backgroundImage),/linear-gradient/);
 for(const width of [1440,1024,768,375,320]){await page.setViewportSize({width,height:1100});await page.evaluate(()=>document.fonts.ready);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow '+width);await page.screenshot({path:path.join(evidence,'payment-'+width+'.png'),fullPage:true});}
 const fees=page.locator('input[name="coverFees"]');await fees.uncheck();await page.getByRole('button',{name:'Pay $40.00',exact:true}).click();await page.getByText(/Your payment was not completed/).waitFor();assert.equal(posts.at(-1).payer_cover_amount,0);assert.equal(posts.at(-1).amount,40);assert.equal(posts.at(-1).transaction_type,5002);
 await fees.check();paymentState='canceled';await page.getByRole('button',{name:'Pay $43.06',exact:true}).click();await page.getByText(/Your payment was not completed/).waitFor();assert.equal(posts.at(-1).payer_cover_amount,3.06);
 paymentState='authentication';const before=posts.length;await page.locator('app-order-payment form').evaluate(f=>{f.requestSubmit();f.requestSubmit();});await page.getByRole('heading',{name:'Checking your payment status',exact:true}).waitFor();assert.equal(posts.length,before+2);assert.equal(posts.at(-1).payment_intent_id,'pi-fixture');assert.equal(posts.at(-1).payment_source_id,'pm_browser_fixture');assert.equal(posts.at(-1).card,null);
 await page.reload();await page.getByRole('heading',{name:'Checking your payment status',exact:true}).waitFor();assert.equal(posts.length,before+2);assert.ok(await page.getByRole('button',{name:'Edit cart',exact:true}).isDisabled());
 state='paid';await page.reload();await page.waitForURL('**/raffle/confirm/order/o1**');await page.getByRole('heading',{name:'Payment received — preparing entries'}).waitFor();issued=true;await page.getByRole('button',{name:'Refresh order status'}).click();await page.getByRole('heading',{name:'Raffle Tickets Purchased!',exact:true}).waitFor();await page.reload();await page.getByRole('heading',{name:'Raffle Tickets Purchased!',exact:true}).waitFor();assert.equal(posts.length,before+2);
 for(const outcome of ['pending','network']){state='ordered';paymentState=outcome;await page.evaluate(()=>sessionStorage.clear());await ready();const count=posts.length;await page.getByRole('button',{name:'Pay $43.06',exact:true}).click();await page.getByRole('heading',{name:'Checking your payment status',exact:true}).waitFor();await page.reload();await page.getByRole('heading',{name:'Checking your payment status',exact:true}).waitFor();assert.equal(posts.length,count+1);}
 assert.deepEqual(errors,[]);console.log('PASS raffle Stripe fixture, cover fees on/off, summary/button/payload totals, 3DS same-intent continuation, duplicate suppression, decline/cancel/pending/network recovery, paid-before-issuance, refresh and five responsive widths. No real payments.');
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(async()=>{if(browser)await browser.close();server.close();});
