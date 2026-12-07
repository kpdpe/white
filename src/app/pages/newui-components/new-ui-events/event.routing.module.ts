import { ModuleWithProviders, NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { NewUiEventsComponent } from './new-ui-events.component';
import { NewEventDetailComponent } from '../../event/new-event-detail/new-event-detail.component';
import { NewEventOrderComponent } from '../../event/new-event-order/new-event-order.component';
import { NewEventCheckoutComponent } from '../../event/new-event-checkout/new-event-checkout.component';
import { EventOrderConfirmationComponent } from '../../event/event-order-confirmation/event-order-confirmation.component';
import { EventModule } from './event.module';
import { EventsMainComponent } from './events-main.component';
import { PackagePurchaseComponent } from '../../../shared/package-purchase/package-purchase.component';

const routes: Routes = [
    {
        path: '',
        component: EventsMainComponent,
        children: [
            { path: '', component: NewUiEventsComponent},
            { path: ':eventid', component: NewUiEventsComponent},
            { path: 'package-purchase/:moduleid', component: PackagePurchaseComponent },
            { path: 'eventdetail/:eventid', component: NewEventDetailComponent },
            { path: 'ticket/checkout', component: NewEventCheckoutComponent },
            { path: 'ticket/order', component: NewEventOrderComponent },
            { path: 'event-order/:orderid', component: EventOrderConfirmationComponent },            
        ]
    }
];

// @NgModule({
//     imports: [RouterModule.forChild(routes)],
//     exports: [RouterModule]
// })

export const EventRoutingModule: ModuleWithProviders<EventModule> = RouterModule.forChild(routes);