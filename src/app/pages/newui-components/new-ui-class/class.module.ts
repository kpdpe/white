import { ChannelShareComponent } from '../../../shared/channel-showcase/channel-share.component';
import { CommonModule } from "@angular/common";
import { NgModule } from "@angular/core";
import { FacebookService } from "src/app/services/facebook.service";
import { SharedModule } from "src/app/shared/shared.module";
import { ClassRoutingModule } from "./class.routing.module";
import { ClassMainComponent } from "./class-main.component";
import { NewUiClassComponent } from "./new-ui-class.component";
import { NewClassDetailComponent } from "../../class/new-class-detail/new-class-detail.component";
import { NewClassCheckoutComponent } from "../../class/new-class-checkout/new-class-checkout.component";
import { NewClassOrderComponent } from "../../class/new-class-order/new-class-order.component";
import { ClassSearchorderComponent } from "../../class/class-searchorder/class-searchorder.component";


@NgModule({
  declarations: [
    ClassMainComponent,
    NewUiClassComponent,
    NewClassDetailComponent,
    NewClassCheckoutComponent,
    NewClassOrderComponent,
    ClassSearchorderComponent
  ],
  imports: [
    ClassRoutingModule,
    CommonModule,
    SharedModule,
    ChannelShareComponent
  ]
})
export class ClassModule {
  constructor(faceBook: FacebookService) {
    faceBook.initializeFacebookSDK();
  }
}
