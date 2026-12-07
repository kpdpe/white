import { Component, OnDestroy, OnInit } from "@angular/core";
import { ActivatedRoute } from "@angular/router";
import { CommonService } from "src/app/services/common.service";

@Component({
  selector: 'app-referral-main',
  templateUrl: './referral-main.component.html',
  styleUrls: ['./referral-main.component.css']
})
export class ReferralMainComponent implements OnInit, OnDestroy {
  campaignsData: any;
  fetchedParams: any;
  banner_title: any;
  banner_url: any;
  campaignDataEventSubscription: any;
  programId: any;

  constructor(
    public common: CommonService,
    private activatedRoute: ActivatedRoute
  ) {
    this.activatedRoute.params.subscribe((params) => {
      this.programId = params['programid'];
    });

    this.activatedRoute.queryParams.subscribe((params: any) => {
      this.fetchedParams = params;
    });
  }

  ngOnInit(): void {
    this.campaignsData = this.common.campaignData;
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

  getDisplayName(): string {
    if (!this.campaignsData) return '';
    if (this.campaignsData.account_type === 'organization') {
      return this.campaignsData.organization_display_name || '';
    }
    const { first_name, last_name } = this.campaignsData;
    return `${first_name || ''}${last_name ? ' ' + last_name : ''}`;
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
          this.common.setUpNavigationMenu(
            this.common.campaignData,
            "",
            this.fetchedParams
          );
        }
      }
    }
  }
}
