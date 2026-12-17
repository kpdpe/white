const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const ts = require('typescript');
const rx = require('rxjs');
const decorator = () => () => {};
let checks = 0;
function equal(actual, expected, message) { assert.equal(actual, expected, message); checks++; }
const browser = { location: { href: '' } };
function load(file, dependencies = {}) {
  const exports = {};
  vm.runInNewContext(ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, experimentalDecorators: true }
  }).outputText, { exports, require: name => dependencies[name] || {}, console, URL, URLSearchParams, window: browser }, { filename: file });
  return exports;
}
(async () => {
  const compiler = await import(pathToFileURL(path.resolve('node_modules/@angular/compiler/fesm2015/compiler.mjs')).href);
  const forms = await import(pathToFileURL(path.resolve('node_modules/@angular/forms/fesm2015/forms.mjs')).href);
  const sponsorHelper = load('src/app/shared/sponsorship-checkout.ts');
  const bundles = load('src/app/shared/raffle-bundle-cart.ts');
  const { FormGroup, FormControl, FormArray } = forms;
  const group = value => new FormGroup(Object.fromEntries(Object.entries(value).map(([k,v]) => [k,new FormControl(v)])));
  const sponsor = () => ({ sponsorship_package_id:'package', event_id:'fundraiser', quantity:1, price:25, payer_name:'Test Buyer', sponsor:{sponsor_name:'Test Sponsor'} });
  equal(sponsorHelper.sponsorshipCheckoutError([sponsor()]), null, 'Valid sponsor');
  equal(!!sponsorHelper.sponsorshipCheckoutError([sponsor(), sponsor()]), true, 'Extra packages cannot be silently omitted');
  equal(!!sponsorHelper.sponsorshipCheckoutError([{...sponsor(),payer_name:''}]), true, 'Payer required');
  equal(!!sponsorHelper.sponsorshipCheckoutError([{...sponsor(),quantity:1.5}]), true, 'Whole sponsorship quantity');
  equal(bundles.raffleOrderLine({event_id:'r',bundle_id:'five',quantity:2}).bundle_quantity,2,'Bundle quantity sent');
  equal(bundles.sameRaffleCartLine({event_id:'r',bundle_id:'five'},{event_id:'r',bundle_id:'twenty'}),false,'Bundles remain separate');
  const deps = {'@angular/common':{isPlatformBrowser:()=>true},'../../../shared/order-payment/channel-cart':load('src/app/shared/order-payment/channel-cart.ts'),'rxjs':{...rx,timer:()=>rx.of(0)}, 'rxjs/operators':require('rxjs/operators'), '@angular/core':{Component:decorator,ViewChild:decorator,Inject:decorator}, '@angular/forms':forms,
    '../../../shared/sponsorship-checkout':sponsorHelper, '../../../shared/raffle-bundle-cart':bundles,
    '../../../../environments/environment':{environment:{paymentIntakeUrl:'https://example.invalid/'}},
    '../../../_helpers/validator.service':{ValidatorService:{}}};
  const {CheckoutComponent:Raffle} = load('src/app/pages/raffle/checkout/checkout.component.ts',deps);
  const {NewEventCheckoutComponent:Event} = load('src/app/pages/event/new-event-checkout/new-event-checkout.component.ts',deps);
  const {AuctionCheckoutComponent:Auction} = load('src/app/pages/auction/auction-checkout/auction-checkout.component.ts',deps);
  function page(Type, collection, rows) {
    const result=Object.create(Type.prototype);
    Object.assign(result,{ cartTicketTypes:[], organizationid:'org',fetchedParams:{organizationid:'org'}, cartData:{[collection]:rows.map(x=>({...x})),sponsorshipPackages:[sponsor()]},
      form:new FormGroup({[collection]:new FormArray(rows.map(group)),contactInfo:group({email:'test@example.com',first_name:'Test',last_name:'Buyer',phone:'1234567890'})}),
      promoCodeForm:group({promo_code:''}),discountCategoryItems:[],discountAmount:0,
      router:{navigate(route){result.destination=route;}},spinnerService:{show(){},hide(){}}, authService:{isUserLoggedIn:()=>false},
      common:{addToCart(){},getAdditionalInfo:()=>null,eventCartType:'event',raffleCartType:'raffle',auctionCartType:'auction'},
      toastMessage:{Error(message){result.error=message;}},handleErrors:{HandleError(e){throw e;}},
      showErroFormErroMessage(){result.error='Invalid form';}
    });return result;
  }
  for (const [Type, collection] of [[Raffle,'raffles'],[Event,'ticketTypes'],[Auction,'auctions']]) {
    const required = page(Type, collection, []);
    Object.assign(required.cartData.sponsorshipPackages[0], { require_additional_info: true, additional_info: '   ' });
    required.onCheckout();
    equal(required.error?.includes('additional sponsor information'), true, collection + ' blocks blank required sponsor information before API call');
    required.cartData.sponsorshipPackages[0].additional_info = 'Please recognize our volunteers.';
    let sent;
    required.eventService = required.raffleService = { checkout: (_, data) => { sent = data; return rx.of({ ticket_order_id:'order', order_id:'order' }); } };
    required.startNativePayment = () => {};
    required.onCheckout();
    equal(sent.sponsorship_checkouts[0].additional_info, 'Please recognize our volunteers.', collection + ' sends entered sponsor information');
  }
  equal(sponsorHelper.sponsorshipCheckoutError([{...sponsor(), require_additional_info:false, additional_info:''}]), null, 'Optional information can be empty');
  equal(!!sponsorHelper.sponsorshipCheckoutError([{...sponsor(), additional_info:'x'.repeat(4001)}]), true, 'Information length matches backend limit');
  let raffle = page(Raffle,'raffles',[{event_id:'r',bundle_id:'five',quantity:2,price:20,isSelected:true,temp_id:1},{event_id:'r',bundle_id:'twenty',quantity:1,price:75,isSelected:true,temp_id:2}]);
  let request;
  raffle.raffleService={checkout:(_,data)=>{request=data;return rx.of({order_id:'raffle-order'});}};
  equal(raffle.getTotal(),140,'Bundle + sponsorship displayed total');
  raffle.onCheckout();
  equal(request.event_tickets.length,2,'Both bundle lines sent');
  equal(request.event_tickets[0].bundle_quantity,2,'Two five-entry bundles');
  equal(request.event_tickets[1].bundle_quantity,1,'One twenty-entry bundle');
  equal(request.sponsorship_checkouts[0].sponsorship_package_id,'package','Sponsor included');
  equal(raffle.cartData.sponsorshipPackages.length,0,'Submitted sponsorship cleared');
  equal(raffle.cartData.raffles.length,0,'Submitted bundles cleared');
  equal(raffle.destination[1],'raffle-order','Raffle order handoff');
  const embed = Object.create(Event.prototype);
  embed.sanitizer = { bypassSecurityTrustResourceUrl: value => value };
  embed.organizationid = 'org';
  let destination;
  embed.router = { navigate: route => destination = route };
  embed.eventService = { getOrderDetails: () => rx.of({owner_id:'org',order:{status_state:'Pending',total_amount:25}}) };
  assert.throws(() => embed.startNativePayment('https://untrusted.example/event?orderid=x','x')); checks++;
  assert.throws(() => embed.startNativePayment('http://example.invalid/event?orderid=x','x')); checks++;
  embed.startNativePayment('https://example.invalid/event?orderid=x','x');
  equal(destination, undefined, 'Pending payment does not navigate');
  equal(embed.paymentActive, true, 'Native payment stage is active');
  equal(embed.paymentOrder.amount, 25, 'Native payment uses server order amount');
  embed.eventService = { getOrderDetails: () => rx.of({owner_id:'org',order:{status_state:'Paid',total_amount:25}}) };
  embed.startNativePayment('https://example.invalid/event?orderid=x','x');
  equal(destination[1], 'x', 'Paid API response opens confirmation');
  destination=undefined;
  embed.eventService={getOrderDetails:()=>rx.of({owner_id:'other-org',order:{status_state:'Paid',total_amount:25}})};
  embed.startNativePayment('https://example.invalid/event?orderid=x','x');
  equal(destination,undefined,'Other organization cannot trigger confirmation');
  equal(embed.paymentOrder,null,'Other organization cannot expose payment');
  embed.eventService={getOrderDetails:()=>rx.of({owner_id:'org',order:{ticket_order_id:'other-order',status_state:'Pending',total_amount:25}})};
  embed.startNativePayment('https://example.invalid/event?orderid=x','x');
  equal(embed.paymentOrder,null,'Mismatched order is rejected');
  embed.eventService={getOrderDetails:()=>rx.of({owner_id:'org',order:{status_state:'Pending',total_amount:null}})};
  embed.startNativePayment('https://example.invalid/event?orderid=x','x');
  equal(embed.paymentOrder,null,'Missing amount never becomes a free order');
  Event.prototype.startNativePayment = function(url, id) { this.paymentUrl=url; this.paymentOrderId=id; };
  let event=page(Event,'ticketTypes',[{event_id:'e',ticket_type_id:'t',numberOnHandCustomError:'',quantity:2,isSelected:true,temp_id:1}]);
  event.eventService={checkout:(_,data)=>{request=data;return rx.of({ticket_order_id:'event-order'});}};
  event.onCheckout();
  equal(request.order_items[0].quantity,2,'Event tickets retained');
  equal(request.sponsorship_checkouts[0].quantity,1,'Event sponsorship retained');
  equal(new URL(event.paymentUrl).searchParams.get('orderid'),'event-order','Event order handoff');
  let auction=page(Auction,'auctions',[]);
  auction.eventService={checkout:(_,data)=>{request=data;return rx.of({ticket_order_id:'auction-order'});}};
  auction.auctionService={postAuctionItem(){throw Error('Sponsorship must never submit a bid');}};
  auction.onCheckout();
  equal(request.order_items.length,0,'Standalone auction sponsorship');
  equal(request.sponsorship_checkouts[0].event_id,'fundraiser','Auction event retained');
  equal(auction.destination[0],'/checkout/payment/auction','Auction uses order-based intake');
  equal(auction.destination[1],'auction-order','Auction order handoff');
  for (const [Type,collection] of [[Raffle,'raffles'],[Event,'ticketTypes'],[Auction,'auctions']]) {
    const p=page(Type,collection,[]);p.cartData.sponsorshipPackages.push(sponsor());p.onCheckout();
    equal(p.error.includes('Use quantity'),true,'Duplicate package blocks submission');
  }
  raffle=page(Raffle,'raffles',[{event_id:'r',quantity:1,price:5,isSelected:true,bundle_id:'retired',bundle_unavailable:true}]);
  raffle.onCheckout();equal(raffle.error.includes('no longer available'),true,'Unavailable bundle rejected');
  auction=page(Auction,'auctions',[{isSelected:true,quantity:1}]);
  auction.onCheckout();equal(auction.error.includes('separately'),true,'Auction bids and sponsorship kept separate');
  const {PackagePurchaseComponent:Package}=load('src/app/shared/package-purchase/package-purchase.component.ts',{'@angular/core':{Component:decorator,ViewChildren:decorator}});
  const pkg=Object.create(Package.prototype);
  Object.assign(pkg,{organizationid:'org',moduleId:'e',moduleType:'ticket',moduleListType:'tickets',router:{navigate(route){result.destination=route;}},spinnerService:{show(){},hide(){}},
    common:{getOrganizationSponsorshipPackages:()=>rx.of([{event_id:'e',event_type:'gala',name:'Gala sponsor'},{event_id:'other',event_type:'ticket'}]),getOrganizationModuleList:()=>rx.of([{event_id:'e'}])}});
  pkg.getOrgModulesAndPackages();equal(pkg.sponsorshipPackages.length,1,'Gala package visible for selected Event');
  pkg.moduleType='raffle';equal(pkg.getCheckoutRoute(),'/raffle/order/checkout','Raffle cart route');
  pkg.moduleType='auction';equal(pkg.getCheckoutRoute(),'/auction/auctioncheckout','Auction cart route');
  const templates=['event/event-order-confirmation/event-order-confirmation','event/new-event-order/new-event-order','raffle/order/order','event/new-event-checkout/new-event-checkout','raffle/checkout/checkout','auction/auction-checkout/auction-checkout','raffle/raffle-detail/raffle-detail'];
  for (const file of templates) {
    const html=fs.readFileSync('src/app/pages/'+file+'.component.html','utf8');
    equal(compiler.parseTemplate(html,file).errors,null,'Angular template parses: '+file);
  }
  for(const [file,key] of [['new-ui-auctions/auctions','auctionid'],['new-ui-raffle/raffle','raffleid']]){
    let routes;
    load('src/app/pages/newui-components/'+file+'.routing.module.ts',{'@angular/router':{RouterModule:{forChild(value){routes=value;}}}});
    equal(routes[0].children.at(-1).path,':'+key,'Static routes precede fundraiser ID route');
  }
  let stored = { organization_id:'org', ticketTypes:[], sponsorshipPackages:[] };
  Object.assign(pkg,{moduleType:'ticket',moduleId:'event',organizationid:'org',cartType:'event',toastMessage:{Error(m){pkg.lastError=m;},Success(){}},common:{getCart:()=>stored,addToCart(value){stored=value;}}});
  const offer={sponsorship_package_id:'offer',event_id:'event',available:true,quantity_available:3,quantity_remaining:3,name:'Sponsor'};
  pkg.selectPackage(offer,2); equal(stored.sponsorshipPackages[0].quantity,2,'Selected sponsorship quantity added');
  pkg.selectPackage(offer,1); equal(stored.sponsorshipPackages[0].quantity,3,'Can add exactly remaining capacity');
  pkg.selectPackage(offer,1); equal(stored.sponsorshipPackages[0].quantity,3,'Capacity cannot be exceeded');
  pkg.selectPackage(offer,1.5); equal(stored.sponsorshipPackages[0].quantity,3,'Fractional quantity rejected');
  pkg.selectPackage({...offer,sponsorship_package_id:'other'},1); equal(stored.sponsorshipPackages.length,1,'Only one package type per existing contract');
  event = page(Event,'ticketTypes',[]);
  const pending = new rx.Subject(); let calls=0;
  event.eventService={checkout:()=>{calls++;return pending;}};
  event.handleErrors={HandleError(){}};
  event.onCheckout(); event.onCheckout(); equal(calls,1,'Duplicate checkout submission blocked');
  pending.error({status:503}); equal(event.submitting,false,'Checkout unlocks after error');
  equal(event.cartData.sponsorshipPackages.length,1,'Checkout failure retains cart');
  console.log(checks+' sponsorship checkout regression checks passed.');
})().catch(error=>{console.error(error);process.exitCode=1;});
