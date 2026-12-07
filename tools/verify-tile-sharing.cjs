// Reuse the existing isolated channel fixtures, substituting only the assertions.
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module');
const channel=process.argv[2];const files={campaign:'verify-campaign-browser.cjs',event:'verify-events-browser.cjs',raffle:'verify-raffle-refinement.cjs',auction:'verify-auction-refinement.cjs',class:'verify-class-refinement.cjs',store:'verify-store-refinement.cjs'};
if(!files[channel])throw Error('Choose campaign, event, raffle, auction, class or store');
const file=path.join(__dirname,files[channel]);let source=fs.readFileSync(file,'utf8');const marker='if(process.env.FEATURED_LAYOUT_CHECK) await require';if(!source.includes(marker))throw Error('Fixture insertion point missing');
source=source.replace(marker,`if(true){await require('./check-tile-sharing.cjs')(page, '${channel}', evidence);assert.deepEqual(errors,[]);return;}\n  `+marker);
source=source.replace(/await page\.goto\(entry\)/g, 'await page.goto(entry,{waitUntil:"domcontentloaded",timeout:120000})');
const fixture=new Module(file,module);fixture.filename=file;fixture.paths=module.paths;fixture._compile(source,file);
