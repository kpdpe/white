const assert=require('node:assert/strict');
const {PNG}=require('pngjs');
const qr=require('qrcode');
module.exports=async(page,channel)=>{
 const access=page.locator('article.featured app-channel-qr-access');
 const img=access.locator('img');await img.waitFor();
 const src=await img.getAttribute('src');assert.match(src,/^data:image\/png;base64,/);
 const url=await access.locator('a').last().getAttribute('href');
 assert.match(url,new RegExp('/'+channel+'/'));
 const png=PNG.sync.read(Buffer.from(src.split(',')[1],'base64'));
 const expected=qr.create(url,{errorCorrectionLevel:'M'}).modules;
 for(let row=0;row<expected.size;row++)for(let col=0;col<expected.size;col++){
  const x=Math.floor((col+4+.5)*png.width/(expected.size+8)),y=Math.floor((row+4+.5)*png.height/(expected.size+8));
  assert.equal(png.data[(y*png.width+x)*4]<128,!!expected.get(row,col),'QR encodes the exact public URL');
 }
};
