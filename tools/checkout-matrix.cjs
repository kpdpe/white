const assert = require('node:assert/strict');
const path = require('node:path');

module.exports = async ({page, origin, events, ticket, packages, evidence, errors}) => {
  const before = process.env.CART_MATRIX === 'before';
  const event = events[0];
  const bundle = {bundle_id:'bundle', name:'Five entries', available:true, entries_per_bundle:5, price:20};
  const raffle = {...event, name:'Community raffle', price:5, raffle_bundles:[bundle]};
  await page.route('**/raffles/open',route=>route.fulfill({json:[raffle]}));
  const carts = {
    event:['event/ticket/checkout', 'EventCart', {ticketTypes:[{...ticket,temp_id:'ticket',quantity:2}],sponsorshipPackages:[{...packages[0],quantity:1,isSelected:true,eventDetail:event}]}],
    raffle:['raffle/order/checkout','RaffleCart',{raffles:[{...raffle,temp_id:'bundle',bundle_id:'bundle',quantity:2}]}],
    class:['class/classticket/checkout','ClassCart',{classTypes:[{...event,class_id:'class', name:'Watercolor workshop',class_start_time:'2030-06-02T16:00:00Z',selectedDates:['2030-06-02','2030-06-09'],max_capacity:4,price:35}]}],
    auction:['auction/auctioncheckout/item','AuctionCart',{auctions:[{...event,name:'Weekend retreat',auction_item_id:'item',temp_id:'item',quantity:{bid_price:150},price:100}]}]
  };
  page.setDefaultTimeout(5000);
  for(const [channel,[route,key,cart]] of Object.entries(carts)){
    await page.addInitScript(([k,v])=>localStorage.setItem(k,JSON.stringify(v)),[key,{...cart,organization_id:'fixture-org'}]);
    await page.goto(origin+'/'+route+'?organizationid=fixture-org');
    const guest=page.getByRole('button',{name:/continue.*guest/i}).first();
    if(before) await page.waitForTimeout(700); else await page.locator('.purchase-item').first().waitFor();
    console.log('Checking',channel);
    async function capture(name){
      for(const width of before?[390,1440]:[375,390,768,1024,1280,1440,1920]){
        await page.setViewportSize({width,height:1000});
        await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
        if(!before)assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+" overflow "+width);
        if(!before && !name.endsWith('-payment')){
          const positions=await page.evaluate(()=>{
            const left=document.querySelector('.purchase-grid > div').getBoundingClientRect();
            const right=document.querySelector('.purchase-grid > aside').getBoundingClientRect();
            return {gap:right.left-left.right, vertical:right.top-left.bottom,top:right.top-left.top};
          });
          if(width>900)assert.ok(positions.gap>=23 && Math.abs(positions.top)<2,name+' alignment '+width+JSON.stringify(positions));
          else assert.ok(positions.vertical>=-1,name+' stacking '+width);
        }
        if([390,1440].includes(width))await page.screenshot({path:path.join(evidence,name+'-'+width+'.png'),fullPage:true});
      }
    }
    await capture(channel);
    if(channel==='event')await page.getByRole('button',{name:/Proceed to Checkout/}).click();
    if(before)await page.getByText(/continue.*guest/i).first().click({timeout:1500}).catch(()=>{});
    else await guest.click();
    await capture(channel+'-contact');
    if(before)continue;
    const summary=page.locator('.purchase-total strong');
    const boxes=page.locator('.purchase-item input[type=checkbox]');
    const pay=page.locator('.payment-continue');
    const amounts={event:'$120.00',raffle:'$40.00',class:'$70.00',auction:'$150.00'};
    assert.equal(await summary.innerText(),amounts[channel]);
    await pay.click({trial:true});
    if(channel==='auction'){
      assert.equal(await boxes.count(),0);
      assert.equal(await page.locator('.purchase-stepper').count(),0);
      assert.equal(await pay.innerText(),'Submit bid');
    }else{
      await boxes.first().uncheck();
      if(channel==='event'){
        assert.equal(await summary.innerText(),'$100.00');
        assert.equal(await page.getByText(/Event tickets \(/).count(),0);
        await boxes.first().check();
        await boxes.last().uncheck();
        assert.equal(await summary.innerText(),'$20.00');
        assert.equal(await page.getByLabel('Payer name').count(),0);
        await boxes.last().check();
        await page.getByRole('button',{name:'Increase ticket quantity'}).click();
        assert.equal(await summary.innerText(),'$130.00');
        await page.getByRole('button',{name:'Decrease ticket quantity'}).click();
        assert.equal(await summary.innerText(),'$120.00');
      }
      if(channel==='raffle'){
        assert.ok(await pay.isDisabled());
        await boxes.check();
        await page.getByRole('button',{name:/Increase option quantity/}).click();
        assert.match(await page.locator('.order-summary').innerText(),/Total raffle entries\s*15/);
        assert.equal(await summary.innerText(),'$60.00');
      }
      if(channel==='class'){
        assert.equal(await summary.innerText(),'$35.00');
        await page.getByRole('button',{name:'Increase attendee quantity'}).last().click();
        assert.equal(await summary.innerText(),'$70.00');
        await page.route('**/classes/class',route=>route.fulfill({json:{class_id:'class'}}));
        const requests=[];
        await page.route('**/classes/checkout',route=>{
          requests.push(route.request().postDataJSON());
          return route.fulfill({json:{signup_order_id:'registration'}});
        });
        await page.route('**/classes/orders/registration/info',route=>route.fulfill({json:{
          owner_id:'fixture-org',order:{signup_order_id:'registration',status_state:'ordered',email:'qa@example.test',total_amount:70},
          signup_items:[{class:cart.classTypes[0],quantity:2,price:35,class_date:'2030-06-09'}]
        }}));
        await page.getByLabel('Email address',{exact:false}).fill('qa@example.test');
        await pay.evaluate(el=>{el.click();el.click()});
        await page.waitForURL('**/checkout/payment/class/registration**');
        assert.equal(requests.length,1);
        assert.equal(requests[0].signup_items.length,1);
        assert.equal(requests[0].signup_items[0].quantity,2);
        assert.equal(requests[0].signup_items[0].class_date,'2030-06-09');
        await page.locator('app-order-payment .complete-payment').waitFor();
        await capture('class-payment');
        continue;
      }
    }
    await page.locator('.purchase-item button[aria-label^="Remove"]').first().click();
    if(channel==='event')await page.locator('.purchase-item button[aria-label^="Remove"]').first().click();
    await page.getByText(/cart is empty/i).first().waitFor();
    console.log(channel,'cart checks passed');
  }
  assert.deepEqual(errors,[]);
};
