import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map } from 'rxjs/operators';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Util } from '../_helpers/util';

@Injectable({
  providedIn: 'root'
})
export class RaffleService {

  baseUrl = environment.baseUrl;
  constructor(private http: HttpClient) { }

  getOrganizationRaffles(organizationId: any): Observable<any> {
    //return this.http.get(`${this.baseUrl}/organization/${organizationId}/raffles`).pipe(map(res => res));
    return this.http.get(`${this.baseUrl}/organization/${organizationId}/raffles/open`).pipe(map(res => res));
  }
  getOrganizationRafflePrizes(organizationId: any, raffleId: any) {
    return this.http.get(`${this.baseUrl}/organization/${organizationId}/raffles/${raffleId}/prizes`).pipe(map(res => res));
  }
  checkout(organizationId: any, request: any): Observable<any> {
    return this.http.post(`${this.baseUrl}/organization/${organizationId}/raffles/orders`, request).pipe(map(res => res));
  }
  getOrderDetails(organizationId: any,orderId: any): Observable<any> {
    return this.http.get(`${this.baseUrl}/organization/${organizationId}/raffles/orders/${orderId}`).pipe(map(res => res));
  }

  getRaffleWinners(organizationId: any, raffleId: any): Observable<any> {
    return this.http.get(`${this.baseUrl}/organization/${organizationId}/raffles/${raffleId}/winners`).pipe(map(res => res));
  }
}
