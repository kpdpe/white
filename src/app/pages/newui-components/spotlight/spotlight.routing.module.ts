import { ModuleWithComponentFactories, ModuleWithProviders } from '@angular/core';
import { SpotlightModule } from './spotlight.module';
import { RouterModule, Routes } from '@angular/router';
import { SpotlightMainComponent } from './spotlight-main/spotlight-main.component';
import { SpotlightHomeComponent } from './spotlight-home/spotlight-home.component';

const routes: Routes = [
  {
    path: '',
    component: SpotlightMainComponent,
    children: [
      { path: '', component: SpotlightHomeComponent },
      { path: ':spotlightitemid', component: SpotlightHomeComponent },
    ]
  }
];

export const SpotlightRoutingModule: ModuleWithProviders<SpotlightModule> = RouterModule.forChild(routes);
