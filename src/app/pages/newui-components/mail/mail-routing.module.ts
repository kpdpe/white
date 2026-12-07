import { ModuleWithProviders, NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { MailHomeComponent } from './mail-home/mail-home.component';
import { MailMainComponent } from './mail-main/mail-main.component';
import { MailModule } from './mail.module';

const routes: Routes = [
  {
    path: '',
    component: MailMainComponent,
    children: [
      { path: '', component: MailHomeComponent },
    ]
  }
];

export const MailRoutingModule: ModuleWithProviders<MailModule> = RouterModule.forChild(routes);

