import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { map } from 'rxjs/operators';
import { Observable, retry, throwError, timer } from 'rxjs';
import { environment } from '../../environments/environment';

@Injectable()
export class CampaignService {
  baseUrl = environment.baseUrl;

  constructor(private http: HttpClient) { }

  private retryDashboard() {
    // Retry only transient failures on this read-only dashboard request.
    return retry({ count: 2, delay: (error, attempt) =>
      [0, 408, 502, 503, 504].includes(error?.status)
        ? timer(attempt * 1000) : throwError(() => error) });
  }

  public getCampaigns(data: string, isQrId: boolean): Observable<any> {
    //
     if (isQrId) {
       return this.http.get(`${this.baseUrl}/qrcode/${data}/dashboard/info`).pipe(this.retryDashboard());
     } else {
      return this.http.get(`${this.baseUrl}/organization/${data}/dashboard/info`).pipe(this.retryDashboard());
     }
  }

  public getIndividualCampaigns(data: string, isQrId: boolean): Observable<any> {
    if (isQrId) {
      return this.http.get(`${this.baseUrl}/qrcode/${data}/dashboard/info`).pipe(this.retryDashboard());
    } else {
      return this.http.get(`${this.baseUrl}/individual/${data}/dashboard/info`).pipe(map(res => res));
    }
  }

  public getQRCodeURL(qrId: any): Observable<any> {
    return this.http.get(`${this.baseUrl}/qrcode/${qrId}/url`).pipe(map(res => res));
  }

  public getAboutUs(orgId: any): Observable<any> {
    return this.http.get(`${this.baseUrl}/organization/${orgId}/aboutus`).pipe(map(res => res));
  }

  public getBulletinImage(orgId: any): Observable<any> {
    return this.http.get(`${this.baseUrl}/organization/${orgId}/bulletin/images`).pipe(map(res => res));
  }

  public getBulletinVideos(orgId: any): Observable<any> {
    return this.http.get(`${this.baseUrl}/organization/${orgId}/bulletin/videos`).pipe(map(res => res));
  }
  public getCampaignUpdates(campaignId: any): Observable<any> {
    return this.http.get(`${this.baseUrl}/campaign/${campaignId}/updates`).pipe(map(res => res));
  }

  public getCampaignInfo(qrId: any): Observable<any> {
    return this.http.get(`${this.baseUrl}/campaign/${qrId}/info`).pipe(map(res => res));
  }
}
