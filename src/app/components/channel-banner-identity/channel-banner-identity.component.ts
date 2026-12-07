import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { CommonService } from '../../services/common.service';
@Component({
 selector:'app-channel-banner-identity', standalone:true, imports:[CommonModule,RouterModule],
 template: `<ng-container *ngIf="common.campaignData?.organization_display_name?.trim()"><a *ngIf="generalFund; else label" routerLink="/campaign" [queryParams]="{organizationid:generalFund.owner_id,qrcode_id:generalFund.qrcode_id}" [attr.aria-label]="common.campaignData.organization_display_name + ' — General Fund'">{{common.campaignData.organization_display_name}}</a><ng-template #label><span class="organization-label">{{common.campaignData.organization_display_name}}</span></ng-template></ng-container><div class="identity-message"><img *ngIf="icon" [src]="icon" width="48" height="48" alt=""><i *ngIf="glyph" [class]="'bi ' + glyph" aria-hidden="true"></i><ng-content></ng-content></div>`,
 styles:[`:host{display:block;max-width:360px;min-width:0;color:inherit}a,.organization-label{display:block;color:inherit;font-size:14px;font-weight:600;line-height:1.5;margin:0 0 10px;overflow-wrap:anywhere}a{text-decoration:underline;text-underline-offset:3px}a:focus-visible{outline:2px solid currentColor;outline-offset:4px}.identity-message{display:flex;align-items:center;gap:14px;font-size:14px;line-height:1.5}i{font-size:40px;line-height:48px}img{width:48px;height:48px;object-fit:contain;flex-shrink:0}`]
})
export class ChannelBannerIdentityComponent {
 @Input() icon='';
 @Input() glyph='';
 constructor(public common:CommonService){}
 get generalFund():any{return (this.common.campaignData?.open_campaigns || []).find((item:any)=>item.show_campaign && item.qrcode_id && String(item.campaign || '').trim().toLowerCase()==='general fund');}
}
