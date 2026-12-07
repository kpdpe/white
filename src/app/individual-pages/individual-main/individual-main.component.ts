import { Component } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CommonService } from 'src/app/services/common.service';

@Component({
  selector: 'app-individual-main',
  templateUrl: './individual-main.component.html',
  styleUrls: ['./individual-main.component.css']
})
export class IndividualMainComponent {
  campaignsData: any;
  fetchedParams: any;
  banner_title: any;
  banner_url: any;
  campaignDataEventSubscription: any;
  programId: any;
  isEmbedded = false;

  constructor(
    public common: CommonService,
    private activatedRoute: ActivatedRoute,
    private router: Router,
  ) {
    this.activatedRoute.params.subscribe((params) => {
      this.programId = params['programid'];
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
    if (!this.campaignsData) {
      return 'Individual';
    }

    const firstName = (this.campaignsData?.first_name || '').trim();
    const lastName = (this.campaignsData?.last_name || '').trim();

    const fullName = `${firstName} ${lastName}`.trim();

    const username = `${this.campaignsData?.user_name?.trim()}`

    return fullName || username || 'Individual';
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

  private updateEmbeddedState(url: string): void {
    const urlTree = this.router.parseUrl(url);
    const embedded = urlTree.queryParams['embedded'];

    this.isEmbedded =
      embedded === '1' ;
  }
}
