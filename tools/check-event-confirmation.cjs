const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const ts = require('typescript');
function load(file) {
  const exports = {};
  const output = ts.transpileModule(fs.readFileSync(file, 'utf8'), {compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022}}).outputText;
  new Function('exports', 'require', output)(exports, name => load(path.resolve(path.dirname(file), name + '.ts')));
  return exports;
}
const h = load(path.resolve('src/app/pages/event/event-order-confirmation/order-confirmation.helpers.ts'));
assert.equal(h.isPaidOrder({status_state:'Paid'}), true);
for (const status of ['Pending', 'Unpaid', 'Failed', 'Refunded', '', undefined]) assert.equal(h.isPaidOrder({status_state:status}), false);
assert.equal(h.purchasedPrice({price:0,ticket_type:{price:99}}),0);
assert.equal(h.purchasedPrice({price:25,ticket_type:{price:99}}),25);
assert.equal(h.safeDocumentUrl('javascript:alert(1)'),null);
assert.equal(h.safeDocumentUrl('data:text/html,test'),null);
assert.equal(h.ticketDocuments([{tickets:{a:{ticket_url:'https://example.test/t.pdf'},b:{ticket_url:'https://example.test/t.pdf'},c:{ticket_url:'javascript:alert(1)'}}}]).length,1);
const ics = h.eventCalendar([{event_id:'e',name:'Example, event; test',description:'Line one\nBEGIN:BAD',event_datetime:'2027-04-16T18:00:00Z',event_end_datetime:'2027-04-16T20:00:00Z',location:{city:'Anaheim'}}]);
assert.ok(ics.includes('DTSTART:20270416T180000Z\r\n'));
assert.ok(ics.includes('DTEND:20270416T200000Z\r\n'));
assert.ok(ics.includes('SUMMARY:Example\\, event\\; test'));
assert.ok(!ics.includes('\r\nBEGIN:BAD'));
assert.equal((h.eventCalendar([{event_datetime:'invalid'}]).match(/BEGIN:VEVENT/g) || []).length,0);
const long = h.eventCalendar([{event_id:'e',name:'🌟'.repeat(80),event_datetime:'2027-01-01T00:00:00Z'}]);
assert.ok(long.split('\r\n').every(line=>Buffer.byteLength(line)<=75));
console.log('Confirmation checks passed: paid-state gating, stored prices, safe ticket URLs, deduplication, UTC calendar dates, escaping and line folding.');
