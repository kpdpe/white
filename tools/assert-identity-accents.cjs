const assert = require('node:assert/strict');
module.exports = async function(page, allowNoActions = false) {
 const result = await page.evaluate(() => {
  const shell=document.querySelector('app-main-layout');
  const original=shell.getAttribute('style');
  const badge=document.querySelector('.unified-detail .campaign-badge,.unified-detail .feature-badge,.unified-detail .featured-badge,.store-catalog .eyebrow');
  const panel=document.querySelector('.store-catalog .catalog-toolbar,.unified-detail .event-beneficiary,.unified-detail .proceeds,.unified-detail .supporting,.unified-detail .campaign-tag');
  const actions=[...document.querySelectorAll('.detail-actions .actions>a,.detail-actions .actions>button,.detail-actions .event-actions>a,.campaign-actions>button,.store-catalog .cart-link,.store-catalog .product-card button')];
  const colors=()=>actions.map(el=>{const s=getComputedStyle(el);return [s.backgroundColor,s.color,s.borderTopColor];});
  const before=colors(),samples=[];
  try {
   for(const [brand,ink,on] of [['#005b9a','#005b9a','#ffffff'],['#fff2cc','#75643b','#000000']]) {
    for(const [key,value] of Object.entries({'--personal-header-background-color':brand,'--ga-banner-brand':brand,'--ga-banner-ink':ink,'--ga-banner-on-brand':on}))shell.style.setProperty(key,value);
    samples.push({identity:getComputedStyle(badge).color,surface:panel?getComputedStyle(panel).backgroundColor:null,actions:colors()});
   }
  } finally {if(original===null)shell.removeAttribute('style');else shell.setAttribute('style',original);}
  return {before,samples,count:actions.length};
 });
 if(!allowNoActions)assert.ok(result.count,'action colors are covered');
 assert.notEqual(result.samples[0].identity,result.samples[1].identity,'identity follows organization color');
 if(result.samples[0].surface!==null)assert.notEqual(result.samples[0].surface,result.samples[1].surface,'identity surface follows organization color');
 for(const sample of result.samples)assert.deepEqual(sample.actions,result.before,'GiveAnywhere action colors do not follow identity color');
};
