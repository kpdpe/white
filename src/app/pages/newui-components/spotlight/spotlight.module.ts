import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FacebookService } from '../../../services/facebook.service';
import { SharedModule } from '../../../shared/shared.module';
import { SpotlightRoutingModule } from './spotlight.routing.module';
import { SpotlightMainComponent } from './spotlight-main/spotlight-main.component';
import { SpotlightHomeComponent } from './spotlight-home/spotlight-home.component';

@NgModule({
  declarations: [
    SpotlightMainComponent,
    SpotlightHomeComponent
  ],
  imports: [
    SpotlightRoutingModule,
    CommonModule,
    SharedModule
  ]
})
export class SpotlightModule {
  constructor(facebook: FacebookService) {
    facebook.initializeFacebookSDK();
  }
}
