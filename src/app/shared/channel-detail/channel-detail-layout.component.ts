import { isPlatformBrowser } from '@angular/common';
import { AfterViewInit, Component, ElementRef, Inject, Input, NgZone, OnDestroy, PLATFORM_ID } from '@angular/core';

/** Keeps the actions aligned with the inset sharing card without fixing text height. */
@Component({selector:'article[appChannelDetailLayout]',standalone:true,template:'<ng-content></ng-content>',host:{'[class.unified-detail]':'enabled'}})
export class ChannelDetailLayoutComponent implements AfterViewInit, OnDestroy {
  @Input() enabled = true;
  private observer?: ResizeObserver; private mutations?: MutationObserver; private frame = 0; private destroyed = false;
  constructor(private element:ElementRef<HTMLElement>,private zone:NgZone,@Inject(PLATFORM_ID) private platform:object) {}
  ngAfterViewInit():void {
    if (!this.enabled || !isPlatformBrowser(this.platform)) return;
    this.zone.runOutsideAngular(()=>{
      const update=()=>{if(this.frame || this.destroyed)return;this.frame=requestAnimationFrame(()=>{
        this.frame=0;const card=this.element.nativeElement,visual=card.querySelector('.detail-visual'),share=visual?.querySelector('.public-featured-share');
        if(!visual || !share)return;
        const styles=getComputedStyle(card),gap=parseFloat(styles.rowGap)||16;
        const body=card.querySelector('.public-featured-body'),description=body?.querySelector('app-balanced-description');
        const currentOffset=parseFloat(styles.getPropertyValue('--detail-share-offset'))||0;
        const base=share.getBoundingClientRect().top-visual.getBoundingClientRect().top-currentOffset;
        const line=description?.querySelector('p');
        const minimumText=line?(parseFloat(getComputedStyle(line).lineHeight)||26)*3+36:0;
        const descriptionHeight=description?.getBoundingClientRect().height||0;
        const minimumBody=(body?.getBoundingClientRect().height||0)-descriptionHeight+Math.min(descriptionHeight,minimumText);
        const offset=innerWidth>=768?Math.max(0,minimumBody+gap-base):0;
        const offsetValue=offset+'px';if(card.style.getPropertyValue('--detail-share-offset')!==offsetValue)card.style.setProperty('--detail-share-offset',offsetValue);
        const height=innerWidth>=768?Math.max(0,base+offset-gap):0;
        const value=height+'px';if(card.style.getPropertyValue('--detail-top-height')!==value)card.style.setProperty('--detail-top-height',value);
        const actions=card.querySelector('.detail-actions');
        // Measure natural content heights first, so the pair can shrink as well as grow.
        card.style.setProperty('--detail-bottom-height','0px');
        if(innerWidth>=768 && actions){
          const bottom=Math.max(share.getBoundingClientRect().height,actions.getBoundingClientRect().height);
          card.style.setProperty('--detail-bottom-height',bottom+'px');
        }
      });};
      this.observer=new ResizeObserver(update);
      [this.element.nativeElement,...Array.from(this.element.nativeElement.querySelectorAll('.detail-visual,.detail-impact-share,.public-featured-body,app-channel-highlights'))].forEach(node=>this.observer!.observe(node));
      this.mutations=new MutationObserver(update);
      this.element.nativeElement.querySelectorAll('.public-featured-share,.detail-actions').forEach(node=>this.mutations!.observe(node,{subtree:true,childList:true,characterData:true}));
      document.fonts?.ready.then(update);
      update();
    });
  }
  ngOnDestroy():void {this.destroyed=true;this.observer?.disconnect();this.mutations?.disconnect();if(this.frame)cancelAnimationFrame(this.frame);}
}
