/* Isolated browser fixtures: never sends API traffic, payments, or messages. */
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = process.env.RAFFLE_REPO || path.resolve(__dirname, '..');
const dist = path.resolve(process.env.RAFFLE_BUILD || path.join(root, 'dist/createjustice/browser'));
const evidence = process.env.RAFFLE_EVIDENCE_DIR || path.join(root, 'artifacts/raffle-refinement');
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
const profile={organization_id:'fixture-org',organization_display_name:'Raffle QA Organization',account_type:'organization',geo_info:{time_zone_name:'America/Los_Angeles'},available_services:channels.map(Key=>({Key,Value:true})),available_service_info:channels.map(name=>({name,available:true,banner_title:name,banner_icon:'/assets/images/Newui-image/events.webp'})),personalization_settings:{selected_footer_layout:'Default',footer_columns:{}}};
const bundle={bundle_id:'single',name:'Single entry',entries_per_bundle:1,price:10,available:true};
const rows=Array.from({length:10},(_,i)=>({event_id:'r'+i,open:true,name:i===8?'A long raffle title that wraps naturally without clipping the purchase actions':'Raffle '+i,description:'Approved raffle description with all details preserved. '.repeat(i===8?20:2),event_datetime:'2099-05-01T18:00:00Z',drawing_datetime:`2099-06-${String(20-i).padStart(2,'0')}T18:30:00Z`,event_end_datetime:null,image_url:i===9?'':'/assets/images/event-sideimage.png',location:{city:i%2?'Irvine':'Tustin',state:'CA'},location_name:'Community venue',price:25,drawing_level:'event',raffle_bundles:i===7?[]:i===6?[{...bundle,available:false}]:[bundle,{...bundle,bundle_id:'triple',name:'Three entries',entries_per_bundle:3,price:25}]}));
const packages=[{event_id:'r0',event_type:'raffle',sponsorship_package_id:'s0',name:'Raffle Sponsor',available:true,quantity_available:2,quantity_remaining:1,price:100}];
let scenario='many',apiError=false;const calls={};const errors=[],results=[];let browser;
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const origin=process.env.RAFFLE_TEST_ORIGIN||'http://127.0.0.1:'+server.address().port;
 browser=await chromium.launch({channel:'msedge',headless:true});
 const context=await browser.newContext({viewport:{width:1440,height:1000}});
 await context.route('**/*',async route=>{
  const url=new URL(route.request().url());if(url.hostname==='cdn.jsdelivr.net' && url.pathname.includes('bootstrap-icons@'))return route.continue();if(process.env.FEATURED_LAYOUT_CHECK && ['cdn.jsdelivr.net','fonts.gstatic.com','cdn.syncfusion.com'].includes(url.hostname) && route.request().method()==='GET') return route.continue();if(url.origin===origin)return route.continue();
  if(url.hostname==='fonts.googleapis.com')return route.fulfill({contentType:'text/css',body:''});
  if(url.hostname==='cdnjs.cloudflare.com'&&url.pathname.includes('/jquery/'))return route.fulfill({contentType:'application/javascript',path:path.join(root,'node_modules/jquery/dist/jquery.min.js')});
  if(url.hostname==='cdn.jsdelivr.net'&&url.pathname.includes('/bootstrap-icons@')&&process.env.EVENTS_ICON_FIXTURE)return route.fulfill({path:path.join(process.env.EVENTS_ICON_FIXTURE,url.pathname.includes('/fonts/')?'fonts/'+path.basename(url.pathname):'bootstrap-icons.css')});
  if(url.hostname==='api.gogiveanywhere.com'){
   let data=[];
   if(url.pathname.endsWith('/dashboard/info'))data=profile;
   else if(url.pathname.endsWith('/sponsorship/packages'))data=packages;
   else if(url.pathname.endsWith('/raffles/open')){
    if(apiError)return route.fulfill({status:503,body:'{}',contentType:'application/json'});
    data=scenario==='zero'?[]:scenario==='one'?[rows[0]]:rows;
   }else if(url.pathname.endsWith('/auctions'))data=rows;
   else if(url.pathname.endsWith('/prizes')){
    const id=url.pathname.split('/').at(-2);calls[id]=(calls[id]||0)+1;
    data=id==='r9'?[]:[{raffle_prize_id:'p-'+id,name:'Prize for '+id,image_url:'/assets/images/event-sideimage.png',prize_value:100},...(id==='r0'?[{raffle_prize_id:'p2',name:'Second prize',prize_value:50}]:[])];
   }else if(url.pathname.endsWith('/tickettypes'))data=[{available:true}];
   return route.fulfill({contentType:'application/json',body:JSON.stringify(data)});
  }
  return route.abort();
 });

 const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
 await page.goto(origin+'/raffle/r0?organizationid=fixture-org&qrcode_id=qa');
 const actions=page.locator('.featured .raffle-actions');await actions.waitFor();
 async function verifyRow(expected){
  const controls=actions.locator(':scope > a, :scope > button');assert.equal(await controls.count(),expected);
  const boxes=await controls.evaluateAll(nodes=>nodes.map(node=>({top:node.getBoundingClientRect().top,height:node.getBoundingClientRect().height,width:node.getBoundingClientRect().width,scroll:node.scrollWidth,client:node.clientWidth,icons:node.querySelectorAll('i[aria-hidden="true"]').length})));
  for(const box of boxes){assert.ok(Math.abs(box.top-boxes[0].top)<1);assert.ok(Math.abs(box.height-boxes[0].height)<1);assert.equal(box.icons,1);assert.ok(box.scroll<=box.client+1);assert.ok(box.height>=44);}
 }
 for(const width of [1440,820,390]){await page.setViewportSize({width,height:1000});await verifyRow(4);await actions.screenshot({path:path.join(evidence,'actions-'+width+'.png')});}
 const activity=actions.getByRole('button',{name:'Recent purchases & winners'});await activity.click();assert.equal(await actions.getByRole('button',{name:'Hide raffle activity'}).getAttribute('aria-expanded'),'true');await verifyRow(4);
 packages.splice(0);await page.reload();await actions.waitFor();await verifyRow(3);await actions.screenshot({path:path.join(evidence,'actions-three-mobile.png')});
 assert.deepEqual(errors,[]);console.log('PASS raffle actions: one row, equal heights, wrapping without overflow, icons on every action, optional sponsor, activity toggle at desktop/tablet/mobile.');
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(async()=>{if(browser)await browser.close();server.close();});
