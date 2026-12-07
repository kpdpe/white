import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class AuctionService {

  baseUrl = environment.baseUrl;
  constructor(private http: HttpClient) { }

  getOrganizationAuction(organizationid :any): Observable<any> {
    return this.http.get(`${this.baseUrl}/organization/${organizationid}/auctions`).pipe(map(res => res));
  }

  getAuctionDetail(organizationid :any,auctionId: any): Observable<any> {
    return this.http.get(`${this.baseUrl}/organization/${organizationid}/auctions/${auctionId}/items`).pipe(map(res => res));
  }
  getAuctionBidDetail(organizationid :any,auctionId: any, itemId: any): Observable<any> {
    return this.http.get(`${this.baseUrl}/organization/${organizationid}/auctions/${auctionId}/items/${itemId}`).pipe(map(res => res));
  }

  getAuctionItemBids(organizationid : any, auctionId: any, itemId: any) : Observable<any>{
    return this.http.get(`${this.baseUrl}/organization/${organizationid}/auctions/${auctionId}/items/${itemId}/bids`).pipe(map(res => res));
  }

  postAuctionItem(organizationid : any, auctionId : any, itemId : any, checkoutData: any) : Observable<any>{
    return this.http.post(`${this.baseUrl}/organization/${organizationid}/auctions/${auctionId}/items/${itemId}`, checkoutData).pipe(map(res => res));
  }

}
