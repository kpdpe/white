/* Isolated browser fixtures: never sends API traffic, payments, or messages. */
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = process.env.RAFFLE_REPO || path.resolve(__dirname, '..');
const dist = path.resolve(process.env.RAFFLE_BUILD || path.join(root, 'dist/createjustice/browser'));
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
let prizes=[{raffle_prize_id:'p1',event_id:'r1',name:'Island Getaway',description:'A travel prize with actual fixture details.',prize_value:2500,video_url:'https://www.youtube.com/watch?v=aqz-KE-bpKQ',sponsored_by:'Community sponsor',disclaimer:'Travel restrictions apply.',image_url:'/assets/images/event-sideimage.png'},{raffle_prize_id:'p2',event_id:'r1',name:'Dinner for Two',description:'A second prize.'}];
let status='ordered',orderBody,posts=0;const errors=[];let browser;
const order=()=>({owner_id:'fixture-org',order:{order_number:'R-TEST-123',ticket_order_id:'o1',status_state:status,total_amount:60,event_tickets:[{event_id:'r1',prize_id:'p2',quantity:15,bundle_id:'b1',bundle_name:'Five entries',bundle_quantity:3,bundle_price:20,line_total:60,event:raffle,tickets:status==='paid'?Array.from({length:15},(_,i)=>({ticket_number:'ENTRY-'+(i+1)})):[]} ]}});
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const origin='http://127.0.0.1:'+server.address().port;
 browser=await chromium.launch({channel:'msedge',headless:true});const context=await browser.newContext({viewport:{width:1440,height:1100}});
 await context.route('**/*',async route=>{
  const url=new URL(route.request().url());if(url.hostname.includes('youtube'))return route.fulfill({contentType:'text/html',body:'<p>Isolated video fixture</p>'});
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
 await page.goto(origin+'/raffle/r1/detail?organizationid=fixture-org&qrcode_id=q1');await page.locator('#raffle-quantity').waitFor();
 const button=page.getByRole('button',{name:'Watch prize video',exact:true});
 for(const width of [1440,390]) {
  await page.setViewportSize({width,height:1000});await button.waitFor();
  assert.equal(await button.innerText(),'');assert.equal(await button.locator('i.bi-play-btn-fill').count(),1);
  const geometry=await page.locator('.prize-image').evaluate(el=>{const img=el.querySelector('img');const btn=el.querySelector('button');return {top:el.getBoundingClientRect().top,imgTop:img.getBoundingClientRect().top,position:getComputedStyle(img).objectPosition,buttonTop:btn.getBoundingClientRect().top};});
  assert.equal(geometry.top,geometry.imgTop);assert.equal(geometry.position,'50% 0%');assert.ok(geometry.buttonTop>=geometry.top);
  await page.locator('.prize-card').screenshot({path:path.join(evidence,'prize-media-'+width+'.png')});
 }
 await button.click();assert.equal(await page.locator('#prize-video').count(),1);assert.equal(await page.getByRole('button',{name:'Hide prize video'}).getAttribute('aria-expanded'),'true');
 await page.getByRole('button',{name:'Hide prize video'}).click();assert.equal(await page.locator('#prize-video').count(),0);
 await page.locator('#prize-selection').selectOption('p2');assert.equal(await page.locator('.prize-video-toggle').count(),0);
 assert.equal(posts,0);assert.deepEqual(errors,[]);console.log('PASS top-aligned image, icon-only video action, open/close accessibility, no-video prize and desktop/mobile layout.');
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(async()=>{if(browser)await browser.close();server.close();});
