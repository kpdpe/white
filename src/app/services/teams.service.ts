import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class TeamsService {

  baseUrl = environment.baseUrl;
  constructor(private http: HttpClient) { }

  getCampaignTeamDashboardInfo(campaignId: any, teamid: any): Observable<any> {
    return this.http.get(`${this.baseUrl}/campaign/${campaignId}/teams/${teamid}/dashboard/info`).pipe(map(res => res));
  }
}
