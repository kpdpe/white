import { Component, Inject, OnDestroy, OnInit, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { NgxSpinnerService } from 'ngx-spinner';
import { combineLatest, EMPTY, from, of, Subject, Subscription, timer } from 'rxjs';
import { catchError, distinctUntilChanged, finalize, map, mergeMap, startWith, switchMap, timeout, toArray } from 'rxjs/operators';
import { CommonService } from '../../../services/common.service';
import { AuctionService } from '../../../services/auction.service';
import { auctionClosing, auctionStatus } from '../../../shared/channel-showcase/auction-presentation';
import { eventText, formatEventDate, validEventDate } from '../../newui-components/new-ui-events/event-presentation';
import { listingTimeZone } from '../../newui-components/new-ui-events/event-listing-presentation';
import { discoverItems, itemPresentation, ItemSort, marketplaceItems, MarketplaceItem } from './marketplace-presentation';

@Component({
  selector: 'app-itemdetail',
  templateUrl: './itemdetail.component.html',
  styleUrls: ['./itemdetail.component.css']
})
export class ItemdetailComponent implements OnInit, OnDestroy {
  organizationid = '';
  auctionId = '';
  fetchedParams: any = {};
  auctionData: any[] = [];
  selectedAuction: any = null;
  auctionItems: any[] = [];
  cards: MarketplaceItem[] = [];
  results: MarketplaceItem[] = [];
  search = '';
  category = '';
  sort: ItemSort = 'default';
  visibleCount = 12;
  readonly pageSize = 12;
  loading = true;
  loadError = '';
  bidsUnavailable = false;
  bidsLoading = false;
  status = '';
  private summaries = new Map<string, any>();
  private cachedOrganization = '';
  private cachedAuctions: any[] | null = null;
  private subscriptions = new Subscription();
  private reload = new Subject<void>();
  private crossedBoundaries = new Set<number>();
  private lastContext = '';
  private trackedContext = '';

  constructor(private auctionService: AuctionService, private activatedRoute: ActivatedRoute,
    private router: Router, public common: CommonService, private spinnerService: NgxSpinnerService,
    @Inject(PLATFORM_ID) private platformId: Object) {}

  ngOnInit(): void {
    const context = combineLatest([this.activatedRoute.params, this.activatedRoute.queryParams]).pipe(
      map(([params, query]) => ({ id: params['auctionid'] || '', query })),
      distinctUntilChanged((a, b) => a.id === b.id && JSON.stringify(a.query) === JSON.stringify(b.query))
    );
    this.subscriptions.add(combineLatest([context, this.reload.pipe(startWith(undefined))]).pipe(
      switchMap(([context]) => {
        this.organizationid = context.query['organizationid'] || '';
        this.auctionId = context.id;
        this.fetchedParams = context.query;
        const key = this.organizationid + ':' + this.auctionId;
        if (key !== this.lastContext) {
          this.resetFilters();
          this.crossedBoundaries.clear();
          this.lastContext = key;
        }
        this.loading = true;
        this.loadError = '';
        this.selectedAuction = null;
        this.auctionItems = [];
        this.auctionData = [];
        this.cards = [];
        this.results = [];
        this.summaries.clear();
        this.bidsUnavailable = false;
        this.bidsLoading = false;
        if (!this.organizationid) {
          this.loading = false;
          this.loadError = 'The auction link is missing organization information.';
          return EMPTY;
        }
        this.spinnerService.show();
        const auctions = this.cachedOrganization === this.organizationid && this.cachedAuctions
          ? of(this.cachedAuctions) : this.auctionService.getOrganizationAuction(this.organizationid);
        return auctions.pipe(
          timeout(15000),
          switchMap(rows => {
            if (!Array.isArray(rows)) throw new Error('Invalid auction response');
            this.cachedAuctions = rows;
            this.cachedOrganization = this.organizationid;
            this.auctionData = rows.filter(auction => auction?.event_id && auction.open === true);
            // A valid direct link stays selected, even after it ends. Discovery remains open-auction only.
            this.selectedAuction = this.auctionId ? rows.find(auction => auction.event_id === this.auctionId) : null;
            if (!this.auctionId && this.auctionData.length) {
              this.onAuctionChange(this.auctionData[0].event_id, true);
              return EMPTY;
            }
            if (!this.selectedAuction) {
              if (this.auctionId) this.loadError = 'This auction is unavailable. Choose another auction if one is listed.';
              return EMPTY;
            }
            if (!this.auctionData.some(auction => auction.event_id === this.auctionId)) {
              this.auctionData = [this.selectedAuction, ...this.auctionData];
            }
            this.common.showNavigationLink();
            this.trackVisit();
            return this.auctionService.getAuctionDetail(this.organizationid, this.auctionId).pipe(
              timeout(15000),
              switchMap(items => {
                if (!Array.isArray(items)) throw new Error('Invalid item response');
                this.auctionItems = marketplaceItems(items, this.auctionId, this.organizationid);
                this.updatePresentation();
                this.loading = false;
                this.spinnerService.hide();
                this.bidsLoading = this.auctionItems.some(item => item.silent !== true);
                // The complete item endpoint has no paging, search, or bid-summary batch contract.
                // Bound concurrency; never request or display silent bid summaries.
                return from(this.auctionItems.filter(item => item.silent !== true)).pipe(
                  mergeMap(item => this.auctionService.getAuctionItemBids(this.organizationid, this.auctionId, item.auction_item_id).pipe(
                    timeout(15000),
                    map(summary => ({ id: item.auction_item_id, summary })),
                    catchError(() => { this.bidsUnavailable = true; return of({ id: item.auction_item_id, summary: null }); })
                  ), 4),
                  toArray()
                );
              })
            );
          }),
          catchError(() => {
            this.auctionItems = [];
            this.cards = [];
            this.results = [];
            this.loadError = 'We couldn’t load the auction items. Please try again.';
            return EMPTY;
          }),
          finalize(() => { this.loading = false; this.bidsLoading = false; this.spinnerService.hide(); })
        );
      })
    ).subscribe(summaries => {
      this.summaries = new Map(summaries.map(entry => [entry.id, entry.summary]));
      this.updatePresentation();
    }));
    // Live countdowns must not keep Angular Universal's server render pending.
    if (isPlatformBrowser(this.platformId)) this.subscriptions.add(timer(1000, 1000).subscribe(() => {
      if (this.loading || this.bidsLoading || !this.selectedAuction || this.loadError) return;
      const now = Date.now();
      const boundaries = [this.selectedAuction.event_datetime, auctionClosing(this.selectedAuction),
        ...this.auctionItems.flatMap(item => [item.start_datetime, item.end_datetime])]
        .map(value => validEventDate(value)).filter(Boolean).map(value => Date.parse(value!));
      const crossed = boundaries.some(time => time <= now && time > now - 2000 && !this.crossedBoundaries.has(time));
      boundaries.filter(time => time <= now).forEach(time => this.crossedBoundaries.add(time));
      this.updatePresentation(now);
      if (crossed) this.retry(); // Refresh server data once when a displayed boundary passes.
    }));
  }

  private trackVisit(): void {
    const { emailid, actionid } = this.fetchedParams;
    const key = [this.organizationid, this.auctionId, emailid, actionid].join(':');
    if (!emailid || !actionid || key === this.trackedContext) return;
    this.trackedContext = key;
    this.subscriptions.add(this.common.updateActionTracking(this.organizationid, emailid, actionid, 'Auction-Detail')
      .subscribe({ error: () => {} }));
  }

  private updatePresentation(now = Date.now()): void {
    this.status = auctionStatus(this.selectedAuction, now);
    this.cards = this.auctionItems.map(item => itemPresentation(item, this.selectedAuction, this.summaries.get(item.auction_item_id), now));
    this.applyFilters(false);
  }
  get categories(): string[] { return [...new Set(this.cards.map(item => item.category).filter(Boolean))].sort(); }
  get visibleItems(): MarketplaceItem[] { return this.results.slice(0, this.visibleCount); }
  get hasDeadlines(): boolean { return this.cards.some(item => item.deadline !== null); }
  get hasPrices(): boolean { return this.cards.some(item => item.price !== null); }
  get description(): string { return eventText(this.selectedAuction?.description); }
  get supporting(): string { return eventText(this.common.campaignData?.organization_display_name); }
  get closes(): string { return this.displayDate(auctionClosing(this.selectedAuction)); }
  displayDate(value: any): string {
    if (!validEventDate(value)) return '';
    const zone = listingTimeZone(this.common.campaignData);
    return formatEventDate(value, zone, 'date') + ' · ' + formatEventDate(value, zone, 'time');
  }
  itemOpens(item: MarketplaceItem): string {
    return this.displayDate(item.record.start_datetime || this.selectedAuction?.event_datetime);
  }
  applyFilters(resetPage = true): void {
    if (resetPage) this.visibleCount = this.pageSize;
    this.results = discoverItems(this.cards, this.search, this.category, this.sort);
  }
  resetFilters(): void {
    this.search = ''; this.category = ''; this.sort = 'default';
    this.applyFilters();
  }
  loadMore(): void { this.visibleCount += this.pageSize; }
  retry(): void { this.cachedAuctions = null; this.reload.next(); }
  onAuctionChange(id: string, replaceUrl = false): void {
    if (!id || id === this.auctionId) return;
    void this.router.navigate(['/auction/auctionitems', id], { queryParams: this.fetchedParams, replaceUrl });
  }
  trackItem(_: number, item: MarketplaceItem): string { return item.id; }
  ngOnDestroy(): void { this.subscriptions.unsubscribe(); this.reload.complete(); this.spinnerService.hide(); }
}
