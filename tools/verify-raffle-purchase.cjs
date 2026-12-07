/* Isolated browser fixtures: never sends API traffic, payments, or messages. */
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = path.resolve(__dirname, '..');
const dist = path.join(root, 'dist/createjustice/browser');
const evidence = process.env.RAFFLE_EVIDENCE_DIR || path.join(root, 'artifacts/raffle-purchase');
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

const bundle={bundle_id:'b1',name:'Five entries',entries_per_bundle:5,price:20,available:true};
let raffle={event_id:'r1',name:'Community Raffle',open:true,drawing_level:'event',drawing_datetime:'2099-06-19T18:00:00Z',event_end_datetime:'2099-06-18T18:00:00Z',price:5,raffle_bundles:[bundle,{...bundle,bundle_id:'b2',name:'Ten entries',entries_per_bundle:10,price:35}]};
let prizes=[{raffle_prize_id:'p1',event_id:'r1',name:'Island Getaway',description:'A travel prize with actual fixture details.',prize_value:2500,sponsored_by:'Community sponsor',disclaimer:'Travel restrictions apply.',image_url:'/assets/images/event-sideimage.png'},{raffle_prize_id:'p2',event_id:'r1',name:'Dinner for Two',description:'A second prize.'}];
let status='ordered',orderBody,posts=0;const errors=[];let browser;
const order=()=>({owner_id:'fixture-org',order:{order_number:'R-TEST-123',ticket_order_id:'o1',status_state:status,total_amount:60,event_tickets:[{event_id:'r1',prize_id:'p2',quantity:15,bundle_id:'b1',bundle_name:'Five entries',bundle_quantity:3,bundle_price:20,line_total:60,event:raffle,tickets:status==='paid'?Array.from({length:15},(_,i)=>({ticket_number:'ENTRY-'+(i+1)})):[]} ]}});
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const origin='http://127.0.0.1:'+server.address().port;
 browser=await chromium.launch({channel:'msedge',headless:true});const context=await browser.newContext({viewport:{width:1440,height:1100}});
 await context.route('**/*',async route=>{
  const url=new URL(route.request().url());
  if(url.hostname==='api.gogiveanywhere.com'){
   let data=[];
   if(url.pathname.endsWith('/dashboard/info'))data=profile;
   else if(url.pathname.endsWith('/raffles/open'))data=[raffle];
   else if(url.pathname.endsWith('/prizes'))data=prizes;
   else if(url.pathname.endsWith('/raffles/orders')&&route.request().method()==='POST'){posts++;orderBody=route.request().postDataJSON();data={order_id:'o1',success:true};}
   else if(url.pathname.endsWith('/raffles/orders/o1'))data=order();
   return route.fulfill({contentType:'application/json',body:JSON.stringify(data)});
  }
  if(url.hostname==='fonts.googleapis.com')return route.fulfill({contentType:'text/css',body:''});
  return route.continue();
 });
 const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
 const detail=origin+'/raffle/r1/detail?organizationid=fixture-org&qrcode_id=q1';
 async function load(){await page.goto(detail);await page.locator('#raffle-quantity').waitFor();await page.waitForFunction(()=>!document.querySelector('link[rel="stylesheet"][media="print"]'));await page.evaluate(()=>document.fonts.ready);await require('./assert-inner-channel-branding.cjs')(page,'app-raffle-detail','.eyebrow','.notice.allocation','.primary,.secondary');}
 await load();assert.match(await page.locator('.allocation').innerText(),/across its prizes/);
 for(const width of [1440,1024,768,375,320]){await page.setViewportSize({width,height:1100});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow '+width);await page.screenshot({path:path.join(evidence,'prize-'+width+'.png'),fullPage:true});}
 await page.locator('#raffle-quantity').fill('2');assert.match(await page.locator('.purchase-totals').innerText(),/10/);await page.getByRole('button',{name:'Add to Cart',exact:true}).click();await page.getByText(/Added to cart. Complete checkout/).waitFor();let cart=await page.evaluate(()=>JSON.parse(localStorage.getItem('RaffleCart')));assert.equal(cart.raffles[0].quantity,2);assert.ok(!cart.raffles[0].raffle_prize_id);assert.equal(posts,0);
 await page.locator('#raffle-quantity').fill('0');await page.getByRole('button',{name:'Add to Cart',exact:true}).click();await page.locator('#quantity-error').waitFor();assert.equal((await page.evaluate(()=>JSON.parse(localStorage.getItem('RaffleCart')))).raffles[0].quantity,2);
 await page.evaluate(()=>localStorage.removeItem('RaffleCart'));raffle.drawing_level='prize';await load();await page.locator('#prize-selection').selectOption('p2');await page.locator('#raffle-bundle').selectOption('b1');await page.locator('#raffle-quantity').fill('2');await page.getByRole('button',{name:'Add to Cart',exact:true}).click();cart=await page.evaluate(()=>JSON.parse(localStorage.getItem('RaffleCart')));assert.equal(cart.raffles[0].raffle_prize_id,'p2');assert.equal(cart.raffles[0].bundle_id,'b1');
 await page.goto(origin+'/raffle/order/checkout?organizationid=fixture-org');await page.locator('input[formcontrolname="quantity"]').first().waitFor();await page.locator('input[formcontrolname="quantity"]').first().fill('3');await page.locator('input[formcontrolname="quantity"]').first().press('Tab');
 await page.getByText('Continue as guest',{exact:true}).click();await page.locator('input[placeholder="First Name"]').fill('Test');await page.locator('input[placeholder="Last name"]').fill('Donor');await page.locator('ejs-textbox[formcontrolname="email"] input').fill('test@example.com');await page.locator('ejs-maskedtextbox[formcontrolname="phone"] input').fill('9495551234');await page.getByRole('button',{name:'Continue to payment',exact:true}).click();await page.waitForURL('**/checkout/payment/raffle/o1**');assert.equal(posts,1);assert.equal(orderBody.event_tickets[0].prize_id,'p2');assert.equal(orderBody.event_tickets[0].bundle_quantity,3);assert.equal(orderBody.event_tickets[0].event_id,'r1');
 for(const state of ['ordered','failed','paid']){status=state;await page.goto(origin+'/raffle/confirm/order/o1?organizationid=fixture-org');await page.locator('.confirmation header h2').waitFor();assert.equal(await page.getByRole('heading',{name:'Raffle Tickets Purchased!',exact:true}).count(),state==='paid'?1:0);if(state==='paid'){await page.getByRole('heading',{name:'Dinner for Two'}).waitFor();await page.reload();await page.getByRole('heading',{name:'Raffle Tickets Purchased!',exact:true}).waitFor();assert.equal(posts,1);for(const width of [1440,375]){await page.setViewportSize({width,height:1100});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await page.screenshot({path:path.join(evidence,'confirmation-'+width+'.png'),fullPage:true});}}}
 raffle.raffle_bundles=[{...bundle,available:false}];raffle.price=0;await load();assert.ok(await page.getByRole('button',{name:'Add to Cart',exact:true}).isDisabled());
 raffle.raffle_bundles=[];raffle.price=5;prizes=[prizes[0]];delete profile.geo_info;await load();assert.equal(await page.locator('#prize-selection').count(),0);assert.match(await page.locator('.prize-copy').innerText(),/UTC/);assert.match(await page.locator('.legacy-price').innerText(),/5.00/);
 raffle.drawing_datetime='2020-01-01T00:00:00Z';await load();assert.ok(await page.getByRole('button',{name:'Add to Cart',exact:true}).isDisabled());
 assert.deepEqual(errors,[]);console.log('PASS: shared and prize-specific entries; multiple/single prizes; bundles and quantities; cart addition/edit; order POST identity; paid/pending/failed confirmation; refresh; unavailable bundles; closed sales; legacy UTC; five responsive widths. All writes intercepted.');
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(async()=>{if(browser)await browser.close();server.close();});
