/* Isolated browser fixtures: never sends API traffic, payments, or messages. */
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = path.resolve(__dirname, '..');
const dist = path.join(root, 'dist/createjustice/browser');
const evidence = process.env.ABOUT_EVIDENCE_DIR || path.join(root, 'artifacts/about');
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

const org='fixture-org';
const dashboard={account_type:'organization',organization_id:org,organization_display_name:'About QA Organization',organization_logo:'/about-fixture-logo.svg',available_services:[{Key:'campaign',Value:true}],available_service_info:[],personalization_settings:{selected_footer_layout:'Default',footer_columns:{}}};
let record={name:'About QA Organization',description:('A complete paragraph about the organization.\n\n').repeat(45),types:[{category_name:'Education'}],ein:'12-3456789',address:'1 Manhattan, Irvine, NY',email:'info@example.org',profile:JSON.stringify({url:'https://example.org',phone:'949-555-0100'})};
let browser; const results=[],errors=[];
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve)); const origin='http://127.0.0.1:'+server.address().port;
 browser=await chromium.launch({channel:'msedge',headless:true});const context=await browser.newContext({viewport:{width:1440,height:1000}});
 await context.route('**/*',route=>{const u=new URL(route.request().url());if(u.pathname==='/about-fixture-logo.svg')return route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="160" height="80"><rect width="160" height="80" fill="#5b2ca0"/></svg>'});if(u.origin===origin)return route.continue();
 if(u.hostname==='cdnjs.cloudflare.com'&&u.pathname.includes('/jquery/'))return route.fulfill({contentType:'application/javascript',path:path.join(root,'node_modules/jquery/dist/jquery.min.js')});
 if(u.hostname==='cdn.jsdelivr.net'&&u.pathname.includes('/bootstrap-icons@')&&process.env.EVENTS_ICON_FIXTURE)return route.fulfill({path:path.join(process.env.EVENTS_ICON_FIXTURE,u.pathname.includes('/fonts/')?'fonts/'+path.basename(u.pathname):'bootstrap-icons.css')});
 if(u.pathname.endsWith('/dashboard/info'))return route.fulfill({json:dashboard});
 if(u.pathname.endsWith('/aboutus'))return route.fulfill({json:record});
 if(['cdn.jsdelivr.net','fonts.googleapis.com','fonts.gstatic.com','cdn.syncfusion.com'].includes(u.hostname)&&route.request().method()==='GET')return route.continue();
 if(u.hostname==='api.gogiveanywhere.com')return route.fulfill({json:[]});return route.abort();});
 const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
 const open=async()=>{await page.goto(origin+'/aboutus?organizationid='+org+'&qrcode_id=fixture');await page.locator('.identity-panel h2').waitFor();};
 await open();await page.locator('.organization-logo img').waitFor();
 const identity=await page.locator('.identity-panel').boundingBox(),story=await page.locator('.mission-panel').boundingBox();
 assert.ok(identity.height<story.height/2,'identity must not stretch with long story');assert.ok(Math.abs(identity.width/(identity.width+story.width)-.3)<.01);assert.ok(Math.abs(identity.y-story.y)<1);
 assert.equal(await page.locator('.organization-description').textContent(),record.description);
 assert.equal(await page.locator('.classification').textContent(),'Education');assert.ok((await page.locator('dl').innerText()).includes('Irvine, NY'));
 assert.equal(await page.locator('.website-action').getAttribute('href'),'https://example.org/');
 for(const a of await page.locator('.organization-about a[target="_blank"]').all()){assert.match(await a.getAttribute('rel'),/noopener/);assert.match(await a.getAttribute('aria-label'),/new tab/);}
 await page.locator('.website-action').focus();assert.equal(await page.locator('.website-action').evaluate(el=>el===document.activeElement),true);assert.notEqual(await page.locator('.website-action').evaluate(el=>getComputedStyle(el).outlineStyle),'none');await page.keyboard.press('Tab');assert.equal(await page.evaluate(()=>document.activeElement.tagName),'A');
 results.push('Long story preserved; natural identity height; 30/70 columns; classification, complete address/EIN, keyboard focus and safe external links');
 record.description='Short organization story.';await open();assert.ok((await page.locator('.mission-panel').boundingBox()).height<250);
 for(const width of [1440,1024,768,375,320]){await page.setViewportSize({width,height:1000});if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1))console.log(await page.evaluate(()=>[...document.querySelectorAll('body *')].filter(el=>el.getBoundingClientRect().right>innerWidth+1).map(el=>({tag:el.tagName,cls:el.className,right:el.getBoundingClientRect().right})).slice(0,20)));assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow '+width);if(width<=768){const i=await page.locator('.identity-panel').boundingBox(),s=await page.locator('.mission-panel').boundingBox();assert.ok(s.y>=i.y+i.height);const cards=await page.locator('.about-detail-grid > section').all();assert.ok((await cards[1].boundingBox()).y>(await cards[0].boundingBox()).y);}await page.screenshot({path:path.join(evidence,'about-'+width+'.png'),fullPage:true});}
 assert.equal(await page.locator('app-events-public-footer').count(),1);results.push('Short story, five viewport widths, mobile order, shared footer and no horizontal overflow');
 record={name:'VeryLongOrganizationName'.repeat(12),description:' ',types:[],ein:' ',address:' ',email:' ',profile:{url:'javascript:alert(1)'}};dashboard.organization_logo='';await open();
 assert.equal(await page.locator('.website-action').count(),0);assert.equal(await page.locator('.classification').count(),0);assert.equal(await page.locator('.organization-logo img').count(),0);assert.equal(await page.locator('dl dt').count(),1);assert.ok((await page.locator('.organization-description').innerText()).includes('not provided'));assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert.equal(await page.locator('.trust-resource').count(),3);
 results.push('Long name; missing story/logo/classification/website/EIN/address; dangerous website rejected; independent lookups remain without ratings');
 record.address='Irvine';record.profile={url:'example.org'};dashboard.organization_logo='/broken-logo.png';await open();await page.waitForFunction(()=>!document.querySelector('.organization-logo img'));assert.equal(await page.locator('.website-action').getAttribute('href'),'https://example.org/');assert.ok((await page.locator('dl').innerText()).includes('Irvine'));results.push('Incomplete address preserved; legacy scheme-less website supported; broken logo fallback');
  for (const [background, foreground, expectedBackground, expectedText] of [
    ['#005b9a', '#ffffff', 'rgb(0, 91, 154)', 'rgb(255, 255, 255)'],
    ['#fff2cc', '#102044', 'rgb(255, 242, 204)', 'rgb(16, 32, 68)']
  ]) {
    dashboard.personalization_settings.selected_theme = {header_background_color:background, header_text_color:foreground};
    await page.reload();
    await page.getByRole('heading',{name:'Our story & purpose',exact:true}).waitFor();
    await page.waitForFunction(expected => getComputedStyle(document.querySelector('.about-banner')).backgroundColor === expected, expectedBackground);
    for (const selector of ['.about-banner h1','.about-banner p','.organization-link'])
      assert.equal(await page.locator(selector).evaluate(el=>getComputedStyle(el).color), expectedText);
  }

 assert.deepEqual(errors,[]);fs.writeFileSync(path.join(evidence,'results.json'),JSON.stringify({results,errors,fixtureOnly:true},null,2));console.log(results.join('\n'));
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(async()=>{await browser?.close();server.close();});
