import { CommonModule, isPlatformBrowser } from '@angular/common';
import { AfterViewInit, Component, ElementRef, Inject, Input, NgZone, OnChanges, OnDestroy, PLATFORM_ID, ViewChild } from '@angular/core';
import { descriptionPreview } from './description-preview';
let nextDescriptionId = 0;

/** Measures only this card; never clips text or changes donation/data visibility. */
@Component({
  selector: 'app-balanced-description', standalone: true, imports: [CommonModule],
  template: '<p #text class="featured-description-text" [id]="textId">{{expanded ? content : preview}}</p><button type="button" class="featured-description-toggle" [hidden]="!truncated && !expanded" [attr.aria-expanded]="expanded" [attr.aria-controls]="textId" (click)="toggle()">{{expanded ? "Show Less−" : "Show More+"}}</button><p #measure class="measurement" aria-hidden="true"></p>',
  styles: [':host{display:block;position:relative;min-width:0}p{font:inherit;line-height:1.6;white-space:pre-line;margin:0;overflow-wrap:anywhere}button{display:block;min-height:32px;margin:4px 0 0;padding:0;border:0;background:transparent;color:var(--ga-brand-primary,var(--ga-channel-primary,#005c99));font:inherit;font-size:14px;font-weight:700;cursor:pointer;text-align:left}button[hidden]{display:none}button:focus-visible{outline:3px solid currentColor;outline-offset:3px}.measurement{position:absolute;top:0;left:0;visibility:hidden;pointer-events:none;height:auto;max-height:none;contain:layout style}']
})
export class BalancedDescriptionComponent implements OnChanges, AfterViewInit, OnDestroy {
  @Input() content = '';
  @ViewChild('text') text?: ElementRef<HTMLElement>;
  @ViewChild('measure') measure?: ElementRef<HTMLElement>;
  readonly textId = 'balanced-description-' + ++nextDescriptionId;
  preview = ''; expanded = false; truncated = false;
  private resize?: ResizeObserver; private mutations?: MutationObserver;
  private frame = 0; private destroyed = false;
  constructor(private element: ElementRef<HTMLElement>, private zone: NgZone, @Inject(PLATFORM_ID) private platform: object) {}
  ngOnChanges(): void {
    this.content = typeof this.content === 'string' ? this.content : '';
    this.expanded = false;
    this.preview = descriptionPreview(this.content, 500);
    this.truncated = this.preview.length < this.content.length;
    if (this.truncated) this.preview += '…';
    this.schedule();
  }
  ngAfterViewInit(): void {
    if (!isPlatformBrowser(this.platform)) return;
    this.zone.runOutsideAngular(() => {
      const host = this.element.nativeElement;
      const card = host.closest('.unified-detail');
      const body = host.closest('.public-featured-body');
      this.resize = new ResizeObserver(() => this.schedule());
      [host, body, card?.querySelector('.detail-visual')].forEach(node => { if (node) this.resize!.observe(node); });
      if (body) {
        this.mutations = new MutationObserver(records => { if (records.some(record => !host.contains(record.target))) this.schedule(); });
        this.mutations.observe(body, {childList: true, subtree: true, characterData: true, attributes: true});
      }
      document.fonts?.ready.then(() => this.schedule());
      this.schedule();
    });
  }
  toggle(): void { this.expanded = !this.expanded; this.schedule(); }
  private schedule(): void {
    if (!isPlatformBrowser(this.platform) || this.destroyed || this.frame) return;
    this.zone.runOutsideAngular(() => { this.frame = requestAnimationFrame(() => { this.frame = 0; this.balance(); }); });
  }
  private balance(): void {
    if (this.expanded || !this.text || !this.measure) return;
    const host = this.element.nativeElement, text = this.text.nativeElement, measure = this.measure.nativeElement;
    const width = text.getBoundingClientRect().width;
    if (!width || !host.getClientRects().length) return;
    const body = host.closest('.public-featured-body');
    const visual = host.closest('.unified-detail')?.querySelector('.detail-visual');
    const share = visual?.querySelector('.public-featured-share');
    const gap = parseFloat(getComputedStyle(host.closest('.unified-detail') || host).rowGap) || 16;
    const visualBudget = visual && share ? share.getBoundingClientRect().top - visual.getBoundingClientRect().top - gap : visual?.getBoundingClientRect().height || 0;
    const line = parseFloat(getComputedStyle(text).lineHeight) || 26;
    const budget = innerWidth >= 768 && body && visual
      ? visualBudget - (body.getBoundingClientRect().height - host.getBoundingClientRect().height)
      : line * 8 + 36;
    measure.style.width = width + 'px';
    const height = (value: string) => { measure.textContent = value; return measure.getBoundingClientRect().height; };
    let preview = this.content, truncated = false;
    if (height(this.content) > Math.max(line * 3, budget)) {
      const words = Array.from(this.content.matchAll(/\S+/g));
      const candidate = (count: number) => this.content.slice(0, words[count - 1].index! + words[count - 1][0].length) + (count < words.length ? '…' : '');
      const available = Math.max(line * 3, budget - 36);
      let low = 1, high = words.length, best = 1;
      while (low <= high) { const mid = Math.floor((low + high) / 2); if (height(candidate(mid)) <= available) { best = mid; low = mid + 1; } else high = mid - 1; }
      if (words.length) { preview = candidate(best); truncated = best < words.length; }
    }
    if (this.preview !== preview || this.truncated !== truncated) this.zone.run(() => { this.preview = preview; this.truncated = truncated; });
  }
  ngOnDestroy(): void { this.destroyed = true; this.resize?.disconnect(); this.mutations?.disconnect(); if (this.frame) cancelAnimationFrame(this.frame); }
}
