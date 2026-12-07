const assert=require('node:assert/strict');
module.exports=async function(page,channel){
 const card=page.locator('.public-featured').first();await card.waitFor();
 await page.waitForFunction(()=>[...document.querySelectorAll('link[rel="stylesheet"]')].filter(l=>/styles\./.test(l.href)).every(l=>l.sheet&&l.media!=='print'));
 for(const layout of ['Default','Right-Split','Left-Split','Hero']){
  await page.locator('app-main-layout').evaluate((el,value)=>el.setAttribute('data-content-layout',value),layout);
  for(const width of [1440,768,375,320]){
   await page.setViewportSize({width,height:1000});
   const m=await card.locator(':scope > .public-featured-media').boundingBox(),b=await card.locator(':scope > .public-featured-body').boundingBox(),s=await card.locator(':scope > .public-featured-share').boundingBox();
   if(width<768){assert.ok(b.y>=m.y+m.height-2);assert.ok(s.y>=b.y+b.height-2);}
   else {assert.ok(Math.abs(m.y-b.y)<2);assert.ok(Math.abs(m.x-s.x)<2);assert.ok(layout==='Left-Split'?m.x>b.x:b.x>m.x, JSON.stringify({channel,layout,width,m,b,s}));if(layout==='Hero')assert.ok(Math.abs(m.width-b.width)<2);}
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),channel+' overflow '+layout+' '+width);
  }
 }
 console.log('PASS '+channel+': all four content layouts at 1440, 768, 375 and 320 pixels; media, body and sharing placement');
};
