import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class ClassService {

  baseUrl = environment.baseUrl;
  constructor(private http: HttpClient) { }

  getOrganizationClasses(organizationid: any): Observable<any> {
    return this.http.get(`${this.baseUrl}/organization/${organizationid}/classes`).pipe(map(res => res));
  }

  getOrganizationClass(organizationid: any, classid: any): Observable<any> {
    return this.http.get(`${this.baseUrl}/organization/${organizationid}/classes/${classid}`).pipe(map(res => res));
  }

  checkout(organizationid: any, request: any): Observable<any> {
    return this.http.post(`${this.baseUrl}/classes/checkout`, request).pipe(map(res => res));
  }

  getSignupOrderDetails(organizationid: any,orderId: any): Observable<any> {
    return this.http.get(`${this.baseUrl}/organization/${organizationid}/classes/orders/${orderId}`).pipe(map(res => res));
  }

  getSearchSignupOrderDetails(organizationid: any,orderId: any): Observable<any> {
    return this.http.get(`${this.baseUrl}/organization/${organizationid}/classes/orders/${orderId}/info`).pipe(map(res => res));
  }

  getAttendees(organizationid: any,classId: any,request: any): Observable<any> {
    return this.http.post(`${this.baseUrl}/organization/${organizationid}/classes/${classId}/attendees`, request).pipe(map(res => res));
  }

  getAvailability(organizationid: any,classId: any,request: any): Observable<any> {
    return this.http.post(`${this.baseUrl}/organization/${organizationid}/classes/${classId}/availability`, request).pipe(map(res => res));
  }

  getSchedule(organizationid: any,classId: any,request: any): Observable<any> {
    return this.http.post(`${this.baseUrl}/organization/${organizationid}/classes/${classId}/schedule`, request).pipe(map(res => res));
  }

  classFields(organizationid: any, classid: any): Observable<any> {
    return this.http.get(`${this.baseUrl}/organization/${organizationid}/classes/${classid}/fields`).pipe(map(res => res));
  }
}
