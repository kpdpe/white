import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormGroup } from '@angular/forms';

@Component({
  selector: 'app-checkout-contact',
  templateUrl: './checkout-contact.component.html',
  styleUrls: ['./channel-cart.css']
})
export class CheckoutContactComponent {
  @Input() contact: FormGroup;
  @Input() signedIn = false;
  @Input() guest = false;
  @Input() profile: any;
  @Input() emailId = 'checkout-email';
  @Input() guestLabel = 'Continue as guest';
  @Input() blocked = false;
  @Output() login = new EventEmitter<void>();
  @Output() register = new EventEmitter<void>();
  @Output() startGuest = new EventEmitter<void>();
  @Output() cancelGuest = new EventEmitter<void>();
  @Output() logout = new EventEmitter<void>();

  invalid(field: string): boolean {
    const control = this.contact.get(field);
    return !!control?.invalid && (control.touched || control.dirty);
  }
}
