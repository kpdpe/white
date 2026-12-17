import { CheckoutContactComponent } from './order-payment/checkout-contact.component';
import { BalancedDescriptionComponent } from './channel-detail/balanced-description.component';
import { ChannelDetailLayoutComponent } from './channel-detail/channel-detail-layout.component';
import { ChannelHighlightsComponent } from './channel-detail/channel-highlights.component';
import { ChannelActionPanelComponent } from './channel-detail/channel-action-panel.component';
import { ChannelQrAccessComponent } from './channel-detail/channel-qr-access.component';
import { OrderSummaryComponent } from './order-payment/order-summary.component';
import { ChannelOrderDetailComponent } from './channel-order-detail/channel-order-detail.component';
import { OrderPaymentComponent } from './order-payment/order-payment.component';
import { ChannelBannerIdentityComponent } from '../components/channel-banner-identity/channel-banner-identity.component';
import { EventMetadataComponent } from '../pages/newui-components/new-ui-events/event-metadata.component';
import { EventPurchaseHeaderComponent } from './event-purchase-header.component';
import { SponsorshipContactComponent } from './sponsorship-contact.component';
// shared.module.ts
import { CUSTOM_ELEMENTS_SCHEMA, NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClientModule } from '@angular/common/http';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
// import { ButtonModule } from '@syncfusion/ej2-angular-buttons';
import { CarouselModule, SidebarModule } from '@syncfusion/ej2-angular-navigations';
import { DropDownListModule, AutoCompleteModule, MultiSelectAllModule } from '@syncfusion/ej2-angular-dropdowns';
// import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { NgxSpinnerModule } from 'ngx-spinner';
import { TooltipModule } from '@syncfusion/ej2-angular-popups';
import { NumericTextBoxModule, TextBoxModule, MaskedTextBoxModule } from '@syncfusion/ej2-angular-inputs';
import { NgbModule } from '@ng-bootstrap/ng-bootstrap';
import { SlickCarouselModule } from 'ngx-slick-carousel';
import { ReadMoreComponent } from '../read-more/read-more.component';
import { ToastMessage, HandleErrors } from '../_helpers/commonfunction';
import { AccountService } from '../services/account.service';
import { CampaignService } from '../services/campaign.service';
import { FacebookService } from '../services/facebook.service';
import { RouterModule } from '@angular/router';
import { SafePipe } from '../_helpers/pipes.component';
import { ProgressBarModule } from '@syncfusion/ej2-angular-progressbar';
import { CircularGaugeModule } from '@syncfusion/ej2-angular-circulargauge'
import { GaugeTooltipService, AnnotationsService } from '@syncfusion/ej2-angular-circulargauge'
import { AdditionalInfoComponent } from './additional-info/additional-info.component';
import { DatePickerModule, TimePickerModule } from '@syncfusion/ej2-angular-calendars';
import { PackagePurchaseComponent } from '../shared/package-purchase/package-purchase.component';

// import { AuthenticationService } from '../services/authentication.service';
// import { SigninComponent } from '../components/signin/signin.component';
// import { IndividualSignupComponent } from '../components/individual-signup/individual-signup.component';
// import { ForgetPasswordComponent } from '../components/forget-password/forget-password.component';
// import { ResetPasswordComponent } from '../components/reset-password/reset-password.component';
// import { SignupVerificationComponent } from '../components/signup-verification/signup-verification.component';

const SDkMODULES = [
  SidebarModule,
  // ButtonModule,
  CarouselModule,
  DropDownListModule,
  AutoCompleteModule,
  MultiSelectAllModule,
  // FontAwesomeModule,
  TooltipModule,
  NumericTextBoxModule,
  TextBoxModule,
  MaskedTextBoxModule,
  NgbModule,
  SlickCarouselModule,
  NgxSpinnerModule,
  ProgressBarModule,
  CircularGaugeModule,
  DatePickerModule,
  TimePickerModule
];


const MODULES = [
  CommonModule,
  HttpClientModule,
  FormsModule,
  ReactiveFormsModule,
  RouterModule,
  ...SDkMODULES
];

const COMPOMENTS = [
  CheckoutContactComponent,
  ChannelOrderDetailComponent,
  SafePipe,
  ReadMoreComponent,
  AdditionalInfoComponent,
  PackagePurchaseComponent,
  SponsorshipContactComponent,
  EventPurchaseHeaderComponent
];
@NgModule({

  declarations: [
    COMPOMENTS
  ],
  imports: [
    BalancedDescriptionComponent, ChannelDetailLayoutComponent, ChannelHighlightsComponent, ChannelActionPanelComponent, ChannelQrAccessComponent,
    OrderSummaryComponent,
    OrderPaymentComponent,
    ChannelBannerIdentityComponent,
    EventMetadataComponent,
    MODULES
  ],
  exports: [
    BalancedDescriptionComponent, ChannelDetailLayoutComponent, ChannelHighlightsComponent, ChannelActionPanelComponent, ChannelQrAccessComponent,
    OrderSummaryComponent,
    OrderPaymentComponent,
    ChannelBannerIdentityComponent,
    EventMetadataComponent,
    COMPOMENTS,
    MODULES
  ],
  providers: [CampaignService, FacebookService, ToastMessage, HandleErrors, AccountService,
    GaugeTooltipService,AnnotationsService],
  //bootstrap: [AppComponent],
  schemas: [CUSTOM_ELEMENTS_SCHEMA]
})
export class SharedModule { }
