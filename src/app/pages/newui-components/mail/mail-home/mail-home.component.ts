import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { Meta, Title } from '@angular/platform-browser';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject, of } from 'rxjs';
import { takeUntil, timeout, finalize } from 'rxjs/operators';
import { environment } from '../../../../../environments/environment';
import { CommonService } from '../../../../services/common.service';
import { CrmService } from '../../../../services/crm.service';
import { CampaignService } from '../../../../services/campaign.service';
import { PUBLIC_SUBSCRIPTION_READY, trimmedEmail, optionalPhone, subscriptionPayload } from './subscription-presentation';
@Component({selector:'app-mail-home',templateUrl:'./mail-home.component.html',styleUrls:['../../../../shared/channel-showcase/channel-showcase.component.css','./mail-home.component.css']})
export class MailHomeComponent implements OnInit, OnDestroy {
 campaignsData: any; query: any = {}; organization = ''; loading = true; contextError = ''; error = ''; submitting = false; success = false; imageFailed = false;
 readonly subscriptionReady = PUBLIC_SUBSCRIPTION_READY;
 readonly privacyUrl = 'https://' + environment.website_domain + '.com/privacy-policy';
 readonly form = new FormGroup({first_name:new FormControl(''),last_name:new FormControl(''),email:new FormControl('',[trimmedEmail]),phone:new FormControl('',[optionalPhone]),zip_code:new FormControl(''),email_consent:new FormControl(false,[Validators.requiredTrue])});
 private destroyed = new Subject<void>(); private contextChanged = new Subject<void>(); private revision = 0;
 constructor(private crm:CrmService,private campaigns:CampaignService,private common:CommonService,private route:ActivatedRoute,private router:Router,private title:Title,private meta:Meta) {}
 ngOnInit():void { this.route.queryParams.pipe(takeUntil(this.destroyed)).subscribe(query => {
  this.query = query; const organization = String(query.organizationid || '').trim();
  if (this.organization !== organization || this.loading) { this.organization = organization; this.load(); }
 }); }
 load():void {
  const revision = ++this.revision; this.contextChanged.next(); this.form.reset({email_consent:false}); this.success = false; this.submitting = false; this.error = ''; this.contextError = ''; this.campaignsData = null; this.imageFailed = false;
  if (!this.organization) { this.loading = false; this.contextError = 'Open this page from the organization’s Contact List link.'; return; }
  this.loading = true; const cached = this.common.campaignData;
  (cached?.organization_id === this.organization ? of(cached) : this.campaigns.getCampaigns(this.organization,false)).pipe(timeout(15000),takeUntil(this.contextChanged),takeUntil(this.destroyed)).subscribe({next:data => {
   if (revision !== this.revision) return; this.loading = false;
   if (!data || data.organization_id !== this.organization) { this.contextError = 'This organization could not be loaded. Please try again.'; return; }
   this.campaignsData = data; this.title.setTitle('Stay Connected | ' + (data.organization_display_name || 'GiveAnywhere'));
   this.meta.updateTag({property:'og:title',content:'Stay Connected With Us'});
   this.meta.updateTag({property:'og:image',content:this.imageUrl});
   this.meta.updateTag({property:'og:url',content:this.common.getTinyUrl(data.contact_list_short_code,environment.domain_url + this.router.url)});
  },error:()=>{if(revision===this.revision){this.loading=false;this.contextError='This organization could not be loaded. Please try again.';}}});
 }
 get imageUrl():string { return this.imageFailed ? '' : String(this.campaignsData?.selected_campaign?.image_url || this.campaignsData?.organization_logo || '').trim(); }
 invalid(name:string):boolean { const control=this.form.get(name);return !!control?.invalid && !!control.touched; }
 onSaveMailingList():void {
  if (this.submitting || this.success) return;
  this.form.markAllAsTouched(); this.error = '';
  if (this.form.invalid) { setTimeout(()=>document.querySelector<HTMLElement>('.subscription-form [aria-invalid="true"]')?.focus());return; }
  if (!this.subscriptionReady) { this.error='Online subscriptions are temporarily unavailable. Please check back soon.';return; }
  if (!this.organization || this.campaignsData?.organization_id !== this.organization) { this.error='The organization could not be verified. Reload this page and try again.';return; }
  const revision=this.revision; this.submitting=true;
  this.crm.saveCRMContact(this.organization,subscriptionPayload(this.organization,this.form.getRawValue())).pipe(timeout(20000),takeUntil(this.contextChanged),takeUntil(this.destroyed),finalize(()=>{if(revision===this.revision)this.submitting=false;})).subscribe({next:response=>{
   if(revision!==this.revision)return;
   if(response?.accepted===true){this.success=true;this.form.reset({email_consent:false});setTimeout(()=>document.getElementById('subscription-success')?.focus());}
   else this.error='We could not confirm your request. Please try again later.';
  },error:failure=>{if(revision===this.revision)this.error=failure?.name==='TimeoutError'?'Your request is taking longer than expected. You can retry safely.':'We could not submit your request. Please try again.';}});
 }
 ngOnDestroy():void {this.revision++;this.contextChanged.next();this.contextChanged.complete();this.destroyed.next();this.destroyed.complete();}
}
