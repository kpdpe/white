/* Isolated GET-only API fixtures. No real bids, authentication, or payments. */
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = process.env.AUCTION_REPO || path.resolve(__dirname, '..');
const dist = path.resolve(process.env.AUCTION_BUILD || path.join(root, 'dist/createjustice/browser'));
const evidence = process.env.AUCTION_EVIDENCE || path.join(root, 'artifacts/auction-marketplace');
fs.mkdirSync(evidence, { recursive: true });
const mime = { '.js': 'application/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  let file = path.resolve(dist, '.' + decodeURIComponent(new URL(req.url, 'http://localhost').pathname));
  if (!file.startsWith(dist + path.sep)) file = path.join(dist, 'index.html');
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(dist, 'index.html');
  res.setHeader('Content-Type', mime[path.extname(file)] || 'application/octet-stream');
  fs.createReadStream(file).pipe(res);
});
const channels = ['campaign','event','raffle','auction','class','store'];
const profile = { organization_id: 'org', organization_display_name: 'Conservation Organization', account_type: 'organization', geo_info: { time_zone_name: 'America/Los_Angeles' }, available_services: channels.map(Key => ({ Key, Value: true })), available_service_info: channels.map(name => ({ name, available: true, banner_title: name, banner_icon: '/assets/images/Newui-image/events.webp' })), personalization_settings: { selected_page_layout: 'Center Board', selected_footer_layout: 'Default', footer_columns: {} } };
const rows = [{ event_id: 'a', name: 'Conservation Auction', open: true, status_state: 'Open', event_datetime: '2020-01-01T00:00:00Z', drawing_datetime: '2099-06-01T18:00:00Z', description: 'Support habitat restoration.\n\nOur full auction story stays in this expandable section.' }, { event_id: 'b', name: 'Technology Auction', open: true, status_state: 'Open', event_datetime: '2098-01-01T00:00:00Z', drawing_datetime: '2099-06-01T18:00:00Z', description: 'Support technology access.' }];
const items = Array.from({length: 18}, (_,i) => ({ auction_item_id: 'i'+i, event_id: 'a', account_id: 'org', name: i===0 ? 'Guided river adventure' : 'Auction item '+i, description: i===0 ? 'Fishing with a local guide' : 'Thoughtful gifts for a good cause', category: i<10 ? 'Outdoor' : 'Experiences', start_price: 100+i*10, current_price: 0, estimated_value: 500, status_state: 'Open', end_datetime: '2099-05-31T18:00:00Z', silent: i===1, image_url: i===2 ? '/missing-image.webp' : i===3 ? '' : '/assets/images/event-sideimage.png' }));
let scenario = 'many';
let failItems = false;
let browser, page;
const errors = [], posts = [], results = [];
(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const origin = 'http://127.0.0.1:' + server.address().port;
  browser = await chromium.launch({channel:'msedge',headless:true});
  const context = await browser.newContext({viewport:{width:1440,height:1100}});
  await context.route('**/*', async route => {
    const request = route.request(), url = new URL(request.url());
    if (url.origin === origin) return route.continue();
    if (url.hostname === 'fonts.googleapis.com') return route.fulfill({contentType:'text/css',body:''});
    if (url.hostname === 'cdnjs.cloudflare.com' && url.pathname.includes('/jquery/')) return route.fulfill({contentType:'application/javascript',path:path.join(root,'node_modules/jquery/dist/jquery.min.js')});
    if (url.hostname === 'api.gogiveanywhere.com') {
      if (request.method() !== 'GET') { posts.push(request.url()); return route.abort(); }
      let data=[];
      if (url.pathname.endsWith('/dashboard/info')) data=profile;
      else if (url.pathname.endsWith('/auctions')) data=scenario==='zero'?[]:scenario==='one'?[rows[0]]:scenario==='ended'?[{...rows[0],drawing_datetime:'2020-01-01T00:00:00Z'},rows[1]]:rows;
      else if (url.pathname.endsWith('/items')) {
        if (failItems) return route.fulfill({status:503,contentType:'application/json',body:'{}'});
        data = scenario==='empty'?[]:url.pathname.includes('/a/')?items:[{...items[0],event_id:'b',name:'Smart home kit'}];
      } else if (url.pathname.endsWith('/bids')) {
        assert.ok(!url.pathname.includes('/i1/'), 'Silent summary must remain private');
        data=url.pathname.includes('/i0/')?{total_bids:2,highest_bid_amount:250}:{total_bids:0,highest_bid_amount:0};
      }
      return route.fulfill({contentType:'application/json',body:JSON.stringify(data)});
    }
    return route.abort();
  });
  page=await context.newPage();
  page.on('pageerror', error=>errors.push(error.message));
  const entry=origin+'/auction/auctionitems/a?organizationid=org&qrcode_id=qa';
  await page.goto(entry); await page.locator('app-auction-item-card').first().waitFor();
  const identity=page.locator('.public-channel-banner app-channel-banner-identity').first();
  const centerPosition=await identity.boundingBox();
  const shell=page.locator('[data-page-layout]').first();
  await shell.evaluate(el=>el.setAttribute('data-page-layout','Default'));
  const defaultPosition=await identity.boundingBox();
  assert.ok(Math.abs(centerPosition.x-defaultPosition.x)<2 && Math.abs(centerPosition.y-defaultPosition.y)<2,'Center alignment moved organization identity');
  await shell.evaluate(el=>el.setAttribute('data-page-layout','Center Board'));
  assert.equal(await page.locator('.public-channel-banner-inner > div').first().evaluate(el=>getComputedStyle(el).textAlign),'center');
  await page.locator('.public-channel-banner').first().screenshot({path:path.join(evidence,'center-banner.png')});
  assert.equal(await page.locator('app-auction-item-card').count(),12);
  assert.equal(await page.locator('.auction-picker select').inputValue(),'a');
  assert.equal(await page.locator('.auction-context details').getAttribute('open'),null);
  await page.getByText('About this auction',{exact:true}).click();
  assert.equal(await page.locator('.auction-description').isVisible(),true);
  await page.getByText('About this auction',{exact:true}).click();
  await page.getByRole('button',{name:'Load more items',exact:true}).click();
  assert.equal(await page.locator('app-auction-item-card').count(),18);
  await page.getByRole('searchbox',{name:'Search auction items'}).fill('fishing');
  assert.equal(await page.locator('app-auction-item-card').count(),1);
  assert.match(await page.locator('.item-price').innerText(),/Current bid\s+\$250.00/);
  await page.getByRole('button',{name:'Clear filters',exact:true}).click();
  await page.getByLabel('Category',{exact:true}).selectOption('Experiences');
  assert.equal(await page.locator('app-auction-item-card').count(),8);
  await page.getByLabel('Sort by',{exact:true}).selectOption('price-high');
  assert.match(await page.locator('app-auction-item-card').first().innerText(),/Auction item 17/);
  await page.getByRole('button',{name:'Clear filters',exact:true}).click();
  for (const [width,columns] of [[1440,3],[820,2],[390,1]]) {
    await page.setViewportSize({width,height:1100});
    const actual=await page.locator('.item-grid').evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length);
    assert.equal(actual,columns);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Horizontal overflow at '+width);
    await page.evaluate(()=>window.scrollTo(0,0));
    await page.screenshot({path:path.join(evidence,`marketplace-${width}.png`),fullPage:true});
    await page.screenshot({path:path.join(evidence,`marketplace-${width}-viewport.png`)});
  }
  results.push('Center banner retains identity position; desktop/tablet/mobile grid, no overflow, search/category/sort, load more, expandable description');
  await page.setViewportSize({width:1440,height:1100});
  await page.locator('.auction-picker select').selectOption('b');
  await page.getByRole('heading',{name:'Smart home kit'}).waitFor();
  assert.equal(await page.getByRole('searchbox').inputValue(),'');
  assert.match(await page.locator('.auction-status').innerText(),/Upcoming/);
  assert.match(await page.locator('.item-action').innerText(),/View Details/);
  await page.goBack(); await page.getByRole('heading',{name:'Guided river adventure'}).waitFor();
  const silent=page.locator('app-auction-item-card').filter({has:page.getByRole('heading',{name:'Auction item 1',exact:true})});
  assert.match(await silent.locator('a').getAttribute('href'),/silentauction\/auction\/a/);
  assert.match(await page.locator('.item-action').first().getAttribute('href'),/organizationid=org/);
  assert.equal(await page.locator('.item-placeholder').count(),2);
  results.push('Selection, history, filter reset, upcoming state and preserved item routes');
  scenario='ended'; await page.reload(); await page.locator('app-auction-item-card').first().waitFor();
  assert.equal(await page.locator('.auction-status').innerText(),'Ended');
  assert.equal(await page.locator('.item-action').first().innerText(),'View Details');
  results.push('Expired auction remains browsable without a View & Bid action; broken/missing image fallbacks');
  scenario='one'; await page.reload(); await page.locator('app-auction-item-card').first().waitFor(); assert.equal(await page.locator('.auction-picker').count(),0);
  scenario='empty'; await page.reload(); await page.getByText('No auction items available yet.',{exact:false}).waitFor();
  scenario='zero'; await page.goto(origin+'/auction/openauction?organizationid=org'); await page.getByText('No auctions are available right now.',{exact:false}).waitFor();
  scenario='many'; failItems=true; await page.goto(entry); await page.getByRole('button',{name:'Retry',exact:true}).waitFor(); assert.equal(await page.locator('app-auction-item-card').count(),0);
  failItems=false; await page.getByRole('button',{name:'Retry',exact:true}).click(); await page.locator('app-auction-item-card').first().waitFor();
  results.push('Single/zero auction, no items, API failure and retry');
  assert.deepEqual(posts,[]); assert.deepEqual(errors,[]);
  fs.writeFileSync(path.join(evidence,'results.json'),JSON.stringify({results,errors,posts},null,2));
  console.log(results.join('\n'));
})().catch(async error=>{console.error(error);console.error(errors);if(page){console.error((await page.locator("body").innerText()).slice(0,2500));await page.screenshot({path:path.join(evidence,"failure.png"),fullPage:true});}process.exitCode=1;}).finally(async()=>{if(browser)await browser.close();server.close();});
