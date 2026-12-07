import { ModuleWithProviders } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { CampaignMainComponent } from './campaign-main/campaign-main.component';
import { CampaignModule } from './campaign.module';
import { CampaignComponent } from './campaign-landing-page/campaign.component';

const routes: Routes = [
  {
    path: '',
    component: CampaignMainComponent,
    children: [
      { path: '', component: CampaignComponent }
    ]
  }
];
export const CampaignRoutingModule : ModuleWithProviders<CampaignModule> = RouterModule.forChild(routes);
