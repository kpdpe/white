import { Component, OnDestroy, OnInit } from "@angular/core";
import { ActivatedRoute } from "@angular/router";
import { CommonService } from "../../../../services/common.service";


@Component({
  selector: 'app-teams-main',
  templateUrl: './teams-main.component.html',
  styleUrls: ['./teams-main.component.css']
})
export class TeamsMainComponent implements OnInit, OnDestroy {
  campaignsData: any;
  banner_title: any;
  banner_url: any;
  teamid: any;
  fatchedParams: any;
  campaignDataEventSubscription: any;
  constructor(
    public common: CommonService,
    private activatedRoute: ActivatedRoute
  ) {
    //this.activatedRoute.params.subscribe((params) => {
    //  this.teamid = params['teamid'];


    //});

    this.activatedRoute.queryParams.subscribe((params: any) => {
      this.fatchedParams = params;
      this.teamid = this.fatchedParams?.teamid;
    });

  }
  ngOnInit(): void {
    if (!this.teamid?.trim()) {
      return;
    }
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
      this.banner_url = this.common.campaignData.available_service_info[0].banner_icon;
      this.banner_title = this.common.campaignData.available_service_info[0].banner_title;
    }

  }


}
