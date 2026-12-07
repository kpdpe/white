const assert = require('node:assert/strict');
const path = require('node:path');
module.exports = async function checkFeaturedLayout(page, channel, entry, record, evidence) {
  const hero = page.locator('.public-featured').first();
  const ready = async () => {
    await hero.waitFor();
    await page.waitForFunction(() => [...document.querySelectorAll('link[rel="stylesheet"]')].filter(link => /\/styles\./.test(link.href)).every(link => link.sheet && link.media !== 'print'));
    await page.evaluate(async () => { await document.fonts.ready; await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))); });
  };
  await ready();
  await page.locator('.ngx-spinner-overlay').first().waitFor({state:'hidden'}).catch(()=>{});
  const media=hero.locator(':scope > .public-featured-media');
  const body=hero.locator(':scope > .public-featured-body');
  const share=hero.locator(':scope > .public-featured-share');
  assert.equal(await share.count(),1,channel+' has one sharing region');
  for(const width of [1440,1024,768,375,320]) {
    await page.setViewportSize({width,height:1000});
    const m=await media.boundingBox(), b=await body.boundingBox(), s=await share.boundingBox();
    if(width>=768){
      assert.ok(Math.abs(m.y-b.y)<2,channel+' media/body top alignment');
      assert.ok(Math.abs(m.x-s.x)<2,channel+' share in left column');
      assert.ok(s.y>=m.y+m.height-2 && s.y-m.y-m.height<=2,channel+' share immediately follows media: '+JSON.stringify({m,b,s}));
      assert.ok(b.x>=m.x+m.width-2,channel+' two columns');
    }else{
      assert.ok(b.y>=m.y+m.height-2,channel+' body follows media');
      assert.ok(s.y>=b.y+b.height-2,channel+' sharing follows actions');
      const controls=body.locator('a:visible, button:visible, input:visible, summary:visible');
      if(await controls.count()){
        await controls.last().focus();
        for(let attempt=0;attempt<4;attempt++){
          await page.keyboard.press('Tab');
          if(await share.evaluate(el=>el.contains(document.activeElement))) break;
        }
        assert.ok(await share.evaluate(el=>el.contains(document.activeElement)),channel+' keyboard proceeds from information/actions to sharing');
      }
    }
    assert.equal(await share.locator('button:visible').count(),9);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),channel+' no overflow '+width);
    await hero.screenshot({path:path.join(evidence,'featured-'+channel+'-'+width+'.png')});
  }
  await page.evaluate(()=>{Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async value=>{window.featuredCopied=value;}}});});
  await share.getByRole('button',{name:new RegExp('Copy '+channel+' link','i')}).click();
  const copied=await page.evaluate(()=>window.featuredCopied);
  assert.ok(copied && /^https?:/.test(copied),channel+' copies existing public URL');
  const key=channel==='campaign'?record.qrcode_id:channel==='store'?record.storefront_id:channel==='class'?record.class_id:record.event_id;
  assert.ok(copied.includes(key),channel+' copied URL has featured identity');
  await page.evaluate(() => { window.open = url => { window.featuredShared = url; return null; }; });
  await share.getByRole('button', {name: 'Share on Facebook', exact: true}).click();
  await page.waitForFunction(() => !!window.featuredShared);
  assert.ok(decodeURIComponent(await page.evaluate(() => window.featuredShared)).includes(key), channel+' social URL has featured identity');
  assert.equal(await hero.locator('.feature-badge,.featured-badge,.campaign-badge').count(), 1, channel+' existing badge preserved');
  const original={...record};
  const titleKey=channel==='campaign'?'campaign':'name';
  record[titleKey]='Long featured title '.repeat(15);record.description='Long approved description. '.repeat(160);
  await page.goto(entry);await ready();await page.setViewportSize({width:768,height:1000});await ready();
  const grow=body.getByRole('button',{name:/Show More|Read more/i}).first();if(await grow.count())await grow.click();await ready();
  const longMedia=await media.boundingBox(), longShare=await share.boundingBox();
  assert.ok(Math.abs(longShare.y-longMedia.y-longMedia.height)<2,channel+' expanded content does not push sharing down '+JSON.stringify({longMedia,longShare}));
  record.image_url='';record.description='';delete record.tagline;delete record.campaign_name;
  await page.goto(entry);await ready();await page.setViewportSize({width:375,height:1000});
  assert.equal(await media.locator('img').count(),0,channel+' missing image uses fallback');
  assert.equal(await media.locator('.image-placeholder,.image-fallback,.campaign-media-fallback').count(),1);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),channel+' long title and missing optional content fit mobile');
  Object.keys(record).forEach(key=>delete record[key]);Object.assign(record,original);
  await page.goto(entry);await ready();await page.setViewportSize({width:1440,height:1000});
  console.log('FEATURED PASS '+channel+': five widths, adjacency, one share block, mobile keyboard order, copy identity, long content and missing image/content');
};
