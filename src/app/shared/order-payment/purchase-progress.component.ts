import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
@Component({selector:'app-purchase-progress',standalone:true,imports:[CommonModule],templateUrl:'./purchase-progress.component.html',styleUrls:['./purchase-progress.component.css']})
export class PurchaseProgressComponent {
 @Input() step=1;
 @Input() firstStep='Choose Raffle';
 get steps(){return [this.firstStep,'Choose Ticket Bundle','Review Cart','Checkout & Payment','Confirmation'];}
}
