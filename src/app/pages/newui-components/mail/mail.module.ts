import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { MailRoutingModule } from './mail-routing.module';
import { MailMainComponent } from './mail-main/mail-main.component';
import { MailHomeComponent } from './mail-home/mail-home.component';
import { SharedModule } from '../../../shared/shared.module';
import { ChannelShareComponent } from '../../../shared/channel-showcase/channel-share.component';
import { FacebookService } from '../../../services/facebook.service';


@NgModule({
  declarations: [
    MailMainComponent,
    MailHomeComponent
  ],
  imports: [
    CommonModule,
    MailRoutingModule,
    CommonModule,
    SharedModule,
    ChannelShareComponent,
  ]
})
export class MailModule {
  constructor(faceBook: FacebookService) {
    faceBook.initializeFacebookSDK();
  }
}
