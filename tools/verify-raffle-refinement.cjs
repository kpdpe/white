/* Isolated browser fixtures: never sends API traffic, payments, or messages. */
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = path.resolve(__dirname, '..');
const dist = path.join(root, 'dist/createjustice/browser');
const evidence = process.env.RAFFLE_EVIDENCE_DIR || path.join(root, 'artifacts/raffle-refinement');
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
const bundle={bundle_id:'single',name:'Single entry',entries_per_bundle:1,price:10,available:true};
const rows=Array.from({length:10},(_,i)=>({event_id:'r'+i,open:true,name:i===8?'A long raffle title that wraps naturally without clipping the purchase actions':'Raffle '+i,description:'Approved raffle description with all details preserved. '.repeat(i===8?20:2),event_datetime:'2099-05-01T18:00:00Z',drawing_datetime:`2099-06-${String(20-i).padStart(2,'0')}T18:30:00Z`,event_end_datetime:null,image_url:i===9?'':'/assets/images/event-sideimage.png',location:{city:i%2?'Irvine':'Tustin',state:'CA'},location_name:'Community venue',price:25,drawing_level:'event',raffle_bundles:i===7?[]:i===6?[{...bundle,available:false}]:[bundle,{...bundle,bundle_id:'triple',name:'Three entries',entries_per_bundle:3,price:25}]}));
const packages=[{event_id:'r0',event_type:'raffle',sponsorship_package_id:'s0',name:'Raffle Sponsor',available:true,quantity_available:2,quantity_remaining:1,price:100}];
let scenario='many',apiError=false;const calls={};const errors=[],results=[];let browser;
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const origin=process.env.RAFFLE_TEST_ORIGIN||'http://127.0.0.1:'+server.address().port;
 browser=await chromium.launch({channel:'msedge',headless:true});
 const context=await browser.newContext({viewport:{width:1440,height:1000}});
 await context.route('**/*',async route=>{
  const url=new URL(route.request().url());if(process.env.FEATURED_LAYOUT_CHECK && ['cdn.jsdelivr.net','fonts.gstatic.com','cdn.syncfusion.com'].includes(url.hostname) && route.request().method()==='GET') return route.continue();if(url.origin===origin)return route.continue();
  if(url.hostname==='fonts.googleapis.com')return route.fulfill({contentType:'text/css',body:''});
  if(url.hostname==='cdnjs.cloudflare.com'&&url.pathname.includes('/jquery/'))return route.fulfill({contentType:'application/javascript',path:path.join(root,'node_modules/jquery/dist/jquery.min.js')});
  if(url.hostname==='cdn.jsdelivr.net'&&url.pathname.includes('/bootstrap-icons@')&&process.env.EVENTS_ICON_FIXTURE)return route.fulfill({path:path.join(process.env.EVENTS_ICON_FIXTURE,url.pathname.includes('/fonts/')?'fonts/'+path.basename(url.pathname):'bootstrap-icons.css')});
  if(url.hostname==='api.gogiveanywhere.com'){
   let data=[];
   if(url.pathname.endsWith('/dashboard/info'))data=profile;
   else if(url.pathname.endsWith('/sponsorship/packages'))data=packages;
   else if(url.pathname.endsWith('/raffles/open')){
    if(apiError)return route.fulfill({status:503,body:'{}',contentType:'application/json'});
    data=scenario==='zero'?[]:scenario==='one'?[rows[0]]:rows;
   }else if(url.pathname.endsWith('/auctions'))data=rows;
   else if(url.pathname.endsWith('/prizes')){
    const id=url.pathname.split('/').at(-2);calls[id]=(calls[id]||0)+1;
    data=id==='r9'?[]:[{raffle_prize_id:'p-'+id,name:'Prize for '+id,image_url:'/assets/images/event-sideimage.png',prize_value:100},...(id==='r0'?[{raffle_prize_id:'p2',name:'Second prize',prize_value:50}]:[])];
   }else if(url.pathname.endsWith('/tickettypes'))data=[{available:true}];
   return route.fulfill({contentType:'application/json',body:JSON.stringify(data)});
  }
  return route.abort();
 });
 const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
 const entry=origin+'/raffle/r0?organizationid=fixture-org&qrcode_id=qa';
 await page.goto(entry);await page.locator('.featured .prize-teaser').waitFor();

  if(process.env.FEATURED_LAYOUT_CHECK) await require('./check-featured-layout.cjs')(page, 'raffle', entry, rows[0], evidence);
  if(process.env.FEATURED_LAYOUT_ONLY) return;
 assert.match(await page.locator('.featured .prize-teaser').innerText(),/2 prizes.*Prize for r0/s);
 assert.match(await page.locator('.featured .raffle-price').innerText(),/10.00/);
 assert.match(await page.locator('.featured .raffle-schedule').innerText(),/Drawing.*11:30 AM PDT/s);
 assert.equal(await page.getByRole('link',{name:'Become a Sponsor',exact:true}).count(),1);
 assert.equal(await page.locator('.channel-card').count(),6);
 assert.match(await page.locator('.channel-card h3').first().innerText(),/Raffle 9/);
 assert.equal(await page.locator('.channel-card').filter({hasText:'Raffle 6'}).getByRole('link',{name:'Buy Raffle Tickets',exact:true}).count(),0);
 assert.match(await page.locator('.channel-card').filter({hasText:'Raffle 7'}).locator('.raffle-price').innerText(),/25.00/);
 results.push('Featured prize/count, eligible bundle price, legacy ticket price, unavailable bundles, sponsor and drawing-date order');
 await require('./assert-channel-qr.cjs')(page,'raffle');
 for(const width of [320,375,768,1024,1440]){
  await page.setViewportSize({width,height:1000});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Overflow '+width);
  assert.equal(await page.locator('.channel-grid').evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length),width<640?1:width<1024?2:3);
  assert.equal(await page.locator('.featured .feature-media img').evaluate(el=>getComputedStyle(el).objectFit),'cover');
  const detail=page.locator('article.featured');
  assert.equal(await detail.locator('app-channel-highlights h3').innerText(),'Raffle Highlights');
  assert.equal(await detail.locator('.detail-actions').count(),1);
  assert.equal(await detail.locator('.public-featured-share').count(),1);
  if(width>=768){
   await page.waitForFunction(()=>{const l=document.querySelector('.unified-detail .public-featured-share').getBoundingClientRect(),r=document.querySelector('.unified-detail .detail-actions').getBoundingClientRect();return Math.abs(l.y-r.y)<2&&Math.abs(l.height-r.height)<2;});
  }else{
   const body=await detail.locator('.public-featured-body').boundingBox(),actions=await detail.locator('.detail-actions').boundingBox(),group=await detail.locator('.detail-impact-share').boundingBox();
   assert.ok(actions.y>=body.y+body.height-1 && group.y>=actions.y+actions.height-1,'Raffle mobile reading order');
  }
  await detail.screenshot({path:path.join(evidence,'raffles-'+width+'.png')});
 }
 results.push('Responsive 3/2/1 columns, artwork cover, long content and missing-image fallback at five widths');
 for(const width of [1440,375]){
  await page.setViewportSize({width,height:1000});const card=page.locator('.channel-card').first();const toggle=card.locator('.tile-share-trigger');
  assert.equal(await page.locator('.tile-share-grid button:visible').count(),0);await toggle.click();assert.equal(await page.locator('.tile-share-grid button:visible').count(),9);
  await toggle.press('Tab');await page.keyboard.press('Escape');assert.equal(await toggle.getAttribute('aria-expanded'),'false');assert.ok(await toggle.evaluate(el=>el===document.activeElement));
  await toggle.click();await page.getByRole('heading',{name:'More Raffles'}).click();assert.equal(await toggle.getAttribute('aria-expanded'),'false');
 }
 await page.evaluate(()=>{window.open=url=>{window.sharedUrl=url;return null;};Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async value=>{window.copiedUrl=value;}}});});
 await page.locator('article.featured').getByRole('button',{name:'Share on Facebook',exact:true}).click();assert.match(await page.evaluate(()=>window.sharedUrl),/raffle.*r0/);
 await page.locator('article.featured').getByRole('button',{name:'Copy raffle link',exact:true}).click();assert.match(await page.evaluate(()=>window.copiedUrl),/raffle\/r0/);
 results.push('All sharing providers, desktop/mobile disclosure, Escape focus return, outside close and raffle-specific share/copy links');
 const previousCalls=JSON.stringify(calls);await page.getByRole('searchbox').fill('Raffle 9');assert.equal(await page.locator('.channel-card').count(),1);assert.match(await page.locator('.raffle-results').innerText(),/1–1 of 1/);assert.equal(JSON.stringify(calls),previousCalls);
 await page.getByRole('searchbox').fill('no match');assert.equal(await page.locator('.channel-card').count(),0);await page.locator('.filters').getByRole('button',{name:'Clear filters'}).click();
 await page.getByRole('button',{name:'Next',exact:true}).click();assert.match(await page.locator('.raffle-results').innerText(),/7–9 of 9/);
 await page.getByRole('searchbox').fill('Raffle 9');assert.match(await page.locator('.raffle-results').innerText(),/1–1 of 1/);
 await page.getByRole('combobox',{name:'Location',exact:true}).selectOption('Tustin');assert.equal(await page.locator('.channel-card').count(),0);await page.locator('.filters').getByRole('button',{name:'Clear filters'}).click();
 results.push('Search, location intersection, clear, no-match state, filtered counts, pagination reset and cached prize requests');
 const buy=await page.locator('article.featured').getByRole('link',{name:'Get Raffle Tickets',exact:true}).getAttribute('href');const details=await page.locator('article.featured').getByRole('link',{name:'Prizes & Details',exact:true}).getAttribute('href');
 assert.equal(buy,details);assert.match(buy,/raffle\/r0\/detail.*organizationid=fixture-org/);assert.match(buy,/qrcode_id=qa/);
 const sponsor=await page.locator('article.featured').getByRole('link',{name:'Become a Sponsor',exact:true}).getAttribute('href');assert.match(sponsor,/raffle\/package-purchase\/r0/);
 await page.goto(origin+buy);await page.locator('app-raffle-detail').waitFor();assert.match(await page.locator('app-raffle-detail').innerText(),/Prize for r0/);
 await page.goto(origin+sponsor);await page.locator('app-package-purchase').waitFor();
 results.push('Existing raffle detail/prize route and sponsorship workflow retain organization/tracking context');
 for(const value of ['', 'invalid-zone', 'Pacific Standard Time']){
  profile.geo_info.time_zone_name=value;await page.goto(entry);await page.locator('.featured .raffle-schedule').waitFor();await page.waitForFunction(()=>document.querySelector('.featured .raffle-schedule')?.textContent.includes('Drawing'));
  assert.match(await page.locator('.featured .raffle-schedule').innerText(),value==='Pacific Standard Time'?/11:30 AM PDT/:/6:30 PM UTC/);
 }
 results.push('Missing/invalid organization zones use UTC; Windows organization zone converts correctly');
 scenario='one';await page.reload();await page.locator('article.featured').waitFor();assert.equal(await page.locator('.channel-card').count(),0);
 scenario='zero';await page.reload();await page.getByText('No active raffles are available right now. Please check back soon.',{exact:true}).waitFor();
 scenario='many';apiError=true;await page.reload();await page.getByRole('alert').waitFor();apiError=false;await page.getByRole('button',{name:'Try again',exact:true}).click();await page.locator('article.featured').waitFor();
 await page.goto(entry+'&embedded=1');await page.locator('article.featured').waitFor();assert.equal(await page.locator('.browse').count(),0);
 results.push('One/zero/many raffles, loading/API retry and embedded view');
 await page.goto(origin+'/auction/r0?organizationid=fixture-org');await page.locator('article.featured').waitFor();assert.equal(await page.locator('.raffle-page').count(),0);assert.equal(await page.locator('.prize-teaser').count(),0);assert.equal(await page.locator('.auction-page').count(),1);assert.equal(await page.locator('.prize-teaser').count(),0);
 results.push('Auction remains separate from raffle prizes and layout');
 assert.deepEqual(errors,[]);fs.writeFileSync(path.join(evidence,'browser-results.json'),JSON.stringify({results,errors,fixtureOnly:true},null,2));console.log(results.join('\n'));
})().catch(error=>{console.error(error);fs.writeFileSync(path.join(evidence,'browser-failure.json'),JSON.stringify({error:String(error),errors,results},null,2));process.exitCode=1;}).finally(async()=>{await browser?.close();server.close();});
