import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class CommunityService {
  baseUrl = environment.baseUrl;
  constructor(private http: HttpClient) { }

  getCommunityMembers(organizationid: any, communityId: any): Observable<any> {
    return this.http.get(`${this.baseUrl}/organization/${organizationid}/community/${communityId}/member`).pipe(map(res => res));
  }

  getCommunityArtifacts(organizationid: any, communityId: any, type: any): Observable<any> {
    return this.http.get(`${this.baseUrl}/organization/${organizationid}/community/${communityId}/artifacts/${type}`).pipe(map(res => res));
  }

  getCommunityCampaignSpotlights(organizationid: any, communityId: any): Observable<any> {
    return this.http.get(`${this.baseUrl}/organization/${organizationid}/community/${communityId}/spotlights`).pipe(map(res => res));
  }
}