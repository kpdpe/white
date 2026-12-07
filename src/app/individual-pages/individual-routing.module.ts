import { ModuleWithProviders, NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IndividualModule } from './individual.module';
import { RouterModule, Routes } from '@angular/router';
import { IndividualMainComponent } from './individual-main/individual-main.component';
import { SponsorshipPageComponent } from './sponsorship-page/sponsorship-page.component';

const routes: Routes = [
  {
    path: '',
    component: IndividualMainComponent,
    children: [
      { path: 'sponsor', component: SponsorshipPageComponent }
    ]
  }
];

export const IndividualRoutingModule: ModuleWithProviders<IndividualModule> = RouterModule.forChild(routes);
