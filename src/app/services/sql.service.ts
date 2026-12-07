import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { catchError, lastValueFrom, map, Observable, of, switchMap } from 'rxjs';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class SqlService {

  baseUrl = environment.baseUrl;
 
  constructor(private http: HttpClient) { }


  // api call for postgress

  getQueryResult(data: any): Observable<any> {
    return this.http.post(`${this.baseUrl}/data/sql/trigger`, data).pipe(
      switchMap((response: any) => {
        if (response) {
          // return this.getExecuteQuery(response);
          return of(response).pipe(switchMap(() => this.getExecuteQuery(response)));
        }
        else {
          return of(response);
        }


      }),
      catchError(error => {
        console.error('Error:', error);
        // Return an empty array in case of error
        throw error;
      })
    );
  }

  getExecuteQuery(key: string): Observable<any> {
    return this.http.get(`${this.baseUrl}/data/sql/${key}/result`).pipe(
      switchMap((response: any) => {
        //if (response && (response?.execution_status == "completed" || response?.execution_status == "failed")) {
        if (response && response?.execution_status == "running") {
          return of(response).pipe(switchMap(() => this.getExecuteQuery(key)));
          //return of(response).pipe(delay(1000), switchMap(() => this.getExecuteQuery(key)));        

        }
        else {
          return of(response);
        }
      }),
      catchError(error => {

        throw error;
      })
    );
  }



  async getQueryResultAsync(data: any): Promise<any> {

    let response: any = await lastValueFrom(this.http.post(`${this.baseUrl}/data/sql/trigger`, data));
    if (response) {
      // return this.getExecuteQuery(response);
      //return of(response).pipe(switchMap(() => this.getExecuteQuery1(response)));
      return await this.getExecuteQueryAsync(response);
    }
    else {
      return response;
    }
  }

  async getExecuteQueryAsync(key: string): Promise<any> {
    let response: any = await lastValueFrom(this.http.get(`${this.baseUrl}/data/sql/${key}/result`));
    if (response && response?.execution_status == "running") {
      //return of(response).pipe(switchMap(() => this.getExecuteQuery(key)));
      //return of(response).pipe(delay(1000), switchMap(() => this.getExecuteQuery(key)));        
      response = await this.getExecuteQueryAsync(key);

    }
    else {
      return response;
    }
  }
}
