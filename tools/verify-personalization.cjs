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
 const settings=profile.personalization_settings;
 async function open(){await page.goto(entry);await page.locator('.public-featured').waitFor();await page.waitForFunction(()=>[...document.querySelectorAll('link[rel="stylesheet"]')].filter(l=>/styles\./.test(l.href)).every(l=>l.sheet&&l.media!=='print'));}
 for(const layout of ['Default','Right-Split','Left-Split','Hero','Unknown',null]){
  settings.selected_content_layout=layout;await open();
  assert.equal(await page.locator('app-main-layout').getAttribute('data-content-layout'),['Unknown',null].includes(layout)?'Default':layout);
  for(const width of [1440,768,375,320]){
   await page.setViewportSize({width,height:1000});
   const media=await page.locator('.public-featured-media').first().boundingBox(),body=await page.locator('.public-featured-body').first().boundingBox();
   if(width<768)assert.ok(body.y>=media.y+media.height-2,'mobile stack '+layout);
   else if(layout==='Left-Split')assert.ok(media.x>body.x,'left information column');
   else assert.ok(body.x>media.x,'right information column '+layout);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'no overflow '+layout+' '+width);
   if(width===1440) await page.locator('.public-featured').first().screenshot({path:path.join(evidence,'personalization-desktop-'+(layout||'missing')+'.png')});
  }
  await page.screenshot({path:path.join(evidence,'personalization-'+(layout||'missing')+'.png'),fullPage:true});
 }
 settings.selected_theme={header_background_color:'#123456',header_text_color:'#ffffff',accent_background_color:'#e0f0ff',footer_background_color:'#112233',footer_text_color:'#ffffff'};
 for(const layout of ['Mega','Call To Action','Hybrid']){
  settings.selected_footer_layout=layout;settings.footer_columns={one:{header:'Our Organization',items:[{label:'Our mission',link:'example.org/mission'},{label:'Office hours',link:''},{label:'Unsafe link',link:'javascript:alert(1)'}]}};
  await open();assert.equal(await page.locator('.site-footer').getAttribute('data-layout'),layout);
  assert.equal(await page.getByRole('link',{name:'Our mission',exact:true}).getAttribute('href'),'https://example.org/mission');
  assert.equal(await page.getByRole('link',{name:'Unsafe link',exact:true}).count(),0);
  assert.equal(await page.locator('.site-footer').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(17, 34, 51)');
  assert.equal(await page.locator('.public-featured').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(224, 240, 255)');
 }
 for(const layout of ['Default','Single Board','Center Board','Right Board','Unknown']){
  settings.selected_page_layout=layout;await open();assert.equal(await page.locator('app-main-layout').getAttribute('data-page-layout'),layout==='Unknown'?'Default':layout);
 }
 delete profile.personalization_settings;await open();assert.equal(await page.locator('app-main-layout').getAttribute('data-content-layout'),'Default');assert.equal(await page.locator('.site-footer').getAttribute('data-layout'),'Default');
 assert.deepEqual(errors,[]);console.log('PASS: saved content layouts at four widths; page choices; custom footer layouts and safe links; theme colors; missing/unknown settings; no browser errors.');
})().catch(error=>{console.error(error);console.error(errors);process.exitCode=1;}).finally(async()=>{await browser?.close();server.close();});
