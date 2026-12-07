import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MarketplaceItem } from './marketplace-presentation';

@Component({
  selector: 'app-auction-item-card',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './auction-item-card.component.html',
  styleUrls: ['./auction-item-card.component.css']
})
export class AuctionItemCardComponent {
  @Input() item!: MarketplaceItem;
  @Input() auctionId = '';
  @Input() queryParams: any = {};
  @Input() opens = '';
  failedImage = '';

  get route(): string[] {
    return [this.item.record.silent === true ? '/auction/silentauction/auction' : '/auction/itembidnow/auction', this.auctionId];
  }
  get params(): any { return { ...this.queryParams, itemid: this.item.id }; }
}
