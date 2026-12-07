import { ModuleWithProviders, NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReferralModule } from './referral.module';
import { RouterModule, Routes } from '@angular/router';
import { ReferralMainComponent } from './referral-main/referral-main.component';
import { ReferralHomeComponent } from './referral-home/referral-home.component';

const routes: Routes = [
  {
    path: '',
    component: ReferralMainComponent,
    children: [
      { path: '', component: ReferralHomeComponent }
    ]
  }
];

export const ReferralRoutingModule: ModuleWithProviders<ReferralModule> = RouterModule.forChild(routes);
