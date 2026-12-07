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
const Campaign = load(base + 'campaign/campaign-landing-page/campaign.component.ts', {'../../new-ui-events/event-presentation': dates}).CampaignComponent;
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

page.campaign={campaign:'General Fund'}; page.donataionData=[];
page.campaignsData={organization_public_location:{display:'Los Angeles, CA',map_query:'123 Main St, Los Angeles, CA 90001, United States'}};
assert.equal(page.campaignLocation,'Los Angeles, CA');
assert.equal(new URL(page.campaignMapUrl).searchParams.get('query'),page.campaignsData.organization_public_location.map_query);
assert.equal(page.hasFundraisingDetails,true);
page.campaignsData.organization_public_location={display:'Toronto, Ontario, Canada',map_query:'12 King & Queen St, Toronto, Ontario, Canada'};
assert.equal(page.campaignLocation,'Toronto, Ontario, Canada');
assert.ok(page.campaignMapUrl.includes('%26'));
page.campaignsData.organization_public_location={display:'California'};
assert.equal(page.campaignLocation,'California'); assert.equal(page.campaignMapUrl,'');
page.campaignsData={address:{street_1:'Private administrative address'},geo_info:{city:'Donor location'}};
assert.equal(page.campaignLocation,''); assert.equal(page.campaignMapUrl,''); assert.equal(page.hasFundraisingDetails,false);
page.campaignsData.organization_public_location={display:'Los Angeles, CA',map_query:'Los Angeles, CA'};
page.campaign={campaign:'Standard campaign',location:'Event venue'};
assert.equal(page.campaignLocation,''); assert.equal(page.campaignMapUrl,'');
page.campaign={campaign:'  GENERAL FUND  '};
assert.equal(page.campaignLocation,'Los Angeles, CA');
console.log('PASS: General Fund-only public location, missing and private data exclusion, international display, URL encoding, display-only location, standard campaigns.');


