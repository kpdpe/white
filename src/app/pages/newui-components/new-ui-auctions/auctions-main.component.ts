import { Component, OnDestroy, OnInit } from "@angular/core";
import { ActivatedRoute, Router } from "@angular/router";
import { CommonService } from "src/app/services/common.service";


@Component({
  selector: 'app-auctions-main',
  templateUrl: './auctions-main.component.html',
  styleUrls: ['./auctions-main.component.css']
})
export class AuctionsMainComponent implements OnInit, OnDestroy {
  campaignsData: any;
  banner_title: any;
  banner_url: any;
  auctionId: any;
  fetchedParams: any;
  campaignDataEventSubscription: any;
  isEmbedded = false;
  constructor(
    public common: CommonService,
    private activatedRoute: ActivatedRoute,
    private router: Router,
  ) {
    this.activatedRoute.params.subscribe((params) => {
      this.auctionId = params['auctionid'];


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
    })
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
      this.banner_url = this.common.campaignData.available_service_info[3].banner_icon;
      this.banner_title = this.common.campaignData.available_service_info[3].banner_title;

      if (this.common.campaignData) {
        if (this.common.campaignData?.account_type == 'user') {
          // go back
        } else if (this.common.campaignData?.account_type == 'organization') {
          if (this.auctionId) {
            this.common.setUpNavigationMenu(
              this.common.campaignData,
              this.auctionId,
              this.fetchedParams
            );
          }
        }
      }
    }

  }


}

