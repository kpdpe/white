import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';

export interface ChannelHighlight { label: string; icon: string; }
@Component({
  selector: 'app-channel-highlights', host: {'[class.compact-highlights]':'compact'}, standalone: true, imports: [CommonModule],
  template: `<section *ngIf="items.length" [attr.aria-label]="heading"><h3>{{heading}}</h3><ul><li *ngFor="let item of items"><i [class]="'bi ' + item.icon" aria-hidden="true"></i><span>{{item.label}}</span></li></ul></section>`,
  styles: [':host{display:block;min-width:0}section{margin-top:12px;padding:16px;border:1px solid;border-color:inherit;border-radius:12px}h3{font-size:20px;font-weight:700;margin:0 0 16px}ul{display:flex;flex-wrap:wrap;list-style:none;padding:0;margin:0;gap:16px 0}li{flex:1 1 25%;min-width:0;padding:0 10px;text-align:center;overflow-wrap:anywhere}li+li{border-left:1px solid;border-color:inherit}i{display:block;font-size:28px;margin-bottom:8px}:host(.campaign-impact-panel) section{background:#fff;border:0;margin:0;color:var(--ga-heading-color,#101050);padding:8px 0 20px}:host(.campaign-impact-panel) i{color:var(--ga-brand-primary,#7334ef)}:host(.campaign-impact-panel) span{font-weight:600;font-size:14px;overflow-wrap:normal}:host(.campaign-impact-panel) li{padding-inline:6px}:host(.campaign-impact-panel) li+li{border-color:var(--ga-border-subtle,#d7d0ee)}:host(.compact-highlights) li:only-child{flex:0 1 auto;text-align:left;display:flex;align-items:center;gap:12px}:host(.compact-highlights) li:only-child i{margin:0}:host(.compact-highlights) li{flex-basis:0}:host(.compact-highlights) ul{flex-wrap:nowrap}@media(max-width:575px){li{flex-basis:50%}}@media(max-width:767px){:host(.event-highlights) ul{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px 0}:host(.event-highlights) li{display:flex;align-items:flex-start;text-align:left;gap:8px;padding:0 8px}:host(.event-highlights) li:nth-child(odd){border-left:0}:host(.event-highlights) i{flex:0 0 22px;font-size:22px;line-height:1.2;margin:0}:host(.event-highlights) span{font-size:13px;line-height:1.4;overflow-wrap:anywhere}:host(.event-highlights) h3{margin-bottom:12px}:host(.event-highlights) li:only-child{grid-column:1/-1}}']
})
export class ChannelHighlightsComponent {
  @Input() compact = false;
  @Input() heading = 'Highlights';
  @Input() items: readonly ChannelHighlight[] = [];
}
