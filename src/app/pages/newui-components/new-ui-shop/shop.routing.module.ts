import { ModuleWithProviders, NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { NewUiShopComponent } from './new-ui-shop.component';
import { NewProductsComponent } from '../../shop/new-products/new-products.component';
import { NewProductdetailComponent } from '../../shop/new-productdetail/new-productdetail.component';
import { SearchOrderComponent } from '../../shop/search-order/search-order.component';
import { NewCheckoutComponent } from '../../shop/new-checkout/new-checkout.component';
import { StoreOrderComponent } from '../../shop/store-order/store-order.component';
import { ShopModule } from './shop.module';
import { ShopMainComponent } from './shop-main.component';

const routes: Routes = [
  {
    path: '',
    component: ShopMainComponent,
    //path: 'shop/:storeid',
    //component: NewUiShopComponent,
    children: [
      { path: '', component: NewUiShopComponent },
      { path: ':storeid', component: NewUiShopComponent },
      { path: 'products/:storeid', component: NewProductsComponent },
      { path: 'products/:storeid/detail/:storeitemid', component: NewProductdetailComponent },
      { path: 'shop/store/order', component: SearchOrderComponent },
      { path: 'shop/store/order/:orderid', component: SearchOrderComponent },
      { path: 'store/searchorder', component: SearchOrderComponent },
      { path: 'store/order', component: SearchOrderComponent },
      { path: 'store/order/:orderid', component: SearchOrderComponent },
      { path: 'store/checkout', component: NewCheckoutComponent },
      { path: 'store-order/:orderid', component: StoreOrderComponent },
    ]
  }
];

// @NgModule({
//     imports: [RouterModule.forChild(routes)],
//     exports: [RouterModule]
// })

export const ShopRoutingModule: ModuleWithProviders<ShopModule> = RouterModule.forChild(routes);
