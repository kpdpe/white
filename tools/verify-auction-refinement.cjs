/* Isolated browser fixtures: never sends API traffic, payments, or messages. */
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = path.resolve(__dirname, '..');
const dist = path.join(root, 'dist/createjustice/browser');
const evidence = process.env.AUCTION_EVIDENCE_DIR || path.join(root, 'artifacts/auction-refinement');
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

const rows=Array.from({length:10},(_,i)=>({event_id:'a'+i,open:true,status_state:'Open',name:i===8?'A long auction title that wraps naturally without clipping any action buttons':'Auction '+i,description:'Actual auction description. '.repeat(i===8?40:8),event_datetime:i===7?'2099-01-01T00:00:00Z':'2020-01-01T00:00:00Z',drawing_datetime:`2099-06-${String(20-i).padStart(2,'0')}T18:30:00Z`,image_url:i===9?'':'/assets/images/event-sideimage.png',location:{city:i%2?'Irvine':'Tustin',state:'CA'}}));
const items=[1,2,3,4].map(i=>({auction_item_id:'i'+i,name:'Auction item '+i,description:'A real fixture item description. '.repeat(3),image_url:i===3?'':'/assets/images/event-sideimage.png',status_state:'Open',start_price:100+i,end_datetime:'2099-06-19T18:00:00Z',silent:i===2,reserve_price:987654}));
let scenario='many',itemScenario='many',apiError=false;const calls={},errors=[],results=[];let browser;
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const origin=process.env.AUCTION_TEST_ORIGIN||'http://127.0.0.1:'+server.address().port;
 browser=await chromium.launch({channel:'msedge',headless:true});const context=await browser.newContext({viewport:{width:1440,height:1000}});
 await context.route('**/*',async route=>{
  const url=new URL(route.request().url());if(process.env.FEATURED_LAYOUT_CHECK && ['cdn.jsdelivr.net','fonts.gstatic.com','cdn.syncfusion.com'].includes(url.hostname) && route.request().method()==='GET') return route.continue();if(url.origin===origin)return route.continue();
  if(url.hostname==='fonts.googleapis.com')return route.fulfill({contentType:'text/css',body:''});
  if(url.hostname==='cdnjs.cloudflare.com'&&url.pathname.includes('/jquery/'))return route.fulfill({contentType:'application/javascript',path:path.join(root,'node_modules/jquery/dist/jquery.min.js')});
  if(url.hostname==='cdn.jsdelivr.net'&&url.pathname.includes('/bootstrap-icons@')&&process.env.EVENTS_ICON_FIXTURE)return route.fulfill({path:path.join(process.env.EVENTS_ICON_FIXTURE,url.pathname.includes('/fonts/')?'fonts/'+path.basename(url.pathname):'bootstrap-icons.css')});
  if(url.hostname==='api.gogiveanywhere.com'){
   let data=[];
   if(url.pathname.endsWith('/dashboard/info'))data=profile;
   else if(url.pathname.endsWith('/sponsorship/packages'))data=[{event_id:'a0',event_type:'auction',sponsorship_package_id:'s1',available:true,quantity_available:2,quantity_remaining:1,price:100,name:'Sponsor'}];
   else if(url.pathname.endsWith('/auctions')){if(apiError)return route.fulfill({status:503,contentType:'application/json',body:'{}'});data=scenario==='zero'?[]:scenario==='one'?[rows[0]]:rows;}
   else if(url.pathname.endsWith('/items')){const id=url.pathname.split('/').at(-2);calls[id]=(calls[id]||0)+1;if(itemScenario==='error')return route.fulfill({status:503,contentType:'application/json',body:'{}'});data=itemScenario==='zero'?[]:itemScenario==='one'?[items[0]]:items;}
   else if(url.pathname.endsWith('/bids')){assert.ok(!url.pathname.includes('/i2/'),'silent bid summary must not be requested');data={total_bids:2,highest_bid_amount:125};}
   else if(url.pathname.endsWith('/tickettypes'))data=url.pathname.includes('/a0/')?[{available:true,number_on_hand:10,min_allowed:1,max_allowed:10}]:[];
   return route.fulfill({contentType:'application/json',body:JSON.stringify(data)});
  }return route.abort();
 });
 const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));const entry=origin+'/auction/a0?organizationid=fixture-org&qrcode_id=qa';
 await page.goto(entry);await page.locator('.auction-preview-card').first().waitFor();await page.getByText('$125.00',{exact:true}).first().waitFor();

  if(process.env.FEATURED_LAYOUT_CHECK) await require('./check-featured-layout.cjs')(page, 'auction', entry, rows[0], evidence);
  if(process.env.FEATURED_LAYOUT_ONLY) return;
 assert.equal(await page.locator('.auction-preview-card').count(),3);assert.equal(await page.locator('.channel-card').count(),6);
 assert.match(await page.locator('.featured .auction-status').innerText(),/Live Auction/);assert.match(await page.locator('.featured .auction-schedule').innerText(),/11:30 AM PDT/);
 assert.equal(await page.locator('.featured').getByRole('link',{name:'Browse & Bid',exact:true}).count(),1);
 assert.equal(await page.locator('.featured').getByRole('link',{name:'Buy Event Tickets',exact:false}).count(),1);
 assert.equal(await page.getByRole('link',{name:'Become a Sponsor',exact:true}).count(),1);
 assert.equal(await page.locator('.auction-preview-card').nth(1).getByText('Current bid',{exact:true}).count(),0);assert.ok(!(await page.locator('main.channel-content').innerText()).includes('987,654'));
 assert.match(await page.locator('.auction-preview-card').first().getByRole('link',{name:'View & Bid'}).getAttribute('href'),/auction\/itembidnow\/auction\/a0.*itemid=i1/);
 assert.match(await page.locator('.auction-preview-card').nth(1).getByRole('link',{name:'View & Bid'}).getAttribute('href'),/auction\/silentauction\/auction\/a0.*itemid=i2/);
 assert.match(await page.locator('.channel-card h3').first().innerText(),/Auction 9/);
 results.push('Real items/count, separate starting/current bids, silent privacy, reserve exclusion, open/silent route parameters, tickets/sponsorship and closing-date sort');
 await require('./assert-channel-qr.cjs')(page,'auction');
 for(const width of [320,375,768,1024,1440]){await page.setViewportSize({width,height:1000});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Overflow '+width);for(const selector of ['.channel-grid','.auction-item-grid'])assert.equal(await page.locator(selector).evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length),width<640?1:width<1024?2:3);const detail=page.locator('article.featured');assert.equal(await detail.locator('app-channel-highlights h3').innerText(),'Auction Highlights');
 if(width>=768){await page.waitForFunction(()=>{const l=document.querySelector('.unified-detail .public-featured-share').getBoundingClientRect(),r=document.querySelector('.unified-detail .detail-actions').getBoundingClientRect();return Math.abs(l.y-r.y)<2&&Math.abs(l.height-r.height)<2;});}
 else{const body=await detail.locator('.public-featured-body').boundingBox(),actions=await detail.locator('.detail-actions').boundingBox(),group=await detail.locator('.detail-impact-share').boundingBox();assert.ok(actions.y>=body.y+body.height-1&&group.y>=actions.y+actions.height-1);}
 await detail.screenshot({path:path.join(evidence,'auctions-'+width+'.png')});}
 results.push('Responsive three/two/one columns and no overflow at five widths, missing images and long text');
 for(const width of [1440,375]){await page.setViewportSize({width,height:1000});const card=page.locator('.channel-card').first(),toggle=card.locator('.tile-share-trigger');await toggle.click();assert.equal(await page.locator('.tile-share-grid button:visible').count(),9);await toggle.press('Tab');await page.keyboard.press('Escape');assert.equal(await toggle.getAttribute('aria-expanded'),'false');assert.ok(await toggle.evaluate(el=>el===document.activeElement));await toggle.click();await page.getByRole('heading',{name:'More Auctions'}).click();assert.equal(await toggle.getAttribute('aria-expanded'),'false');}
 await page.evaluate(()=>{window.open=url=>{window.sharedUrl=url;return null;};Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async value=>{window.copiedUrl=value;}}});});
 await page.locator('article.featured').getByRole('button',{name:'Share on Facebook',exact:true}).click();assert.match(await page.evaluate(()=>window.sharedUrl),/auction.*a0/);await page.locator('article.featured').getByRole('button',{name:'Copy auction link',exact:true}).click();assert.match(await page.evaluate(()=>window.copiedUrl),/auction\/a0/);
 results.push('Desktop/mobile sharing, Escape focus return, outside close and auction-specific copy/social URLs');
 await page.getByRole('searchbox').fill('Auction 9');assert.equal(await page.locator('.channel-card').count(),1);assert.match(await page.locator('.auction-results').innerText(),/1–1 of 1/);
 await page.getByRole('searchbox').fill('no results');assert.equal(await page.locator('.channel-card').count(),0);await page.locator('.filters').getByRole('button',{name:'Clear filters'}).click();
 await page.getByRole('button',{name:'Next',exact:true}).click();assert.match(await page.locator('.auction-results').innerText(),/7–9 of 9/);
 await page.getByRole('combobox',{name:'Status',exact:true}).selectOption('Upcoming');assert.equal(await page.locator('.channel-card').count(),1);assert.match(await page.locator('.auction-results').innerText(),/1–1 of 1/);
 await page.getByRole('combobox',{name:'Location',exact:true}).selectOption('Tustin');assert.equal(await page.locator('.channel-card').count(),0);await page.locator('.filters').getByRole('button',{name:'Clear filters'}).click();
 results.push('Search/status/location intersection, clear, filtered pagination and result counts');
 await page.goto(origin+'/auction/a7?organizationid=fixture-org');await page.locator('.auction-preview-card').first().waitFor();assert.equal(await page.getByRole('link',{name:'View & Bid',exact:false}).count(),0);assert.equal(await page.locator('.featured').getByRole('link',{name:'Buy Event Tickets',exact:false}).count(),0);assert.match(await page.locator('.featured .auction-status').innerText(),/Upcoming/);
 results.push('Upcoming items omit direct bid links; standalone auction omits tickets');
 for(const value of ['', 'invalid-zone', 'Pacific Standard Time']){profile.geo_info.time_zone_name=value;await page.goto(entry);await page.locator('.auction-preview-card').first().waitFor();assert.match(await page.locator('.featured .auction-schedule').innerText(),value==='Pacific Standard Time'?/11:30 AM PDT/:/6:30 PM UTC/);}
 results.push('Legacy/invalid UTC fallback and supported Windows timezone');
 itemScenario='one';await page.reload();await page.locator('.auction-preview-card').waitFor();assert.equal(await page.locator('.auction-preview-card').count(),1);
 itemScenario='zero';await page.reload();await page.getByText('Auction items are not available yet. Please check back soon.',{exact:true}).waitFor();assert.equal(await page.locator('.auction-preview').count(),0);assert.equal(await page.locator('.featured').getByRole('link',{name:'Browse & Bid',exact:true}).count(),0);
 itemScenario='error';await page.reload();await page.locator('.auction-notice[role=alert]').waitFor();itemScenario='many';await page.locator('.auction-notice').getByRole('button',{name:'Try again'}).click();await page.locator('.auction-preview-card').first().waitFor();
 scenario='one';await page.reload();await page.getByText('More auctions are coming!',{exact:true}).waitFor();assert.equal(await page.locator('.channel-card').count(),0);
 scenario='zero';await page.reload();await page.getByText('No active auctions are available right now. Please check back soon.',{exact:true}).waitFor();
 scenario='many';apiError=true;await page.reload();await page.getByRole('alert').waitFor();apiError=false;await page.getByRole('button',{name:'Try again',exact:true}).click();await page.locator('article.featured').waitFor();
 results.push('One/many/no items, item failure/retry, one/no auctions and discovery failure/retry');
 assert.deepEqual(errors,[]);fs.writeFileSync(path.join(evidence,'browser-results.json'),JSON.stringify({results,errors,fixtureOnly:true},null,2));console.log(results.join('\n'));
})().catch(error=>{console.error(error);fs.writeFileSync(path.join(evidence,'browser-failure.json'),JSON.stringify({error:String(error),errors,results},null,2));process.exitCode=1;}).finally(async()=>{await browser?.close();server.close();});

