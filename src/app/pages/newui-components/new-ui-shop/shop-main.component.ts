import { Component, OnDestroy, OnInit } from "@angular/core";
import { CommonService } from "../../../services/common.service";
import { ActivatedRoute, Router } from "@angular/router";


@Component({
  selector: 'app-shop-main',
  templateUrl: './shop-main.component.html',
  styleUrls: ['./shop-main.component.css']
})
export class ShopMainComponent implements OnInit, OnDestroy {
  campaignsData: any;
  banner_title: any;
  banner_url: any;
  storeId: any;
  fetchedParams: any;
  isEmbedded = false;
  campaignDataEventSubscription: any;
  constructor(
    public common: CommonService,
    private activatedRoute: ActivatedRoute,
    private router: Router
  ) {
    this.activatedRoute.params.subscribe((params) => {
      this.storeId = params['storeid'];


    });

    this.activatedRoute.queryParams.subscribe((params: any) => {
      this.fetchedParams = params;

    });

  }
  ngOnInit(): void {
    this.updateEmbeddedState(this.router.url);
    this.router.events.subscribe(() => {
      this.updateEmbeddedState(this.router.url);
    });

    this.getDashboardInfo();

    this.campaignDataEventSubscription = this.common.getCampaignInfoEventTrigger().subscribe((data: any) => {
        if (!data?.isLoading && data.data) {
          this.campaignsData = data.data;
          this.getDashboardInfo();
        }
      });
  }

  private updateEmbeddedState(url: string): void {
    const urlTree = this.router.parseUrl(url);
    const embedded = urlTree.queryParams['embedded'];

    this.isEmbedded =
      embedded === '1' ;
  }

  ngOnDestroy(): void {
    this.campaignDataEventSubscription?.unsubscribe();
  }

   getDashboardInfo() {
    if (this.common.campaignData) {
      this.campaignsData = this.common.campaignData
      this.banner_url = this.common.campaignData.available_service_info[0].banner_icon;
      this.banner_title = this.common.campaignData.available_service_info[0].banner_title;

      if (this.common.campaignData) {
        if (this.common.campaignData?.account_type == 'user') {
          // go back
        } else if (this.common.campaignData?.account_type == 'organization') {
          if (this.storeId) {
            this.common.setUpNavigationMenu(
              this.common.campaignData,
              this.storeId,
              this.fetchedParams
            );
          }
        }
      }
    }

  }


}

