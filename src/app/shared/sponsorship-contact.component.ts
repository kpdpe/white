import { Component, Input, Output, EventEmitter, ElementRef } from '@angular/core';
@Component({ selector: 'app-sponsorship-contact', template: `
  <section class="sponsor-contact-card" *ngFor="let item of packages">
    <div class="sponsor-card-heading">
      <div><h3>{{item.name}}</h3><p>{{item.price | currency:'USD'}} each; total {{item.price * item.quantity | currency:'USD'}}</p></div>
      <button type="button" class="btn btn-outline-danger" (click)="remove.emit(item)">Remove sponsorship</button>
    </div>
    <label *ngIf="editQuantity" class="d-block mb-2 sponsor-quantity">Quantity
      <input type="number" min="1" step="1" class="form-control" [(ngModel)]="item.quantity" [ngModelOptions]="{standalone:true}">
    </label>
    <div class="sponsor-name-fields">
    <label class="d-block mb-2">Payer name
      <input class="form-control" placeholder="Enter payer name" [(ngModel)]="item.payer_name" [ngModelOptions]="{standalone:true}" required>
    </label>
    <label class="d-block mb-2">Sponsor name
      <input class="form-control" placeholder="Enter sponsor or organization name" [ngModel]="item.sponsor?.sponsor_name" (ngModelChange)="setName(item, $event)" [ngModelOptions]="{standalone:true}" required>
    </label>
    </div>
    <label class="d-block mb-2 sponsor-additional-info">Additional sponsor information {{item.require_additional_info ? '*' : '(optional)'}}
      <textarea class="form-control" placeholder="Enter additional sponsor information" rows="4" maxlength="4000" [(ngModel)]="item.additional_info" [ngModelOptions]="{standalone:true}" [required]="item.require_additional_info" #additionalInfo="ngModel"></textarea>
      <small class="text-danger" *ngIf="item.require_additional_info && additionalInfo.touched && !item.additional_info?.trim()">Additional sponsor information is required.</small>
    </label>
  </section>`, styles: [`
:host{display:block;width:100%}.sponsor-name-fields{grid-column:1/-1;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;align-items:start}.sponsor-name-fields input{display:block;width:100%;box-sizing:border-box}.sponsor-quantity{grid-column:1/-1}@media(max-width:600px){.sponsor-name-fields{grid-template-columns:1fr}}.sponsor-card-heading{grid-column:1/-1;display:flex;align-items:flex-start;justify-content:space-between;gap:16px}.sponsor-card-heading p{margin:8px 0 0;color:#626783;font-size:14px}.sponsor-card-heading button{flex-shrink:0;min-height:44px}.sponsor-additional-info{grid-column:1/-1}.sponsor-contact-card textarea{width:100%;margin-top:8px;resize:vertical}.sponsor-contact-card textarea:focus-visible{outline:3px solid #1667d9;outline-offset:2px}@media(max-width:600px){.sponsor-card-heading{flex-direction:column}}.sponsor-contact-card{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin:16px 0 0;min-width:0}.sponsor-contact-card h3,.sponsor-contact-card>p{grid-column:1/-1;margin:0}.sponsor-contact-card h3{font-size:20px;font-weight:700;color:#101348}.sponsor-contact-card>p{font-size:14px;color:#626783}.sponsor-contact-card label{font-size:13px;font-weight:600;min-width:0}.sponsor-contact-card input{min-height:44px;margin-top:8px;border:1px solid #d9d4e4;border-radius:6px;background:#fff}.sponsor-quantity input{max-width:140px}.sponsor-contact-card>button{justify-self:end;align-self:end;min-height:44px;border-color:#ded7ed;color:#a22c26;background:white}.sponsor-contact-card input:focus-visible,.sponsor-contact-card button:focus-visible{outline:3px solid #1667d9;outline-offset:2px}@media(max-width:600px){.sponsor-contact-card{grid-template-columns:1fr}.sponsor-contact-card>button{justify-self:start}}
`] })
export class SponsorshipContactComponent {
  constructor(private elementRef: ElementRef<HTMLElement>) {}
  focusAdditionalInfo(item: any): void {
    item.require_additional_info = true;
    const index = this.packages.indexOf(item);
    const field = this.elementRef.nativeElement.querySelectorAll('textarea')[index];
    field?.scrollIntoView({ block: 'center' });
    field?.focus();
  }
  @Output() remove = new EventEmitter<any>();
  @Input() packages: any[] = [];
  @Input() editQuantity = true;
  setName(item: any, name: string): void { item.sponsor = { ...item.sponsor, sponsor_name: name }; }
}

