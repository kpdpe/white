const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = process.env.WHITELABEL_ROOT || path.resolve(__dirname, '..');
const web = process.env.WEB_ROOT || path.resolve(root, '../Web2.0');
const ts = require(root + '/node_modules/typescript');
const rx = require(root + '/node_modules/rxjs');
function load(file, extras = {}) {
  const exports = {};
  const source = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: {
    module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, experimentalDecorators: true
  }}).outputText;
  const execute = vm.runInThisContext('(function(exports, require){' + source + '\n})', {filename:file});
  execute(exports, name => {
    if (name === '@angular/core') return new Proxy({}, { get: () => () => () => {} });
    if (name === 'rxjs') return rx;
    return extras[name] || {};
  });
  return exports;
}
const helper = load(root + '/src/app/shared/additional-info/class-registration.ts');
const detail = load(root + '/src/app/pages/class/new-class-detail/new-class-detail.component.ts', {
  '../../../shared/additional-info/class-registration': helper,
}).NewClassDetailComponent;
const checkout = load(root + '/src/app/pages/class/new-class-checkout/new-class-checkout.component.ts', {
  '../../../shared/additional-info/class-registration': helper,
}).NewClassCheckoutComponent;
const info = load(root + '/src/app/shared/additional-info/additional-info.component.ts').AdditionalInfoComponent;
const api = load(web + '/src/app/core/api/api-response.ts');
const service = load(web + '/src/app/features/class/class.service.ts', {'../../core/api/api-response': api}).ClassService;
const required = { class_id: 'class-1', require_transportation_service: true, require_additional_info: false };
const fields = [ { datafield_id: 'pickup', private_id: 'pickup', label: 'Pickup Location', required: true },
  { datafield_id: 'assistance', private_id: 'assistance', label: 'Requires transportation assistance', required: true } ];
const answers = fields.map(f => ({...f, item_data: f.private_id === 'assistance' ? false : '123 Test Street'}));
async function main() {
  assert.equal(helper.classNeedsRegistrationInfo(required), true);
  assert.equal(helper.classAnswersComplete(required, fields, answers), true, 'false is a valid explicit answer');
  assert.equal(helper.classAnswersComplete(required, fields, []), false);
  assert.equal(helper.classAnswersComplete(required, fields, answers.map(a=>({...a,item_data:'   '}))), false);
  assert.equal(helper.classFieldsReady(required, [{datafield_id:'generic'}]), false);
  assert.equal(helper.classAnswersComplete({}, [], []), true);
  const d = Object.create(detail.prototype); let opened=0; const errors=[];
  Object.assign(d, {classData: required, selectedDatesList:[new Date('2099-01-01')], fieldDataAvailable:false,
    additionalInfoRequired:true, toastMessage:{Error:message=>errors.push(message)},
    additionalInfo:{fields, classFieldsLoading:true, openAdditionalInfoModal:()=>opened++,fetchFields:()=>{}}});
  d.addToCart(); assert.equal(opened,0); assert.match(errors.pop(), /still loading/);
  d.handleFieldDataAvailibility(false); assert.equal(d.additionalInfoRequired,true);
  d.fieldDataAvailable=true; d.additionalInfo.classFieldsLoading=false; d.addToCart(); assert.equal(opened,1);
  const i=Object.create(info.prototype); const availability=[]; const pending=new rx.Subject();
  Object.assign(i,{organizationId:'org',moduleId:'class-1',classService:{classFields:()=>pending},
    isFieldDataAvailable:{emit:value=>availability.push(value)}, buildForm:()=>{}, refreshDropdownData:()=>{}});
  i.fetchFields('class'); assert.equal(i.classFieldsLoading,true); pending.error(new Error('Offline'));
  assert.equal(i.classFieldsLoading,false); assert.equal(availability.at(-1),false);
  const c=Object.create(checkout.prototype); let submitted=0, redirected=0, reads=0;
  Object.assign(c,{organizationid:'org',cartItemsList:[{class_id:'class-1',class_date:'2099-01-01',isSelected:true}],
    form:{valid:true},checkIfChidlFormInvalid:()=>false,submitCheckout:()=>{submitted++; c.checkingRegistration=false;},
    toastMessage:{Error:message=>errors.push(message)},router:{navigate:()=>redirected++},
    common:{getAdditionalInfo:()=>[]}, classService:{getOrganizationClass:()=>{reads++;return rx.of(required);},classFields:()=>rx.of(fields)}});
  await c.onCheckout(); assert.equal(submitted,0);assert.equal(redirected,1);
  c.common.getAdditionalInfo=()=>answers; await c.onCheckout();assert.equal(submitted,1);
  c.classService.classFields=()=>rx.of([]); await c.onCheckout();assert.equal(submitted,1);assert.equal(c.checkingRegistration,false);
  c.classService.getOrganizationClass=()=>rx.throwError(()=>new Error('Offline'));await c.onCheckout();assert.equal(submitted,1);
  const slow = new rx.Subject(); c.classService.getOrganizationClass=()=>slow;
  const first=c.onCheckout(); await c.onCheckout(); slow.next({class_id:'class-1'});slow.complete();await first;assert.equal(submitted,2);
  const s=Object.create(service.prototype); let saved=[];
  s.getTransportationServiceInfo=()=>rx.of({require_data_fields:fields.map(f=>({...f,type:'text'}))});
  s.getClassFields=()=>rx.of([fields[0]]);
  s.saveClassFields=(org,id,payload)=>{saved.push(payload);return rx.of({});};
  await rx.firstValueFrom(s.ensureTransportationFields('org','class-1'));
  assert.equal(saved.length,1);assert.equal(saved[0].transportation_datafields.length,1);
  assert.equal(saved[0].transportation_datafields[0].private_id,'assistance');
  assert.equal(saved[0].transportation_datafields[0].source_id,'class-1');
  s.getClassFields=()=>rx.of(fields);await rx.firstValueFrom(s.ensureTransportationFields('org','class-1'));assert.equal(saved.length,1);
  s.getTransportationServiceInfo=()=>rx.of({require_data_fields:[]});await assert.rejects(rx.firstValueFrom(s.ensureTransportationFields('org','class-1')));
  console.log('PASS: transportation-only flag, required answers, explicit No, missing templates, duplicate prevention, field loading/failure, stale cart revalidation, redirect, checkout failure and double-click guard.');
}
main().catch(error=>{console.error(error);process.exitCode=1;});
