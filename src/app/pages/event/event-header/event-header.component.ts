import { Component, Input, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
// import { AutoCompleteComponent, FilteringEventArgs, SelectEventArgs } from '@syncfusion/ej2-angular-dropdowns';
// import { EmitType } from '@syncfusion/ej2-base';
import { CommonService } from '../../../services/common.service';
import { StoreService } from '../../../services/store.service';
// import { map, Observable, Observer, of } from 'rxjs';
// import { Query, DataManager, WebApiAdaptor } from '@syncfusion/ej2-data';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';

@Component({
  selector: 'app-event-header',
  templateUrl: './event-header.component.html',
  styleUrls: ['./event-header.component.css']
})
export class EventHeaderComponent implements OnInit, OnDestroy {
  @Input() campaignsData: any;
  fetchedParams: any;
  qrcode_id: any;
  organizationid: any;
 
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
  
}
