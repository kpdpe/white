const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const ts = require('typescript');
function load(file, imports = {}) {
  const exports = {};
  const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), {compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, experimentalDecorators: true}}).outputText;
  vm.runInNewContext(code, {exports, URL, URLSearchParams, console, require: name => imports[name] || (name === '@angular/core' ? {Component: () => () => {}, Input: () => () => {}, Inject: () => () => {}, ViewChild: () => () => {}} : {})});
  return exports;
}
const base = 'src/app/pages/newui-components/';
const Meter = load(base + 'campaign/campaign-fundraising-meter.component.ts').CampaignFundraisingMeterComponent;
const meter = new Meter();
meter.campaign = {has_target_goal: true, goal_amount: 100};
assert.equal(meter.raised, null); assert.equal(meter.gifts, null);
meter.campaign.received_amount = ''; assert.equal(meter.raised, null);
meter.campaign.received_amount = 0; assert.equal(meter.raised, 0); assert.equal(meter.barPercent, 0);
meter.campaign.received_amount = 150; assert.equal(meter.percent, 150); assert.equal(meter.barPercent, 100);
meter.campaign.goal_amount = null; assert.equal(meter.hasGoal, false);
meter.campaign.received_amount = 'invalid'; assert.equal(meter.raised, null);
const dates = load(base + 'new-ui-events/event-presentation.ts');
const preview = load('src/app/shared/channel-detail/description-preview.ts').descriptionPreview;
assert.equal(preview('Whole words stay intact.', 9), 'Whole');
assert.equal(preview('Short mission', 100), 'Short mission');
assert.equal(preview('First paragraph\nSecond paragraph', 20), 'First paragraph');
console.log('PASS: description preview preserves whole words, short text and paragraph breaks.');
const Campaign = load(base + 'campaign/campaign-landing-page/campaign.component.ts', {'../../new-ui-events/event-presentation': dates, '../../../../shared/channel-detail/campaign-impact': load('src/app/shared/channel-detail/campaign-impact.ts')}).CampaignComponent;
const page = Object.create(Campaign.prototype);
page.campaignsData = {geo_info: {time_zone_name:'America/Los_Angeles'}};
page.campaign = {tagline:'   '}; page.donataionData=[]; page.campaignUpdatesData=[];
assert.equal(page.campaignTagline,''); assert.equal(page.hasFundraisingDetails,false);
page.campaign.tagline='  Approved message  '; assert.equal(page.campaignTagline,'Approved message');
assert.equal(page.campaignDate('0001-01-01T00:00:00'), ''); assert.equal(page.campaignDate('01/01/0001'), '');
page.campaign.end_date='2027-06-01'; assert.equal(page.hasFundraisingDetails,true);
assert.match(page.campaignDate(page.campaign.end_date), /Jun 1, 2027/);
assert.deepEqual(Array.from(page.campaignTabs),['about','details','updates']);
page.campaignUpdatesData=[{name:'Published update'}]; assert.deepEqual(Array.from(page.campaignTabs),['about','details','updates']);
page.campaign={}; page.donataionData=[{donorName:'Public donor'}]; assert.equal(page.hasFundraisingDetails,true);
console.log('PASS: unknown and zero amounts, capped progress, missing goals, optional tagline, sentinel dates, calendar dates and always-visible campaign tabs.');

page.campaign={description:'A mission without explicit impact labels.'};
assert.deepEqual(Array.from(page.campaignImpactItems),['Support This Campaign']);
for (let count=1;count<=4;count++) {
  page.campaign.description="Impact:\n"+Array.from({length:count},(_,i)=>'• Program '+i).join('\n');
  assert.equal(page.campaignImpactItems.length,count);
}
page.campaign.description='Impact:\n• Program A\n• Program A\n• '+ 'x'.repeat(81);
assert.deepEqual(Array.from(page.campaignImpactItems),['Program A']);
console.log('PASS: absent impact, one through four author-supplied labels, duplicates and oversized labels.');

page.campaign={owner_id:'1d3a11d5-ece9-4a24-ab3a-1b601fa15861',qrcode_id:'80982d62-07e9-4c3a-a9d3-cff45891c001',description:'Mission without bullet formatting'};
assert.deepEqual(Array.from(page.campaignImpactItems),['Primary Care','Dental Services','Mental Health Counseling','Community Wellness']);
assert.equal(new Set(page.campaignHighlights.map(item=>item.icon)).size,4);
page.campaign.owner_id='another-organization';
assert.deepEqual(Array.from(page.campaignImpactItems),['Support This Campaign']);
page.campaign.owner_id='1d3a11d5-ece9-4a24-ab3a-1b601fa15861';
page.campaign.qrcode_id='another-campaign';
assert.deepEqual(Array.from(page.campaignImpactItems),['Support This Campaign']);
console.log('PASS: reference-approved impact content is limited to the intended organization and campaign.');

page.campaign={campaign:'Clean Our Street',description:'Community cleanup events need supplies, protective gear, trash removal, and volunteer support.'};
assert.deepEqual(Array.from(page.campaignImpactItems),['Cleanup Supplies','Protective Gear','Trash Removal','Volunteer Support']);
page.campaign={campaign:'Student Projects',description:'Leadership training, mentorship, and student-led community projects.'};
assert.deepEqual(Array.from(page.campaignImpactItems),['Leadership Training','Mentorship','Community Projects']);
page.campaign={campaign:'A New Cause'};
assert.deepEqual(Array.from(page.campaignImpactItems),['Support A New Cause']);
console.log('PASS: description-derived impact and campaign-specific sparse-content fallback.');
for (const owner_id of ['organization-a','organization-b']) {
  page.campaign={owner_id,campaign:'Neighborhood Cleanup',description:'Cleanup tools, protective gear, trash removal, and volunteer support.'};
  assert.deepEqual(Array.from(page.campaignImpactItems),['Cleanup Supplies','Protective Gear','Trash Removal','Volunteer Support']);
}
console.log('PASS: impact derivation is shared across organizations.');

const channelImpact = load('src/app/shared/channel-detail/campaign-impact.ts').channelImpactHighlights;
for (const channel of ['raffle','auction','event','store','class']) {
  for (const owner_id of ['org-a','org-b']) {
    const result = channelImpact({owner_id,name:'Neighborhood Support',description:'Provide clean water and emergency supplies.'},channel);
    assert.deepEqual(Array.from(result, item=>item.label), ['Emergency Supplies','Clean Water']);
    assert.ok(result.every(item=>item.icon.startsWith('bi-')));
  }
  assert.deepEqual(Array.from(channelImpact({name:'New '+channel},channel),item=>item.label),['Support New '+channel]);
}
console.log('PASS: all channel types use their own content with no organization restriction.');
