const assert=require('node:assert/strict');
module.exports=async(page,root,identity,surface,actions,surfaceProperty='backgroundColor')=>{
 const result=await page.evaluate(({root,identity,surface,actions,surfaceProperty})=>{
  const shell=document.querySelector('app-main-layout'),host=document.querySelector(root),saved=shell.getAttribute('style');
  const marker=host.querySelector(identity),panel=host.querySelector(surface),buttons=[...host.querySelectorAll(actions)];
  if(!marker||!panel||!buttons.length)throw Error('Missing branding coverage elements for '+root);
  const colors=()=>buttons.map(el=>{const s=getComputedStyle(el);return [s.color,s.backgroundColor,s.borderTopColor];});
  const before=colors(),samples=[];
  try{for(const [brand,ink,on]of[['#005b9a','#005b9a','#fff'],['#fff2cc','#75643b','#000']]){
   for(const [k,v]of Object.entries({'--personal-header-background-color':brand,'--ga-banner-brand':brand,'--ga-banner-ink':ink,'--ga-banner-on-brand':on}))shell.style.setProperty(k,v);
   samples.push({ink:getComputedStyle(marker).color,surface:getComputedStyle(panel)[surfaceProperty],actions:colors()});
  }}finally{if(saved===null)shell.removeAttribute('style');else shell.setAttribute('style',saved);}
  return {before,samples};
 },{root,identity,surface,actions,surfaceProperty});
 assert.notEqual(result.samples[0].ink,result.samples[1].ink,root+' identity uses organization ink');
 assert.notEqual(result.samples[0].surface,result.samples[1].surface,root+' surface follows banner');
 for(const sample of result.samples)assert.deepEqual(sample.actions,result.before,root+' purchase actions retain GiveAnywhere colors');
 console.log('PASS inner branding: '+root);
};
