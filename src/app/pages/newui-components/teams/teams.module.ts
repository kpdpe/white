import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TeamsRoutingModule } from './teams-routing.module';
import { TeamsMainComponent } from './teams-main/teams-main.component';
import { TeamsDashboardComponent } from './teams-dashboard/teams-dashboard.component';
import { SharedModule } from '../../../shared/shared.module';


@NgModule({
  declarations: [
    TeamsMainComponent,
    TeamsDashboardComponent
  ],
  imports: [
    CommonModule,
    SharedModule,
    TeamsRoutingModule
  ]
})
export class TeamsModule { }
