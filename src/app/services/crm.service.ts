import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class CrmService {
  baseUrl = environment.baseUrl;
  constructor(private http: HttpClient) { }

  saveCRMContact(organizationid: any, request: any): Observable<any> {
    return this.http.post(`${this.baseUrl}/organization/${organizationid}/mailinglist`, request).pipe(map(res => res));
  }

  addCRMContactInContactGroup(organizationid: any, contactid: any, request: any): Observable<any> {
    return this.http.post(`${this.baseUrl}/organization/${organizationid}/mailinglist/${contactid}/groups`, request).pipe(map(res => res));
  }
}
