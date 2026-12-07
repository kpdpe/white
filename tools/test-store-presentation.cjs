const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), ts = require('typescript'), rx = require('rxjs');
const root = path.resolve(__dirname, '..'), cache = new Map();
function load(file) {
  if (cache.has(file)) return cache.get(file);
  const exports = {}; cache.set(file, exports);
  const code = ts.transpileModule(fs.readFileSync(path.join(root,file),'utf8'), { compilerOptions: { module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,experimentalDecorators:true } }).outputText;
  new Function('exports','require',code)(exports, name => {
    if (name === '@angular/core') return { Component:()=>x=>x };
    if (name.startsWith('@angular/')) return {};
    if (name==='rxjs'||name==='rxjs/operators') return require(name);
    if (name.startsWith('.')) return load(path.posix.join(path.posix.dirname(file),name+'.ts'));
    throw Error(name);
  }); return exports;
}
const h = load('src/app/pages/newui-components/new-ui-shop/store-listing-presentation.ts');
const {NewUiShopComponent} = load('src/app/pages/newui-components/new-ui-shop/new-ui-shop.component.ts');
let count=0; function test(name, run){run();count++;console.log('PASS '+name);}
const base={storefront_item_id:'p1',name:'Shirt',price:25,manage_inventory:false,has_attributes:false};
const variants={...base,has_attributes:true,manage_inventory:true,storefront_item_attributes:[{name:'Size',fields:[{label:'M',available:true},{label:'L',available:true},{label:'Hidden',available:false}]}],inventory_field_items:[{key_values:[{key:'Size',value:'M'}],number_on_hand:3},{key_values:[{key:'Size',value:'L'}],number_on_hand:0}]};
test('Single price and untracked inventory explicitly configured',()=>{assert.equal(h.productPreview(base).price,25);assert.equal(h.productPreview(base).status,'Available');assert.ok(h.productPreview(base).purchasable);});
test('Zero price retained; missing, string, negative and infinite prices not invented',()=>{assert.equal(h.productPreview({...base,price:0}).price,0);for(const price of [undefined,null,'25',-1,Infinity]){const p=h.productPreview({...base,price});assert.equal(p.price,null);assert.equal(p.purchasable,false);}});
test('Variant availability uses existing matrix and excludes hidden option stock',()=>{assert.equal(h.productPreview(variants).status,'Options available');const p=h.productPreview({...variants,inventory_field_items:[{key_values:[{key:'Size',value:'M'}],number_on_hand:0},{key_values:[{key:'Size',value:'Hidden'}],number_on_hand:99}]});assert.equal(p.status,'Out of stock');assert.equal(p.purchasable,false);});
test('Missing inventory is unknown, not unlimited or sold out',()=>{for(const item of [{...base,manage_inventory:undefined},{...variants,inventory_field_items:null},{...variants,inventory_field_items:[]},{...base,manage_inventory:true,number_on_hand:0}])assert.equal(h.productPreview(item).status,'Check availability');});
test('Malformed stock and unmatched variant matrix are unknown',()=>{for(const rows of [[{key_values:[{key:'Size',value:'M'}],number_on_hand:'5'}],[{key_values:[],number_on_hand:20}]])assert.equal(h.productPreview({...variants,inventory_field_items:rows}).status,'Check availability');});
test('Unavailable selections and missing attribute definitions do not advertise purchase',()=>{assert.equal(h.productPreview({...variants,storefront_item_attributes:[{name:'Size',fields:[{label:'M',available:false}]}]}).status,'Unavailable');assert.equal(h.productPreview({...variants,storefront_item_attributes:[]}).purchasable,false);});
test('Minimum quantity cannot be advertised with insufficient stock',()=>{assert.equal(h.productPreview({...variants,minimum_allow:5}).status,'Unavailable');});
test('Unsupported variant price fields do not replace authoritative product price',()=>{const item={...variants,variants:[{price:2},{price:99}]};assert.equal(h.productPreview(item).price,25);});
test('POD requires configuration and never promises immediate availability',()=>{const p=h.productPreview({...base,print_on_demand:{variants:{printful:'123'}}});assert.equal(p.status,'Made to order');assert.equal(p.purchasable,false);assert.match(p.fulfillment,/checked at checkout/);assert.equal(h.productPreview({...variants,print_on_demand:{variants:{printful:'123'}}}).status,'Unavailable');});
test('Shipping address requirement is explicit; pickup/digital delivery never inferred',()=>{assert.equal(h.productPreview({...base,require_shipping_address:true}).fulfillment,'Shipping address required');assert.equal(h.productPreview({...base,require_shipping_address:false}).fulfillment,'');});
test('Catalog association response is authoritative; deterministic order and dedup',()=>{const products=h.storeProductPreviews([{...base,storefront_item_id:'z',name:'Zed'},base,base,{name:'invalid'}]);assert.deepEqual(products.map(p=>p.item.storefront_item_id),['p1','z']);assert.deepEqual(h.storeProductPreviews([]),[]);assert.throws(()=>h.storeProductPreviews({items:[]}));});
function component(service={}){return new NewUiShopComponent({}, {serializeUrl:()=>'/shop/s0',createUrlTree:()=>({}),navigate:()=>{}},service,{showNavigationLink(){},getTinyUrl:(_,url)=>url}, {setTitle(){}},{updateTag(){}});}
const stores=Array.from({length:9},(_,i)=>({storefront_id:'s'+i,name:'Store '+i,description:i===2?'Food relief':'Community',campaign:i%2?'Education':'Health',open:i!==8}));
test('Publication, first store selection and featured exclusion preserve order',()=>{const c=component({getOrganizationStores:()=>rx.of({storefronts:stores}),getOrganizationStoresItems:()=>rx.of([base])});c.organization='org';c.load();assert.equal(c.store.storefront_id,'s0');assert.deepEqual(c.results.map(s=>s.storefront_id),['s1','s2','s3','s4','s5','s6','s7']);assert.equal(c.pages,3);c.ngOnDestroy();});
test('Search/cause filters intersect and page resets; no duplicate catalog requests',()=>{let calls=[];const c=component({getOrganizationStoresItems:(_,id)=>{calls.push(id);return rx.of([base]);}});c.storeList=stores.slice(0,8);c.store=stores[0];c.loadVisibleProducts();c.changePage(2);c.search='FOOD';c.campaign='Health';c.filterChanged();assert.equal(c.page,1);assert.equal(c.results.length,1);c.clearFilters();assert.equal(calls.length,new Set(calls).size);c.ngOnDestroy();});
test('Empty, out-of-stock, POD, error and retry states do not imply available merchandise',()=>{const c=component({getOrganizationStoresItems:()=>rx.of([base])});c.store=stores[0];c.storeList=[c.store];for(const products of [[],[h.productPreview({...variants,inventory_field_items:[{key_values:[{key:'Size',value:'M'}],number_on_hand:0}]})],[h.productPreview({...base,print_on_demand:{variants:{printful:'123'}}})]]){c.catalogs.s0={state:'loaded',products};assert.equal(c.canShop(c.store),false);}c.catalogs.s0={state:'error',products:[]};c.retryProducts(c.store);assert.equal(c.canShop(c.store),true);c.ngOnDestroy();});
test('Catalog requests are bounded per batch and canceled on reload/destruction',()=>{let active=0,max=0;const c=component({getOrganizationStoresItems:()=>new rx.Observable(()=>{active++;max=Math.max(max,active);return()=>active--;})});c.storeList=stores;c.store=stores[0];c.loadVisibleProducts();assert.equal(max,3);assert.equal(active,3);c.ngOnDestroy();assert.equal(active,0);});
test('Malformed product response becomes recoverable error',()=>{const c=component({getOrganizationStoresItems:()=>rx.of({error:'bad'})});c.store=stores[0];c.loadVisibleProducts();assert.equal(c.catalogs.s0.state,'error');c.ngOnDestroy();});
test('highlights omit unknown metrics and do not promise unsupported fulfillment',()=>{const c=component();c.store={storefront_id:'s'};assert.deepEqual(c.highlights,[]);c.catalogs.s={state:'loaded',products:[{item:{require_shipping_address:true}},{item:{}}]};assert.deepEqual(c.highlights,[{label:'2 Products',icon:'bi-bag-heart'}]);c.store.campaign='Relief';assert.equal(c.highlights.length,2);c.ngOnDestroy();});
console.log(`${count} Store presentation checks passed.`);
