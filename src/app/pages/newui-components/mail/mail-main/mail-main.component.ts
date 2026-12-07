import { Component, OnDestroy, OnInit } from "@angular/core";
import { ActivatedRoute, Router } from "@angular/router";
import { CommonService } from "src/app/services/common.service";

@Component({
  selector: 'app-mail-main',
  templateUrl: './mail-main.component.html',
  styleUrls: ['./mail-main.component.css']
})
export class MailMainComponent implements OnInit, OnDestroy {

  campaignsData: any;
  fetchedParams: any;
  isEmbedded: boolean = false;

  campaignDataEventSubscription: any;

  constructor(
    public common: CommonService,
    private activatedRoute: ActivatedRoute,
    private router: Router
  ) {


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



}
