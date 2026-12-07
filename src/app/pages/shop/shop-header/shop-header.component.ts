import { HttpParams } from '@angular/common/http';
import { Component, Input, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AutoCompleteComponent, FilteringEventArgs, SelectEventArgs } from '@syncfusion/ej2-angular-dropdowns';
import { EmitType } from '@syncfusion/ej2-base';
import { CommonService } from '../../../services/common.service';
import { StoreService } from '../../../services/store.service';
import { map, Observable, Observer, of } from 'rxjs';
import { Query, DataManager, WebApiAdaptor } from '@syncfusion/ej2-data';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';

@Component({
  selector: 'app-shop-header',
  templateUrl: './shop-header.component.html',
  styleUrls: ['./shop-header.component.css']
})
export class ShopHeaderComponent implements OnInit, OnDestroy {
  @Input() campaignsData: any;
  fetchedParams: any;
  qrcode_id: any;
  organizationid: any;
  storeItems: Observable<any>;
  minLength = 3;
  storeItemsData: any = [];
  constructor(private storeService: StoreService, public common: CommonService
    , private route: ActivatedRoute, private router: Router
    , private modalService: NgbModal) {
    this.route.queryParams.subscribe((params: any) => {
      this.fetchedParams = params;
      if (params.qrcode_id) {
        this.qrcode_id = params.qrcode_id;
      }
      if (params.organizationid) {
        this.organizationid = params.organizationid;
      }
    });


  }
  ngOnDestroy(): void {

  }
  ngOnInit(): void {

  }

  onSearchClick(content: any) {
    this.openSearchModal(content);
  }

  openSearchModal(content: any) {
    this.modalService.open(content, { centered: true, backdrop: 'static', keyboard: false, ariaLabelledBy: 'modal-basic-title' }).result.then(
      (result) => {
        
      },
      (reason) => {

      },
    );

  }

  //public getData(remote: AutoCompleteComponent, text: string) {
  //  let request: any = {
  //    search_phrase: text.trim()
  //  }
  //  let params = new HttpParams().set('text', text);
  //  this.storeService.getOrganizationStoreItemBySearch(this.organizationid, request)
  //  //return this.http.get('https://services.odata.org/V4/Northwind/Northwind.svc/Customers', { params: params })
  //    .pipe(map(data => {
  //      remote.hidePopup();
  //      setTimeout(() => remote.showPopup(), 500);
  //      return ((<any>data));
  //    }));
  //}

  public onFiltering: EmitType<FilteringEventArgs> = (e: FilteringEventArgs, remote: AutoCompleteComponent) => {

    if (e.text.length >= this.minLength) {
      //this.storeItems = this.getStoreItems(remote, e.text);
      this.getStoreItems(remote, e.text);
      e.preventDefaultAction = true;
    }
    else {
      e.cancel = true;
    }
  }

  

  public getStoreItems(remote: AutoCompleteComponent, searchText: any) {

    let request: any = {
      search_phrase: searchText.trim()
    }
    this.storeService.getOrganizationStoreItemBySearch(this.organizationid, request).subscribe(data => {
      remote.hidePopup();
      setTimeout(() => remote.showPopup(), 500);

      this.storeItems = of(data);

    });
  }

  public getAllStoreItems(e: FilteringEventArgs) {
    this.storeService.getAllOrganizationStoresItems(this.organizationid).subscribe(data => {
      this.storeItemsData = data;
      this.filterSearch(e);
    });
  }

  public onSelect(args: SelectEventArgs): void {
    let item: any = args.itemData
    this.router.navigate(['/shop/products', item.storefront_id, 'detail', item.storefront_item_id], {
      queryParams: this.fetchedParams
    })
    args.cancel = true;
    this.modalService.dismissAll();
   
  }
  public suggestionCount: number = 5;
  public query: Query = new Query().select(['storefront_item_id', 'name']);

  // maps the remote data column to fields property
  public remoteFields: Object = { value: 'name' };

  // set the placeholder to AutoComplete input element
  public remoteWaterMark: string = 'Search product';



  public onSearchFilter: EmitType<FilteringEventArgs> = (e: FilteringEventArgs) => {

    //frame the query based on search string with filter type.
    if (this.storeItemsData.length > 0) {
      this.filterSearch(e);

    }
    else {
      this.getAllStoreItems(e);
    }


  };

  filterSearch(e: FilteringEventArgs) {
    let query = new Query();
    query = (e.text != "") ? query.where("name", "Contains", e.text, true) : query;
    //pass the filter data source, filter query to updateData method.
    e.updateData(this.storeItemsData, query);
  }

  onSearchSelect(args: SelectEventArgs): void {
  }

}
