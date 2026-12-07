import { CampaignFundraisingMeterComponent } from '../campaign/campaign-fundraising-meter.component';
import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CommunityRoutingModule } from './community-routing.module';
import { SharedModule } from '../../../shared/shared.module';
import { CommunityHomeComponent } from './community-home/community-home.component';
import { CommunityMainComponent } from './community-main/community-main.component';
import { FacebookService } from '../../../services/facebook.service';

@NgModule({
  declarations: [
    CommunityHomeComponent,
    CommunityMainComponent
  ],
  imports: [
    CampaignFundraisingMeterComponent,
    CommonModule,
    CommunityRoutingModule,
    SharedModule
  ]
})
export class CommunityModule {
  constructor(faceBook: FacebookService) {
    faceBook.initializeFacebookSDK();
  }
}
