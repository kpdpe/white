import { AuctionItemCardComponent } from '../../auction/itemdetail/auction-item-card.component';
import { OrderConfirmationModule } from '../../event/event-order-confirmation/order-confirmation.module';
import { ChannelShowcaseComponent } from '../../../shared/channel-showcase/channel-showcase.component';
import { NgModule } from '@angular/core';
import { AuctionCheckoutComponent } from '../../auction/auction-checkout/auction-checkout.component';
import { ItemdetailComponent } from '../../auction/itemdetail/itemdetail.component';
import { OpenauctionCompletedComponent } from '../../auction/openauction-completed/openauction-completed.component';
import { OpenauctionConfirmationComponent } from '../../auction/openauction-confirmation/openauction-confirmation.component';
import { OpenauctionComponent } from '../../auction/openauction/openauction.component';
import { SilentauctionComponent } from '../../auction/silentauction/silentauction.component';
import { NewUiAuctionsComponent } from './new-ui-auctions.component';
import { AuctionsRoutingModule } from './auctions.routing.module';
import { CommonModule } from '@angular/common';
import { SharedModule } from 'src/app/shared/shared.module';
import { AuctionsMainComponent } from './auctions-main.component';
import { FacebookService } from '../../../services/facebook.service';


@NgModule({
  declarations: [
    OpenauctionComponent,
    SilentauctionComponent,
    AuctionCheckoutComponent,
    ItemdetailComponent,
    OpenauctionConfirmationComponent,
    OpenauctionCompletedComponent,
    NewUiAuctionsComponent,
    AuctionsMainComponent,
  ],
  imports: [
    AuctionItemCardComponent,
    OrderConfirmationModule,
    ChannelShowcaseComponent,
    AuctionsRoutingModule,
    CommonModule,
    SharedModule
  ]
})
export class AuctionsModule { 
  constructor(faceBook: FacebookService) {
    faceBook.initializeFacebookSDK();
  }
}
