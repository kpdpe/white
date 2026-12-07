import { Component, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgxSpinnerService } from 'ngx-spinner';
import { CampaignService } from '../../../services/campaign.service';
import { StoreService } from '../../../services/store.service';
import { CommonService } from '../../../services/common.service';

@Component({
  selector: 'app-new-products',
  templateUrl: './new-products.component.html',
  styleUrls: ['./new-products.component.css']
})
export class NewProductsComponent implements OnInit, OnDestroy{
  storeList: any = [];
  storeDropDownFields: Object = { text: 'name', value: 'storefront_id' };
  storeId: any;
  qrcode_id: any;
  organizationid: any;
  value = "";
  storeItemList: any = [];
  fetchedParams: any;
  pageSize = 12;
  productSearch = '';
  productLoadError = '';
  private productRequest = 0;
  get selectedStore(): any { return this.storeList.find((store: any) => store.storefront_id === this.storeId); }
  get filteredProducts(): any[] {
    const term = this.productSearch.trim().toLowerCase();
    return (Array.isArray(this.storeItemMainList) ? this.storeItemMainList : []).filter((item: any) =>
      !term || [item.name, item.description].some(value => typeof value === 'string' && value.toLowerCase().includes(term)));
  }
  get productPageCount(): number { return Math.max(1, Math.ceil(this.filteredProducts.length / this.pageSize)); }
  get visibleProducts(): any[] {
    const page = Math.min(this.currentPage, this.productPageCount);
    return this.filteredProducts.slice((page - 1) * this.pageSize, page * this.pageSize);
  }

  currentPage = 1
  storeItemMainList: any = [];
  @ViewChild('storeItemPager')
  storeitemSpinnerName = "storeitemSpinner"
  campaignsData: any;
  isStoreItemLoading = false;
  banner_url: any;
  banner_title: any;
  emailId: any;
  actionId: any;
  campaignID: any;
  campaignDataEventSubscription: any;
  constructor(
    private router: Router,
    private route: ActivatedRoute,
    public common: CommonService,
    private storeService: StoreService,
    private spinnerService: NgxSpinnerService,
    private campaignService: CampaignService) {
    this.route.params.subscribe(
      params => {
        this.storeId = params['storeid'];
        this.emailId = params['emailid'];
        this.actionId = params['actionid'];
        this.campaignID = this.route.snapshot.queryParams['qrcode_id']
        if (this.organizationid) {
          this.getOrganizationStoresItems();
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
    // this.getDashboardInfo();
    this.getOrganizationStoresItems();

  }

  slideConfig = { "slidesToShow": 3,
    "slidesToScroll": 1,
    'centerPadding': '60px',
    "infinite": true,
    "autoplay": true,
    'arrows': false,
    'vertical': false,
    "adaptiveHeight": true,
    "autoplaySpeed": 1500,
    "verticalSwiping": false,
    "dots": true,
  }

  slideSmConfig = { "slidesToShow": 1,
    "slidesToScroll": 1,
    'centerPadding': '60px',
    "infinite": true,
    "autoplay": true,
    'arrows': false,
    'vertical': false,
    "adaptiveHeight": true,
    "autoplaySpeed": 1500,
    "verticalSwiping": false,
    "dots": true,
  };

  ngOnDestroy(): void {
    this.productRequest++;
    this.spinnerService.hide();
    this.campaignDataEventSubscription?.unsubscribe();
  }

  ngOnInit(): void {
    this.getOrganizationStores();
    if (this.fetchedParams.emailid && this.fetchedParams.actionid) {
      this.common.updateActionTracking(this.organizationid, this.fetchedParams.emailid, this.fetchedParams.actionid, 'Store-Item-List').subscribe(res => {

      },
        error => {

        });
    }
  }

  getUrlParam(param: string): string | null {
    return this.route.snapshot.queryParamMap.get(param);
  }

  onStoreChange(args: any): void {
    this.router.navigate(['/shop/products', args.value], { queryParams: this.fetchedParams });
  }

  onSearchClick() {
    // this.router.navigate(['/searchorder']);
    this.router.navigate(['/shop/store/order'], { queryParams: this.fetchedParams });
    //if (this.emailId && this.actionId) {
    //  this.router.navigate(['shop/store/searchorder', '?emailid=', this.emailId, '&actionid=', this.actionId, '&qrcode_id=', this.qrcode_id]);
    //} else {
    //  this.router.navigate(['shop/store/searchorder']);
    //}
  }

  getOrganizationStores() {
    this.storeService.getOrganizationStores(this.organizationid).subscribe(res => {
      if (res && res.storefronts) {

        this.storeList = res.storefronts.filter((x: any) => {
          return x.open
        });
      }

    },
      error => {


      }
    )
  }

  onRowSelected(index:any) {

    if (index && index['qrcode_id'] && index['owner_id']) {
      // this.selectCampaign(index['qrcode_id'], index['owner_id']);
    }
  }

  getOrganizationStoresItems() {
    const request = ++this.productRequest;
    this.productLoadError = '';
    this.productSearch = '';
    this.storeItemMainList = [];
    this.currentPage = 1;
    this.isStoreItemLoading = true;
    this.spinnerService.show();
    this.storeService.getOrganizationStoresItems(this.organizationid, this.storeId).subscribe(res => {
      if (request !== this.productRequest) return;
      this.isStoreItemLoading = false;
      this.storeItemMainList = Array.isArray(res) ? res : [];
      this.currentPage = 1;
      this.storeItemList = this.storeItemMainList?.slice(0, this.pageSize);

      this.spinnerService.hide();
    },
      error => {
        if (request !== this.productRequest) return;
        this.productLoadError = 'We could not load these products. Please try again.';
        this.isStoreItemLoading = false;
        this.spinnerService.hide();
      }
    )
  }

  onPageChange(args: any) {
    if (args.currentPage) {
      let start = (args.currentPage - 1) * this.pageSize;
      this.storeItemList = this.storeItemMainList?.slice(start, start + this.pageSize);
    }
  }

  // getDashboardInfo() {
  //   this.campaignService.getCampaigns(this.organizationid, false).subscribe(res => {
  //     this.campaignsData = res;
  //     this.banner_url = res.available_service_info[0].banner_icon;
  //     this.banner_title = res.available_service_info[0].banner_title;
  //     if (res) {
  //       if (res?.account_type == "user") {

  //         // go back
  //       }
  //       else if (res?.account_type == "organization") {
  //       }
  //     }
  //     //
  //   });
  // }
}
