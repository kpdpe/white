const assert=require('node:assert/strict');const path=require('node:path');
module.exports=async function(page,channel,evidence){
 const selectors={campaign:'.support-card',event:'.events-grid .event-card',raffle:'.channel-grid .channel-card',auction:'.channel-grid .channel-card',class:'.class-card',store:'.store-card'};
 const cards=page.locator(selectors[channel]);await cards.first().waitFor();assert.ok(await cards.count()>=2);
 await page.evaluate(()=>{window.__copied=[];window.__opened=[];Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async text=>window.__copied.push(text)}});window.open=url=>{window.__opened.push(url);return null;};});
 const first=cards.first(),trigger=first.locator('.tile-share-trigger');
 assert.equal(await first.locator('.share-row').count(),0,'No social footer');
 assert.equal(await trigger.getAttribute('aria-label'),'Share this '+channel);
 const featured=page.locator('.public-featured').first();assert.equal(await featured.locator('.tile-share-trigger').count(),0);assert.equal(await featured.locator('.campaign-share button,.share-options button').count(),9);
 const expected=channel==='campaign'?null:await first.locator('h3 a').getAttribute('href');
 const titleControl=first.locator('h3 a,h3 button').first();const originalTitle=await titleControl.innerText();
 await titleControl.evaluate(el=>el.textContent='A long community fundraising title that wraps naturally beside the share control');
 for(const width of [1440,768,375,320]){
  await page.setViewportSize({width,height:950});await trigger.scrollIntoViewIfNeeded();
  const box=await first.locator('.tile-content-header').evaluate(el=>{const a=el.querySelector('h3').getBoundingClientRect(),b=el.querySelector('button.tile-share-trigger').getBoundingClientRect();return {fits:a.right<=b.left+1,target:b.width>=44&&b.height>=44};});assert.ok(box.fits&&box.target,'Title and target '+width);
  const scrollBefore=await page.evaluate(()=>scrollY);
  await trigger.click();const panel=page.locator('.tile-share-panel');await panel.waitFor();assert.equal(await panel.locator('.tile-share-grid button').count(),9);
  const bounds=await panel.evaluate(el=>{const r=el.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,w:innerWidth,h:innerHeight};});assert.ok(bounds.left>=0&&bounds.right<=bounds.w+1&&bounds.top>=0&&bounds.bottom<=bounds.h+1,JSON.stringify(bounds));
  assert.ok(Math.abs(await page.evaluate(()=>scrollY)-scrollBefore)<=1,'Opening share must not scroll the page');
  const anchor=await trigger.boundingBox();assert.ok(Math.min(Math.abs(bounds.top-(anchor.y+anchor.height)),Math.abs(bounds.bottom-anchor.y))<40,'Popover stays beside clicked icon');
  assert.equal(await page.locator('body > ngb-popover-window').count(),1,'Overlay outside clipping card');
  await page.screenshot({path:path.join(evidence,`share-${channel}-${width}.png`)});
  await page.keyboard.press('Escape');await panel.waitFor({state:'detached'});assert.ok(await trigger.evaluate(el=>el===document.activeElement),'Escape returns focus');
  await trigger.press('Enter');await panel.waitFor();await page.keyboard.press('Tab');assert.ok(await panel.evaluate(el=>el.contains(document.activeElement)),'Keyboard traverses options');
  await panel.getByRole('button',{name:'Copy Link',exact:true}).click();await panel.waitFor({state:'detached'});assert.ok(await trigger.evaluate(el=>el===document.activeElement));
  const copied=await page.evaluate(()=>window.__copied.at(-1));assert.ok(copied.includes('organizationid=fixture-org'));if(expected){assert.equal(new URL(copied).pathname,new URL(expected,'http://fixture').pathname);}else assert.ok(new URL(copied).searchParams.get('qrcode_id'));
  await trigger.click();await panel.waitFor();await page.mouse.click(2,2);await panel.waitFor({state:'detached'});
  await trigger.click();await trigger.click();await panel.waitFor({state:'detached'});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'No horizontal overflow');
 }
 await titleControl.evaluate((el,text)=>el.textContent=text,originalTitle);
 await page.setViewportSize({width:1440,height:1000});await trigger.click();await cards.nth(1).locator('.tile-share-trigger').click();assert.equal(await page.locator('.tile-share-panel').count(),1);assert.equal(await trigger.getAttribute('aria-expanded'),'false');await page.locator('.tile-share-panel').getByRole('button',{name:'Copy Link',exact:true}).click();const urls=await page.evaluate(()=>window.__copied);assert.notEqual(urls.at(-1),urls[0],'Distinct items share distinct URLs');
 for(const provider of ['Facebook','X','WhatsApp','Nextdoor']){await trigger.click();await page.locator('.tile-share-panel').getByRole('button',{name:'Share on '+provider,exact:true}).click();}
 assert.equal((await page.evaluate(()=>window.__opened)).length,4,'Existing direct sharing handlers');
 // Exercise manual-share guidance and email chooser without sending a message.
 for(const provider of ['Instagram','Threads','TikTok']){await trigger.click();await page.locator('.tile-share-panel').getByRole('button',{name:'Share on '+provider,exact:true}).click();await page.locator('.swal2-popup').waitFor();await page.locator('.swal2-cancel').click();}
 await trigger.click();await page.locator('.tile-share-panel').getByRole('button',{name:'Share on Email',exact:true}).click();await page.locator('.swal2-popup').waitFor();await page.locator('.swal2-close').click();
 console.log('PASS '+channel+': four widths, title alignment, nine platforms, copy URLs for two items, keyboard/focus, outside/toggle close, one popover, viewport edges, featured unchanged.');
};
