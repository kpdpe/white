import { Component, Input, ViewEncapsulation } from '@angular/core';
@Component({selector:'app-channel-order-detail',templateUrl:'./channel-order-detail.component.html',styleUrls:['./channel-order-detail.component.css'],encapsulation:ViewEncapsulation.None})
export class ChannelOrderDetailComponent {
  @Input() channel = '';
  @Input() loaded = false;
  @Input() status = '';
  @Input() orderNumber = '';
  @Input() email = '';
  @Input() total: number | null = null;
  @Input() bid = false;
  get paid(): boolean { return !this.bid && this.status?.toLowerCase() === 'paid'; }
}
