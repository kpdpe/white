/* Isolated browser fixtures: never sends API traffic, payments, or messages. */
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = path.resolve(__dirname, '..');
const dist = path.join(root, 'dist/createjustice/browser');
const evidence = process.env.EVENTS_EVIDENCE_DIR || path.join(root, 'artifacts/events-makeover');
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

const errors=[], results=[]; let browser; let noCampaigns=false; let minimalCampaign=false;
const campaigns=Array.from({length:4},(_,i)=>({qrcode_id:'campaign-'+i,owner_id:'fixture-org',campaign:['General Fund','School Essentials','Community Meals','Safe Shelter'][i],description:'Help our community thrive through practical support, connection, and generosity. Your gift provides essential resources for neighbors and families. '.repeat(3),tagline:'Together, we make a difference.',show_campaign:true,show_details:true,has_target_goal:true,percent_goal:65,goal_amount:50000,received_amount:32500,gifts:128,image_url:'/assets/images/Newui-image/about-us.webp',qrcode_url:'/assets/images/qr-code.png',video_url:'https://www.youtube.com/watch?v=dQw4w9WgXcQ',give_now_url:'https://payments.example.test/give?campaign='+i,call_to_action_buttons:{give_now:true,recurring_donation:true,sponsor:true,pledge_future_donation:true}}));
const profile={organization_id:'fixture-org',organization_display_name:'Community Care Foundation',account_type:'organization',open_campaigns:campaigns,geo_info:{time_zone_name:'America/Los_Angeles'},available_services:['campaign','event','raffle','auction','class','store'].map(Key=>({Key,Value:true})),available_service_info:[],personalization_settings:{selected_page_layout:'Default',selected_content_layout:'Default',selected_footer_layout:'Default',footer_columns:{}}};
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve)); const origin=process.env.CAMPAIGN_TEST_ORIGIN || 'http://127.0.0.1:'+server.address().port;
 browser=await chromium.launch({channel:'msedge',headless:true}); const context=await browser.newContext({viewport:{width:1440,height:1000}});
 await context.route('**/*',async route=>{const url=new URL(route.request().url());if(process.env.FEATURED_LAYOUT_CHECK && ['cdn.jsdelivr.net','fonts.gstatic.com','cdn.syncfusion.com'].includes(url.hostname) && route.request().method()==='GET') return route.continue();if(url.hostname==='fonts.googleapis.com')return route.fulfill({contentType:'text/css',body:''});if(process.env.CAMPAIGN_QA_PHOTO && (url.pathname === '/assets/images/Newui-image/about-us.webp' || url.hostname === 'i.ytimg.com')) return route.fulfill({contentType:'image/png',path:process.env.CAMPAIGN_QA_PHOTO});if(url.hostname === 'payments.example.test') return route.fulfill({contentType:'text/html',body:'Fixture donation handoff'});if(url.pathname.includes('/individual/recuringsetup/')) return route.fulfill({contentType:'text/html',body:'<h1>Recurring setup handoff</h1>'});if(url.origin===origin)return route.continue();
 if(url.hostname==='cdnjs.cloudflare.com' && url.pathname.includes('/jquery/'))return route.fulfill({contentType:'application/javascript',path:path.join(root,'node_modules/jquery/dist/jquery.min.js')});
 if(url.hostname==='cdn.jsdelivr.net' && url.pathname.includes('/bootstrap-icons@') && process.env.EVENTS_ICON_FIXTURE){const rel=url.pathname.includes('/fonts/')?'fonts/'+path.basename(url.pathname):'bootstrap-icons.css';return route.fulfill({path:path.join(process.env.EVENTS_ICON_FIXTURE,rel)});}
 if(url.hostname==='api.gogiveanywhere.com'){let data=[];
 if(url.pathname.endsWith('/dashboard/info'))data={...profile,open_campaigns:noCampaigns?[]:minimalCampaign?[{...campaigns[0],tagline:'   ',description:'Legacy campaign',video_url:null,received_amount:null,gifts:null,goal_amount:null,call_to_action_buttons:{give_now:true}}]:campaigns};
 else if(url.pathname.endsWith('/bulletin/images'))data={images:[{Url:'/assets/images/Newui-image/about-us.webp'},{Url:'/assets/images/login-bg.png'}]};
 else if(url.pathname.endsWith('/bulletin/videos'))data=[{name:'Our community at work',video_url:'https://www.youtube.com/watch?v=dQw4w9WgXcQ'}];
 else if(url.pathname.endsWith('/updates'))data=minimalCampaign?[]:process.env.UPDATES_ONLY?Array.from({length:7},(_,i)=>({name:'Update '+i,description:'Community progress and local support. '.repeat(20),create_date:'2026-10-'+(17-i)+'T00:00:00Z'})):[{name:'Making a difference',description:'Your generosity has helped local families.',create_date:'2026-10-15T00:00:00Z'}];
 else if(url.pathname.endsWith('/data/sql/trigger'))data='fixture';
 else if(url.pathname.endsWith('/data/sql/fixture/result'))data={execution_status:'completed',data_set:minimalCampaign?[]:[{transactiondate:'2026-10-15T00:00:00Z',givername:'Sample Supporter',giveamount:'125',campaigntype:'donate'}]};
 return route.fulfill({contentType:'application/json',body:JSON.stringify(data)});}
 if(url.hostname==='www.youtube-nocookie.com')return route.fulfill({contentType:'text/html',body:'<p>Isolated video fixture</p>'});
 if(url.hostname==='i.ytimg.com')return route.fulfill({contentType:'image/webp',path:path.join(root,'src/assets/images/Newui-image/about-us.webp')});
 return route.abort();});
 const page=await context.newPage();page.on('requestfailed',r=>{if(r.url().includes('styles.'))console.log('CSS failed',r.url(),r.failure());});page.on('pageerror',e=>errors.push(e.message));const entry=origin+'/campaign?organizationid=fixture-org';await page.goto(entry); if(process.env.UPDATES_ONLY){
 await page.getByRole('tab',{name:'Updates',exact:true}).click();
 const panel=page.locator('#campaign-updates');
 assert.equal(await panel.locator('article').count(),3);
 assert.ok(await panel.getByRole('button',{name:'Previous',exact:true}).isDisabled());
 await panel.getByRole('button',{name:'Read more',exact:true}).first().click();
 assert.ok((await panel.locator('article p').first().innerText()).length>200);
 await panel.getByRole('button',{name:'Read less',exact:true}).click();
 assert.ok((await panel.locator('article p').first().innerText()).length<=201);
 await panel.getByRole('button',{name:'Next',exact:true}).click();
 assert.match(await panel.innerText(),/2 of 3/);
 await panel.getByRole('button',{name:'Next',exact:true}).click();
 assert.equal(await panel.locator('article').count(),1);
 assert.ok(await panel.getByRole('button',{name:'Next',exact:true}).isDisabled());
 await panel.getByRole('button',{name:'Previous',exact:true}).click();
 assert.equal(await panel.locator('article').count(),3);
 for(const width of [320,375,768,1440]){await page.setViewportSize({width,height:1000});assert.equal(await panel.evaluate(el=>getComputedStyle(el).overflowY),'visible');assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));}
 assert.deepEqual(errors,[]);console.log('PASS three updates/page, expansion/collapse, Previous/Next boundaries and no internal scrollbar at four widths.');return;
 }
 await page.locator('.campaign-feature h2').waitFor();await page.locator('.community-card').first().waitFor();

  if(process.env.FEATURED_LAYOUT_CHECK) await require('./check-featured-layout.cjs')(page, 'campaign', entry, campaigns[0], evidence);
  if(process.env.FEATURED_LAYOUT_ONLY) return;
 assert.equal(await page.locator('.campaign-feature h2').innerText(),'General Fund');assert.equal(await page.locator('.support-card').count(),3);assert.equal(await page.locator('.community-card').count(),3);assert.equal(await page.locator('app-events-public-footer').count(),1);
 assert.deepEqual(await page.locator('.campaign-section>h2').allTextContents(),['Other Ways to Support','More Campaigns to Support','Community in Action']);assert.equal(await page.locator('.campaign-public iframe').count(),0);
 await page.getByRole('tab',{name:'Fundraising Details',exact:true}).click();await page.getByText('Recent gifts',{exact:true}).click();await page.getByText('Sample Supporter',{exact:true}).waitFor();
 await page.getByRole('tab',{name:'Updates',exact:true}).click();await page.getByRole('heading',{name:'Making a difference'}).waitFor();
 await page.getByRole('tab',{name:'Our Mission',exact:true}).click();
 for(const width of [320,375,768,1024,1440]){await page.setViewportSize({width,height:1000});await page.waitForFunction(()=>Array.from(document.querySelectorAll('link[rel=stylesheet]')).filter(l=>l.href.includes('/styles.')).every(l=>l.media!=='print'), null, {timeout:5000}).catch(async e=>{console.log(await page.evaluate(()=>Array.from(document.querySelectorAll('link[rel=stylesheet]')).map(l=>({href:l.href,media:l.media,sheet:!!l.sheet,onload:l.getAttribute('onload')}))));throw e;}); assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,'Overflow '+width);await page.screenshot({path:path.join(evidence,'campaign-'+width+'.png'),fullPage:true});}
 await page.getByRole('button',{name:'Scan to donate securely'}).click();await page.locator('dialog[open] img').waitFor();await page.keyboard.press('Escape');assert.equal(await page.locator('dialog[open]').count(),0);
 await page.getByRole('button',{name:'Videos',exact:true}).click();assert.equal(await page.locator('.community-card').count(),1);await page.getByRole('button',{name:'Play Our community at work'}).click();await page.locator('dialog[open] iframe').waitFor();await page.keyboard.press('Escape');await page.locator('.campaign-public iframe').waitFor({state:'detached'});assert.equal(await page.locator('.campaign-public iframe').count(),0);
 await page.getByRole('button',{name:'Photos',exact:true}).click();assert.equal(await page.locator('.community-card').count(),2);await page.getByRole('button',{name:'View Community photo 1'}).click();await page.locator('dialog[open] img').waitFor();await page.getByRole('button',{name:'Close media'}).click();
 await page.locator('.support-content').first().getByRole('button',{name:'View Campaign',exact:true}).click();await page.waitForFunction(()=>document.querySelector('.campaign-feature h2')?.textContent==='School Essentials');assert.equal(new URL(page.url()).searchParams.get('qrcode_id'),'campaign-1');
 await page.getByRole('button',{name:'Recurring Giving',exact:true}).waitFor();assert.equal(await page.locator('.campaign-qr img').getAttribute('src'),campaigns[1].qrcode_url);
 await page.evaluate(()=>{window.open=(url)=>{window.__qaOpenedUrl=url;return null;};});
 const selectedPage=page.url();await page.getByRole('button',{name:'Recurring Giving',exact:true}).click();await page.waitForURL('**/individual/recuringsetup/campaign-1**');assert.equal(new URL(page.url()).searchParams.get('ownerId'),'fixture-org');await page.goto(selectedPage);await page.getByRole('button',{name:'Become a Sponsor',exact:true}).waitFor();await page.evaluate(()=>{window.open=(url)=>{window.__qaOpenedUrl=url;return null;};});
 await page.getByRole('button',{name:'Become a Sponsor',exact:true}).click();assert.match(await page.evaluate(()=>window.__qaOpenedUrl), /sponsor\/fixture-org\/campaign-1/);
 await page.locator('.support-content').first().getByRole('button',{name:'Donate Now',exact:true}).click();await page.waitForURL('https://payments.example.test/**');assert.equal(new URL(page.url()).searchParams.get('qrcode_id'),'campaign-0');
 minimalCampaign=true;await page.goto(entry);await page.locator('.campaign-feature h2').waitFor();
 assert.equal(await page.locator('.campaign-tag').count(),0);assert.equal(await page.locator('.support-card').count(),0);
 assert.equal(await page.getByRole('button',{name:'Recurring Giving',exact:true}).count(),0);
 assert.equal(await page.getByRole('button',{name:'Become a Sponsor',exact:true}).count(),0);
 assert.equal(await page.getByRole('button',{name:'Watch campaign video',exact:true}).count(),0);
 assert.equal(await page.getByRole('tab',{name:'Updates',exact:true}).count(),0);
 assert.equal(await page.getByRole('tab',{name:'Fundraising Details',exact:true}).count(),0);
 assert.equal(await page.locator('.featured-meter progress').count(),0);
 await page.getByText('Fundraising progress is currently unavailable.',{exact:true}).waitFor();
 minimalCampaign=false;
 noCampaigns=true;await page.goto(entry);await page.getByRole('heading',{name:'No campaigns available'}).waitFor();
 assert.deepEqual(errors,[]);results.push('Campaign tabs, gifts, updates, section order, footer, QR enlargement, media filters, click-to-load video, Escape, campaign selection and empty state passed.','No page overflow at 320, 375, 768, 1024 and 1440 pixels.');console.log(results.join('\n'));fs.writeFileSync(path.join(evidence,'campaign-results.json'),JSON.stringify({results,errors},null,2));
})().catch(error=>{console.error(error);console.error(errors);process.exitCode=1;}).finally(async()=>{await browser?.close();server.close();});
