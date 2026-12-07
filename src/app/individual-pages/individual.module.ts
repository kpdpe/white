import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IndividualMainComponent } from './individual-main/individual-main.component';
import { FacebookService } from '../services/facebook.service';
import { SharedModule } from '../shared/shared.module';
import { IndividualRoutingModule } from './individual-routing.module';
import { SponsorshipPageComponent } from './sponsorship-page/sponsorship-page.component';


@NgModule({
  declarations: [
    IndividualMainComponent,
    SponsorshipPageComponent
  ],
  imports: [
    IndividualRoutingModule,
    CommonModule,
    SharedModule
  ]
})
export class IndividualModule {
  constructor(faceBook: FacebookService) {
    faceBook.initializeFacebookSDK();
  }
}
