import { AbstractControl, ValidationErrors } from '@angular/forms';
/** DEV/PROD Lambda v53 and trusted Gateway mapping verified 2026-10-17. */
export const PUBLIC_SUBSCRIPTION_READY = true;
export function trimmedEmail(control: AbstractControl): ValidationErrors | null {
 const value = String(control.value || '').trim();
 return !value ? {required:true} : /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) && value.length <= 254 ? null : {email:true};
}
export function phoneValue(value: unknown): string { return String(value || '').replace(/\D/g,''); }
export function optionalPhone(control: AbstractControl): ValidationErrors | null {
 const value = String(control.value || '').trim();
 return !value || (/^[\d\s()+.-]+$/.test(value) && phoneValue(value).length === 10) ? null : {phone:true};
}
export function subscriptionPayload(organization: string, value: any): any {
 const donor: any = {organization_id:organization,email:String(value.email || '').trim(),email_optin:true,phone_optin:false,sms_optin:false,mail_optin:false};
 for (const [target,source] of [['first_name','first_name'],['last_name','last_name'],['postal_code','zip_code']]) {
  const text = String(value[source] || '').trim(); if (text) donor[target] = text;
 }
 const phone = phoneValue(value.phone); if (phone) donor.phone = phone;
 return {account_id:organization,owner_account_id:organization,donor_contact:donor};
}
