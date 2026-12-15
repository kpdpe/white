import { Component, OnInit } from '@angular/core';
import { CommonService } from '../../services/common.service';
import { CampaignService } from '../../services/campaign.service';
import { ActivatedRoute, Params, Router } from '@angular/router';

@Component({
  selector: 'app-about',
  templateUrl: './about.component.html',
  styleUrls: ['./about.component.css']
})
export class AboutComponent implements OnInit {
  orgAboutUs: any;
  loading = true;
  loadError = false;
  failedLogo = '';
  get logo(): string {
    const dashboard = this.common.campaignData;
    return dashboard?.organization_id === this.organizationid ? dashboard.organization_logo || '' : '';
  }
  get classification(): string {
    const types = this.orgAboutUs?.types;
    return Array.isArray(types) ? types.map(type => this.text(type?.category_name)).filter(Boolean).join(', ') : '';
  }
  text(value: unknown): string { return typeof value === 'string' ? value.trim() : ''; }
  get phone(): string { return this.text(this.orgAboutUs?.profile?.phone); }

  get website(): string {
    const value = this.text(this.orgAboutUs?.profile?.url);
    if (!value || /[\s\\]/.test(value)) return '';
    if (/^[a-z][a-z\d+.-]*:/i.test(value) && !/^https?:\/\//i.test(value)) return '';
    try {
      const url = new URL(/^https?:\/\//i.test(value) ? value : 'https://' + value);
      return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password && url.hostname.includes('.') ? url.href : '';
    } catch { return ''; }
  }

  get incorporationDate(): string {
    const value = this.orgAboutUs?.profile?.incorporation_date;
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return '';
    const date = new Date(value + 'T00:00:00Z');
    return !isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value && value <= new Date().toLocaleDateString('en-CA') ? value : '';
  }
  get incorporationDateLabel(): string {
    // Format from the date-only string parts so no timezone conversion can
    // shift the displayed day (GIVE-3085: April 12 was shown as April 11).
    const value = this.incorporationDate;
    if (!value) return '';
    const months = ['January','February','March','April','May','June','July','August','September','October','November','December'];
    const [year, month, day] = value.split('-').map(Number);
    return `${months[month - 1]} ${day}, ${year}`;
  }
  get yearsIncorporated(): number {
    const date = this.incorporationDate;
    if (!date) return 0;
    const today = new Date().toLocaleDateString('en-CA');
    return Number(today.slice(0,4)) - Number(date.slice(0,4)) - (today.slice(5) < date.slice(5) ? 1 : 0);
  }
  get registrationType(): string {
    const value = this.orgAboutUs?.profile?.registration_type;
    return typeof value === 'string' ? value.trim() : '';
  }
  organizationid: any;
  qrcode_id: any;

  constructor(private campaignService: CampaignService, public common: CommonService,
    private router: Router,
    private activatedRoute: ActivatedRoute) { }


  ngOnInit(): void {
    this.fetchandSetInfo();
    this.getAboutUs();
  }

  fetchandSetInfo() {
    this.activatedRoute.queryParams.subscribe(params => {
      this.qrcode_id = params['qrcode_id'] || localStorage.getItem('qrcode_id');
      this.organizationid = params['organizationid']
    })
  }

  getAboutUs() {
    if(!this.organizationid){this.loading=false;this.loadError=true;return;}
    this.loading=true;this.loadError=false;
    this.campaignService.getAboutUs(this.organizationid).subscribe({next:res=>{
      let profile:any={};
      try { profile=typeof res?.profile==='string' ? JSON.parse(res.profile) : (res?.profile || {}); } catch {}
      this.orgAboutUs=res ? {...res,profile} : null;this.loading=false;this.loadError=!res;
    },error:()=>{this.loading=false;this.loadError=true;}});
  }
}
