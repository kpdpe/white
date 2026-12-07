import { Component, ElementRef, NgZone, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { DomSanitizer, Meta, SafeResourceUrl, Title } from '@angular/platform-browser';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject, combineLatest, from, of } from 'rxjs';
import { catchError, mergeMap, takeUntil, tap, timeout } from 'rxjs/operators';
import { CommonService } from '../../../../services/common.service';
import { CommunityService } from '../../../../services/community.service';
import { CampaignService } from '../../../../services/campaign.service';
import { environment } from '../../../../../environments/environment';
import * as L from 'leaflet';
import { eventText } from '../../new-ui-events/event-presentation';
import { CommunityLocation, communityDescription, communityLocations, matchingLocations, communityVideo, publicSpotlights, eligibleCommunityCampaign } from './community-presentation';

@Component({selector:'app-community-home',templateUrl:'./community-home.component.html',styleUrls:['../../../../shared/channel-showcase/channel-showcase.component.css','./community-home.component.css']})
export class CommunityHomeComponent implements OnInit, OnDestroy {
  campaignsData: any; community: any; communityData: any[] = []; query: any = {}; organization = ''; requestedId = '';
  loading = false; error = ''; tab: 'about' | 'locations' = 'about'; expanded = false;
  locations: CommunityLocation[] = []; search = ''; selectedId = ''; locationsLoading = false; locationsError = '';
  campaignSpotlights: any[] = []; spotlightMeterData: Record<string, any> = {}; supportLoading = false; supportError = '';
  bulletinImageData: any[] = []; bulletinVideosData: any[] = []; mediaFilter: 'all' | 'photos' | 'videos' = 'all';
  mediaError = ''; video: SafeResourceUrl | null = null; videoUrl: string | null = null;
  mapError = ''; tileError = false; imageFailures = new Set<string>();
  readonly text = eventText; readonly describe = communityDescription;
  private destroyed = new Subject<void>(); private reloaded = new Subject<void>(); private detailsReloaded = new Subject<void>();
  private revision = 0; private detailsRevision = 0; private canvas?: HTMLElement; private map?: L.Map;
  private markers = new Map<string, L.Marker>(); private markerLayer?: L.FeatureGroup;
  private pendingFit = false; private resize?: ResizeObserver; private mapTimer?: ReturnType<typeof setTimeout>;
  @ViewChild('mapCanvas') set mapCanvas(ref: ElementRef<HTMLElement> | undefined) {
    this.canvas = ref?.nativeElement; if (!ref) this.destroyMap(); else this.scheduleMap();
  }
  constructor(private route: ActivatedRoute, private common: CommonService, private meta: Meta, private router: Router,
    private title: Title, private sanitizer: DomSanitizer, private communities: CommunityService, private campaigns: CampaignService, private zone: NgZone) {}
  ngOnInit(): void {
    combineLatest([this.route.queryParams,this.route.params,this.route.fragment]).pipe(takeUntil(this.destroyed)).subscribe(([query,params,fragment]) => {
      const changed = this.organization !== eventText(query.organizationid);
      this.query = query; this.organization = eventText(query.organizationid); this.requestedId = params.communityid;
      this.tab = ['memberslocations','memberslocations-tab'].includes((fragment || '').toLowerCase()) ? 'locations' : 'about';
      if (changed || (!this.campaignsData && !this.loading)) this.load(); else this.selectCommunity();
      if (this.tab === 'about') this.video = null;
      this.scheduleMap();
    });
  }
  load(force = false): void {
    const revision = ++this.revision; this.reloaded.next(); this.detailsReloaded.next(); this.detailsRevision++;
    this.community = null; this.communityData = []; this.campaignsData = null; this.error = ''; this.destroyMap();
    if (!this.organization) { this.loading = false; this.error = 'Open Community from your organization’s link.'; return; }
    this.loading = true;
    const cached = this.common.campaignData;
    const request = !force && cached?.organization_id === this.organization ? of(cached) : this.campaigns.getCampaigns(this.organization,false);
    request.pipe(timeout(20000),takeUntil(this.reloaded),takeUntil(this.destroyed)).subscribe({next: data => {
      if (revision !== this.revision) return;
      this.loading = false;
      if (!data || !Array.isArray(data.communities) || (data.organization_id && data.organization_id !== this.organization)) { this.error = 'Community could not be loaded. Please try again.'; return; }
      this.campaignsData = data;
      this.communityData = data.communities.filter((record: any) => record?.community_id && !['inactive','deleted'].includes(eventText(record.status_state).toLowerCase()));
      this.selectCommunity();
    },error: () => { if (revision === this.revision) { this.loading = false; this.error = 'Community could not be loaded. Please try again.'; } }});
  }
  private selectCommunity(): void {
    const record = this.communityData.find(item => item.community_id === this.requestedId) || this.communityData[0];
    if (!record) return;
    if (this.community?.community_id !== record.community_id) {
      this.detailsReloaded.next(); this.detailsRevision++; this.community = record; this.expanded = false; this.video = null;
      this.videoUrl = communityVideo(record.video_url); this.search = ''; this.selectedId = ''; this.locations = [];
      this.clearMarkers(); this.mapError = ''; this.tileError = false; this.imageFailures.clear(); this.common.showNavigationLink();
      this.common.setCommunityNavigationLinkData(true,['/community',record.community_id],this.query);
      this.loadLocations(); this.loadSupport(); this.loadMedia();
    }
    this.setMetadata();
    if (record.community_id !== this.requestedId) this.router.navigate(['/community',record.community_id],{queryParams:this.query,fragment:this.tab === 'locations' ? 'membersLocations' : undefined,replaceUrl:true});
  }
  setTab(tab: 'about' | 'locations'): void {
    this.tab = tab; if (tab === 'about') this.video = null;
    this.router.navigate([], {relativeTo:this.route,queryParams:this.query,fragment:tab === 'locations' ? 'membersLocations' : 'aboutCommunity'});
    this.scheduleMap();
  }
  tabKey(event: KeyboardEvent): void {
    if (!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
    event.preventDefault(); const tab = event.key === 'Home' ? 'about' : event.key === 'End' ? 'locations' : this.tab === 'about' ? 'locations' : 'about';
    this.setTab(tab); document.getElementById(tab === 'about' ? 'aboutCommunity-tab' : 'membersLocations-tab')?.focus();
  }
  get description(): string { return communityDescription(this.community?.description); }
  get preview(): string { return this.expanded || this.description.length <= 350 ? this.description : this.description.slice(0,350) + '…'; }
  exploreCampaigns(): void { document.getElementById('community-support')?.scrollIntoView({behavior:'smooth',block:'start'}); }
  toggleVideo(): void { this.video = !this.video && this.videoUrl ? this.sanitizer.bypassSecurityTrustResourceUrl(this.videoUrl) : null; }
  get visibleLocations(): CommunityLocation[] { return matchingLocations(this.locations,this.search); }
  get mappedCount(): number { return this.visibleLocations.filter(record => record.coordinates).length; }
  get selectedLocation(): CommunityLocation | undefined { return this.locations.find(record => record.id === this.selectedId); }
  loadLocations(): void {
    if (!this.community) return; const revision = this.detailsRevision;
    this.locationsLoading = true; this.locationsError = '';
    this.communities.getCommunityMembers(this.organization,this.community.community_id).pipe(timeout(15000),takeUntil(this.detailsReloaded),takeUntil(this.reloaded),takeUntil(this.destroyed)).subscribe({next: response => {
      if (revision !== this.detailsRevision) return;
      try { this.locations = communityLocations(response,this.community.community_id); }
      catch { this.locationsError = 'Locations could not be loaded. Please try again.'; this.locations = []; }
      this.locationsLoading = false; this.clearMarkers(); this.filterLocations();
    },error: () => { if (revision === this.detailsRevision) { this.locationsLoading = false; this.locationsError = 'Locations could not be loaded. Please try again.'; } }});
  }
  filterLocations(): void {
    if (!this.visibleLocations.some(record => record.id === this.selectedId)) { this.selectedId = ''; this.map?.closePopup(); }
    if (this.map) { this.syncMarkers(false); this.pendingFit = true; } this.scheduleMap();
  }
  clearSearch(): void { this.search = ''; this.filterLocations(); }
  selectLocation(record: CommunityLocation, fromMarker = false): void {
    this.selectedId = record.id; this.updateMarkerSelection(); const marker = this.markers.get(record.id);
    if (marker && this.map && record.coordinates) { if (!fromMarker) this.map.setView(record.coordinates,Math.min(14,Math.max(10,this.map.getZoom()))); marker.openPopup(); }
    else this.map?.closePopup();
    if (fromMarker) document.getElementById('location-' + record.id)?.scrollIntoView({behavior:'smooth',block:'nearest'});
  }
  memberQuery(record: CommunityLocation): any { return {organizationid:record.record.organization_id}; }
  private scheduleMap(): void {
    if (this.mapTimer) clearTimeout(this.mapTimer);
    if (this.tab !== 'locations') return;
    this.mapTimer = setTimeout(() => { this.mapTimer = undefined; if (this.tab === 'locations') this.ensureMap(); },0);
  }
  private ensureMap(): void {
    if (!this.canvas || !this.mappedCount || this.mapError) return;
    if (this.map) { this.map.invalidateSize(); if (this.pendingFit) { this.fitLocations(); this.pendingFit = false; } return; }
    try {
      this.zone.runOutsideAngular(() => {
        this.map = L.map(this.canvas!,{center:[20,0],zoom:2});
        this.markerLayer = L.featureGroup().addTo(this.map);
        L.tileLayer('https://{s}.tile.openstreetmap.fr/osmfr/{z}/{x}/{y}.png',{attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'})
          .on('tileerror',() => this.zone.run(() => { this.tileError = true; })).addTo(this.map);
        if (typeof ResizeObserver !== 'undefined') { this.resize = new ResizeObserver(() => { this.map?.invalidateSize(); if (this.tab === 'locations') this.fitLocations(); }); this.resize.observe(this.canvas!); }
        this.syncMarkers(true); this.pendingFit = false;
      });
    } catch { this.destroyMap(); this.mapError = 'The map could not load. You can still explore every location in the list.'; }
  }
  retryMap(): void { this.destroyMap(); this.mapError = ''; this.tileError = false; this.scheduleMap(); }
  private markerIcon(selected: boolean): L.Icon {
    return L.icon({iconUrl:'assets/images/favicon.webp',iconSize:[32,32],iconAnchor:[16,32],popupAnchor:[0,-32],className:selected ? 'community-marker is-selected' : 'community-marker'});
  }
  private syncMarkers(fit: boolean): void {
    if (!this.map || !this.markerLayer) return;
    const visible = new Set(this.visibleLocations.map(record => record.id));
    this.markers.forEach((marker,id) => { if (!visible.has(id)) this.markerLayer!.removeLayer(marker); });
    for (const record of this.visibleLocations) {
      if (!record.coordinates) continue;
      let marker = this.markers.get(record.id);
      if (!marker) {
        const popup = document.createElement('div'), name = document.createElement('strong'), address = document.createElement('p');
        name.textContent = record.name; address.textContent = record.address; popup.append(name,address);
        marker = L.marker(record.coordinates,{icon:this.markerIcon(record.id === this.selectedId),keyboard:true,title:record.name,alt:record.name}).bindPopup(popup);
        marker.on('click',() => this.zone.run(() => this.selectLocation(record,true)));
        this.markers.set(record.id,marker);
      }
      if (!this.markerLayer.hasLayer(marker)) this.markerLayer.addLayer(marker);
    }
    this.updateMarkerSelection(); if (fit) this.fitLocations();
  }
  fitLocations(): void {
    if (!this.map || !this.markerLayer) return;
    this.map.closePopup(); this.map.stop(); const bounds = this.markerLayer.getBounds();
    if (bounds.isValid()) this.map.fitBounds(bounds,{padding:[36,36],maxZoom:13});
  }
  private updateMarkerSelection(): void { this.markers.forEach((marker,id) => { marker.setIcon(this.markerIcon(id === this.selectedId)); marker.setZIndexOffset(id === this.selectedId ? 1000 : 0); }); }
  private clearMarkers(): void { this.map?.closePopup(); this.markers.forEach(marker => marker.off()); this.markerLayer?.clearLayers(); this.markers.clear(); }
  private destroyMap(): void { this.resize?.disconnect(); this.resize = undefined; this.clearMarkers(); this.map?.off(); this.map?.remove(); this.map = undefined; this.markerLayer = undefined; }
  campaignForMeter(item: any): any {
    return this.spotlightMeterData?.[item.campaign_id] || (this.campaignsData?.open_campaigns || []).find((campaign: any) => item.campaign_id && campaign.qrcode_id === item.campaign_id) ||
      (typeof item.show_details === 'boolean' ? {...item,campaign:item.campaign_name,gifts:item.donation_count ?? item.gifts} : null);
  }
  get supportingCampaigns(): any[] { return this.campaignSpotlights.filter(item => eligibleCommunityCampaign(this.campaignForMeter(item))); }
  loadSupport(): void {
    if (!this.community) return; const revision = this.detailsRevision;
    this.campaignSpotlights = []; this.spotlightMeterData = {}; this.supportLoading = true; this.supportError = '';
    this.communities.getCommunityCampaignSpotlights(this.organization,this.community.community_id).pipe(timeout(15000),takeUntil(this.detailsReloaded),takeUntil(this.reloaded),takeUntil(this.destroyed)).subscribe({next: response => {
      if (revision !== this.detailsRevision) return;
      try { this.campaignSpotlights = publicSpotlights(response,this.community.community_id); }
      catch { this.supportLoading = false; this.supportError = 'Campaigns could not be loaded. Please try again.'; return; }
      const missing = [...new Set<string>(this.campaignSpotlights.filter(item => !this.campaignForMeter(item)?.qrcode_id).map(item => item.campaign_id))];
      from(missing).pipe(mergeMap(id => this.campaigns.getCampaignInfo(id).pipe(timeout(15000),tap(info => {
        if (revision === this.detailsRevision && info?.qrcode_id === id) this.spotlightMeterData[id] = info;
      }),catchError(() => { if (revision === this.detailsRevision) this.supportError = 'Some campaigns could not be verified. Please try again.'; return of(null); })),3),takeUntil(this.detailsReloaded),takeUntil(this.reloaded),takeUntil(this.destroyed)).subscribe({complete: () => { if (revision === this.detailsRevision) this.supportLoading = false; }});
    },error: () => { if (revision === this.detailsRevision) { this.supportLoading = false; this.supportError = 'Campaigns could not be loaded. Please try again.'; } }});
  }
  campaignUrl(item: any): string {
    const raw = eventText(item.learn_more_url);
    if (raw) { try { const url = new URL(raw); if (url.protocol === 'https:' && !url.username && !url.password) return url.href; } catch { if (/^[A-Za-z0-9_-]+$/.test(raw)) return this.common.getTinyUrl(raw,''); } }
    const info = this.campaignForMeter(item), owner = eventText(info?.owner_id) || eventText(item.organization_id);
    return owner ? environment.domain_url + '/campaign?organizationid=' + encodeURIComponent(owner) + '&qrcode_id=' + encodeURIComponent(item.campaign_id) : '';
  }
  campaignStatus(item: any): string { const state = eventText(this.campaignForMeter(item)?.status_state); return state.toLowerCase() === 'running' ? 'Open' : state ? state[0].toUpperCase() + state.slice(1) : ''; }
  loadMedia(): void {
    const revision = this.detailsRevision; this.bulletinImageData = []; this.bulletinVideosData = []; this.mediaError = '';
    for (const type of ['bulletin_image','bulletin_video']) this.communities.getCommunityArtifacts(this.organization,this.community.community_id,type)
      .pipe(timeout(15000),takeUntil(this.detailsReloaded),takeUntil(this.reloaded),takeUntil(this.destroyed)).subscribe({next: response => {
        if (revision !== this.detailsRevision) return;
        if (!Array.isArray(response)) { this.mediaError = 'Some community media could not be loaded.'; return; }
        if (type === 'bulletin_image') this.bulletinImageData = response.filter(item => eventText(item?.artifact_url));
        else this.bulletinVideosData = response.map(item => ({...item,embed:communityVideo(item?.artifact_url)})).filter(item => item.embed).map(item => ({...item,video_url_safe:this.sanitizer.bypassSecurityTrustResourceUrl(item.embed)}));
      },error: () => { if (revision === this.detailsRevision) this.mediaError = 'Some community media could not be loaded.'; }});
  }
  image(record: any, field = 'image_url'): string { const url = eventText(record?.[field]); return this.imageFailures.has(url) ? '' : url; }
  imageFailed(record: any, field = 'image_url'): void { this.imageFailures.add(eventText(record?.[field])); }
  trackLocation(_index: number, record: CommunityLocation): string { return record.id; }
  trackCampaign(_index: number, record: any): string { return record.spotlight_item_id || record.campaign_id; }
  private setMetadata(): void {
    this.title.setTitle(eventText(this.community.name) || 'Community');
    for (const [property,content] of Object.entries({'og:title':eventText(this.community.name),'og:description':this.description.slice(0,160),'og:image':eventText(this.community.image_url),'og:type':'website','og:url':environment.domain_url + this.router.serializeUrl(this.router.createUrlTree(['/community',this.community.community_id],{queryParams:this.query}))})) this.meta.updateTag({property,content});
  }
  ngOnDestroy(): void { this.revision++; this.detailsRevision++; if (this.mapTimer) clearTimeout(this.mapTimer); this.destroyMap(); this.detailsReloaded.next(); this.detailsReloaded.complete(); this.reloaded.next(); this.reloaded.complete(); this.destroyed.next(); this.destroyed.complete(); }
}
