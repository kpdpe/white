import { Component } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { CommonService } from '../../../../services/common.service';

@Component({
  selector: 'app-community-main',
  templateUrl: './community-main.component.html',
  styleUrls: ['./community-main.component.css']
})
export class CommunityMainComponent {
  campaignsData: any;
  fetchedParams: any;
  communityInfo: any;
  displayName: any;

  private destroy$ = new Subject<void>();

  constructor(
    public common: CommonService,
    private activatedRoute: ActivatedRoute
  ) { }
  
  ngOnInit(): void {
    // Subscribe to query parameters once and manage unsubscription
    this.activatedRoute.queryParams.pipe(
      takeUntil(this.destroy$)
    ).subscribe((params: any) => {
      this.fetchedParams = params;
    });

    // Handle campaign data from the common service
    this.initializeCampaignData();

    // Subscribe to future updates of campaign data
    this.common.getCampaignInfoEventTrigger().pipe(
      takeUntil(this.destroy$)
    ).subscribe((data: any) => {
      if (!data?.isLoading && data.data) {
        this.processCampaignData(data.data);
      }
    });
  }

  private initializeCampaignData(): void {
    if (this.common.campaignData) {
      this.processCampaignData(this.common.campaignData);
    }
  }

  private processCampaignData(data: any): void {
    this.campaignsData = data;
    this.setCommunityInfo();
    this.setDisplayName();

    if (data?.account_type === 'organization') {
      const communityId = this.activatedRoute.snapshot.firstChild?.params['communityid'];
      if (communityId) {
        this.common.setUpNavigationMenu(data, communityId, this.fetchedParams);
      }
    }
  }

  private setCommunityInfo(): void {
    this.communityInfo = this.campaignsData?.available_service_info?.find(
      (s: any) => s.name === 'community'
    );
  }

  private setDisplayName(): void {
    this.displayName = `${this.campaignsData?.organization_display_name} Community`;
  }

  ngOnDestroy(): void {
    // Trigger the subject to unsubscribe from all component subscriptions
    this.destroy$.next();
    this.destroy$.complete();
  }
}
