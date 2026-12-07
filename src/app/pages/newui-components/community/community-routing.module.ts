import { ModuleWithProviders } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { CommunityModule } from './community.module';
import { CommunityMainComponent } from './community-main/community-main.component';
import { CommunityHomeComponent } from './community-home/community-home.component';

const routes: Routes = [
  {
    path: '',
    component: CommunityMainComponent,
    children: [
      { path: '', component: CommunityHomeComponent },
      { path: ':communityid', component: CommunityHomeComponent },
    ]
  }
];

export const CommunityRoutingModule : ModuleWithProviders<CommunityModule> = RouterModule.forChild(routes);