import { ChannelShareComponent } from '../../../shared/channel-showcase/channel-share.component';
import { CampaignFundraisingMeterComponent } from './campaign-fundraising-meter.component';
import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { CampaignRoutingModule } from './campaign-routing.module';
import { FacebookService } from '../../../services/facebook.service';
import { CampaignMainComponent } from './campaign-main/campaign-main.component';
import { CampaignComponent } from './campaign-landing-page/campaign.component';
import { SharedModule } from '../../../shared/shared.module';


@NgModule({
  declarations: [
    CampaignMainComponent,
    CampaignComponent
  ],
  imports: [
    CampaignFundraisingMeterComponent,
    ChannelShareComponent,
    CommonModule,
    CampaignRoutingModule,
    SharedModule
  ]
})
export class CampaignModule {
  constructor(faceBook: FacebookService) {
    faceBook.initializeFacebookSDK();
  }
}
