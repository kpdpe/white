const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
function load(file) {
  const source = ts.transpileModule(fs.readFileSync(file, 'utf8'), {compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText;
  const exports = {};
  new Function('exports','require',source)(exports, name => load(path.resolve(path.dirname(file), name + '.ts')));
  return exports;
}
const {channelRecords} = load(path.resolve(__dirname,'../src/app/shared/channel-showcase/channel-showcase.helpers.ts'));
const now = Date.parse('2026-10-16T12:00:00Z');
const base = {event_id:'test',open:true,event_datetime:'2026-11-01T12:00:00Z'};
for (const boundary of ['event_end_datetime','drawing_datetime']) {
  for (const [value,expected] of [['2026-10-15T12:00:00Z',0],['2026-10-16T12:00:00Z',0],['2026-11-01T12:00:00Z',1],['invalid',0]]) {
    assert.equal(channelRecords([{...base,[boundary]:value}],now).length,expected,boundary+': '+value);
  }
}
assert.equal(channelRecords([{...base,open:false}],now).length,0);
assert.equal(channelRecords([{...base,open:'false'}],now).length,0);
assert.equal(channelRecords([{...base,event_id:null}],now).length,0);
assert.equal(channelRecords([base],now).length,1);
assert.equal(channelRecords([{...base,event_end_datetime:'2026-10-15T12:00:00Z',drawing_datetime:'2026-12-01T12:00:00Z'}],now).length,0);
assert.equal(channelRecords([{...base,recurring_settings:{recurring_end_date:'2026-10-15T12:00:00Z'}}],now).length,0);
assert.deepEqual(channelRecords(null,now),[]);
console.log('15 active-listing checks passed: closed, expired, boundary, invalid, recurring, and undated records.');
const unset='0001-01-01T00:00:00Z';
assert.equal(channelRecords([{...base,event_end_datetime:unset,drawing_datetime:'2026-11-13T00:00:00Z'}],now).length,1,'Open orphan-health raffle remains visible with unset end date');
assert.equal(channelRecords([{...base,event_end_datetime:unset,drawing_datetime:'2025-11-13T00:00:00Z'}],now).length,0,'Past drawing still excludes raffle');
assert.equal(channelRecords([{...base,event_end_datetime:unset,open:false}],now).length,0,'Closed raffle stays hidden');
assert.equal(channelRecords([{...base,recurring_settings:{recurring_end_date:unset}}],now).length,1,'Unset recurring end is optional');
console.log('PASS: unset .NET dates, future drawing, expired drawing, closed and recurring cases.');
