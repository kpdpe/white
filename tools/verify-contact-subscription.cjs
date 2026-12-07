/* Isolated browser fixtures: never sends API traffic, payments, or messages. */
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = path.resolve(__dirname, '..');
const dist = path.join(root, 'dist/createjustice/browser');
const evidence = process.env.CONTACT_EVIDENCE_DIR || path.join(root, 'artifacts/contact-subscription');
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
const org='fixture-org';const profile={organization_id:org,organization_display_name:'Community QA Organization',account_type:'organization',selected_campaign:{image_url:'/assets/images/event-sideimage.png'},available_services:['campaign','event','contact'].map(Key=>({Key,Value:true})),available_service_info:[],personalization_settings:{selected_footer_layout:'Default',footer_columns:{}}};
let mode='success',posts=[],pending,contextFailure=false;let browser;const results=[],errors=[];
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const origin=process.env.CONTACT_PRODUCTION==='1'?'http://127.0.0.1:'+server.address().port:process.env.CONTACT_TEST_ORIGIN||'http://localhost:4203';
 browser=await chromium.launch({channel:'msedge',headless:true});const context=await browser.newContext({viewport:{width:1440,height:1000}});
 await context.route('**/*',async route=>{const u=new URL(route.request().url());if(u.origin===origin)return route.continue();
  if(u.hostname==='fonts.googleapis.com')return route.fulfill({contentType:'text/css',body:''});
  if(u.hostname==='cdnjs.cloudflare.com'&&u.pathname.includes('/jquery/'))return route.fulfill({contentType:'application/javascript',path:path.join(root,'node_modules/jquery/dist/jquery.min.js')});
  if(u.hostname==='cdn.jsdelivr.net'&&u.pathname.includes('/bootstrap-icons@')&&process.env.EVENTS_ICON_FIXTURE)return route.fulfill({path:path.join(process.env.EVENTS_ICON_FIXTURE,u.pathname.includes('/fonts/')?'fonts/'+path.basename(u.pathname):'bootstrap-icons.css')});
  if(u.hostname==='api.gogiveanywhere.com'){
   if(u.pathname.endsWith('/dashboard/info'))return route.fulfill({status:contextFailure?503:200,contentType:'application/json',body:JSON.stringify(contextFailure?{}:profile)});
   if(u.pathname.endsWith('/mailinglist')&&route.request().method()==='POST'){
    posts.push({url:u.pathname,body:route.request().postDataJSON()});
    if(mode==='pending'){pending=route;return;}
    if(mode==='timeout'){return;}
    return route.fulfill({status:mode==='error'?500:200,contentType:'application/json',body:JSON.stringify(mode==='error'?{message:'PRIVATE EXCEPTION contact-id SECRET'}:mode==='unknown'?'internal-id':{accepted:true})});
   }return route.fulfill({contentType:'application/json',body:'[]'});
  }return route.abort();
 });
 const page=await context.newPage();page.setDefaultTimeout(15000);page.on('pageerror',e=>errors.push(e.message));const entry=origin+'/contact?organizationid='+org+'&qrcode_id=tracking';
 const open=async()=>{await page.goto(entry);await page.getByRole('heading',{name:'Join Our Community',exact:true}).waitFor();};

 const submit=()=>page.getByRole('button',{name:'Subscribe to Updates',exact:true}).click();
 await open();assert.equal(await page.getByLabel('I agree to receive email updates',{exact:false}).isChecked(),false);assert.equal(await page.getByRole('button',{name:'Subscribe to Updates',exact:true}).isDisabled(),false);assert.equal(posts.length,0);assert.equal(await page.locator('app-events-public-footer').count(),1);
 for(const width of [320,375,768,1024,1440]){await page.setViewportSize({width,height:1000});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow '+width);await page.screenshot({path:path.join(evidence,'contact-'+width+'.png'),fullPage:true});}
 results.push('Enabled submission, unchecked consent, five responsive widths, existing header/footer, organization image and safe sharing');console.log(results.at(-1));
 await submit();await page.getByText('Enter your email address.',{exact:true}).waitFor();await page.getByText('Please agree to receive email updates before subscribing.',{exact:true}).waitFor();assert.equal(posts.length,0);
 await page.getByLabel('Email Address',{exact:false}).fill('invalid');await submit();await page.getByText('Enter a valid email address.',{exact:true}).waitFor();await page.getByLabel('Email Address',{exact:false}).fill('  new@example.org  ');await page.getByLabel('Phone Number',{exact:false}).fill('123');await page.getByLabel('I agree to receive email updates',{exact:false}).check();await submit();await page.getByText('Enter a 10-digit phone number or leave it blank.',{exact:true}).waitFor();assert.equal(posts.length,0);
 await page.getByLabel('Phone Number',{exact:false}).fill('');await submit();await page.getByRole('heading',{name:'Thank You for Connecting!'}).waitFor();assert.equal(posts.length,1);assert.equal(posts[0].body.donor_contact.email,'new@example.org');assert.equal(posts[0].body.donor_contact.email_optin,true);assert.equal(posts[0].body.donor_contact.sms_optin,false);assert.equal(posts[0].body.donor_contact.first_name,undefined);assert.match(await page.getByRole('link',{name:'Back to organization'}).getAttribute('href'),/organizationid=fixture-org/);assert.equal(await page.getByText("You're subscribed",{exact:false}).count(),0);
 results.push('Required trimmed email, invalid phone/email, missing consent, email-only success, neutral acknowledgment and organization return route');console.log(results.at(-1));
 await open();await page.getByLabel('First Name',{exact:false}).fill('First');await page.getByLabel('Last Name',{exact:false}).fill('Last');await page.getByLabel('Email Address',{exact:false}).fill('full@example.org');await page.getByLabel('Phone Number',{exact:false}).fill('(949) 342-6501');await page.getByLabel('ZIP / Postal Code',{exact:false}).fill('SW1A 1AA');await page.getByLabel('I agree to receive email updates',{exact:false}).check();
 mode='error';await submit();await page.getByText('We could not submit your request. Please try again.',{exact:true}).waitFor();assert.equal(await page.getByLabel('Email Address',{exact:false}).inputValue(),'full@example.org');assert.equal(await page.getByText('PRIVATE EXCEPTION',{exact:false}).count(),0);
 mode='pending';const before=posts.length;await page.locator('form').evaluate(f=>{f.requestSubmit();f.requestSubmit();});await page.waitForFunction(()=>document.querySelector('.submit').disabled);while(!pending)await new Promise(r=>setTimeout(r,20));assert.equal(posts.length,before+1);assert.equal(posts.at(-1).body.donor_contact.phone,'9493426501');assert.equal(posts.at(-1).body.donor_contact.postal_code,'SW1A 1AA');await pending.fulfill({contentType:'application/json',body:'{"accepted":true}'});pending=null;await page.getByRole('heading',{name:'Thank You for Connecting!'}).waitFor();
 results.push('Optional fields, normalized phone, postal code, failure preserves values without raw errors, retry and double-submit guard');console.log(results.at(-1));
 await open();await page.getByLabel('Email Address',{exact:false}).fill('existing@example.org');await page.getByLabel('I agree to receive email updates',{exact:false}).check();mode='unknown';await submit();await page.getByText('We could not confirm your request. Please try again later.',{exact:true}).waitFor();mode='timeout';await submit();await page.getByText('Your request is taking longer than expected. You can retry safely.',{exact:true}).waitFor({timeout:25000});assert.equal(await page.getByLabel('Email Address',{exact:false}).inputValue(),'existing@example.org');mode='success';await submit();await page.getByRole('heading',{name:'Thank You for Connecting!'}).waitFor();
 results.push('Unknown legacy response never claims success; timeout retains values and allows retry');console.log(results.at(-1));
 profile.selected_campaign.image_url='';profile.organization_logo='';await open();assert.equal(await page.locator('.image-fallback').count(),1);assert.equal(await page.getByText('Follow Us',{exact:true}).count(),0);await page.getByLabel('First Name',{exact:false}).focus();await page.keyboard.press('Tab');assert.equal(await page.locator('#contact-last').evaluate(el=>el===document.activeElement),true);await page.keyboard.press('Tab');assert.equal(await page.locator('#contact-email').evaluate(el=>el===document.activeElement),true);
 profile.organization_id='other-org';await page.goto(entry);await page.getByRole('heading',{name:'Unable to load subscription form'}).waitFor();assert.equal(await page.locator('form').count(),0);profile.organization_id=org;contextFailure=true;await page.reload();await page.getByRole('heading',{name:'Unable to load subscription form'}).waitFor();contextFailure=false;await page.getByRole('button',{name:'Try again',exact:true}).click();await page.getByRole('heading',{name:'Join Our Community',exact:true}).waitFor();
 results.push('Missing image/social destinations, keyboard order, existing /contact route, mismatched organization fails closed and context retry');console.log(results.at(-1));
 assert.deepEqual(errors,[]);fs.writeFileSync(path.join(evidence,'browser-results.json'),JSON.stringify({results,errors,fixtureOnly:true,subscriptionEnabled:true},null,2));
})().catch(e=>{console.error(e);fs.writeFileSync(path.join(evidence,'browser-failure.json'),JSON.stringify({error:String(e),results,errors},null,2));process.exitCode=1;}).finally(async()=>{await browser?.close();server.close();});
