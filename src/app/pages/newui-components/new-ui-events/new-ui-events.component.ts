import { sortListingEvents } from './event-listing-presentation';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Meta, Title } from '@angular/platform-browser';
import { BehaviorSubject, combineLatest, forkJoin, of, Subject } from 'rxjs';
import { catchError, switchMap, takeUntil } from 'rxjs/operators';
import { CommonService } from '../../../services/common.service';
import { EventService } from '../../../services/event.service';
import { environment } from '../../../../environments/environment';
import { eventLocation, eventSponsorshipSoldOut, filterEvents, hasEventSponsorship, publicUpcomingEvents } from './event-presentation';

@Component({
  selector: 'app-new-ui-events',
  templateUrl: './new-ui-events.component.html',
  styleUrls: ['./new-ui-events.component.css']
})
export class NewUiEventsComponent implements OnInit, OnDestroy {
  eventList: any[] = [];
  event: any = null;
  packages: any[] = [];
  fetchedParams: any = {};
  organizationid = '';
  search = '';
  location = '';
  currentPage = 1;
  readonly pageSize = 6;
  loading = true;
  error = '';
  packageError = false;
  isEmbedded = false;

  private readonly destroyed = new Subject<void>();
  private readonly reload = new BehaviorSubject<void>(undefined);

  constructor(private route: ActivatedRoute, private router: Router,
    private eventService: EventService, private common: CommonService,
    private title: Title, private meta: Meta) {}

  ngOnInit(): void {

    combineLatest([this.route.paramMap, this.route.queryParamMap, this.reload]).pipe(
      switchMap(([params, query]) => {
        this.fetchedParams = { ...this.route.snapshot.queryParams };
        this.organizationid = query.get('organizationid') || '';
        this.isEmbedded = query.get('embedded') === '1';
        this.loading = true;
        this.error = '';
        this.eventList = [];
        this.event = null;
        this.packages = [];
        this.packageError = false;
        this.resetFilters();
        if (!this.organizationid) {
          return of({ events: null, packages: [], eventId: params.get('eventid'), missingOrganization: true });
        }
        return forkJoin({
          events: this.eventService.getOrganizationEvents(this.organizationid).pipe(catchError(() => of(null))),
          packages: this.common.getOrganizationSponsorshipPackages(this.organizationid).pipe(catchError(() => of(null))),
          eventId: of(params.get('eventid')), missingOrganization: of(false)
        });
      }), takeUntil(this.destroyed)
    ).subscribe(result => {
      this.loading = false;
      if (!Array.isArray(result.events)) {
        this.error = result.missingOrganization ? 'Open Events from your organization’s page.' : 'We couldn’t load events. Please try again.';
        return;
      }
      this.eventList = publicUpcomingEvents(result.events);
      this.packages = Array.isArray(result.packages) ? result.packages : [];
      this.packageError = result.packages === null;
      // Keep the existing selected event / first API record fallback, without a new persisted featured flag.
      this.event = this.eventList.find(item => item.event_id === result.eventId) || this.eventList[0] || null;
      if (this.event) {
        if (result.eventId !== this.event.event_id) {
          this.router.navigate(['/event', this.event.event_id], { queryParams: this.fetchedParams,
            replaceUrl: true });
        }
        this.common.showNavigationLink();
        this.common.setEventNavigationLinkData(true, ['/event', this.event.event_id], this.fetchedParams);
        this.setMetadata();
        if (this.fetchedParams.emailid && this.fetchedParams.actionid) {
          this.common.updateActionTracking(this.organizationid, this.fetchedParams.emailid,
            this.fetchedParams.actionid, 'Events-Dashboard').pipe(takeUntil(this.destroyed)).subscribe({ error: () => {} });
        }
      }
    });
  }

  retry(): void {
    // Re-enter the same stream without changing the public route or tracking parameters.
    this.reload.next();
  }

  get locations(): string[] {
    return [...new Set(this.eventList.map(eventLocation).filter(Boolean))].sort();
  }

  get filteredEvents(): any[] {
    return sortListingEvents(filterEvents(this.eventList.filter(item => item.event_id !== this.event?.event_id), this.search, this.location));
  }

  get pageEvents(): any[] { return this.filteredEvents.slice((this.currentPage - 1) * this.pageSize, this.currentPage * this.pageSize); }
  get pageCount(): number { return Math.ceil(this.filteredEvents.length / this.pageSize); }
  get resultStart(): number { return this.filteredEvents.length ? (this.currentPage - 1) * this.pageSize + 1 : 0; }
  get resultEnd(): number { return Math.min(this.currentPage * this.pageSize, this.filteredEvents.length); }
  sponsorship(event: any): boolean { return hasEventSponsorship(event.event_id, this.packages); }
  sponsorshipSoldOut(event: any): boolean { return !this.packageError && eventSponsorshipSoldOut(event.event_id, this.packages); }
  trackEvent(_index: number, event: any): string { return event.event_id; }
  filterChanged(): void { this.currentPage = 1; }
  resetFilters(): void { this.search = ''; this.location = ''; this.filterChanged(); }
  changePage(page: number): void {
    if (page < 1 || page > this.pageCount) return;
    this.currentPage = page;
  }

  private setMetadata(): void {
    const url = this.common.getTinyUrl(this.event.tiny_url_code, environment.domain_url +
      this.router.serializeUrl(this.router.createUrlTree(['/event', this.event.event_id], { queryParams: this.fetchedParams })));
    this.title.setTitle(this.event.name || 'Events');
    const description = (this.event.description || '').slice(0, 160);
    this.meta.updateTag({ name: 'description', content: description });
    for (const [property, content] of Object.entries({ 'og:title': this.event.name || 'Events', 'og:description': description,
      'og:image': this.event.image_url || '', 'og:url': url, 'og:type': 'website', 'og:image:width': '1200', 'og:image:height': '630', 'fb:app_id': '818089353281779' })) {
      this.meta.updateTag({ property, content: String(content) });
    }
    for (const [name, content] of Object.entries({ 'twitter:card': 'summary_large_image', 'twitter:title': this.event.name || 'Events',
      'twitter:description': description, 'twitter:image': this.event.image_url || '' })) this.meta.updateTag({ name, content: String(content) });
  }

  ngOnDestroy(): void { this.destroyed.next(); this.destroyed.complete(); this.reload.complete(); }
}
