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

 const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
 const entry=origin+'/campaign?organizationid=fixture-org';
 campaigns[0].description='Our community mission. '.repeat(80)+'\nImpact:\n• Primary care\n• Dental services\n• Community wellness';
 for(let mask=0;mask<8;mask++) {
   campaigns[0].call_to_action_buttons={give_now:true,recurring_donation:!!(mask&1),sponsor:!!(mask&2),pledge_future_donation:!!(mask&4)};
   await page.goto(entry);await page.locator('.campaign-feature h2').waitFor();
   const card=page.locator('.campaign-support');
   assert.equal(await card.locator('button').count(),1+Number(!!(mask&1))+Number(!!(mask&2))+Number(!!(mask&4)));
   assert.equal(await card.locator('h4').count(),mask&6?1:0);
   assert.equal(await card.locator('button.primary').count(),1);
   for(const width of [375,768,1440]) {
     await page.setViewportSize({width,height:1100});
     assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Overflow '+width+' mask '+mask);
     if(width===1440) {
       await page.waitForFunction(()=>{const l=document.querySelector('.unified-detail .public-featured-share')?.getBoundingClientRect();const r=document.querySelector('.unified-detail > .detail-actions')?.getBoundingClientRect();return innerWidth<768 || l&&r&&Math.abs(l.y-r.y)<2&&Math.abs(l.height-r.height)<2;},{},{timeout:10000});
       const left=await page.locator('.public-featured-share').boundingBox();const right=await card.boundingBox();
       assert.ok(Math.abs(left.y-right.y)<2);assert.ok(Math.abs(right.height-left.height)<2);
     }
   }
 }
 // Long copy should occupy the available height, with room reserved for progress.
 const balanced = async () => {
   await page.waitForFunction(() => {
     const visual=document.querySelector('.detail-visual')?.getBoundingClientRect();const share=document.querySelector('.public-featured-share')?.getBoundingClientRect();
     const body=document.querySelector('.public-featured-body')?.getBoundingClientRect();
     return visual && share && body && Math.abs(share.y-visual.y-16-body.height)<40;
   });
   return (await page.locator('app-balanced-description .featured-description-text').innerText()).length;
 };
 await page.setViewportSize({width:1440,height:1100});
 const visiblePreview=await balanced();
 assert.equal(await page.locator('.detail-impact-share > app-channel-highlights').count(),1);
 assert.equal(await page.locator('.detail-impact-share > .public-featured-share').count(),1);
 assert.equal(await page.locator('.detail-impact-share').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(255, 255, 255)');
 campaigns[0].show_details=false;await page.goto(entry);await page.locator('.campaign-feature h2').waitFor();
 const hiddenPreview=await balanced();assert.ok(hiddenPreview>visiblePreview,'Hidden progress gives description more room');
 assert.equal(await page.locator('.featured-meter').count(),0);
 campaigns[0].show_details=true;await page.goto(entry);await page.locator('.campaign-feature h2').waitFor();await balanced();
 assert.equal(await page.locator('.public-featured-share').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(255, 255, 255)');
 assert.equal(await page.locator('.campaign-qr-strip').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(255, 255, 255)');
 for(const width of [320,375,768,1024,1440]) {
   await page.setViewportSize({width,height:1100});
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Overflow '+width);
   if(width<768) {
     const boxes=await Promise.all(['.public-featured-media','app-channel-highlights','.public-featured-share','.public-featured-body','.campaign-support'].map(selector=>page.locator(selector).boundingBox()));
     boxes.slice(1).forEach((box,i)=>assert.ok(box.y>=boxes[i].y+boxes[i].height-1));
   }
   await page.screenshot({path:path.join(evidence,'redesign-'+width+'.png'),fullPage:true});
 }
 assert.equal(await page.locator('app-channel-highlights li').count(),3);
 await page.getByRole('button',{name:'Show More+'}).click();
 assert.equal(await page.locator('.featured-description-text').textContent(),campaigns[0].description);
 await page.getByRole('button',{name:'Show Less−'}).click();
 await page.getByRole('button',{name:'Enlarge campaign QR code'}).click();await page.locator('dialog[open] img').waitFor();await page.keyboard.press('Escape');
 await page.getByRole('tab',{name:'Fundraising Details',exact:true}).click();await page.getByText('Recent gifts',{exact:true}).click();await page.getByText('Sample Supporter',{exact:true}).waitFor();
 await page.getByRole('tab',{name:'Updates',exact:true}).click();await page.getByRole('heading',{name:'Making a difference'}).waitFor();
 campaigns[0].show_details=false;await page.goto(entry);await page.locator('.campaign-feature h2').waitFor();assert.equal(await page.locator('.featured-meter .meter-totals').count(),0);
 campaigns[0].call_to_action_buttons.give_now=false;await page.goto(entry);await page.locator('.campaign-feature h2').waitFor();
 assert.equal(await page.locator('.campaign-support .primary').count(),0);
 assert.equal(await page.locator('.campaign-qr-link').count(),0);
 assert.equal(await page.locator('.campaign-support .monthly').count(),1);
 campaigns[0].call_to_action_buttons.give_now=true;
 campaigns[0].show_details=true;campaigns[0].goal_amount=null;campaigns[0].received_amount=0;campaigns[0].gifts=0;
 campaigns[0].description='Short mission';await page.goto(entry);await page.locator('.campaign-feature h2').waitFor();
 assert.equal(await page.locator('app-channel-highlights').count(),1);assert.equal(await page.locator('.featured-meter progress').count(),0);
 await page.getByText('Be the first to give',{exact:true}).waitFor();
 await page.locator('.support-content').first().getByRole('button',{name:'View Campaign',exact:true}).click();await page.waitForFunction(()=>document.querySelector('.campaign-feature h2')?.textContent==='School Essentials');
 assert.equal(await page.locator('.campaign-badge').count(),1);
 await page.locator('.campaign-support .monthly').click();await page.waitForURL('**/individual/recuringsetup/campaign-1**');
 await page.goto(entry);await page.locator('.campaign-support .sponsor').waitFor();await page.evaluate(()=>{window.open=url=>{window.__qaOpenedUrl=url;return null;};});
 await page.locator('.campaign-support .sponsor').click();assert.match(await page.evaluate(()=>window.__qaOpenedUrl),/sponsor\/fixture-org\/campaign-0/);
 await page.locator('.campaign-support .pledge').click();assert.ok(await page.evaluate(()=>!!window.__qaOpenedUrl));
 await page.locator('.campaign-support .primary').click();await page.waitForURL('https://payments.example.test/**');assert.equal(new URL(page.url()).searchParams.get('qrcode_id'),'campaign-0');
 assert.deepEqual(errors,[]);
 console.log('PASS: eight CTA configurations, five widths, mobile ordering, equal lower cards, description, impact, tabs, QR, privacy, no goal, zero gifts, campaign selection and donation handoffs.');
})().catch(async error=>{console.error(error);console.error(errors);const diagnostic=browser?.contexts()[0]?.pages()[0];if(diagnostic){console.error(await diagnostic.evaluate(()=>Object.fromEntries(['.unified-detail','.detail-visual','.public-featured-body','.detail-impact-share','.public-featured-share','.detail-actions'].map(s=>{const e=document.querySelector(s),r=e?.getBoundingClientRect(),c=e&&getComputedStyle(e);return [s,{top:r?.top,height:r?.height,row:c?.gridRow,rows:c?.gridTemplateRows,target:c?.getPropertyValue('--detail-top-height')}]}))));await diagnostic.screenshot({path:path.join(evidence,'grouping-diagnostic.png'),fullPage:true});}process.exitCode=1;}).finally(async()=>{await browser?.close();server.close();});
