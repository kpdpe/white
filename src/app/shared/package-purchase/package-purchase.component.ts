import { AfterViewInit, Component, ElementRef, NgZone, OnDestroy, OnInit, QueryList, ViewChildren } from '@angular/core';
import { Subscription } from 'rxjs';
import { ActivatedRoute, Router } from '@angular/router';
import { NgxSpinnerService } from 'ngx-spinner';
import { ToastMessage } from 'src/app/_helpers/commonfunction';
import { CommonService } from 'src/app/services/common.service';

@Component({
  selector: 'app-package-purchase',
  templateUrl: './package-purchase.component.html',
  styleUrls: ['./package-purchase.component.css']
})
export class PackagePurchaseComponent implements OnInit, AfterViewInit, OnDestroy {
  @ViewChildren('packagePreview') packagePreviews!: QueryList<ElementRef<HTMLElement>>;
  packagePreviewHeight = 0;
  private previewObserver?: ResizeObserver;
  private previewChanges?: Subscription;

  ngAfterViewInit(): void {
    this.previewChanges = this.packagePreviews.changes.subscribe(() => this.observePackagePreviews());
    this.observePackagePreviews();
  }

  private observePackagePreviews(): void {
    this.previewObserver?.disconnect();
    if (typeof ResizeObserver === 'undefined') return;
    this.previewObserver = new ResizeObserver(() => {
      const height = Math.ceil(Math.max(0, ...this.packagePreviews.map(item => item.nativeElement.getBoundingClientRect().height)));
      if (height !== this.packagePreviewHeight) this.zone.run(() => this.packagePreviewHeight = height);
    });
    this.packagePreviews.forEach(item => this.previewObserver!.observe(item.nativeElement));
  }

  ngOnDestroy(): void {
    this.previewObserver?.disconnect();
    this.previewChanges?.unsubscribe();
  }

  loadingPackages = false;
  packageLoadError = false;
  moduleId: any;
  moduleType: 'ticket' | 'raffle' | 'auction' = 'ticket';
  moduleListType: 'tickets' | 'raffles' | 'auctions' = 'tickets';
  cartType: any;
  checkoutRoute: string = '/event/ticket/checkout';
  fetchedParams: any;
  organizationid: any;
  moduleDropDownFields: Object = { text: 'name', value: 'event_id' };
  moduleList: any[] = [];
  sponsorshipPackages: any[] = [];
  moduleData: any = null;

  sponsorshipPackageConfig = {
    slidesToShow: 4,
    slidesToScroll: 4,
    infinite: false,
    arrows: true,
    dots: true,
    adaptiveHeight: false,
    touchMove: true,

    responsive: [
      { breakpoint: 1200, settings: { slidesToShow: 3, slidesToScroll: 3 } },
      { breakpoint: 992, settings: { slidesToShow: 2, slidesToScroll: 2 } },
      { breakpoint: 576, settings: { slidesToShow: 1, slidesToScroll: 1 } }
    ]
  };

  constructor(
    private zone: NgZone,
    private router: Router,
    private route: ActivatedRoute,
    private spinnerService: NgxSpinnerService,
    public common: CommonService,
    private toastMessage: ToastMessage,
  ) {
    this.route.queryParams.subscribe((params: any) => {
      this.fetchedParams = params || {};
      this.organizationid = params?.organizationid || this.organizationid;
      this.initializeFromRoute();
    });

    this.route.params.subscribe((params: any) => {
      this.moduleId =
        params?.eventid ||
        params?.raffleid ||
        params?.auctionid ||
        params?.moduleid ||
        this.moduleId;
      this.initializeFromRoute();
    });
  }

  ngOnInit(): void {
    this.initializeFromRoute();
  }

  private initializeFromRoute(): void {
    const organizationId =
      this.fetchedParams?.organizationid ||
      this.organizationid;

    const routeId =
      this.route.snapshot.paramMap.get('eventid') ||
      this.route.snapshot.paramMap.get('raffleid') ||
      this.route.snapshot.paramMap.get('auctionid') ||
      this.route.snapshot.paramMap.get('moduleid');

    if (organizationId) {
      this.organizationid = organizationId;
    }

    if (routeId) {
      this.moduleId = routeId;
    }

    if (!this.organizationid || !this.moduleId) {
      return;
    }

    this.moduleType = this.getModuleTypeFromUrl();
    this.moduleListType = this.getModuleListType();
    this.cartType = this.getCartType();
    this.checkoutRoute = this.getCheckoutRoute();

    this.getOrgModulesAndPackages();
  }

  private getModuleTypeFromUrl(): 'ticket' | 'raffle' | 'auction' {
    const url = this.router.url.toLowerCase();

    if (url.includes('/raffle/')) {
      return 'raffle';
    }

    if (url.includes('/auction/')) {
      return 'auction';
    }

    return 'ticket';
  }

  private getModuleListType(): 'tickets' | 'raffles' | 'auctions' {
    switch (this.moduleType) {
      case 'raffle': return 'raffles';
      case 'auction': return 'auctions';
      default: return 'tickets';
    }
  }

  private getCartType(): any {
    switch (this.moduleType) {
      case 'raffle': return this.common.raffleCartType;
      case 'auction': return this.common.auctionCartType;
      default: return this.common.eventCartType;
    }
  }

  private getCheckoutRoute(): string {
    switch (this.moduleType) {
      case 'raffle': return '/raffle/order/checkout';
      case 'auction': return '/auction/auctioncheckout';
      default: return '/event/ticket/checkout';
    }
  }

  get moduleLabel(): string {
    switch (this.moduleType) {
      case 'raffle': return 'Raffle';
      case 'auction': return 'Auction';
      default: return 'Event';
    }
  }

  get modulePluralLabel(): string {
    switch (this.moduleType) {
      case 'raffle':
        return 'Raffles';
      case 'auction':
        return 'Auctions';
      default:
        return 'Events';
    }
  }

  onModuleChange(args: any): void {
    const selectedModuleId = args?.value;
    if (!selectedModuleId) return;

    this.moduleId = selectedModuleId;
    this.moduleData = this.moduleList.find(
      (item: any) => String(item.event_id) === String(selectedModuleId)
    ) || null;
    this.sponsorshipPackages = [];

    const routePrefix =
      this.moduleType === 'raffle'
        ? '/raffle/package-purchase'
        : this.moduleType === 'auction'
          ? '/auction/package-purchase'
          : '/event/package-purchase';

    this.router.navigate([routePrefix, selectedModuleId], {
      queryParams: this.fetchedParams
    }).then(() => {
      this.initializeFromRoute();
    });
  }

  getOrgModulesAndPackages(): void {
    this.loadingPackages = true;
    this.packageLoadError = false;
    if (!this.organizationid || !this.moduleId) {
      return;
    }

    this.spinnerService.show();

    this.common.getOrganizationSponsorshipPackages(this.organizationid).subscribe(
      (packages: any[]) => {

        const packageList = packages || [];

        // Get packages only for the selected module
        this.sponsorshipPackages = packageList
          .filter((pkg: any) =>
            String(pkg.event_id).toLowerCase() === String(this.moduleId).toLowerCase()
          )
          .sort(
            (a: any, b: any) =>
              Number(a.display_order || 0) -
              Number(b.display_order || 0)
          );

        this.common.getOrganizationModuleList(
          this.organizationid,
          this.moduleListType
        ).subscribe(
          (modules: any[]) => {

            // Keep the module list tolerant of a wrapped API response.
            this.moduleList = modules || [];

            const selectedModule = this.moduleList.find(
              (item: any) =>
                String(item?.event_id).toLowerCase() ===
                String(this.moduleId).toLowerCase()
            );

            if (selectedModule) {
              this.moduleId = selectedModule.event_id;
              this.moduleData = selectedModule;
            } else {
              this.moduleData = null;
              this.sponsorshipPackages = [];

              console.warn(
                'Package purchase: moduleId was not found in module list',
                {
                  moduleId: this.moduleId,
                  moduleType: this.moduleType,
                  moduleListType: this.moduleListType,
                  moduleList: this.moduleList
                }
              );
            }

            this.loadingPackages = false;
            this.spinnerService.hide();
          },
          (error: any) => {
            this.packageLoadError = true;
            console.error(
              'Error loading module list:',
              error
            );

            this.moduleList = [];
            this.moduleData = null;
            this.sponsorshipPackages = [];

            this.loadingPackages = false;
            this.spinnerService.hide();
          }
        );
      },
      (error: any) => {
            this.packageLoadError = true;
        console.error(
          'Error loading sponsorship packages:',
          error
        );

        this.sponsorshipPackages = [];
        this.moduleList = [];
        this.moduleData = null;

        this.loadingPackages = false;
            this.spinnerService.hide();
      }
    );
  }

  selectPackage(selectedPackage: any, quantity: any = 1): void {
    const requestedQuantity = Number(quantity);
    if (!Number.isSafeInteger(requestedQuantity) || requestedQuantity < 1) { this.toastMessage.Error('Choose a positive whole sponsorship quantity.'); return; }
    if (!selectedPackage) return;

    if (
      selectedPackage.available === false ||
      Number(selectedPackage.quantity_remaining ?? selectedPackage.quantity_available ?? 0) <= 0
    ) {
      this.toastMessage.Error('This sponsorship package is no longer available.');
      return;
    }

    let cartData: any = this.common.getCart(this.organizationid, this.cartType);

    if (!cartData) {
      cartData = { organization_id: this.organizationid };
    }

    if (
      cartData.organization_id &&
      String(cartData.organization_id) !== String(this.organizationid)
    ) {
      this.common.emptyCart(this.cartType);
      cartData = { organization_id: this.organizationid };
    }

    const itemCollectionName = this.getModuleCartCollectionName();

    if (!cartData[itemCollectionName]) {
      cartData[itemCollectionName] = [];
    }

    if (!cartData.sponsorshipPackages) {
      cartData.sponsorshipPackages = [];
    }

    const packageId =
      selectedPackage.sponsorship_package_id ??
      selectedPackage.id ??
      selectedPackage.package_id;

    if (!packageId) {
      this.toastMessage.Error('Unable to add this sponsorship package to cart.');
      return;
    }

    const existingPackage = cartData.sponsorshipPackages.find(
      (item: any) =>
        String(item.sponsorship_package_id ?? item.id ?? item.package_id) === String(packageId) &&
        String(item.event_id) === String(this.moduleId)
    );

    const availableQuantity = Number(
      selectedPackage.quantity_remaining ?? selectedPackage.quantity_available ?? 0
    );

    if (!Number.isFinite(availableQuantity) || requestedQuantity > availableQuantity) { this.toastMessage.Error('You cannot add more than the available quantity.'); return; }
    if (!existingPackage && cartData.sponsorshipPackages.length) {
      this.toastMessage.Error('Only one sponsorship package can be purchased per checkout. Remove the current package before choosing another.');
      return;
    }
    if (existingPackage) {
      const newQuantity = Number(existingPackage.quantity || 1) + requestedQuantity;

      if (availableQuantity > 0 && newQuantity > availableQuantity) {
        this.toastMessage.Error('You cannot add more than the available quantity.');
        return;
      }

      existingPackage.quantity = newQuantity;
      existingPackage.event_id = this.moduleId;
      existingPackage.event_type = this.moduleType;
    } else {
      cartData.sponsorshipPackages.push({
        ...selectedPackage,
        sponsorship_package_id: packageId,
        event_id: selectedPackage.event_id ?? this.moduleId,
        event_type: selectedPackage.event_type ?? this.moduleType,
        quantity: requestedQuantity,
        temp_id: Math.floor(Math.random() * Date.now()),
        cart_item_type: 'sponsorship'
      });
    }

    this.common.addToCart(cartData, this.cartType);

    const addedPackage = cartData.sponsorshipPackages.find(
      (item: any) =>
        String(item.sponsorship_package_id) === String(packageId) &&
        String(item.event_id) === String(this.moduleId)
    );

    if (addedPackage) {
      selectedPackage.cart_quantity = addedPackage.quantity;
    }

    this.toastMessage.Success(
      `${selectedPackage.name || 'Sponsorship package'} added to cart`,
      2000
    );
  }

  private getModuleCartCollectionName(): 'ticketTypes' | 'raffles' | 'auctions' {
    switch (this.moduleType) {
      case 'raffle': return 'raffles';
      case 'auction': return 'auctions';
      default: return 'ticketTypes';
    }
  }

  getCartItemCount(): number {
    const cartData = this.common.getCart(this.organizationid, this.cartType);
    const moduleCollection = this.getModuleCartCollectionName();

    const moduleCount =
      cartData?.[moduleCollection]?.reduce(
        (total: number, item: any) => total + Number(item.quantity || 1),
        0
      ) || 0;

    const sponsorshipCount =
      cartData?.sponsorshipPackages?.reduce(
        (total: number, item: any) => total + Number(item.quantity || 1),
        0
      ) || 0;

    return moduleCount + sponsorshipCount;
  }

  goToCart(): void {
    this.router.navigate([this.checkoutRoute], {
      queryParams: this.fetchedParams
    });
  }

  goBack(): void {
    history.back();
  }
}


