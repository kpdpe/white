import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AboutComponent } from './pages/about/about.component';
import { PrivacyPolicyComponent } from './pages/privacy-policy/privacy-policy.component';
import { DataDeletionPolicyComponent } from './pages/data-deletion-policy/data-deletion-policy.component';
import { TermsOfServiceComponent } from './pages/terms-of-service/terms-of-service.component';
import { HomeComponent } from './pages/newui-components/home/home.component';
import { MainLayoutComponent } from './components/main-layout/main-layout.component';


const routes: Routes = [
  {
    path: '',
    component: MainLayoutComponent,
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'campaign' },
      { path: 'giveanywhere', redirectTo: 'campaign' },
      { path: 'home', component: HomeComponent },
      { path: 'aboutus', component: AboutComponent },
      { path: 'checkout/payment/:channel/:orderid', loadComponent: () => import('./shared/order-payment/channel-payment.component').then(m => m.ChannelPaymentComponent) },
      { path: 'campaign', loadChildren: () => import('./pages/newui-components/campaign/campaign.module').then(m => m.CampaignModule) },
      // { path: 'giveanywhere', loadChildren: () => import('./pages/newui-components/campaign/campaign.module').then(m => m.CampaignModule) },
      { path: 'shop', loadChildren: () => import('./pages/newui-components/new-ui-shop/shop.module').then(m => m.ShopModule) },
      { path: 'event', loadChildren: () => import('./pages/newui-components/new-ui-events/event.module').then(m => m.EventModule) },
      { path: 'auction', loadChildren: () => import('./pages/newui-components/new-ui-auctions/auctions.module').then(m => m.AuctionsModule) },
      { path: 'raffle', loadChildren: () => import('./pages/newui-components/new-ui-raffle/raffle.module').then(m => m.RaffleModule) },
      { path: 'contact', loadChildren: () => import('./pages/newui-components/mail/mail.module').then(m => m.MailModule) },
      { path: 'community', loadChildren: () => import('./pages/newui-components/community/community.module').then(m => m.CommunityModule) },
      { path: 'referral', loadChildren: () => import('./pages/newui-components/referral/referral.module').then(m => m.ReferralModule) },
      { path: 'spotlight', loadChildren: () => import('./pages/newui-components/spotlight/spotlight.module').then(m => m.SpotlightModule) },
      { path: 'class', loadChildren: () => import('./pages/newui-components/new-ui-class/class.module').then(m => m.ClassModule) },
      { path: 'team', loadChildren: () => import('./pages/newui-components/teams/teams.module').then(m => m.TeamsModule) },

      { path: 'individual', loadChildren: () => import('./individual-pages/individual.module').then(m => m.IndividualModule) },
    ]
  },

  { path: 'privacypolicy', component: PrivacyPolicyComponent },
  { path: 'datadeletionpolicy', component: DataDeletionPolicyComponent },
  { path: 'termsofservice', component: TermsOfServiceComponent },
];


@NgModule({
  imports: [RouterModule.forRoot(routes, {
    initialNavigation: 'enabledBlocking',scrollPositionRestoration: 'enabled'
  })],
  exports: [RouterModule]
})
export class AppRoutingModule { }
