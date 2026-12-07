import { ChannelShareComponent } from '../../../shared/channel-showcase/channel-share.component';
import { OrderConfirmationModule } from '../../event/event-order-confirmation/order-confirmation.module';
import { NgModule } from '@angular/core';
import { EventCardComponent } from './event-card.component';

import { EventRoutingModule } from './event.routing.module';
import { NewUiEventsComponent } from './new-ui-events.component';
import { NewEventDetailComponent } from '../../event/new-event-detail/new-event-detail.component';
import { NewEventCheckoutComponent } from '../../event/new-event-checkout/new-event-checkout.component';
import { NewEventOrderComponent } from '../../event/new-event-order/new-event-order.component';
import { CommonModule } from '@angular/common';
import { SharedModule } from '../../../shared/shared.module';
import { EventsMainComponent } from './events-main.component';
import { FacebookService } from '../../../services/facebook.service';

@NgModule({
  declarations: [
    NewUiEventsComponent,
    EventCardComponent,

    NewEventDetailComponent,
    NewEventCheckoutComponent,
    NewEventOrderComponent,
    EventsMainComponent,
  ],
  imports: [
    OrderConfirmationModule,
    ChannelShareComponent,
    EventRoutingModule,
    CommonModule,
    SharedModule 
  ]
})
export class EventModule { 
  constructor(faceBook: FacebookService) {
    faceBook.initializeFacebookSDK();
  }
}
