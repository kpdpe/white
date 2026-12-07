/* Isolated browser fixtures: never sends API traffic, payments, or messages. */
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = path.resolve(__dirname, '..');
const dist = path.join(root, 'dist/createjustice/browser');
const evidence = process.env.CLASS_EVIDENCE_DIR || path.join(root, 'artifacts/class-refinement');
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
const profile={organization_id:'fixture-org',organization_display_name:'Classes QA Organization',account_type:'organization',geo_info:{time_zone_name:'America/Los_Angeles'},available_services:channels.map(Key=>({Key,Value:true})),available_service_info:channels.map(name=>({name,available:true,banner_title:name,banner_icon:'/assets/images/Newui-image/events.webp'})),personalization_settings:{selected_footer_layout:'Default',footer_columns:{}}};


const rows=Array.from({length:10},(_,i)=>({class_id:'c'+i,account_id:'fixture-org',display:i!==9,open:i!==5,status_state:i===5?'Closed':'Created',name:i===8?'A long class and workshop title that wraps without clipping the registration actions':'Class '+i,description:'Learn and connect with your community. '.repeat(i===8?30:8),start_date:'2020-01-01T00:00:00Z',end_date:null,class_start_time:'2020-01-01T18:30:00Z',class_end_time:'2020-01-01T20:00:00Z',price:i===2?0:i===4?null:25,max_capacity:100,image_url:i===8?'':'/assets/images/event-sideimage.png',location_name:i===4?'Online':'Community Center',location:{city:i%2?'Irvine':'Tustin',state:'CA'},schedule:i===1?{frequency:'onetime'}:i===2?{frequency:'daily',interval:1,count:10}:{frequency:'weekly',recurrence_rule:'FREQ=WEEKLY;BYDAY=WE;COUNT=10',time_zone:''},instructor:'Community instructor'}));
rows[1].start_date='2099-06-19T00:00:00Z';
const dates=id=>id==='c6'?[]:[`2099-06-${String(20-Number(id.slice(1))).padStart(2,'0')}T18:30:00Z`,`2099-07-20T18:30:00Z`];
let scenario='many',scheduleError=false,apiError=false;const scheduleCalls={},availabilityCalls={},errors=[],results=[];let browser;
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const origin=process.env.CLASS_TEST_ORIGIN||'http://127.0.0.1:'+server.address().port;
 browser=await chromium.launch({channel:'msedge',headless:true});const context=await browser.newContext({viewport:{width:1440,height:1000}});
 await context.route('**/*',async route=>{
  const url=new URL(route.request().url());if(process.env.FEATURED_LAYOUT_CHECK && ['cdn.jsdelivr.net','fonts.gstatic.com','cdn.syncfusion.com'].includes(url.hostname) && route.request().method()==='GET') return route.continue();if(url.origin===origin)return route.continue();
  if(url.hostname==='cdn.syncfusion.com')return route.continue();
  if(url.hostname==='fonts.googleapis.com')return route.fulfill({contentType:'text/css',body:''});
  if(url.hostname==='cdnjs.cloudflare.com'&&url.pathname.includes('/jquery/'))return route.fulfill({contentType:'application/javascript',path:path.join(root,'node_modules/jquery/dist/jquery.min.js')});
  if(url.hostname==='cdn.jsdelivr.net'&&url.pathname.includes('/bootstrap-icons@')&&process.env.EVENTS_ICON_FIXTURE)return route.fulfill({path:path.join(process.env.EVENTS_ICON_FIXTURE,url.pathname.includes('/fonts/')?'fonts/'+path.basename(url.pathname):'bootstrap-icons.css')});
  if(url.hostname==='api.gogiveanywhere.com'){
   let data=[];
   if(url.pathname.endsWith('/dashboard/info'))data=profile;
   else if(url.pathname.endsWith('/classes')){if(apiError)return route.fulfill({status:503,contentType:'application/json',body:'{}'});data=scenario==='zero'?[]:scenario==='one'?[rows[0]]:rows;}
   else if(url.pathname.endsWith('/schedule')){const id=url.pathname.split('/').at(-2);scheduleCalls[id]=(scheduleCalls[id]||0)+1;if(scheduleError&&id==='c0')return route.fulfill({status:503,contentType:'application/json',body:'{}'});const body=route.request().postDataJSON();assert.equal(body.account_id,'fixture-org');assert.ok(body.start_date);data={schedule:dates(id)};}
   else if(url.pathname.endsWith('/availability')){const id=url.pathname.split('/').at(-2),body=route.request().postDataJSON();availabilityCalls[id]=(availabilityCalls[id]||0)+1;assert.equal(body.signup_classes.length,1);assert.ok(Date.parse(body.signup_classes[0].class_date)>Date.now());data=[{class_id:id,class_date_time:body.signup_classes[0].class_date.slice(0,10)+'T00:00:00Z',available_capacity:id==='c7'?0:5,status_state:'Created'}];}
   else if(/\/classes\/c\d+$/.test(url.pathname))data=rows.find(row=>row.class_id===url.pathname.split('/').at(-1));
   return route.fulfill({contentType:'application/json',body:JSON.stringify(data)});
  }return route.abort();
 });
 const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));const entry=origin+'/class/c0?organizationid=fixture-org&qrcode_id=qa';
 await page.goto(entry);await page.locator('article.featured').getByRole('link',{name:'Register Now',exact:true}).waitFor();await page.waitForFunction(()=>!document.querySelector('.classes-page')?.textContent.includes('Loading schedule'));

  if(process.env.FEATURED_LAYOUT_CHECK) await require('./check-featured-layout.cjs')(page, 'class', entry, rows[0], evidence);
  if(process.env.FEATURED_LAYOUT_ONLY) return;
 assert.equal(await page.locator('.class-card').count(),3);assert.match(await page.locator('.featured .next-session').innerText(),/11:30 AM PDT/);assert.match(await page.locator('.featured .class-facts').innerText(),/90 minutes/);assert.match(await page.locator('.featured .registration-status').innerText(),/5 seats/);assert.match(await page.locator('.featured .class-price').innerText(),/25.00.*per participant, per session/);
 assert.match(await page.locator('.class-card h3').first().innerText(),/long class/);const full=page.locator('.class-card').filter({hasText:'Class 7'});assert.match(await full.locator('.registration-status').innerText(),/Next session full/);assert.equal(await full.getByRole('link',{name:'Register for Class',exact:true}).count(),0);
 assert.match(await page.locator('article.featured').getByRole('link',{name:'Register Now'}).getAttribute('href'),/class\/classdetail\/c0.*organizationid=fixture-org.*qrcode_id=qa/);
 assert.match(await page.locator('meta[property="og:url"]').getAttribute('content'),/class\/c0/);
 results.push('API next occurrence, per-session capacity rather than maximum, full state, price/duration and registration URL');
 await require('./assert-channel-qr.cjs')(page,'class');
 for(const width of [320,375,768,1024,1440]){await page.setViewportSize({width,height:1000});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Overflow '+width);assert.equal(await page.locator('.class-grid').evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length),width<640?1:width<1024?2:3);const detail=page.locator('article.featured');assert.equal(await detail.locator('app-channel-highlights h3').innerText(),'Class Highlights');
 if(width>=768){await page.waitForFunction(()=>{const l=document.querySelector('.unified-detail .public-featured-share').getBoundingClientRect(),r=document.querySelector('.unified-detail .detail-actions').getBoundingClientRect();return Math.abs(l.y-r.y)<2&&Math.abs(l.height-r.height)<2;});}
 else{const body=await detail.locator('.public-featured-body').boundingBox(),actions=await detail.locator('.detail-actions').boundingBox(),group=await detail.locator('.detail-impact-share').boundingBox();assert.ok(actions.y>=body.y+body.height-1&&group.y>=actions.y+actions.height-1);}
 await detail.screenshot({path:path.join(evidence,'classes-'+width+'.png')});assert.ok(await page.locator('article.featured').evaluate(el=>{const outer=el.getBoundingClientRect(),body=el.querySelector('.feature-body').getBoundingClientRect();return body.right<=outer.right+1&&body.width<=outer.width+1;}),'Featured content clipping '+width);if(width===375)await page.screenshot({path:path.join(evidence,'classes-mobile-viewport.png')});}
 results.push('Five widths: three/two/one columns, missing image, long content and no overflow');
 for(const width of [1440,375]){await page.setViewportSize({width,height:1000});const card=page.locator('.class-card').first(),toggle=card.locator('.tile-share-trigger');await toggle.click();assert.equal(await page.locator('.tile-share-grid button:visible').count(),9);await toggle.press('Tab');await page.keyboard.press('Escape');assert.equal(await toggle.getAttribute('aria-expanded'),'false');assert.ok(await toggle.evaluate(el=>el===document.activeElement));await toggle.click();await page.getByRole('heading',{name:'More Classes & Workshops'}).click();assert.equal(await toggle.getAttribute('aria-expanded'),'false');}
 await page.evaluate(()=>{window.open=url=>{window.sharedUrl=url;return null;};Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async value=>{window.copiedUrl=value;}}});});await page.locator('article.featured').getByRole('button',{name:'Copy class link',exact:true}).click();assert.match(await page.evaluate(()=>window.copiedUrl),/class\/c0/);await page.locator('article.featured').getByRole('button',{name:'Share on Facebook',exact:true}).click();assert.match(await page.evaluate(()=>window.sharedUrl),/class.*c0/);
 results.push('Class-specific share/copy URLs, all providers, keyboard/mobile disclosure and focus return');
 await page.locator('article.featured').getByRole('button',{name:'Details',exact:true}).click();assert.match(await page.locator('#class-details').innerText(),/Community instructor.*Upcoming sessions/s);assert.equal(await page.locator('#class-details li').count(),2);await page.locator('article.featured').getByRole('button',{name:'Details',exact:true}).click();
 const prior=JSON.stringify(scheduleCalls);await page.getByRole('searchbox').fill('Class 2');assert.equal(await page.locator('.class-card').count(),1);assert.match(await page.locator('.class-card .class-price').innerText(),/Free/);assert.match(await page.locator('.class-card .recurrence').innerText(),/Every day/);assert.equal(JSON.stringify(scheduleCalls),prior);
 await page.getByRole('searchbox').fill('no match');assert.equal(await page.locator('.class-card').count(),0);await page.getByRole('button',{name:'Clear filters'}).click();await page.getByRole('button',{name:'Next',exact:true}).click();assert.match(await page.locator('.results').innerText(),/4–6 of 8/);
 await page.getByRole('combobox',{name:'Schedule',exact:true}).selectOption('onetime');assert.equal(await page.locator('.class-card').count(),1);assert.match(await page.locator('.results').innerText(),/1–1 of 1/);await page.getByRole('combobox',{name:'Location',exact:true}).selectOption('Tustin');assert.equal(await page.locator('.class-card').count(),0);await page.getByRole('button',{name:'Clear filters'}).click();
 await page.getByRole('combobox',{name:'Sessions',exact:true}).selectOption('none');assert.equal(await page.locator('.class-card').count(),1);assert.match(await page.locator('.class-card .registration-status').innerText(),/No upcoming sessions/);
 results.push('Full details and actual schedule, free class, filters/search, pagination reset, exhausted schedule and cached API requests');
 for(const value of ['', 'invalid-zone', 'Pacific Standard Time']){profile.geo_info.time_zone_name=value;await page.goto(entry);await page.locator('article.featured').getByRole('link',{name:'Register Now',exact:true}).waitFor();assert.match(await page.locator('.featured .next-session').innerText(),value==='Pacific Standard Time'?/11:30 AM PDT/:/6:30 PM UTC/);}
 rows[0].schedule.time_zone='America/New_York';await page.reload();await page.locator('article.featured').getByRole('link',{name:'Register Now',exact:true}).waitFor();assert.match(await page.locator('.featured .next-session').innerText(),/2:30 PM EDT/);rows[0].schedule.time_zone='';
 results.push('Class timezone precedence, missing/invalid UTC and Windows organization zones');
 scheduleError=true;await page.reload();await page.locator('article.featured').getByRole('button',{name:'Retry schedule'}).waitFor();scheduleError=false;await page.locator('article.featured').getByRole('button',{name:'Retry schedule'}).click();await page.locator('article.featured').getByRole('link',{name:'Register Now',exact:true}).waitFor();
 scenario='one';await page.reload();await page.getByText('More classes are coming!',{exact:true}).waitFor();assert.equal(await page.locator('.class-card').count(),0);scenario='zero';await page.reload();await page.getByText('No published classes right now',{exact:true}).waitFor();
 scenario='many';apiError=true;await page.reload();await page.getByRole('alert').waitFor();apiError=false;await page.getByRole('button',{name:'Try again'}).click();await page.locator('article.featured').getByRole('link',{name:'Register Now',exact:true}).waitFor();
 await page.goto(entry+'&embedded=1');await page.locator('article.featured').waitFor();assert.equal(await page.locator('.browse').count(),0);
 results.push('One/zero classes, item schedule failure/retry, listing failure/retry and embedded mode');
 assert.deepEqual(errors,[]);fs.writeFileSync(path.join(evidence,'browser-results.json'),JSON.stringify({results,errors,fixtureOnly:true},null,2));console.log(results.join('\n'));
})().catch(error=>{console.error(error);fs.writeFileSync(path.join(evidence,'browser-failure.json'),JSON.stringify({error:String(error),errors,results},null,2));process.exitCode=1;}).finally(async()=>{await browser?.close();server.close();});

