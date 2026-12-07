import { Component, Input } from '@angular/core';

/** Project existing controls so their eligibility, router links and handlers stay intact. */
@Component({
  selector: 'app-channel-action-panel', standalone: true,
  template: '<header><h3>{{heading}}</h3><span><i class="bi bi-shield-check" aria-hidden="true"></i> {{reassurance}}</span></header><ng-content></ng-content>',
  styles: [':host{display:block;min-width:0}header{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:16px}h3{font-size:24px;font-weight:700;margin:0;color:inherit}header span{font-size:12px;white-space:nowrap}']
})
export class ChannelActionPanelComponent {
  @Input() heading = '';
  @Input() reassurance = 'Secure checkout';
}
