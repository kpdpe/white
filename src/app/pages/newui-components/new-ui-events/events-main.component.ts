import { Component, OnDestroy, OnInit } from "@angular/core";
import { ActivatedRoute, Router } from "@angular/router";
import { CommonService } from "src/app/services/common.service";


@Component({
  selector: 'app-events-main',
  templateUrl: './events-main.component.html',
  styleUrls: ['./events-main.component.css']
})
export class EventsMainComponent implements OnInit, OnDestroy {
  get isPublicEventsPage(): boolean {
    const url = this.router.url.split(/[?#]/)[0];
    return /^\/event(?:\/[^/]+)?$/.test(url) || /^\/event\/eventdetail\/[^/]+$/.test(url);
  }
  get isPurchasePage(): boolean { return /^\/event\/(eventdetail|package-purchase|ticket|event-order)\//.test(this.router.url); }
  eventId: any;
  campaignsData: any;
  fetchedParams: any;
  banner_title: any;
  banner_url: any;
  campaignDataEventSubscription: any;
  isEmbedded = false;

  constructor(
    public common: CommonService,
    private activatedRoute: ActivatedRoute,
    private router: Router
  ) {
    this.activatedRoute.params.subscribe((params) => {
      this.eventId = params['eventid'];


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
    // this.campaignService.getCampaigns(this.organizationid, false).subscribe(res => {
    //   this.campaignsData = res;
    //   this.banner_url = res.available_service_info[1].banner_icon;
    //   this.banner_title = res.available_service_info[1].banner_title;
    //         if (res) {
    //     if (res?.account_type == "user") {

    //       // go back
    //     }
    //     else if (res?.account_type == "organization") {
    //       if (this.eventId) {
    //         //this.common.setUpNavigationMenu(this.campaignsData, this.eventId, this.fetchedParams, 'event');
    //       }
    //     }

    //     //
    //   }});
    if (this.common.campaignData) {
      this.campaignsData = this.common.campaignData
      const eventService = this.common.campaignData.available_service_info?.find((service: any) => service.name === 'event');
      this.banner_url = eventService?.banner_icon;
      this.banner_title = eventService?.banner_title;

      if (this.common.campaignData) {
        if (this.common.campaignData?.account_type == 'user') {
          // go back
        } else if (this.common.campaignData?.account_type == 'organization') {
          if (this.eventId) {
            this.common.setUpNavigationMenu(
              this.common.campaignData,
              this.eventId,
              this.fetchedParams
            );
          }
        }
      }
    }

  }

}
