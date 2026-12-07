const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = process.env.AUCTION_REPO || path.resolve(__dirname, '..');
const req = require('node:module').createRequire(path.join(root, 'package.json'));
const ts = req('typescript');
const rx = req('rxjs');
const cache = new Map();
const ticks = new rx.Subject();
let timerSubscriptions = 0;
function load(file) {
  if (cache.has(file)) return cache.get(file);
  const exports = {};
  cache.set(file, exports);
  const js = ts.transpileModule(fs.readFileSync(path.join(root, file), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, experimentalDecorators: true }
  }).outputText;
  new Function('exports', 'require', js)(exports, name => {
    if (name === '@angular/core') return { Component: () => value => value, Input: () => () => {}, Inject: () => () => {}, PLATFORM_ID: 'platformId' };
    if (name === '@angular/common') return { isPlatformBrowser: id => id === 'browser' };
    if (name.startsWith('@angular/')) return {};
    if (name === 'rxjs') return { ...rx, timer: () => { timerSubscriptions++; return ticks; } };
    if (name === 'rxjs/operators') return req(name);
    if (name.startsWith('.')) return load(path.posix.join(path.posix.dirname(file), name + '.ts'));
    throw Error(name);
  });
  return exports;
}
const base = 'src/app/pages/auction/itemdetail/';
const h = load(base + 'marketplace-presentation.ts');
const { ItemdetailComponent } = load(base + 'itemdetail.component.ts');
const { AuctionItemCardComponent } = load(base + 'auction-item-card.component.ts');
const now = Date.now();
const auction = { event_id: 'a', open: true, name: 'Auction A', status_state: 'Open', event_datetime: '2020-01-01T00:00:00Z', drawing_datetime: '2099-01-01T00:00:00Z' };
const item = { auction_item_id: 'i1', event_id: 'a', account_id: 'org', name: 'River trip', description: 'A guided fishing experience', category: 'Outdoor', status_state: 'Open', start_price: 100, estimated_value: 500 };
let count = 0;
function check(name, fn) { fn(); count++; console.log('PASS ' + name); }
function fixture(rows = [auction], items = [item], platformId = 'browser') {
  let failure = false;
  const params = new rx.BehaviorSubject({ auctionid: 'a' });
  const queryParams = new rx.BehaviorSubject({ organizationid: 'org', qrcode_id: 'qr', embedded: '1' });
  const calls = { auctions: 0, items: [], bids: [], navigation: [], hidden: 0, tracked: [] };
  const service = {
    getOrganizationAuction() { calls.auctions++; return rx.of(rows); },
    getAuctionDetail(org, id) { calls.items.push([org, id]); return failure ? rx.throwError(() => Error('offline')) : rx.of(items.filter(value => !value.event_id || value.event_id === id)); },
    getAuctionItemBids(org, id, itemid) { calls.bids.push(itemid); return rx.of({ total_bids: 0, highest_bid_amount: 0 }); }
  };
  const page = new ItemdetailComponent(service, { params, queryParams }, {
    navigate(route, options) { calls.navigation.push({ route, options }); return Promise.resolve(true); }
  }, { campaignData: { organization_display_name: 'Organization', geo_info: { time_zone_name: 'America/Los_Angeles' } }, showNavigationLink() {}, updateActionTracking(...args) { calls.tracked.push(args); return rx.of({}); } }, { show() {}, hide() { calls.hidden++; } }, platformId);
  return { page, calls, params, queryParams, service, fail(value) { failure = value; } };
}
check('server renders auction items without starting a recurring timer', () => {
  const f = fixture([auction], [item], 'server'); const before = timerSubscriptions;
  f.page.ngOnInit(); assert.equal(timerSubscriptions, before); assert.equal(f.page.cards.length, 1); f.page.ngOnDestroy();
});
check('public scope excludes private, other-auction, other-organization and duplicate items', () => {
  const rows = [item, item, { ...item, auction_item_id: 'other', event_id: 'b' }, { ...item, auction_item_id: 'private', account_id: 'private' }, { ...item, auction_item_id: 'draft', status_state: 'Draft' }];
  assert.deepEqual(h.marketplaceItems(rows, 'a', 'org'), [item]);
});
check('prices distinguish confirmed bids, no bids, silent and missing values', () => {
  assert.equal(h.itemPresentation(item, auction, { total_bids: 2, highest_bid_amount: 150 }, now).price, 150);
  assert.equal(h.itemPresentation({ ...item, current_price: 0 }, auction, { total_bids: 0 }, now).priceLabel, 'Starting bid');
  assert.equal(h.itemPresentation({ ...item, silent: true }, auction, { total_bids: 2, highest_bid_amount: 999 }, now).price, 100);
  assert.equal(h.itemPresentation({ ...item, start_price: null, estimated_value: -1 }, auction, null, now).price, null);
  assert.equal(h.itemPresentation(item, auction, null, now).timing, '');
});
check('upcoming, live, ended and unavailable use existing lifecycle helpers', () => {
  assert.equal(h.itemPresentation(item, auction, null, now).status, 'Bidding open');
  assert.equal(h.itemPresentation({ ...item, start_datetime: '2098-01-01T00:00:00Z' }, auction, null, now).status, 'Upcoming');
  assert.equal(h.itemPresentation({ ...item, end_datetime: '2020-01-01T00:00:00Z' }, auction, null, now).timing, 'Auction ended');
  assert.equal(h.itemPresentation(item, { ...auction, open: false }, null, now).status, 'Unavailable');
  assert.equal(h.itemPresentation(item, { ...auction, status_state: 'Canceled' }, null, now).status, 'Canceled');
});
check('search and categories combine; missing prices stay last in both directions', () => {
  const cards = [item, { ...item, auction_item_id: 'i2', start_price: 50 }, { ...item, auction_item_id: 'i3', start_price: null }].map(row => h.itemPresentation(row, auction, null, now));
  assert.equal(h.discoverItems(cards, 'FISHING', 'Outdoor', 'default').length, 3);
  assert.equal(h.discoverItems(cards, 'fishing', 'Travel', 'default').length, 0);
  assert.deepEqual(h.discoverItems(cards, '', '', 'price-low').map(card => card.price), [50, 100, null]);
  assert.deepEqual(h.discoverItems(cards, '', '', 'price-high').map(card => card.price), [100, 50, null]);
  assert.deepEqual(cards.map(card => card.price), [100, 50, null]);
});
check('one auction auto-selects only without a direct link; no-auction state stays empty', () => {
  const f = fixture(); f.params.next({}); f.page.ngOnInit();
  assert.deepEqual(f.calls.navigation[0].route, ['/auction/auctionitems', 'a']);
  assert.equal(f.calls.navigation[0].options.replaceUrl, true); f.page.ngOnDestroy();
  const empty = fixture([]); empty.params.next({}); empty.page.ngOnInit();
  assert.equal(empty.page.loading, false); assert.equal(empty.page.selectedAuction, null); assert.equal(empty.page.loadError, ''); empty.page.ngOnDestroy();
});
check('direct ended selection remains; switching resets filters, preserves query and caches organization list', () => {
  const f = fixture([auction, { ...auction, event_id: 'b', open: false, status_state: 'Closed' }], [item, { ...item, event_id: 'b' }]);
  f.params.next({ auctionid: 'b' }); f.page.ngOnInit(); assert.equal(f.page.selectedAuction.event_id, 'b'); assert.equal(f.page.status, 'Ended');
  f.page.search = 'old'; f.page.onAuctionChange('a'); assert.equal(f.calls.navigation[0].options.queryParams.qrcode_id, 'qr');
  f.params.next({ auctionid: 'a' }); assert.equal(f.page.search, ''); assert.equal(f.page.cards[0].record.event_id, 'a'); assert.equal(f.calls.auctions, 1); f.page.ngOnDestroy();
});
check('load more uses the full filtered set and never duplicates items; silent summaries are not requested', () => {
  const f = fixture([auction], Array.from({ length: 30 }, (_, i) => ({ ...item, auction_item_id: 'i' + i, silent: i === 0, category: i < 20 ? 'Outdoor' : 'Travel' })));
  f.page.ngOnInit(); assert.equal(f.calls.bids.length, 29); assert.equal(f.page.visibleItems.length, 12);
  f.page.category = 'Outdoor'; f.page.applyFilters(); f.page.loadMore(); assert.equal(f.page.visibleItems.length, 20); assert.equal(new Set(f.page.visibleItems.map(row => row.id)).size, 20);
  f.page.resetFilters(); assert.equal(f.page.visibleItems.length, 12); f.page.ngOnDestroy();
});
check('API failure and retry recover; loading clears and no stale items remain', () => {
  const f = fixture(); f.fail(true); f.page.ngOnInit(); assert.ok(f.page.loadError); assert.equal(f.page.loading, false); assert.equal(f.page.cards.length, 0);
  f.fail(false); f.page.retry(); assert.equal(f.page.loadError, ''); assert.equal(f.page.cards.length, 1); f.page.ngOnDestroy();
});
check('stale requests are canceled on selection changes and teardown', () => {
  const f = fixture([auction, { ...auction, event_id: 'b' }]); const pending = new Map();
  f.service.getAuctionDetail = (org, id) => { const subject = new rx.Subject(); pending.set(id, subject); return subject; };
  f.page.ngOnInit(); const first = pending.get('a'); f.params.next({ auctionid: 'b' }); assert.equal(first.observed, false);
  pending.get('b').next([{ ...item, event_id: 'b' }]); pending.get('b').complete(); assert.equal(f.page.cards[0].record.event_id, 'b'); f.page.ngOnDestroy(); assert.equal(ticks.observed, false);
});
check('summary failure keeps browsing available and labels the fallback', () => {
  const f = fixture(); f.service.getAuctionItemBids = () => rx.throwError(() => Error('summary unavailable'));
  f.page.ngOnInit(); assert.equal(f.page.loadError, ''); assert.equal(f.page.bidsUnavailable, true);
  assert.equal(f.page.cards[0].priceLabel, 'Starting bid'); assert.equal(f.page.cards[0].bidCount, null); f.page.ngOnDestroy();
});
check('analytics are retained without repeating on retry', () => {
  const f = fixture(); f.queryParams.next({ organizationid: 'org', emailid: 'mail', actionid: 'action' });
  f.page.ngOnInit(); f.page.retry(); assert.equal(f.calls.tracked.length, 1); assert.equal(f.calls.tracked[0][3], 'Auction-Detail'); f.page.ngOnDestroy();
});
check('crossing an item deadline refreshes the data once and stops the countdown', () => {
  const originalNow = Date.now; let clock = now; Date.now = () => clock;
  const deadline = new Date(now + 1000).toISOString();
  const f = fixture([auction], [{ ...item, end_datetime: deadline }]);
  try {
    f.page.ngOnInit(); assert.equal(f.page.cards[0].status, 'Bidding open');
    clock += 1100; ticks.next(1); assert.equal(f.page.cards[0].status, 'Ended');
    assert.equal(f.calls.items.length, 2); ticks.next(2); assert.equal(f.calls.items.length, 2);
  } finally { f.page.ngOnDestroy(); Date.now = originalNow; }
});
check('existing open and silent routes preserve context', () => {
  const card = new AuctionItemCardComponent(); card.auctionId = 'a'; card.queryParams = { organizationid: 'org', emailid: 'tracking' }; card.item = h.itemPresentation(item, auction, null, now);
  assert.deepEqual(card.route, ['/auction/itembidnow/auction', 'a']); assert.equal(card.params.emailid, 'tracking'); assert.equal(card.params.itemid, 'i1');
  card.item = h.itemPresentation({ ...item, silent: true }, auction, null, now); assert.deepEqual(card.route, ['/auction/silentauction/auction', 'a']);
});
check('silent bid action stays closed for expired/upcoming items and clears failed submissions', () => {
  const source = fs.readFileSync(path.join(root, 'src/app/pages/auction/silentauction/silentauction.component.ts'), 'utf8');
  const ast = ts.createSourceFile('silent.ts', source, ts.ScriptTarget.Latest, true);
  const component = ast.statements.find(node => ts.isClassDeclaration(node));
  const methods = component.members.filter(node => ['biddingStatus', 'onSubmit'].includes(node.name?.getText(ast))).map(node => node.getText(ast)).join('\n');
  const js = ts.transpile('class SilentTest {' + methods + '}', { target: ts.ScriptTarget.ES2022 });
  const shared = load('src/app/shared/channel-showcase/auction-presentation.ts');
  const Silent = new Function('auctionItemStatus', 'finalize', js + '; return SilentTest;')(shared.auctionItemStatus, req('rxjs/operators').finalize);
  const page = new Silent(); let posts = 0, hides = 0, errors = 0;
  Object.assign(page, { currentAuction: [auction], auctionItems: { ...item, end_datetime: '2020-01-01T00:00:00Z' },
    bidForm: { invalid: false, value: {}, controls: { bid_price: { value: 150 } } },
    toastMessage: { Error() {} }, spinnerService: { show() {}, hide() { hides++; } },
    auctionService: { postAuctionItem() { posts++; return rx.throwError(() => Error('rejected')); } },
    handleErrors: { HandleError() { errors++; } }
  });
  page.onSubmit(); assert.equal(posts, 0);
  page.auctionItems = { ...item, start_datetime: '2098-01-01T00:00:00Z' }; page.onSubmit(); assert.equal(posts, 0);
  page.auctionItems = item; page.onSubmit(); assert.equal(posts, 1); assert.equal(hides, 1); assert.equal(errors, 1); assert.equal(page.isSubmitting, false);
});
console.log(`${count} marketplace checks passed.`);
