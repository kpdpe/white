const fs=require('fs'),vm=require('vm'),ts=require('typescript'),assert=require('assert/strict');
const out={};vm.runInNewContext(ts.transpileModule(fs.readFileSync('src/app/pages/newui-components/community/community-home/community-home.component.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,experimentalDecorators:true}}).outputText,{exports:out,require:n=>n==='@angular/core'?{Component:()=>()=>{},ViewChild:()=>()=>{}}:{},console});
const c=Object.create(out.CommunityHomeComponent.prototype);
c.campaignsData={open_campaigns:[{qrcode_id:'public',show_details:true,has_target_goal:true,received_amount:250,goal_amount:1000,gifts:5},{qrcode_id:'private',show_details:false}]};
assert.equal(c.campaignForMeter({campaign_id:'public'}).received_amount,250);
assert.equal(c.campaignForMeter({campaign_id:'private'}).show_details,false);
assert.equal(c.campaignForMeter({campaign_id:'missing',received_amount:0}),null);
assert.equal(c.campaignForMeter({show_details:true,donation_count:7}).gifts,7);
console.log('PASS: public totals, hidden fundraising details, missing-data fallback, and spotlight contribution mapping.');

c.spotlightMeterData={'external':{qrcode_id:'external',show_details:true,received_amount:291,goal_amount:100000}};
assert.equal(c.campaignForMeter({campaign_id:'external'}).received_amount,291);
assert.equal(c.campaignForMeter({campaign_id:'external'}).goal_amount,100000);
console.log('PASS: spotlight outside dashboard uses campaign-info result.');
