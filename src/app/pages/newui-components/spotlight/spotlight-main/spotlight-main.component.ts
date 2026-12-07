import { Component, OnDestroy, OnInit } from "@angular/core";
import { ActivatedRoute } from "@angular/router";
import { CommonService } from "src/app/services/common.service";

@Component({
  selector: 'app-spotlight-main',
  templateUrl: './spotlight-main.component.html',
  styleUrls: ['./spotlight-main.component.css']
})
export class SpotlightMainComponent implements OnInit, OnDestroy {
  
  spotlightId: any;
  campaignsData: any;
  fetchedParams: any;
  banner_title: any;
  banner_url: any;
  campaignDataEventSubscription: any;

  constructor(
    public common: CommonService,
    private activatedRoute: ActivatedRoute
  ) {
    this.activatedRoute.params.subscribe((params) => {
      this.spotlightId = params['spotlight_item_id'];
    });

    this.activatedRoute.queryParams.subscribe((params: any) => {
      this.fetchedParams = params;
    });

  }
  
  ngOnInit(): void {
    this.getDashboardInfo();
    this.campaignDataEventSubscription = this.common.getCampaignInfoEventTrigger().subscribe((data: any) => {
      if (!data?.isLoading && data.data) {
        this.campaignsData = data.data;
        this.getDashboardInfo();
      }
    })
  }

  ngOnDestroy(): void {
    this.campaignDataEventSubscription?.unsubscribe();
  }

  getDashboardInfo() {
    if (this.common.campaignData) {
      this.campaignsData = this.common.campaignData
      this.banner_url = this.common.campaignData.available_service_info[1].banner_icon;
      this.banner_title = this.common.campaignData.available_service_info[1].banner_title;
      
      if (this.common.campaignData) {
        if (this.common.campaignData?.account_type == 'user') {
          // go back
        } else if (this.common.campaignData?.account_type == 'organization') {
          if (this.spotlightId) {
            this.common.setUpNavigationMenu(
              this.common.campaignData,
              this.spotlightId,
              this.fetchedParams
            );
          }
        }
      }
    }
  }
}