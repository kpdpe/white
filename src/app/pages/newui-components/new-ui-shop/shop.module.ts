import { ChannelShareComponent } from '../../../shared/channel-showcase/channel-share.component';
import { PodShipmentsComponent } from '../../shop/pod-shipments/pod-shipments.component';
import { NgModule } from '@angular/core';
import { NewUiShopComponent } from './new-ui-shop.component';
import { ShopRoutingModule } from './shop.routing.module';
import { NewProductsComponent } from '../../shop/new-products/new-products.component';
import { NewProductdetailComponent } from '../../shop/new-productdetail/new-productdetail.component';
import { SearchOrderComponent } from '../../shop/search-order/search-order.component';
import { NewCheckoutComponent } from '../../shop/new-checkout/new-checkout.component';
import { StoreOrderComponent } from '../../shop/store-order/store-order.component';
import { CommonModule } from '@angular/common';
import { SharedModule } from '../../../shared/shared.module';
import { ShopHeaderComponent } from '../../shop/shop-header/shop-header.component';
import { ShopMainComponent } from './shop-main.component';
import { FacebookService } from '../../../services/facebook.service';

@NgModule({
  declarations: [
    PodShipmentsComponent,
    ShopMainComponent,
    NewUiShopComponent,
    NewProductsComponent,
    NewProductdetailComponent,
    SearchOrderComponent,
    NewCheckoutComponent,
    StoreOrderComponent,
    ShopHeaderComponent
  ],
  imports: [
    ChannelShareComponent,
    CommonModule,
    ShopRoutingModule,
    SharedModule
  ]
})
export class ShopModule { 
  constructor(faceBook: FacebookService) {
    faceBook.initializeFacebookSDK();
  }
}
