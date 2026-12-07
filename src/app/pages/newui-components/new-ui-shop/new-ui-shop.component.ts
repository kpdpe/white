import { descriptionPreview } from '../../../shared/channel-detail/description-preview';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject, combineLatest, from, of } from 'rxjs';
import { catchError, mergeMap, takeUntil, tap, timeout } from 'rxjs/operators';
import { StoreService } from '../../../services/store.service';
import { CommonService } from '../../../services/common.service';
import { environment } from '../../../../environments/environment';
import { ProductPreview, storeProductPreviews, storeText } from './store-listing-presentation';

interface StoreCatalog { state: 'loading' | 'loaded' | 'error'; products: ProductPreview[]; }
@Component({
  selector: 'app-new-ui-shop',
  templateUrl: './new-ui-shop.component.html',
  styleUrls: ['../../../shared/channel-showcase/public-tile-header.css', '../../../shared/channel-showcase/channel-showcase.component.css', './new-ui-shop.component.css', '../../../shared/public-featured/public-featured.css', '../../../shared/channel-detail/channel-detail-layout.css', '../../../shared/channel-showcase/showcase-detail-alignment.css']
})
export class NewUiShopComponent implements OnInit, OnDestroy {
 get highlights() {
  const items: {label:string;icon:string}[]=[];
  const catalog=this.catalogs[this.store?.storefront_id];
  if(catalog?.state==='loaded' && catalog.products.length){
   items.push({label:catalog.products.length+' '+(catalog.products.length===1?'Product':'Products'),icon:'bi-bag-heart'});
   if(catalog.products.every(product=>product.item.require_shipping_address===true))items.push({label:'Shipping address required',icon:'bi-truck'});
  }
  const cause=storeText(this.store?.campaign);
  if(cause)items.push({label:'Supporting '+cause,icon:'bi-heart'});
  return items;
 }

  storeList: any[] = [];
  store: any;
  catalogs: Record<string, StoreCatalog> = {};
  query: any = {};
  organization = '';
  loading = false;
  error = '';
  search = '';
  campaign = '';
  page = 1;
  readonly pageSize = 3;
  embedded = false;
  expanded = false;
  details = false;
  imageFailures = new Set<string>();
  readonly text = (value:unknown) => storeText(typeof value==='string' ? value.replace(/<br\s*\/?\s*>|<\/p>|<\/div>/gi,'\n') : value);
  private destroyed = new Subject<void>();
  private reloaded = new Subject<void>();
  private revision = 0;
  private requestedId = '';
  private tracked = new Set<string>();

  constructor(private route: ActivatedRoute, private router: Router, private stores: StoreService,
    private common: CommonService, private title: Title, private meta: Meta) {}

  ngOnInit(): void {
    combineLatest([this.route.queryParams, this.route.params, this.route.fragment]).pipe(takeUntil(this.destroyed)).subscribe(([query, params, fragment]) => {
      const organization = storeText(query.organizationid), changed = organization !== this.organization;
      this.query = query; this.organization = organization; this.requestedId = params.storeid;
      this.embedded = query.embedded === '1'; this.details = fragment === 'store-details';
      if (changed || (!this.storeList.length && !this.loading)) this.load();
      else this.select();
    });
  }

  load(): void {
    const revision = ++this.revision;
    this.reloaded.next(); this.storeList = []; this.store = null; this.catalogs = {}; this.imageFailures.clear();
    this.error = ''; this.page = 1; this.search = ''; this.campaign = '';
    if (!this.organization) { this.loading = false; this.error = 'Open Stores from your organization’s link.'; return; }
    this.loading = true;
    this.stores.getOrganizationStores(this.organization).pipe(timeout(20000), takeUntil(this.reloaded), takeUntil(this.destroyed)).subscribe({
      next: response => {
        if (revision !== this.revision) return;
        if (!Array.isArray(response?.storefronts)) { this.loading = false; this.error = 'Stores could not be loaded. Please try again.'; return; }
        this.loading = false;
        this.storeList = response.storefronts.filter((record: any) => record?.storefront_id && record.open === true);
        this.select();
      },
      error: () => { if (revision === this.revision) { this.loading = false; this.error = 'Stores could not be loaded. Please try again.'; } }
    });
  }

  select(): void {
    const record = this.storeList.find(item => item.storefront_id === this.requestedId) || this.storeList[0];
    if (!record) return;
    if (this.store?.storefront_id !== record.storefront_id) { this.store = record; this.expanded = false; this.page = 1; this.common.showNavigationLink(); }
    this.updateMetadata(record);
    const trackingKey = JSON.stringify([this.organization, record.storefront_id, this.query.emailid, this.query.actionid]);
    if (this.query.emailid && this.query.actionid && !this.tracked.has(trackingKey)) {
      this.tracked.add(trackingKey);
      this.common.updateActionTracking(this.organization, this.query.emailid, this.query.actionid, 'Store-Dashboard')
        .pipe(takeUntil(this.reloaded), takeUntil(this.destroyed)).subscribe({ error: () => {} });
    }
    if (this.requestedId !== record.storefront_id) this.router.navigate(['/shop', record.storefront_id], { queryParams: this.query, replaceUrl: true });
    this.loadVisibleProducts();
  }

  loadVisibleProducts(): void {
    const records = [this.store, ...(this.embedded ? [] : this.cards)].filter(record => record && !this.catalogs[record.storefront_id]);
    const revision = this.revision;
    for (const record of records) this.catalogs[record.storefront_id] = { state: 'loading', products: [] };
    from(records).pipe(mergeMap(record => this.stores.getOrganizationStoresItems(this.organization, record.storefront_id).pipe(
      timeout(15000), tap(response => {
        if (revision === this.revision) this.catalogs[record.storefront_id] = { state: 'loaded', products: storeProductPreviews(response) };
      }), catchError(() => {
        if (revision === this.revision) this.catalogs[record.storefront_id] = { state: 'error', products: [] };
        return of(null);
      })
    ), 3), takeUntil(this.reloaded), takeUntil(this.destroyed)).subscribe();
  }
  retryProducts(record: any): void { delete this.catalogs[record.storefront_id]; this.loadVisibleProducts(); }
  canShop(record: any): boolean { return this.catalogs[record.storefront_id]?.products.some(product => product.purchasable) === true; }
  canBrowse(record: any): boolean { return !!this.catalogs[record.storefront_id]?.products.some(product => !['Out of stock', 'Unavailable'].includes(product.status)); }
  catalogMessage(record: any): string {
    const catalog = this.catalogs[record.storefront_id];
    if (!catalog || catalog.state === 'loading') return 'Loading products…';
    if (catalog.state === 'error') return 'Products could not be loaded.';
    if (!catalog.products.length) return 'No products are listed in this store right now.';
    if (!this.canBrowse(record)) return 'Products are currently unavailable.';
    if (!this.canShop(record)) return 'Check product options and availability before purchasing.';
    return '';
  }
  get featuredProducts(): ProductPreview[] { return this.catalogs[this.store?.storefront_id]?.products.slice(0, 3) || []; }
  get descriptionPreview(): string { const value = storeText(this.store?.description); return this.expanded || value.length <= 200 ? value : descriptionPreview(value, 200) + '…'; }
  get campaigns(): string[] { return [...new Set(this.storeList.map(record => storeText(record.campaign)).filter(Boolean))].sort(); }
  get results(): any[] {
    const search = this.search.trim().toLowerCase();
    return this.storeList.filter(record => record.storefront_id !== this.store?.storefront_id &&
      (!this.campaign || storeText(record.campaign) === this.campaign) &&
      [record.name, record.description].some(value => storeText(value).toLowerCase().includes(search)));
  }
  get cards(): any[] { return this.results.slice((this.page - 1) * this.pageSize, this.page * this.pageSize); }
  get pages(): number { return Math.max(1, Math.ceil(this.results.length / this.pageSize)); }
  get firstResult(): number { return this.results.length ? (this.page - 1) * this.pageSize + 1 : 0; }
  get lastResult(): number { return Math.min(this.page * this.pageSize, this.results.length); }
  filterChanged(): void { this.page = 1; this.loadVisibleProducts(); }
  clearFilters(): void { this.search = ''; this.campaign = ''; this.filterChanged(); }
  changePage(page: number): void { this.page = Math.max(1, Math.min(this.pages, page)); this.loadVisibleProducts(); }
  image(record: any): string { const url = storeText(record?.image_url); return this.imageFailures.has(url) ? '' : url; }
  imageFailed(record: any): void { this.imageFailures.add(storeText(record?.image_url)); }
  trackStore(_index: number, record: any): string { return record.storefront_id; }
  trackProduct(_index: number, product: ProductPreview): string { return product.item.storefront_item_id; }
  private updateMetadata(record: any): void {
    const title = storeText(record.name) || 'Stores', description = storeText(record.description).slice(0, 160);
    const path = this.router.serializeUrl(this.router.createUrlTree(['/shop', record.storefront_id], { queryParams: this.query }));
    const url = this.common.getTinyUrl(record.tiny_url_code, environment.domain_url + path);
    this.title.setTitle(title);
    for (const [property, content] of Object.entries({ 'og:title': title, 'og:description': description, 'og:image': storeText(record.image_url), 'og:url': url, 'og:type': 'website' })) this.meta.updateTag({ property, content });
    for (const [name, content] of Object.entries({ description, 'twitter:card': 'summary_large_image', 'twitter:title': title, 'twitter:description': description, 'twitter:image': storeText(record.image_url) })) this.meta.updateTag({ name, content });
  }
  ngOnDestroy(): void { ++this.revision; this.reloaded.next(); this.reloaded.complete(); this.destroyed.next(); this.destroyed.complete(); }
}
