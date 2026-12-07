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

  for(const width of [1440,838,767,390,320]){
    await page.setViewportSize({width,height:1000});
    const banner=page.locator('.public-channel-banner').first();
    const inner=banner.locator('.public-channel-banner-inner');
    const title=inner.locator(':scope > div').first();
    const identity=inner.locator('app-channel-banner-identity');
    const t=await title.boundingBox(), i=await identity.boundingBox();
    assert.ok(i.x>=t.x+t.width,'identity must stay right of title '+width);
    assert.equal(await title.evaluate(el=>getComputedStyle(el).textAlign),'center');
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    if(width>=768){
      const shell=page.locator('[data-page-layout]').first();
      await shell.evaluate(el=>el.setAttribute('data-page-layout','Default'));
      const before=await identity.boundingBox();
      await shell.evaluate(el=>el.setAttribute('data-page-layout','Center Board'));
      assert.ok(Math.abs(before.x-i.x)<2,'desktop identity must not move '+width);
    }
    await banner.screenshot({path:path.join(evidence,'banner-'+width+'.png')});
  }
  assert.deepEqual(errors,[]);assert.deepEqual(posts,[]);
  console.log('PASS centered text and right-side identity at five widths; unchanged desktop identity position.');
})().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{await browser?.close();server.close()});
