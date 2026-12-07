import { eligibleRaffleBundles, rafflePurchaseAvailable } from '../../../shared/channel-showcase/raffle-presentation';
import { formatEventDate } from '../../newui-components/new-ui-events/event-presentation';
import { listingTimeZone } from '../../newui-components/new-ui-events/event-listing-presentation';
import { validEventDate } from '../../newui-components/new-ui-events/event-presentation';
import { sameRaffleCartLine } from '../../../shared/raffle-bundle-cart';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgxSpinnerService } from 'ngx-spinner';
import { CampaignService } from '../../../services/campaign.service';
import { RaffleService } from '../../../services/raffle.service';
import { CommonService } from '../../../services/common.service';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { ToastMessage } from '../../../_helpers/commonfunction';

@Component({
  selector: 'app-raffle-detail',
  templateUrl: './raffle-detail.component.html',
  styleUrls: ['../raffle-purchase.css', './raffle-detail.component.css']
})
export class RaffleDetailComponent implements OnInit, OnDestroy {
  validDate = validEventDate;


  raffleList: any = [];
  raffleDropDownFields: Object = { text: 'name', value: 'event_id' };
  raffleId: any;
  qrcode_id: any;
  organizationid: any;
  fetchedParams: any;
  campaignsData: any;
  banner_url: any;
  banner_title: any;
  rafflePrizesList: any = [];
  raffleDetail: any;
  form: FormGroup;
  campaignDataEventSubscription: any;
  camapaignInfoSpinnerName = "camapaignInfoSpinner"
  constructor(private router: Router, private route: ActivatedRoute, public common: CommonService
    , private raffleService: RaffleService, private spinnerService: NgxSpinnerService
    , private campaignService: CampaignService, private toastMessage: ToastMessage) {
    this.route.params.subscribe(
      params => {
        this.raffleId = params['raffleid'];
        this.selectedPrizeId='';this.raffleDetail=null;this.cartMessage='';
        if (this.organizationid) {
          this.getOrganizationRafflePrizes();
        }
      }
    );
    this.route.queryParams.subscribe((params: any) => {
      this.fetchedParams = params;
      if (params.qrcode_id) {
        this.qrcode_id = params.qrcode_id;
      }
      if (params.organizationid) {
        this.organizationid = params.organizationid;
      }
    });

    if (!this.organizationid) {
      history.back();
    }
  }
  ngOnDestroy(): void {
    this.spinnerService.hide();
    this.campaignDataEventSubscription?.unsubscribe();
  }
  ngOnInit(): void {
    this.form = new FormGroup({
      quantity: new FormControl(1, [Validators.required, Validators.min(1), Validators.pattern(/^[1-9][0-9]*$/)]),
    });
    // this.getDashboardInfo();
    this.getOrganizationRaffles();
    this.getOrganizationRafflePrizes();
    if (this.fetchedParams.emailid && this.fetchedParams.actionid) {
      this.common.updateActionTracking(this.organizationid, this.fetchedParams.emailid, this.fetchedParams.actionid, 'Raffle-Detail').subscribe(res => {

      },
        error => {

        });
    }
  }

  getOrganizationRaffles() {
    this.spinnerService.show();
    this.raffleService.getOrganizationRaffles(this.organizationid).subscribe(res => {
      if (res) {
        //this.raffleList = res;
        this.raffleList = res.filter((x: any) => {
          //return new Date(x.drawing_datetime).getTime() > new Date().getTime() ;
          return x.open
        });
        if (this.raffleList.length > 0) {

          this.getRaffleDetail(this.raffleId);
        }
      }
      this.spinnerService.hide();
    },
      error => {
        this.spinnerService.hide();

      }
    )
  }


  getOrganizationRafflePrizes() {
    this.rafflePrizesList = [];
    this.spinnerService.show();
    this.raffleService.getOrganizationRafflePrizes(this.organizationid, this.raffleId).subscribe((res: any) => {
      if (res) {
        this.rafflePrizesList = res;
        this.rafflePrizesList = this.rafflePrizesList.map((res: any) =>{
          return {...res, quantity: 1}
        })
      }

      this.spinnerService.hide();
    },
      (error: any) => {
        // handle error
        this.rafflePrizesList = [];
        this.spinnerService.hide();


      },
      () => {
        // finally -- exiting from method


      }
    );
  }

  getRaffleChangeEventResult(data: any) {
    localStorage.setItem('RaffleId',data)
    this.getRaffleDetail(data);
    this.router.navigate(['/raffle', data, 'detail'], { queryParams: this.fetchedParams });
  }


  getRaffleDetail(raffleid: any) {
    let raffleDetails = this.raffleList?.filter((x: any) => {
      return x.event_id == raffleid;
    });

    if (raffleDetails && raffleDetails.length > 0) {
      this.raffleDetail = raffleDetails[0];
      this.selectedBundleId = Number(this.raffleDetail.price) > 0 ? '' : (this.availableBundles[0]?.bundle_id || '');
      this.setAddress(this.raffleDetail);
    }
  }



  setAddress(eventData: any) {
    let address: any = [];
    let locationAddress = "";
    if (eventData?.requires_location && eventData?.location) {
      if (eventData?.location?.street_1 && eventData?.location?.street_1?.trim()) {
        address.push(eventData?.location?.street_1?.trim());
      }
      if (eventData?.location?.street_2 && eventData?.location?.street_2?.trim()) {
        address.push(eventData?.location?.street_2?.trim());
      }
      if (eventData?.location?.city && eventData?.location?.city?.trim()) {
        address.push(eventData?.location?.city?.trim());
      }
      if (eventData?.location?.state && eventData?.location?.state?.trim()) {
        address.push(eventData?.location?.state?.trim());
      }
      if (eventData?.location?.country_name && eventData?.location?.country_name?.trim()) {
        address.push(eventData?.location?.country_name?.trim());
      }
      if (eventData?.location?.postal_code && eventData?.location?.postal_code?.trim()) {
        address.push(eventData?.location?.postal_code?.trim());
      }
      locationAddress = address.join(", ")
      eventData.locationAddress = locationAddress;
    }

  }

  backToShoping() {
    this.router.navigate(['/raffle', this.raffleId], { queryParams: this.fetchedParams });
  }

  selectedBundleId = '';
  get availableBundles(): any[] {
    return eligibleRaffleBundles(this.raffleDetail);
  }
  get bundleOptions(): any[] {
    const bundles = this.availableBundles.map(bundle => ({ id: bundle.bundle_id,
      label: `${bundle.name} � ${bundle.entries_per_bundle} entries for $${bundle.price}` }));
    return bundles;
  }
  get selectedBundle(): any {
    return this.availableBundles.find(bundle => bundle.bundle_id === this.selectedBundleId);
  }
  bundleCartFields(): any {
    const bundle = this.selectedBundle;
    return bundle ? { bundle_id: bundle.bundle_id, bundle_name: bundle.name,
      entries_per_bundle: bundle.entries_per_bundle, price: bundle.price } : { price: this.raffleDetail.price };
  }
  canAddEntryPackage(): boolean {
    if ((this.selectedBundleId && !this.selectedBundle) || (!this.selectedBundle && this.raffleDetail?.raffle_bundles?.length && !(Number(this.raffleDetail.price) > 0))) {
      this.toastMessage.Error('Select an available raffle entry package.', 3000);
      return false;
    }
    return true;
  }
  addToCart() {
    if (!this.allowedToBook() || !this.canAddEntryPackage()) return;

    if (this.form.valid) {
      let data: any = {};
      data = { ...this.raffleDetail, ...this.bundleCartFields() };

      data.temp_id = Math.floor(Math.random() * Date.now());
      data.quantity = Number(this.form.value.quantity);
      let cartData: any = this.common.getCart(this.organizationid, this.common.raffleCartType);
      if (cartData) {
        if (cartData?.organization_id == this.organizationid) {
          if (!cartData.raffles) {
            cartData.raffles = [];
          }
        }
        else {
          this.common.emptyCart(this.common.raffleCartType);
          cartData = {
            organization_id: this.organizationid,
            raffles: []
          }
        }

      }
      else {
        this.common.emptyCart(this.common.raffleCartType);
        cartData = {
          organization_id: this.organizationid,
          raffles: []
        }
      }

      let raffleItems = cartData.raffles.filter((x: any) => {
        return sameRaffleCartLine(x, data);
      })
      if (raffleItems && raffleItems.length > 0) {
        //data.quantity += raffleItems[0].quantity
        raffleItems[0].quantity = Number(raffleItems[0].quantity) + data.quantity;
      }
      else {
        cartData.raffles.push(data);
      }

      this.common.addToCart(cartData, this.common.raffleCartType);

      this.cartMessage = 'Added to cart. Complete checkout to purchase your entries.';
      this.toastMessage.Success("Item added to cart", 2000);
    }
    else {
      this.showErroFormErroMessage()
    }
  }

  checkIfFormInvalid() {
    this.common.markAsTouchedFormControl(this.form);
    return this.form.invalid;
  }

  showErroFormErroMessage() {
    this.common.markAsTouchedFormControl(this.form);
  }


  showVideo(prize: any) {
    prize.showVideoFlag = !prize?.showVideoFlag
    prize.youtubeVideoUrl = this.common.getTrustedVideoURL(prize?.video_url?.trim())
  }

  plus() {
    const currentQuantity = this.form.value.quantity || 0;
    this.form.controls["quantity"].setValue(currentQuantity + 1);
  }
  minus() {
    const currentQuantity = this.form.value.quantity || 0;
    if (currentQuantity > 1) {
      this.form.controls["quantity"].setValue(currentQuantity - 1);
    }
  }

  selectedPrizeId = '';
  cartMessage = '';
  imageFailed = false;
  get selectedPrize(): any {
    return this.selectedPrizeId ? this.rafflePrizesList.find(p => p.raffle_prize_id === this.selectedPrizeId) : this.rafflePrizesList[0];
  }
  get prizeSpecific(): boolean { return this.raffleDetail?.drawing_level === 'prize'; }
  selectPrize(id: string): void { this.selectedPrizeId=id;this.imageFailed=false;this.cartMessage=''; }
  get entryCount(): number { return Number(this.form.value.quantity) * Number(this.selectedBundle?.entries_per_bundle || 1); }
  get subtotal(): number { return Math.round(Number(this.selectedBundle?.price ?? this.raffleDetail?.price) * 100) * Number(this.form.value.quantity) / 100; }
  get validQuantity(): boolean { return this.form.valid && Number.isSafeInteger(Number(this.form.value.quantity)) && Number.isSafeInteger(this.entryCount) && this.entryCount>0 && Number.isSafeInteger(Math.round(this.subtotal*100)); }
  date(value:any): string {
    if(!validEventDate(value))return '';
    const zone=listingTimeZone(this.common.campaignData);
    return formatEventDate(value,zone,'date')+' · '+formatEventDate(value,zone,'time');
  }
  allowedToBook(): boolean {
    return rafflePurchaseAvailable(this.raffleDetail) && !!this.selectedPrize
      && (!this.prizeSpecific || !!this.selectedPrize.raffle_prize_id);
  }
  purchase(): void {
    this.form.markAllAsTouched();this.cartMessage='';
    if(!this.allowedToBook()||!this.validQuantity)return;
    if(this.prizeSpecific) this.addToPrizeCart({...this.selectedPrize,quantity:Number(this.form.value.quantity)});
    else this.addToCart();
  }
  showTxt = "Show More"
  firstCount = 100;
  last_index = 100;
  counter = 100;
  toggleSkil() {
    if (this.raffleDetail?.description) {


      if (this.counter < 101) {
        this.counter = this.raffleDetail?.description.length;
        this.showTxt = "Show less";
      } else {
        this.counter = this.last_index;
        this.showTxt = "Show More"
      }
    }
  }
  getUrlParam(param: string): string | null {
    return this.route.snapshot.queryParamMap.get(param);
  }

  // prize cart

addToPrizeCart(prize) {
  if (!this.allowedToBook() || !this.canAddEntryPackage()) return;
  if (!Number.isSafeInteger(Number(prize.quantity)) || Number(prize.quantity) < 1) {
    this.toastMessage.Error('Choose a positive whole quantity.', 3000);
    return;
  }
  if (this.form.valid) {
    let newPrizeData = {
      ...prize,
      temp_id: Math.floor(Math.random() * Date.now()),
      raffle_id: this.raffleId,
      ...this.bundleCartFields(),
      event_id: this.raffleId,
    };

    let cartData: any = this.common.getCart(this.organizationid, this.common.raffleCartType);

    if (!cartData) {
      cartData = {
        organization_id: this.organizationid,
        raffles: []
      };
    }

    if (!cartData.raffles) {
      cartData.raffles = [];
    }

    const existingPrizeIndex = cartData.raffles.findIndex(
      (item: any) => sameRaffleCartLine(item, newPrizeData)
    );

    if (existingPrizeIndex === -1) {
      cartData.raffles.push(newPrizeData);
    } else {
      const currentQuantity = Number(cartData.raffles[existingPrizeIndex].quantity);
      cartData.raffles[existingPrizeIndex] = {
        ...newPrizeData,
        quantity: currentQuantity + newPrizeData.quantity
      };
    }

    this.common.addToCart(cartData, this.common.raffleCartType);

    // console.log("Updated Cart Data:", cartData);
    this.cartMessage = 'Added to cart. Complete checkout to purchase your entries.';
      this.toastMessage.Success("Item added to cart", 2000);
  } else {
    this.showErroFormErroMessage();
  }
}


  validatePrizeQuantity(prize: any) {
    if (prize.quantity < 1 || isNaN(prize.quantity)) {
      prize.quantity = 1; // Reset to 1 if invalid
    }
  }

  plusPrize(prize: any) {
    prize.quantity++;
  }

  minusPrize(prize: any) {
    if (prize.quantity > 1) {
      prize.quantity--;
    }
  }

  isDescriptionVisible: { [key: number]: boolean } = {};

  toggleDescription(prizeId: number) {
    this.isDescriptionVisible[prizeId] = !this.isDescriptionVisible[prizeId];
  }

}

