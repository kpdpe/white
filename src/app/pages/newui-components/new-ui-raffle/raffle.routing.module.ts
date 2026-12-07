import { ModuleWithProviders, NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { NewUiRaffleComponent } from './new-ui-raffle.component';
import { RaffleDetailComponent } from '../../raffle/raffle-detail/raffle-detail.component';
import { CheckoutComponent as RaffleCheckoutComponent } from '../../raffle/checkout/checkout.component';
import { OrderComponent as RaffleOrderComponent } from '../../raffle/order/order.component';
import { RaffleModule } from './raffle.module';
import { RaffleMainComponent } from './raffle-main.component';
import { PackagePurchaseComponent } from 'src/app/shared/package-purchase/package-purchase.component';


const routes: Routes = [{
  path: '',
  component: RaffleMainComponent,
  children: [
    { path: '', component: NewUiRaffleComponent },
    { path: ':raffleid/detail', component: RaffleDetailComponent },
    { path: 'package-purchase/:moduleid', component: PackagePurchaseComponent },
    { path: 'order/checkout', component: RaffleCheckoutComponent },
    { path: 'search/order', component: RaffleOrderComponent },
    { path: 'confirm/order/:orderid', component: RaffleOrderComponent },
    { path: ':raffleid', component: NewUiRaffleComponent },
  ]
}

];

// @NgModule({
//   imports: [RouterModule.forChild(routes)],
//   exports: [RouterModule]
// })

export const RaffleRoutingModule: ModuleWithProviders<RaffleModule> = RouterModule.forChild(routes);
