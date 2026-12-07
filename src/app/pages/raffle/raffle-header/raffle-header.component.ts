import { Component, EventEmitter, Input, OnDestroy, OnInit, Output } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { EmitType } from '@syncfusion/ej2-base';
import { CommonService } from '../../../services/common.service';
import { StoreService } from '../../../services/store.service';

import { Query, DataManager, WebApiAdaptor } from '@syncfusion/ej2-data';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';

@Component({
  selector: 'app-raffle-header',
  templateUrl: './raffle-header.component.html',
  styleUrls: ['./raffle-header.component.css']
})
export class RaffleHeaderComponent {
  @Input() campaignsData: any;
  @Input() banner_url: any;
  @Input() banner_title: any;
  @Input() raffleId: any;
  @Input() showSubHeader: boolean=false;
  @Input() showRaffleDropDown: boolean = false;
  @Input() raffleList: any = false;
  raffleDropDownFields: Object = { text: 'name', value: 'event_id' };
  @Output() raffleChangeEvent = new EventEmitter<any>();
  fetchedParams: any;
  qrcode_id: any;
  organizationid: any;
  emailId: any;
  actionId: any;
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
      if (params.emailid){
        this.emailId = params.emailid;
      }
      if (params.actionid){
        this.actionId = params.actionid;
      }
    });


  }
  ngOnDestroy(): void {

  }
  ngOnInit(): void {

  }

  getUrlParam(param: string): string | null {
    return this.route.snapshot.queryParamMap.get(param);
  }

  onRaffleChange(args: any): void {
    this.raffleChangeEvent.next(args.value)
    //this.getRaffleDetail(args.value);
    //this.router.navigate(['/raffle', args.value, 'detail'], { queryParams: this.fetchedParams });
  }
}
