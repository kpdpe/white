import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map } from 'rxjs/operators';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Util } from '../_helpers/util';


@Injectable({
  providedIn: 'root'
})
export class EventService {

  baseUrl = environment.baseUrl;
  constructor(private http: HttpClient) { }

  getOrganizationEvents(organizationid: any): Observable<any> {
    return this.http.get(`${this.baseUrl}/organization/${organizationid}/tickets`).pipe(map(res => res));
  }

  getOrganizationEventTicketTypes(eventid: any): Observable<any> {
    //return ApiPath.getBaseUrl() + `ticket/event/${eventid}/tickettypes`;
    return this.http.get(`${this.baseUrl}/ticket/event/${eventid}/tickettypes`).pipe(map(res => res));
  }

  getCheckoutEventTicketTypes(organizationid: any, request: any): Observable<any> {
    return this.http.post(`${this.baseUrl}/ticket/event/checkout/items`, request).pipe(map(res => res));
  }

  checkout(organizationid: any, request: any): Observable<any> {
    return this.http.post(`${this.baseUrl}/ticket/event/checkout`, request).pipe(map(res => res));
  }

  getOrderDetails(orderId: any): Observable<any> {
    return this.http.get(`${this.baseUrl}/ticket/event/order/${orderId}`).pipe(map(res => res));
  }

  eventFields(eventid: any): Observable<any> {
    return this.http.get(`${this.baseUrl}/ticket/event/${eventid}/fields`).pipe(map(res => res));
  }

  ticketTypeFields(eventid: any, tickettypeid: any): Observable<any> {
    return this.http.get(`${this.baseUrl}/ticket/event/${eventid}/tickettypes/${tickettypeid}/fields`)
  }
}
