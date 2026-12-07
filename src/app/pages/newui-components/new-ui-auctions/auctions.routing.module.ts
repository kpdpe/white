import { EventOrderConfirmationComponent } from '../../event/event-order-confirmation/event-order-confirmation.component';
import { ModuleWithProviders, NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AuctionCheckoutComponent } from '../../auction/auction-checkout/auction-checkout.component';
import { ItemdetailComponent } from '../../auction/itemdetail/itemdetail.component';
import { OpenauctionCompletedComponent } from '../../auction/openauction-completed/openauction-completed.component';
import { OpenauctionConfirmationComponent } from '../../auction/openauction-confirmation/openauction-confirmation.component';
import { OpenauctionComponent } from '../../auction/openauction/openauction.component';
import { SilentauctionComponent } from '../../auction/silentauction/silentauction.component';
import { NewUiAuctionsComponent } from './new-ui-auctions.component';
import { AuctionsModule } from './auctions.module';
import { AuctionsMainComponent } from './auctions-main.component';
import { PackagePurchaseComponent } from '../../../shared/package-purchase/package-purchase.component';

const routes: Routes = [
    {
        path: '',
        component: AuctionsMainComponent,
        children: [
            { path: '', component: NewUiAuctionsComponent},
            { path: 'openauction', component: ItemdetailComponent },
            { path: 'package-purchase/:moduleid', component: PackagePurchaseComponent },
            { path: 'itembidnow/auction/:auctionid', component: OpenauctionComponent },
            { path: 'itembidnow/auction/:auctionid/:itemid', component: OpenauctionComponent },
            { path: 'auctionitems/:auctionid', component: ItemdetailComponent },
            { path: 'silentauction', component: SilentauctionComponent },
            { path: 'silentauction/auction/:auctionid', component: SilentauctionComponent },
            { path: 'sponsorship-order/:orderid', component: EventOrderConfirmationComponent, data: { channel: 'auction' } },
            { path: 'auctioncheckout', component: AuctionCheckoutComponent },
            { path: 'auctioncheckout/:itemId', component: AuctionCheckoutComponent },
            { path: ':auctionid/openauction', component: OpenauctionComponent },
            { path: ':auctionid/silentauction', component: SilentauctionComponent },
            { path: 'openauctionconfirmation', component: OpenauctionConfirmationComponent },
            { path: 'itembidnow/auction/:auctionid/:itemid', component: OpenauctionConfirmationComponent },
            { path: 'success/:auctionid', component: OpenauctionCompletedComponent },
            { path: ':auctionid', component: NewUiAuctionsComponent },
        ]
    }

];

// @NgModule({
//     imports: [RouterModule.forChild(routes)],
//     exports: [RouterModule]
// })

export const AuctionsRoutingModule: ModuleWithProviders<AuctionsModule> = RouterModule.forChild(routes);