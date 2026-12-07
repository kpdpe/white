/* Isolated browser fixtures: never sends API traffic, payments, or messages. */
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = path.resolve(__dirname, '..');
const dist = path.join(root, 'dist/createjustice/browser');
const evidence = process.env.AUCTION_EVIDENCE_DIR || path.join(root, 'artifacts/auction-bidding');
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
const profile={organization_id:'fixture-org',organization_display_name:'Auction QA Organization',account_type:'organization',geo_info:{time_zone_name:'America/Los_Angeles'},available_services:channels.map(Key=>({Key,Value:true})),available_service_info:channels.map(name=>({name,available:true,banner_title:name,banner_icon:'/assets/images/Newui-image/events.webp'})),personalization_settings:{selected_footer_layout:'Default',footer_columns:{}}};


const auction={event_id:'a0',open:true,status_state:'Open',name:'Community Auction',event_datetime:'2020-01-01T00:00:00Z',drawing_datetime:'2099-06-19T18:00:00Z'};
let item={auction_item_id:'i1',name:'Hawaii Vacation for Two',description:'An actual item description. '.repeat(10),category:'Travel',terms:'Travel restrictions apply.',condition:'New',image_url:'/assets/images/event-sideimage.png',status_state:'Open',current_price:850,start_price:500,increment_price:25,end_datetime:'2099-06-19T18:00:00',silent:false};
let mode='success',posts=0,body,errors=[];let browser;
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve)); const origin='http://127.0.0.1:'+server.address().port;
 browser=await chromium.launch({channel:'msedge',headless:true});const context=await browser.newContext({viewport:{width:1440,height:1100}});
 await context.route('**/*',async route=>{
  const url=new URL(route.request().url());
  if(url.hostname==='api.gogiveanywhere.com'){
   let data=[];
   if(url.pathname.endsWith('/dashboard/info'))data=profile;
   else if(url.pathname.endsWith('/auctions'))data=[auction];
   else if(url.pathname.endsWith('/items/i1')){
    if(route.request().method()==='POST'){
     posts++;body=route.request().postDataJSON();
     if(mode==='unknown')return route.abort('failed');
     if(mode==='reject')return route.fulfill({status:400,contentType:'application/json',body:JSON.stringify({code:400,status:'failed'})});
     data={code:200,status:'success',success:true};
    }else data=item;
   }else if(url.pathname.endsWith('/bids'))throw new Error('Private bid history must not be requested');
   return route.fulfill({contentType:'application/json',body:JSON.stringify(data)});
  }
  if(url.hostname==='fonts.googleapis.com')return route.fulfill({contentType:'text/css',body:''});
  return route.continue();
 });
 const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
 const url=origin+'/auction/itembidnow/auction/a0?organizationid=fixture-org&qrcode_id=q1&itemid=i1';
 async function load(){await page.goto(url);await page.locator('#bid-amount').waitFor();await page.waitForFunction(()=>!document.querySelector('link[rel="stylesheet"][media="print"]'));await page.evaluate(()=>document.fonts.ready);await require('./assert-inner-channel-branding.cjs')(page,'app-openauction','.auction-name','.metrics','button[type=submit]');}
 await load();
 assert.match(await page.locator('.metrics').innerText(),/875/);assert.equal(await page.getByText('Auto Bid',{exact:true}).count(),0);
 for(const width of [1440,1024,768,375,320]){await page.setViewportSize({width,height:1100});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow '+width);await page.screenshot({path:path.join(evidence,'item-'+width+'.png'),fullPage:true});}
 await page.locator('#bid-amount').fill('876');await page.locator('#bid-email').fill('bidder@example.com');await page.getByRole('button',{name:'Place Bid',exact:true}).click();assert.equal(posts,0);assert.ok(await page.locator('#amount-error').isVisible());
 await page.locator('#bid-amount').fill('875');item.current_price=900;await page.getByRole('button',{name:'Place Bid',exact:true}).click();await page.getByText(/Bidding information changed/).waitFor();assert.equal(posts,0);assert.equal(await page.locator('#bid-amount').inputValue(),'875');
 await page.locator('#bid-amount').fill('925');mode='reject';await page.getByRole('button',{name:'Place Bid',exact:true}).click();await page.getByText(/bid was not accepted/).waitFor();assert.equal(posts,1);
 mode='success';await page.getByRole('button',{name:'Place Bid',exact:true}).click();await page.waitForURL('**/auction/success/**');assert.equal(posts,2);assert.equal(body.bid_price,925);assert.ok(!('auto_bid_price' in body));assert.match(await page.locator('.confirmation').innerText(),/Bid verification needed/);assert.ok(!(await page.locator('.confirmation').innerText()).includes('bidder@example.com'));
 await page.reload();await page.locator('.confirmation').waitFor();assert.equal(posts,2);assert.match(await page.locator('.confirmation').innerText(),/925/);
 for(const width of [1440,375]){await page.setViewportSize({width,height:1100});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await page.screenshot({path:path.join(evidence,'result-'+width+'.png'),fullPage:true});}
 await page.getByRole('link',{name:'View Auction Item',exact:true}).click();await page.getByText(/previous bid request needs verification/).waitFor();assert.equal(await page.locator('#bid-amount').count(),0);
 await page.evaluate(()=>sessionStorage.clear());await load();mode='unknown';await page.locator('#bid-amount').fill('925');await page.locator('#bid-email').fill('bidder@example.com');await page.getByRole('button',{name:'Place Bid',exact:true}).click();await page.getByText(/could not confirm the result/).waitFor();assert.equal(posts,3);await page.reload();await page.getByText(/previous bid request needs verification/).waitFor();assert.equal(posts,3);
 await page.evaluate(()=>sessionStorage.clear());await page.goto(origin+'/auction/success/a0?organizationid=fixture-org&itemid=i1');await page.getByRole('heading',{name:'Bid details unavailable'}).waitFor();assert.equal(posts,3);
 item.end_datetime='2020-01-01T00:00:00Z';await page.goto(url);await page.getByText('Bidding is not currently available for this item.').waitFor();assert.equal(await page.locator('#bid-amount').count(),0);
 assert.deepEqual(errors,[]);console.log('PASS: five responsive widths; invalid/stale bids; explicit rejection; conservative acknowledgment; masked refresh recovery; unknown-result duplicate blocking; direct navigation; closed auction. No live bids.');
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(async()=>{if(browser)await browser.close();server.close();});
