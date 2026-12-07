/* Isolated browser fixtures: never sends API traffic, payments, or messages. */
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = path.resolve(__dirname, '..');
const dist = path.join(root, 'dist/createjustice/browser');
const evidence = process.env.STORE_EVIDENCE_DIR || path.join(root, 'artifacts/store-refinement');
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
const profile={organization_id:'fixture-org',organization_display_name:'Stores QA Organization',account_type:'organization',available_services:channels.map(Key=>({Key,Value:true})),available_service_info:channels.map(name=>({name,available:true,banner_title:name,banner_icon:'/assets/images/Newui-image/events.webp'})),personalization_settings:{selected_footer_layout:'Default',footer_columns:{}}};
const stores=Array.from({length:9},(_,i)=>({storefront_id:'s'+i,open:i!==8,name:i===1?'Community Store with a deliberately long name that wraps clearly on smaller screens':'Store '+i,description:'Support our community through thoughtful purchases. '.repeat(i===1?24:8),campaign:i%2?'Education':'Health',image_url:i===2?'':i===3?'/missing-qa-image.png':'/assets/images/event-sideimage.png'}));
const base={storefront_item_id:'p0',name:'Community T-shirt',price:25,has_attributes:false,manage_inventory:false,image_url:'/assets/images/event-sideimage.png',description:'Merchandise for the community.',require_shipping_address:true};
const variant={...base,storefront_item_id:'p1',name:'B Tote bag with a long product name that wraps across lines',price:12.5,image_url:'',has_attributes:true,manage_inventory:true,storefront_item_attributes:[{name:'Color',fields:[{label:'Purple',available:true},{label:'Hidden',available:false}]}],inventory_field_items:[{key_values:[{key:'Color',value:'Purple'}],number_on_hand:5}]};
let products=[{...base,name:'A Community T-shirt'},variant,{...base,storefront_item_id:'p2',name:'C Made-to-order mug',price:18,print_on_demand:{variants:{printful:'123'}}},{...base,storefront_item_id:'p3',name:'D Extra product'}];
let scenario='many',apiError=false,productError=false;const calls={},errors=[],results=[];let browser;
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const origin=process.env.STORE_TEST_ORIGIN||'http://127.0.0.1:'+server.address().port;
 browser=await chromium.launch({channel:'msedge',headless:true});const context=await browser.newContext({viewport:{width:1440,height:1000}});
 await context.route('**/*',async route=>{
  const url=new URL(route.request().url());if(process.env.FEATURED_LAYOUT_CHECK && ['cdn.jsdelivr.net','fonts.gstatic.com','cdn.syncfusion.com'].includes(url.hostname) && route.request().method()==='GET') return route.continue();if(url.origin===origin)return route.continue();
  if(url.hostname==='fonts.googleapis.com')return route.fulfill({contentType:'text/css',body:''});
  if(url.hostname==='cdnjs.cloudflare.com'&&url.pathname.includes('/jquery/'))return route.fulfill({contentType:'application/javascript',path:path.join(root,'node_modules/jquery/dist/jquery.min.js')});
  if(url.hostname==='cdn.jsdelivr.net'&&url.pathname.includes('/bootstrap-icons@')&&process.env.EVENTS_ICON_FIXTURE)return route.fulfill({path:path.join(process.env.EVENTS_ICON_FIXTURE,url.pathname.includes('/fonts/')?'fonts/'+path.basename(url.pathname):'bootstrap-icons.css')});
  if(url.hostname==='api.gogiveanywhere.com'){
   let data=[];
   if(url.pathname.endsWith('/dashboard/info'))data=profile;
   else if(url.pathname.endsWith('/stores')){if(apiError)return route.fulfill({status:503,contentType:'application/json',body:'{}'});data={storefronts:scenario==='zero'?[]:scenario==='one'?[stores[0]]:stores};}
   else if(url.pathname.includes('/storeitems/store/')){const id=url.pathname.split('/').at(-1);calls[id]=(calls[id]||0)+1;if(productError&&id==='s0')return route.fulfill({status:503,contentType:'application/json',body:'{}'});data=id==='s4'?[]:id==='s5'?[{...variant,inventory_field_items:[{key_values:[{key:'Color',value:'Purple'}],number_on_hand:0}]}]:id==='s6'?[{...base,manage_inventory:undefined}]:products;}
   else if(/\/stores\/s\d+$/.test(url.pathname))data={storefront:stores.find(s=>s.storefront_id===url.pathname.split('/').at(-1))};
   else if(/\/storeitems\/p\d+$/.test(url.pathname))data=products.find(p=>p.storefront_item_id===url.pathname.split('/').at(-1));
   return route.fulfill({contentType:'application/json',body:JSON.stringify(data)});
  }
  return route.abort();
 });
 const page=await context.newPage();page.on('pageerror',error=>errors.push(error.message));const entry=origin+'/shop/s0?organizationid=fixture-org&qrcode_id=qa-track';
 await page.goto(entry);await page.locator('article.featured').getByRole('link',{name:'Shop Now',exact:true}).waitFor();

  if(process.env.FEATURED_LAYOUT_CHECK) await require('./check-featured-layout.cjs')(page, 'store', entry, stores[0], evidence);
  if(process.env.FEATURED_LAYOUT_ONLY) return;
 assert.equal(await page.locator('.product-card').count(),3);assert.equal(await page.locator('.store-card').count(),3);
 assert.match(await page.locator('.product-card').first().innerText(),/\$25.00/);assert.match(await page.locator('.product-card').nth(1).innerText(),/Options available/);assert.match(await page.locator('.product-card').nth(2).innerText(),/Made to order.*Delivery availability checked at checkout/s);
 assert.equal(await page.locator('meta[property="og:url"]').getAttribute('content').then(url=>url.includes('/shop/s0')),true);
 assert.equal(await page.locator('app-events-public-footer').count(),1);
 for(const link of [page.locator('article.featured').getByRole('link',{name:'Shop Now',exact:true}),page.getByRole('link',{name:'Shop All Products',exact:false}),page.locator('.product-card').first().getByRole('link')]){assert.match(await link.getAttribute('href'),/shop\/products\/s0/);assert.match(await link.getAttribute('href'),/qrcode_id=qa-track/);}
 results.push('Real associated products, stable three-product preview, actual prices, variant inventory, POD caveat, route context, metadata and reused footer');
 await require('./assert-channel-qr.cjs')(page,'shop');
 for(const width of [320,375,768,1024,1440]){await page.setViewportSize({width,height:1000});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Overflow '+width);for(const selector of ['.product-grid','.store-grid'])assert.equal(await page.locator(selector).evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length),width<640?1:width<1024?2:3);assert.ok(await page.locator('article.featured').evaluate(el=>el.querySelector('.feature-body').getBoundingClientRect().right<=el.getBoundingClientRect().right+1),'internal clipping '+width);assert.equal(await page.locator('.feature-media img').evaluate(el=>getComputedStyle(el).objectFit),'cover');const detail=page.locator('article.featured');assert.equal(await detail.locator('app-channel-highlights h3').innerText(),'Store Highlights');
 if(width>=768){await page.waitForFunction(()=>{const l=document.querySelector('.unified-detail .public-featured-share').getBoundingClientRect(),r=document.querySelector('.unified-detail .detail-actions').getBoundingClientRect();return Math.abs(l.y-r.y)<2&&Math.abs(l.height-r.height)<2;});}
 else{const body=await detail.locator('.public-featured-body').boundingBox(),actions=await detail.locator('.detail-actions').boundingBox(),group=await detail.locator('.detail-impact-share').boundingBox();assert.ok(actions.y>=body.y+body.height-1&&group.y>=actions.y+actions.height-1);}
 await detail.screenshot({path:path.join(evidence,'stores-'+width+'.png')});if(width===375)await page.screenshot({path:path.join(evidence,'stores-mobile-viewport.png')});}
 results.push('Five responsive widths, three/two/one columns, edge-to-edge artwork, missing/broken images and long content without overflow');
 for(const width of [1440,375]){await page.setViewportSize({width,height:1000});const card=page.locator('.store-card').first(),toggle=card.locator('.tile-share-trigger');await toggle.click();assert.equal(await page.locator('.tile-share-grid button:visible').count(),9);await toggle.press('Tab');await page.keyboard.press('Escape');assert.equal(await toggle.getAttribute('aria-expanded'),'false');assert.ok(await toggle.evaluate(el=>el===document.activeElement));await toggle.click();await page.getByRole('heading',{name:'More Stores'}).click();assert.equal(await toggle.getAttribute('aria-expanded'),'false');}
 await page.evaluate(()=>{window.open=url=>{window.sharedUrl=url;return null;};Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async value=>{window.copiedUrl=value;}}});});await page.locator('article.featured').getByRole('button',{name:'Copy store link',exact:true}).click();assert.match(await page.evaluate(()=>window.copiedUrl),/shop\/s0/);await page.locator('article.featured').getByRole('button',{name:'Share on Facebook',exact:true}).click();assert.match(await page.evaluate(()=>window.sharedUrl),/shop.*s0/);
 results.push('All sharing providers, store-specific copy/social links, mobile disclosure, Escape focus and outside dismissal');
 const prior=JSON.stringify(calls);await page.getByRole('searchbox',{name:'Search stores'}).fill('store 2');assert.equal(await page.locator('.store-card').count(),1);assert.equal(JSON.stringify(calls),prior);await page.getByRole('combobox',{name:'Supporting'}).selectOption('Education');assert.equal(await page.locator('.store-card').count(),0);await page.getByRole('button',{name:'Clear filters'}).click();await page.getByRole('button',{name:'Next',exact:true}).click();await page.locator('.store-card').first().getByText('No products are listed in this store right now.',{exact:true}).first().waitFor();assert.match(await page.locator('.results').innerText(),/4–6 of 7/);assert.equal(await page.locator('.store-card').nth(1).getByRole('link',{name:'Shop Now'}).count(),0);assert.match(await page.locator('.store-card').nth(1).innerText(),/currently unavailable/);assert.equal(await page.locator('.store-card').nth(2).getByRole('link',{name:'Browse Products'}).count(),1);await page.getByRole('searchbox').fill('store 7');assert.match(await page.locator('.results').innerText(),/1–1 of 1/);
 results.push('Case-insensitive search, cause filter intersection, empty results, filtered counts/pagination reset, cached catalogs, unavailable/unknown store actions');
 await page.locator('article.featured').getByRole('link',{name:'Details',exact:true}).click();await page.locator('#store-details').waitFor();assert.equal(await page.locator('#store-details .full-description').innerText(),stores[0].description.trim());await page.getByRole('button',{name:'Hide Details'}).click();await page.getByRole('link',{name:'Shop All Products',exact:false}).click();await page.waitForURL(/shop\/products\/s0\?/);await page.locator('.catalog-heading').waitFor();await require('./assert-identity-accents.cjs')(page);await page.goto(entry);await page.locator('.product-card').first().getByRole('link').click();await page.waitForURL(/products\/s0\/detail\/p0/);await page.locator('.product-detail-layout').waitFor();
 results.push('Existing store details, product catalog and product detail routes open with organization/tracking parameters');
 const original=products;products=[{...variant,name:'Only stock item',inventory_field_items:[{key_values:[{key:'Color',value:'Purple'}],number_on_hand:0}]}];await page.goto(entry);await page.locator('.product-card').waitFor();assert.match(await page.locator('.product-status').innerText(),/Out of stock/);assert.equal(await page.locator('article.featured').getByRole('link',{name:'Shop Now'}).count(),0);
 products=[];await page.reload();await page.locator('article.featured').getByText('No products are listed in this store right now.',{exact:true}).first().waitFor();assert.equal(await page.locator('.featured-products').count(),0);
 products=[base];await page.reload();await page.locator('.product-card').waitFor();assert.equal(await page.locator('.product-card').count(),1);products=original;
 results.push('One/many/no products, out-of-stock messaging and no false Shop Now action; unassociated products never fabricated');
 productError=true;await page.reload();await page.locator('article.featured').getByRole('button',{name:'Retry products'}).waitFor();productError=false;await page.locator('article.featured').getByRole('button',{name:'Retry products'}).click();await page.locator('.product-card').first().waitFor();
 scenario='one';await page.reload();await page.getByRole('heading',{name:'Explore the featured store'}).waitFor();scenario='zero';await page.reload();await page.getByRole('heading',{name:'No published stores right now'}).waitFor();scenario='many';apiError=true;await page.reload();await page.getByRole('alert').waitFor();apiError=false;await page.getByRole('button',{name:'Try again'}).click();await page.locator('article.featured').waitFor();await page.goto(entry+'&embedded=1');await page.locator('article.featured').waitFor();assert.equal(await page.locator('.browse').count(),0);
 results.push('One/zero/many published stores, API and product retry states, embedded mode');
 assert.deepEqual(errors,[]);fs.writeFileSync(path.join(evidence,'browser-results.json'),JSON.stringify({results,errors,fixtureOnly:true},null,2));console.log(results.join('\n'));
})().catch(error=>{console.error(error);fs.writeFileSync(path.join(evidence,'browser-failure.json'),JSON.stringify({error:String(error),errors,results},null,2));process.exitCode=1;}).finally(async()=>{await browser?.close();server.close();});
