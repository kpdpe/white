import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Subject, Subscription } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { NgxSpinnerService } from 'ngx-spinner';
import { CommonService } from '../../../services/common.service';
import { EventService } from '../../../services/event.service';
import { environment } from '../../../../environments/environment';
import { eventAddress, eventTimeZone, formatEventDate, validEventDate } from '../../newui-components/new-ui-events/event-presentation';
import { eventCalendar, isPaidOrder, purchasedPrice, safeDocumentUrl, ticketDocuments } from './order-confirmation.helpers';

@Component({ selector: 'app-event-order-confirmation', templateUrl: './event-order-confirmation.component.html', styleUrls: ['./event-order-confirmation.component.css'] })
export class EventOrderConfirmationComponent implements OnInit, OnDestroy {
  fetchedParams: any = {}; orderId = ''; organizationid = ''; orderDetails: any;
  loading = true; orderLoadError = false; copyMessage = ''; showCopyFallback = false;
  showTickets = false; showSponsorship = false; showSharing = false;
  sponsorshipPackage: any; sponsorshipEvent: any;
  private destroyed = new Subject<void>(); private orderRequest?: Subscription;
  private enrichment = new Subscription();
  readonly website = 'https://' + environment.website_domain + '.com';
  readonly getPrice = purchasedPrice; readonly getEventAddress = eventAddress;
  constructor(private route: ActivatedRoute, public common: CommonService, private eventService: EventService, private spinnerService: NgxSpinnerService) {}
  ngOnInit(): void {
    this.route.queryParams.pipe(takeUntil(this.destroyed)).subscribe(params => { this.fetchedParams = params; this.organizationid = params.organizationid || ''; });
    this.route.params.pipe(takeUntil(this.destroyed)).subscribe(params => { this.orderId = params.orderid || ''; this.getOrderDeatils(); });
    if (this.fetchedParams.emailid && this.fetchedParams.actionid) this.common.updateActionTracking(this.organizationid, this.fetchedParams.emailid, this.fetchedParams.actionid, 'Search-Event-Order').pipe(takeUntil(this.destroyed)).subscribe({ error: () => {} });
  }
  get order(): any { return this.orderDetails?.order; }
  get paid(): boolean { return isPaidOrder(this.order); }
  get items(): any[] { return this.orderDetails?.purchased_items || []; }
  get sponsor(): any { return this.order?.sponsorship_purchase; }
  get isAuctionSponsorship(): boolean {
    return this.route.snapshot.data?.channel === 'auction' ||
      this.sponsor?.event_type === 'auction' || this.sponsorshipPackage?.event_type === 'auction';
  }
  get channelPath(): string { return this.isAuctionSponsorship ? '/auction' : '/event'; }
  get channelName(): string { return this.isAuctionSponsorship ? 'Auctions' : 'Events'; }
  get backLabel(): string { return this.isAuctionSponsorship ? 'Back to auctions' : 'Back to events'; }
  get orderNumber(): string { return this.order?.order_number || this.order?.ticket_order_number || this.orderId; }
  get documents(): { name: string; url: string }[] { return this.paid ? ticketDocuments(this.items) : []; }
  get organizationParams(): any { return { organizationid: this.organizationid || this.orderDetails?.owner_id }; }
  get events(): any[] {
    const found = this.items.map(item => item.ticket_event).filter(Boolean);
    if (this.sponsorshipEvent && !this.isAuctionSponsorship) found.push(this.sponsorshipEvent);
    return found.filter((event, index) => event.event_id && found.findIndex(other => other.event_id === event.event_id) === index);
  }
  get calendarEvents(): any[] { return this.events.filter(event => validEventDate(event.event_datetime)); }
  get sponsorManageUrl(): string | null { return this.paid ? safeDocumentUrl(this.order?.sponsor_logo_manage_url) : null; }
  formatOrderDate(value: any): string { const zone = eventTimeZone(this.common.campaignData); return validEventDate(value) ? formatEventDate(value, zone, 'date') + ' at ' + formatEventDate(value, zone, 'time') : ''; }
  getOrderDeatils(): void {
    this.orderRequest?.unsubscribe(); this.enrichment.unsubscribe(); this.enrichment = new Subscription();
    this.orderDetails = null; this.sponsorshipPackage = null; this.sponsorshipEvent = null; this.orderLoadError = false; this.loading = true;
    this.showTickets = this.showSponsorship = this.showSharing = false;
    if (!this.orderId) { this.loading = false; this.orderLoadError = true; return; }
    this.spinnerService.show();
    this.orderRequest = this.eventService.getOrderDetails(this.orderId).subscribe({ next: response => {
      this.loading = false; this.spinnerService.hide();
      if (!response?.order) { this.orderLoadError = true; return; }
      this.orderDetails = response;
      const org = response.owner_id || this.organizationid;
      if (this.sponsor && org) {
        this.enrichment.add(this.common.getOrganizationSponsorshipPackages(org).subscribe({ next: (packages: any[]) => this.sponsorshipPackage = (packages || []).find(pkg => String(pkg.sponsorship_package_id || pkg.id || pkg.package_id) === String(this.sponsor.sponsorship_package_id)), error: () => {} }));
        if (!this.isAuctionSponsorship) this.enrichment.add(this.eventService.getOrganizationEvents(org).subscribe({ next: (events: any[]) => this.sponsorshipEvent = (events || []).find(event => event.event_id === this.sponsor.event_id), error: () => {} }));
      }
    }, error: () => { this.loading = false; this.orderLoadError = true; this.spinnerService.hide(); } });
  }
  async copyOrderNumber(): Promise<void> {
    try { await navigator.clipboard.writeText(this.orderNumber); this.copyMessage = 'Order number copied.'; this.showCopyFallback = false; }
    catch { this.showCopyFallback = true; this.copyMessage = 'Select and copy the order number below.'; }
  }
  downloadCalendar(): void {
    if (!this.calendarEvents.length) return;
    const url = URL.createObjectURL(new Blob([eventCalendar(this.calendarEvents)], { type: 'text/calendar;charset=utf-8' }));
    const link = document.createElement('a'); link.href = url; link.download = 'giveanywhere-events.ics'; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  ngOnDestroy(): void { this.orderRequest?.unsubscribe(); this.enrichment.unsubscribe(); this.destroyed.next(); this.destroyed.complete(); this.spinnerService.hide(); }
}
