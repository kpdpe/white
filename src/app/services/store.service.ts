import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map } from 'rxjs/operators';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { normalizePodCountry, parsePodOptions, PodOptions } from './print-on-demand';
import { Util } from '../_helpers/util';

@Injectable({
  providedIn: 'root'
})
export class StoreService {
  baseUrl = environment.baseUrl;
  constructor(private http: HttpClient) { }

  getOrganizationStores(organizationid :any): Observable<any> {
    return this.http.get(`${this.baseUrl}/organization/${organizationid}/stores`).pipe(map(res => res));
  }

  getOrganizationStoresItems(organizationid :any,storeId: any): Observable<any> {
    /* return this.http.get(`${this.baseUrl}/store/${storeId}/items`).pipe(map(res => res));*/
    //return this.http.get(`${this.baseUrl}/organizationid/${organizationid}/storeitems/${storeId}`).pipe(map(res => res));
    return this.http.get(`${this.baseUrl}/organization/${organizationid}/storeitems/store/${storeId}`).pipe(map(res => res));
  }

  getOrganizationStoreItemDetails(organizationid: any, storeItemId: any): Observable<any> {
    return this.http.get(`${this.baseUrl}/organization/${organizationid}/storeitems/${storeItemId}`).pipe(map(res => res));
  }

  getPrintOnDemandOptions(organizationId: string, itemId: string, countryCode: string): Observable<PodOptions> {
    const country = normalizePodCountry(countryCode);
    return this.http.get(this.baseUrl + '/organization/' + encodeURIComponent(organizationId) +
      '/storeitems/' + encodeURIComponent(itemId) + '/print-on-demand-options?country_code=' + encodeURIComponent(country))
      .pipe(map(result => parsePodOptions(result, itemId, country)));
  }

  getStoreDetail(organizationid: any, storeId: any): Observable<any> {
    return this.http.get(`${this.baseUrl}/organization/${organizationid}/stores/${storeId}`).pipe(map(res => res));
  }

  getOrganizationStoreItemBySearch(organizationid: any, request: any): Observable<any> {
    return this.http.post(`${this.baseUrl}/organization/${organizationid}/storeitems/searchbyname`, request).pipe(map(res => res));
  }

  getAllOrganizationStoresItems(organizationid: any): Observable<any> {    
    return this.http.get(`${this.baseUrl}/organization/${organizationid}/storeitems`).pipe(map(res => res));
  }

  getCheckoutStoresItems(organizationid: any, request :any): Observable<any> {    
    return this.http.post(`${this.baseUrl}/store/checkout/items`, request).pipe(map(res => res));
  }

  checkout(organizationid: any, request: any): Observable<any> {    
    return this.http.post(`${this.baseUrl}/store/checkout`, request).pipe(map(res => res));
  }
  getOrderDetails(orderId: any): Observable<any> {    
    return this.http.get(`${this.baseUrl}/store/order/${orderId}`).pipe(map(res => res));
  }
  //getOrderDetails(organizationid: any, orderId: any): Observable<any> {
  //  return this.http.get(`${this.baseUrl}/organization/${organizationid}/storeorders/${orderId}`).pipe(map(res => res));
  //}
  getOrders(orderId: any): Observable<any> {
    //const storedJson = localStorage.getItem('account');
    //if (storedJson !== null) {
    // let accountJson = storedJson;
    //  let account = JSON.parse(atob(accountJson));
    //  let header = Util.getHttpHeaders(account.token.value);
    //  return this.http.get(`${this.baseUrl}/store/orders`, { headers: header }).pipe(map(res => res));
    //}
    //return null;

   
    return this.http.get(`${this.baseUrl}/storeorders`).pipe(map(res => res));
  }
}
