import { ModuleWithProviders, NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { NewUiHomeComponent } from './new-ui-home.component';
import { HomeModule } from './home.module';
import { HomeMainComponent } from './home-main/home-main.component';

const routes: Routes = [
  {
    path: '',
    component: HomeMainComponent,
    children: [
      // { path: '', redirectTo: 'home', pathMatch: 'full' },
      { path: '', component: NewUiHomeComponent },
    ]
  }
];

// @NgModule({
//     imports: [RouterModule.forChild(routes)],
//     exports: [RouterModule]
// })
// export class HomeRoutingModule { }

export const HomeRoutingModule: ModuleWithProviders<HomeModule> = RouterModule.forChild(routes);
