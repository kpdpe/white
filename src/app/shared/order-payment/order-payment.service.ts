import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
@Injectable({providedIn:'root'})
export class OrderPaymentService {
 private base=environment.baseUrl.replace(/\/$/,'');
 constructor(private http:HttpClient){}
 fees(organizationId:string, transactionType:number){return this.http.get<any>(this.base+'/organization/'+encodeURIComponent(organizationId)+'/coverfees/'+transactionType);}
 wallet(accountId:string){return this.http.post<any>(this.base+'/'+encodeURIComponent(accountId)+'/wallet',{account_id:accountId,get_wallet_content:{get_charge_cards:true,get_bank_accounts:false}});}
 pay(body:any){return this.http.post<any>(this.base+'/give/onetime',body);}
}
