import { ModuleWithProviders, NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { TeamsMainComponent } from './teams-main/teams-main.component';
import { TeamsDashboardComponent } from './teams-dashboard/teams-dashboard.component';
import { TeamsModule } from './teams.module';

const routes: Routes = [{
  path: '',
  component: TeamsMainComponent,
  children: [
  //  { path: ':teamid', component: TeamsDashboardComponent },
    { path: '', component: TeamsDashboardComponent },
  ]
}];

export const TeamsRoutingModule: ModuleWithProviders<TeamsModule> = RouterModule.forChild(routes);
