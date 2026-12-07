import { ChannelQrAccessComponent } from '../channel-detail/channel-qr-access.component';
import { Component, Input, ElementRef, HostListener, inject, ViewChild, OnDestroy } from '@angular/core';
import { NgbPopover, NgbPopoverModule } from '@ng-bootstrap/ng-bootstrap';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { CommonService } from '../../services/common.service';
import { environment } from '../../../environments/environment';
import { EventShareComponent } from '../../pages/newui-components/new-ui-events/event-share.component';
@Component({selector:'app-channel-share',host:{'[class.tile-share]':'tile','[class.overview-share]':"featured && !tile && (channel==='raffle' || channel==='auction' || channel==='class' || channel==='store' || channel==='event')"},standalone:true,imports:[ChannelQrAccessComponent,CommonModule,NgbPopoverModule],templateUrl:'./channel-share.component.html',styleUrls: ['../../pages/newui-components/new-ui-events/event-share.component.css','./channel-share.component.css', '../public-featured/public-featured-share.css']})
export class ChannelShareComponent extends EventShareComponent implements OnDestroy {
 @Input() tile=false;
 @ViewChild(NgbPopover) popover?:NgbPopover;
 private static active?:ChannelShareComponent;
 private feedbackTimer?:ReturnType<typeof setTimeout>;
 ngOnChanges(){if(this.tile)this.shareLabel=this.channel.charAt(0).toUpperCase()+this.channel.slice(1);}
 get tileLabel(){return "Share this "+this.channel;}
 toggleTile(){this.message='';if(this.popover?.isOpen()){this.closeTile(true);return;} ChannelShareComponent.active?.closeTile();ChannelShareComponent.active=this;this.popover?.open();}
 closeTile(focus=false){this.popover?.close(false);if(ChannelShareComponent.active===this)ChannelShareComponent.active=undefined;if(focus)this.host.nativeElement.querySelector<HTMLButtonElement>(".tile-share-trigger")?.focus({preventScroll:true});}
 tileOpened(){
  const panel=document.getElementById(this.shareId+"-panel");
  if(!panel)return;
  // NgbPopover mounts under body, outside the organization theme container.
  const theme=getComputedStyle(this.host.nativeElement);
  for(const name of ['--ga-banner-soft','--ga-banner-brand','--ga-banner-ink','--ga-banner-on-brand']){
   const value=theme.getPropertyValue(name).trim();
   if(value)panel.style.setProperty(name,value);
  }
  panel.querySelector<HTMLButtonElement>('button')?.focus({preventScroll:true});
 }
 @HostListener("document:keydown.escape") escapeTile(){if(this.tile&&this.popover?.isOpen())this.closeTile(true);}
 ngOnDestroy(){clearTimeout(this.feedbackTimer);if(ChannelShareComponent.active===this)ChannelShareComponent.active=undefined;this.popover?.close(false);}

 @Input() rafflePresentation=false;
 @Input() auctionPresentation=false;
 @Input() classPresentation=false;
 @Input() storePresentation=false;
 get enhancedPresentation(){return this.rafflePresentation || this.auctionPresentation || this.classPresentation || this.storePresentation || this.channel === 'contact';}
 private readonly host=inject<ElementRef<HTMLElement>>(ElementRef);
 get shareId(){return this.channel+'-share-'+(this.event?.event_id||this.event?.class_id||this.event?.storefront_id);}
 closeShare(focus=false){if(this.tile){this.closeTile(focus);return;}if(!this.enhancedPresentation || this.featured)return;this.expanded=false;if(focus)this.host.nativeElement.querySelector<HTMLButtonElement>('.share-toggle')?.focus({preventScroll:true});}
 @HostListener('document:click',['$event']) outside(event:MouseEvent){if(!this.tile&&!this.host.nativeElement.contains(event.target as Node))this.closeShare();}
 @HostListener('focusout',['$event']) focusOut(event:FocusEvent){if(!this.tile&&!this.host.nativeElement.contains(event.relatedTarget as Node))this.closeShare();}
 override async share(provider:string){this.closeShare(true);await super.share(provider);}
 override async copyLink(){this.closeShare(true);const copied=await super.copyLink();if(this.tile&&copied){clearTimeout(this.feedbackTimer);this.feedbackTimer=setTimeout(()=>this.message='',4000);}return copied;}
 @Input() channel:'raffle'|'auction'|'class'|'store'|'contact'|'campaign'|'event'='raffle';
 constructor(private channelCommon:CommonService,private channelRouter:Router){super(channelCommon,channelRouter);}
 override get url():string { if(this.channel === 'campaign') return this.channelCommon.getTinyUrl(this.event?.tiny_url_code,environment.domain_url + this.channelRouter.serializeUrl(this.channelRouter.createUrlTree(['/campaign'],{queryParams:this.queryParams})));  if(this.channel === 'contact') return this.channelCommon.getTinyUrl(this.event?.tiny_url_code,environment.domain_url + this.channelRouter.serializeUrl(this.channelRouter.createUrlTree(['/contact'],{queryParams:this.queryParams}))); const path=this.channelRouter.serializeUrl(this.channelRouter.createUrlTree([this.channel==='store'?'/shop':'/'+this.channel,this.channel==='store'?this.event.storefront_id:this.channel==='class'?this.event.class_id:this.event.event_id],{queryParams:this.queryParams})); return this.channelCommon.getTinyUrl(this.event?.tiny_url_code || this.event?.tiny_url_short_code,environment.domain_url+path); }
}
