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
const profile = { organization_id: 'org', organization_display_name: 'Conservation Organization', account_type: 'organization', geo_info: { time_zone_name: 'America/Los_Angeles' }, available_services: channels.map(Key => ({ Key, Value: true })), available_service_info: channels.map(name => ({ name, available: true, banner_title: name, banner_icon: '/assets/images/Newui-image/events.webp' })), personalization_settings: { selected_page_layout: 'Center Board', selected_footer_layout: 'Call To Action', selected_theme: {footer_background_color:'#f1f1f1',footer_text_color:'#ffffff'}, footer_columns: { first: {header:'Column 1',items:[{label:'Static Text'},{label:'LinkText',link:'example.org'}]} } } };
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
  page.on('pageerror',error=>errors.push(error.message));
  const entry=origin+'/auction/auctionitems/a?organizationid=org';
  await page.goto(entry);
  const footer=page.locator('app-events-public-footer footer');
  await footer.getByText('Make a difference with GiveAnywhere').waitFor();
  await footer.scrollIntoViewIfNeeded();
  assert.equal(await footer.locator('.footer-columns').count(),0);
  assert.equal(await footer.getByText('Column 1',{exact:true}).count(),0);
  async function verifyContrast() {
    const colors=await footer.evaluate(el=>({background:getComputedStyle(el).backgroundColor,texts:[...el.querySelectorAll('p,a,h2,span')].filter(child=>child.textContent.trim()).map(child=>getComputedStyle(child).color)}));
    const luminance=css=>css.match(/[\d.]+/g).slice(0,3).map(Number).map(v=>v/255).map(v=>v<=0.04045?v/12.92:((v+0.055)/1.055)**2.4).reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);
    const bg=luminance(colors.background);
    for(const color of colors.texts){const text=luminance(color);assert.ok((Math.max(bg,text)+.05)/(Math.min(bg,text)+.05)>=4.5,JSON.stringify(colors));}
  }
  await verifyContrast();
  await footer.screenshot({path:path.join(evidence,'footer-light-desktop.png')});
  await page.setViewportSize({width:390,height:900});
  await verifyContrast();assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await footer.screenshot({path:path.join(evidence,'footer-light-mobile.png')});
  profile.personalization_settings.footer_columns={...profile.personalization_settings.footer_columns,resources:{header:'Resources',items:[{label:'Conservation guide',link:'https://example.org/guide'}]}};
  await page.reload();await footer.getByRole('link',{name:'Conservation guide'}).waitFor();
  assert.equal(await footer.getByText('Column 1',{exact:true}).count(),0);await verifyContrast();
  profile.personalization_settings.selected_theme={footer_background_color:'#17102c',footer_text_color:'#17102c'};
  await page.reload();await footer.getByRole('link',{name:'Conservation guide'}).waitFor();await verifyContrast();
  await footer.screenshot({path:path.join(evidence,'footer-dark-mobile.png')});
  assert.deepEqual(errors,[]);assert.deepEqual(posts,[]);
  console.log('PASS browser: light/dark text contrast, desktop/mobile overflow, placeholder removal and custom link preservation.');
})().catch(async error=>{console.error(error);console.error(errors);if(page)await page.screenshot({path:path.join(evidence,'failure.png'),fullPage:true});process.exitCode=1;}).finally(async()=>{if(browser)await browser.close();server.close();});
