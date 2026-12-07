import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SharedModule } from '../../../shared/shared.module';
import { EventOrderConfirmationComponent } from './event-order-confirmation.component';
import { EventShareComponent } from '../../newui-components/new-ui-events/event-share.component';
@NgModule({
 declarations: [EventOrderConfirmationComponent, EventShareComponent],
 imports: [CommonModule, SharedModule],
 exports: [EventOrderConfirmationComponent, EventShareComponent]
})
export class OrderConfirmationModule {}
