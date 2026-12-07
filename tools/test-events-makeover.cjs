/* Runs meaningful Events regressions with the installed TypeScript/RxJS runtime. No new test dependency. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const rx = require('rxjs');
const root = path.resolve(__dirname, '..');
const folder = 'src/app/pages/newui-components/new-ui-events/';
let checks = 0;
function check(name, fn) { fn(); checks++; console.log('PASS ' + name); }
const cache = new Map();
function load(file) {
  if (cache.has(file)) return cache.get(file);
  const output = ts.transpileModule(fs.readFileSync(path.join(root, file), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, experimentalDecorators: true }
  }).outputText;
  const exports = {};
  const resolve = function(name) {
    if (name === '@angular/core') return { Component: () => target => target, Input: () => () => {}, HostBinding: () => () => {} };
    if (name === 'rxjs' || name === 'rxjs/operators') return require(name);
    if (name.endsWith('/environment')) return { environment: { domain_url: 'https://events.example.test', website_domain: 'website.example' } };
    if (name.startsWith('./')) return load(path.posix.join(path.posix.dirname(file), name + '.ts'));
    throw new Error('Unexpected dependency: ' + name);
  };
  new Function('exports', 'require', output)(exports, resolve);
  cache.set(file, exports);
  return exports;
}
const helpers = load(folder + 'event-presentation.ts');
const now = Date.parse('2026-10-15T12:00:00Z');
const makeEvent = (id, overrides = {}) => ({ event_id: id, open: true, name: 'Event ' + id,
  event_datetime: '2027-01-01T18:00:00Z', event_end_datetime: '2027-01-01T21:00:00Z', ...overrides });
const events = Array.from({ length: 15 }, (_, index) => makeEvent(String(index)));
check('zero events', () => assert.equal(helpers.publicUpcomingEvents([], now).length, 0));
check('closed, ended, invalid-end and missing-id events stay out', () => {
  const data = [makeEvent('open'), makeEvent('closed', { open: false }), makeEvent('ended', { event_end_datetime: '2025-01-01' }),
    makeEvent('invalid', { event_end_datetime: 'bad' }), makeEvent('')];
  assert.equal(helpers.publicUpcomingEvents(data, now).map(event => event.event_id).join(), 'open');
});
check('no end date preserves existing eligibility', () => assert.equal(helpers.publicUpcomingEvents([makeEvent('1', { event_end_datetime: null })], now).length, 1));
check('ended recurrence stays out', () => assert.equal(helpers.publicUpcomingEvents([makeEvent('1', { event_end_datetime: null, recurring_settings: { recurring_end_date: '2025-01-01' } })], now).length, 0));
check('invalid dates never format', () => { for (const value of [null, '', 'invalid', '0001-01-01T00:00:00']) assert.equal(helpers.validEventDate(value), null); });
check('legacy timestamps are UTC', () => assert.equal(helpers.validEventDate('2027-01-01T18:00:00'), '2027-01-01T18:00:00Z'));
check('organization timezone and UTC fallback', () => {
  assert.equal(helpers.eventTimeZone({ geo_info: { time_zone_name: 'America/Los_Angeles' } }), 'America/Los_Angeles');
  assert.equal(helpers.eventTimeZone({ geo_info: { time_zone_name: 'bad' } }), 'UTC');
});
check('timezone shifts calendar date correctly', () => assert.equal(helpers.formatEventDate('2027-01-01T01:00:00Z', 'America/Los_Angeles', 'day'), '31'));
check('DST is reflected in event time', () => {
  assert.match(helpers.formatEventDate('2027-07-01T18:00:00Z', 'America/Los_Angeles', 'time'), /PDT/);
  assert.match(helpers.formatEventDate('2027-01-01T18:00:00Z', 'America/Los_Angeles', 'time'), /PST/);
});
check('optional locations suppress placeholder text', () => assert.equal(helpers.eventAddress({ location: { street_1: 'None', city: 'Irvine', state: 'undefined' } }), 'Irvine'));
const packageItem = { event_id: 'event', sponsorship_package_id: 'package', available: true, quantity_available: 2, quantity_remaining: 1, event_type: 'ticket' };
check('purchasable event sponsorship visible', () => assert.equal(helpers.hasEventSponsorship('EVENT', [packageItem]), true));
check('sold out and unavailable packages hidden', () => {
  for (const pkg of [{ ...packageItem, available: false }, { ...packageItem, quantity_remaining: 0 }, { ...packageItem, quantity_remaining: -1 }, { ...packageItem, sponsorship_package_id: '' }]) assert.equal(helpers.hasEventSponsorship('event', [pkg]), false);
});
check('other events and channel packages hidden', () => {
  assert.equal(helpers.hasEventSponsorship('another', [packageItem]), false);
  assert.equal(helpers.hasEventSponsorship('event', [{ ...packageItem, event_type: 'raffle' }]), false);
});
check('missing availability and inconsistent inventory do not advertise sponsorship', () => {
  for (const pkg of [{ ...packageItem, available: undefined }, { ...packageItem, quantity_available: 0 }, { ...packageItem, quantity_remaining: 3 }]) assert.equal(helpers.hasEventSponsorship('event', [pkg]), false);
});
check('search covers records beyond the first page', () => assert.equal(helpers.filterEvents(events, 'Event 14', '')[0].event_id, '14'));
check('search and location intersect', () => assert.equal(helpers.filterEvents([makeEvent('1', { description: 'Music', location: { city: 'Irvine' } }), makeEvent('2', { description: 'Music', location: { city: 'Tustin' } })], 'MUSIC', 'Irvine').length, 1));

const { NewUiEventsComponent } = load(folder + 'new-ui-events.component.ts');
const paramMap = values => ({ get: key => values[key] ?? null });
function harness() {
  const params = new rx.BehaviorSubject(paramMap({ eventid: '0' }));
  const query = new rx.BehaviorSubject(paramMap({ organizationid: 'org-a' }));
  const route = { paramMap: params, queryParamMap: query, fragment: new rx.BehaviorSubject(null), snapshot: { queryParams: { organizationid: 'org-a', qrcode_id: 'track' }, fragment: null } };
  const requests = [];
  const navigation = [];
  const router = { navigate: (...args) => { navigation.push(args); return Promise.resolve(true); }, createUrlTree: () => '/event/0', serializeUrl: value => value };
  const service = { getOrganizationEvents: organization => { const response = new rx.Subject(); requests.push({ organization, response }); return response; } };
  const common = { getOrganizationSponsorshipPackages: () => rx.of([packageItem]), showNavigationLink() {}, setEventNavigationLinkData() {}, getTinyUrl: (_, url) => url, updateActionTracking: () => rx.of(null) };
  const component = new NewUiEventsComponent(route, router, service, common, { setTitle() {} }, { updateTag() {} });
  component.ngOnInit();
  function respond(data) { requests.at(-1).response.next(data); requests.at(-1).response.complete(); }
  return { component, requests, query, params, route, navigation, respond };
}
check('featured excluded and pagination uses six other events', () => {
  const h = harness(); h.respond(events);
  assert.equal(h.component.event.event_id, '0'); assert.equal(h.component.filteredEvents.length, 14);
  assert.equal(h.component.pageEvents.length, 6); assert.equal(h.component.pageEvents[0].event_id, '1');
  h.component.changePage(3); assert.equal(h.component.pageEvents.length, 2);
  h.component.search = 'Event 14'; h.component.filterChanged(); assert.equal(h.component.currentPage, 1);
  assert.equal(h.component.pageEvents[0].event_id, '14'); h.component.ngOnDestroy();
});
check('one event has no duplicated grid record', () => { const h = harness(); h.respond([events[0]]); assert.equal(h.component.pageEvents.length, 0); h.component.ngOnDestroy(); });
check('empty result has no featured event', () => { const h = harness(); h.respond([]); assert.equal(h.component.event, null); h.component.ngOnDestroy(); });
check('missing selected record uses existing first-record fallback and canonical route', () => {
  const h = harness(); h.respond([events[5]]); assert.equal(h.component.event.event_id, '5');
  assert.equal(h.navigation[0][0].join('/'), '/event/5'); assert.equal(h.navigation[0][1].queryParams.qrcode_id, 'track'); h.component.ngOnDestroy();
});
check('tenant switch cancels stale requests and clears old records', () => {
  const h = harness(); const stale = h.requests[0].response;
  h.route.snapshot.queryParams = { organizationid: 'org-b' }; h.query.next(paramMap({ organizationid: 'org-b' }));
  stale.next(events); stale.complete(); assert.equal(h.component.eventList.length, 0);
  h.respond([makeEvent('b')]); assert.equal(h.component.eventList[0].event_id, 'b');
  assert.equal(h.requests.at(-1).organization, 'org-b'); h.component.ngOnDestroy();
});
check('error and retry recover without URL mutation', () => {
  const h = harness(); h.requests[0].response.error(new Error('offline'));
  assert.match(h.component.error, /couldn’t load/); h.component.retry(); assert.equal(h.component.loading, true);
  h.respond(events); assert.equal(h.component.error, ''); assert.equal(h.component.eventList.length, 15); h.component.ngOnDestroy();
});
check('missing organization never makes an unscoped request', () => {
  const h = harness(); h.route.snapshot.queryParams = {}; h.query.next(paramMap({}));
  assert.equal(h.requests.length, 1); assert.match(h.component.error, /organization/); h.component.ngOnDestroy();
});
check('destroy cancels active requests', () => { const h = harness(); h.component.ngOnDestroy(); h.respond(events); assert.equal(h.component.eventList.length, 0); });
const { MainLayoutComponent } = load('src/app/components/main-layout/main-layout.component.ts');
check('Web2.0 footer is shared across all public pages', () => {
  const router = { url: '/event/123', parseUrl: () => ({ queryParams: {} }) };
  const common = { campaignData: {} }; const layout = new MainLayoutComponent(router, common);
  assert.equal(layout.useEventsFooter, true);
  for (const url of ['/shop/123', '/raffle/123', '/auction/123', '/class/123']) { router.url = url; assert.equal(layout.useEventsFooter, true); }
  for (const url of ['/campaign', '/event/eventdetail/123', '/event/ticket/checkout', '/event/package-purchase/123', '/event/event-order/123']) { router.url = url; assert.equal(layout.useEventsFooter, true); }
  common.campaignData = { personalization_settings: { selected_footer_layout: 'Mega' } }; assert.equal(layout.useEventsFooter, true);
});


check('sponsorship sold out requires explicit exhausted inventory for every matching package', () => {
  assert.equal(helpers.eventSponsorshipSoldOut('event', [{ ...packageItem, quantity_remaining: 0 }]), true);
  assert.equal(helpers.eventSponsorshipSoldOut('event', [{ ...packageItem, quantity_remaining: 0 }, packageItem]), false);
  assert.equal(helpers.eventSponsorshipSoldOut('event', []), false);
  assert.equal(helpers.eventSponsorshipSoldOut('other', [{ ...packageItem, quantity_remaining: 0 }]), false);
  assert.equal(helpers.eventSponsorshipSoldOut('event', [{ ...packageItem, quantity_available: undefined, quantity_remaining: undefined }]), false);
});

check('defined sponsorship includes sold-out and disabled packages but excludes other events', () => {
  assert.equal(helpers.hasDefinedEventSponsorship('event', [packageItem]), true);
  assert.equal(helpers.hasDefinedEventSponsorship('event', [{ ...packageItem, available: false, quantity_remaining: 0 }]), true);
  assert.equal(helpers.hasDefinedEventSponsorship('event', []), false);
  assert.equal(helpers.hasDefinedEventSponsorship('other', [packageItem]), false);
  assert.equal(helpers.hasDefinedEventSponsorship('event', [{ ...packageItem, event_type: 'raffle' }]), false);
});

console.log('\n' + checks + ' Events regression checks passed.');

const listing = load(folder + 'event-listing-presentation.ts');
check('listing resolves IANA, Windows and unresolved organization zones', () => {
  for (const value of [null, '', '  ', 'invalid/zone']) assert.equal(listing.listingTimeZone({geo_info:{time_zone_name:value}}), 'UTC');
  assert.equal(listing.listingTimeZone({}), 'UTC');
  assert.equal(listing.listingTimeZone({geo_info:{time_zone_name:'Pacific Standard Time'}}), 'America/Los_Angeles');
  assert.equal(listing.listingTimeZone({geo_info:{time_zone_name:' Asia/Kolkata '}}), 'Asia/Kolkata');
  assert.match(helpers.formatEventDate('2027-04-16T18:00:00Z', listing.listingTimeZone({}), 'time'), /6:00 PM UTC/);
});
check('DST transition skips local 2 AM and preserves UTC instant', () => {
  assert.match(helpers.formatEventDate('2027-03-14T09:59:00Z', 'America/Los_Angeles', 'time'), /1:59 AM PST/);
  assert.match(helpers.formatEventDate('2027-03-14T10:00:00Z', 'America/Los_Angeles', 'time'), /3:00 AM PDT/);
});
check('listing sorts real instants with deterministic ties, invalid dates last', () => {
  const rows = [makeEvent('9',{event_datetime:'invalid'}), makeEvent('2',{event_datetime:'2027-05-01T19:00:00+02:00'}), makeEvent('1',{event_datetime:'2027-05-01T17:00:00Z'}), makeEvent('3',{event_datetime:'2027-05-01T16:00:00Z'})];
  assert.deepEqual(listing.sortListingEvents(rows).map(e => e.event_id), ['3','1','2','9']);
  assert.equal(rows[0].event_id, '9');
});
check('venue summary uses actual city and neutral unconfirmed fallback', () => {
  assert.equal(listing.listingVenue({location_name:'Local hotel (venue to be confirmed)'}), 'Venue to be announced');
  assert.equal(listing.listingVenue({location_name:'Long venue',location:{city:'Irvine',state:'CA'}}), 'Irvine, CA');
  assert.equal(listing.listingVenue({}), 'Venue to be announced');
});
check('ticket action respects sold-out, disabled and minimum inventory limits', () => {
  const ticket = {available:true,number_on_hand:10,min_allowed:1,max_allowed:5};
  assert.equal(listing.listingTicketAvailable(ticket),true);
  for (const overrides of [{available:false},{number_on_hand:0},{number_on_hand:null},{min_allowed:11},{max_allowed:-1}]) assert.equal(listing.listingTicketAvailable({...ticket,...overrides}),false);
});
console.log(checks + ' total Events checks passed.');

check('listing sponsor action requires an eligible package, independently of tickets', () => {
  const h = harness(); h.respond([makeEvent('event')]);
  assert.equal(h.component.sponsorship(h.component.event), true);
  h.component.packages = [{...packageItem, available:false}];
  assert.equal(h.component.sponsorship(h.component.event), false);
  h.component.packages = [{...packageItem, quantity_remaining:0}];
  assert.equal(h.component.sponsorship(h.component.event), false);
  h.component.packages = [];
  assert.equal(h.component.sponsorship(h.component.event), false);
  h.component.ngOnDestroy();
});
console.log(checks + ' final Events checks passed.');

const { EventCardComponent } = load(folder + 'event-card.component.ts');
check('event highlights use actual data, organization timezone and ticket availability', () => {
  const card = new EventCardComponent({}, { campaignData: { geo_info: { time_zone_name: 'America/Los_Angeles' } } });
  card.event = { event_datetime: '2027-05-10T01:00:00Z', location: {city:'Tustin'}, campaign_name: 'Community Fund' };
  card.ticketState = 'available';
  assert.deepEqual(card.highlights.map(item => item.label), ['Sun, May 9, 2027','Tustin','Tickets available','Supporting Community Fund']);
  card.ticketState = 'unavailable';
  assert.equal(card.highlights[2].label, 'Tickets unavailable');
});
check('missing event data and unknown ticket availability do not invent highlights', () => {
  const card = new EventCardComponent({}, {campaignData:{}});
  card.event = {event_datetime:'0001-01-01T00:00:00Z',location_name:'none',campaign_name:'null'};
  card.ticketState = 'error';
  assert.deepEqual(card.highlights, []);
});
