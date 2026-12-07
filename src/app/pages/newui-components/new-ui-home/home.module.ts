import { NgModule } from '@angular/core';
import { HomeRoutingModule } from './home.routing.module';
import { SharedModule } from '../../../shared/shared.module';
import { CommonModule } from '@angular/common';
import { NewUiHomeComponent } from './new-ui-home.component';
import { FacebookService } from '../../../services/facebook.service';
import { HomeMainComponent } from './home-main/home-main.component';


@NgModule({
  declarations: [
    NewUiHomeComponent,
    HomeMainComponent
  ],
  imports: [
    CommonModule,
    HomeRoutingModule,
    SharedModule
    
  ],
})
export class HomeModule {
  constructor(faceBook: FacebookService) {
    faceBook.initializeFacebookSDK();
  }
 }
