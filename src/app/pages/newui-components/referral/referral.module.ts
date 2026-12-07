import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FacebookService } from '../../../services/facebook.service';
import { SharedModule } from '../../../shared/shared.module';
import { ReferralRoutingModule } from './referral-routing.module';
import { ReferralMainComponent } from './referral-main/referral-main.component';
import { ReferralHomeComponent } from './referral-home/referral-home.component';

@NgModule({
  declarations: [
    ReferralMainComponent,
    ReferralHomeComponent
  ],
  imports: [
    ReferralRoutingModule,
    CommonModule,
    SharedModule
  ]
})
export class ReferralModule {
  constructor(faceBook: FacebookService) {
    faceBook.initializeFacebookSDK();
  }
}
