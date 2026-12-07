import { PurchaseProgressComponent } from '../../../shared/order-payment/purchase-progress.component';
import { ChannelShowcaseComponent } from '../../../shared/channel-showcase/channel-showcase.component';
import { NgModule } from '@angular/core';
import { RaffleRoutingModule } from './raffle.routing.module';
import { RaffleDetailComponent } from '../../raffle/raffle-detail/raffle-detail.component';
import { RaffleHeaderComponent } from '../../raffle/raffle-header/raffle-header.component';
import { CheckoutComponent as RaffleCheckoutComponent } from '../../raffle/checkout/checkout.component';
import { OrderComponent as RaffleOrderComponent } from '../../raffle/order/order.component';
import { NewUiRaffleComponent } from './new-ui-raffle.component';
import { CommonModule } from '@angular/common';
import { SharedModule } from '../../../shared/shared.module';
import { RaffleMainComponent } from './raffle-main.component';
import { FacebookService } from '../../../services/facebook.service';


@NgModule({
  declarations: [
    RaffleHeaderComponent,
    RaffleDetailComponent,
    RaffleCheckoutComponent,
    RaffleOrderComponent,
    NewUiRaffleComponent,
    RaffleMainComponent,
  ],
  imports: [
    PurchaseProgressComponent,
    ChannelShowcaseComponent,
    RaffleRoutingModule,
    CommonModule,
    SharedModule
  ]
})

export class RaffleModule {
  constructor(faceBook: FacebookService) {
    faceBook.initializeFacebookSDK();
  }
}
