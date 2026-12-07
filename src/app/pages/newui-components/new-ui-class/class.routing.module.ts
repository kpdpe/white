import { RouterModule, Routes } from "@angular/router";
import { ClassMainComponent } from "./class-main.component";
import { ClassModule } from "./class.module";
import { ModuleWithProviders } from "@angular/core";
import { NewUiClassComponent } from "./new-ui-class.component";
import { NewClassDetailComponent } from "../../class/new-class-detail/new-class-detail.component";
import { NewClassCheckoutComponent } from "../../class/new-class-checkout/new-class-checkout.component";
import { NewClassOrderComponent } from "../../class/new-class-order/new-class-order.component";
import { ClassSearchorderComponent } from "../../class/class-searchorder/class-searchorder.component";


const routes: Routes = [
    {
        path: '',
        component: ClassMainComponent,
        children: [
            { path: '', component: NewUiClassComponent},
            { path: ':classid', component: NewUiClassComponent},
            { path: 'classdetail/:classid', component: NewClassDetailComponent},
            { path: 'classticket/checkout', component: NewClassCheckoutComponent },
            // { path: 'classticket/order', component: NewClassOrderComponent },
            { path: 'classticket/order', component: ClassSearchorderComponent },
            { path: 'classticket/order/:orderid', component: ClassSearchorderComponent },
            { path: 'classsignup/:orderid', component: NewClassOrderComponent },
        ]
    }
];

export const ClassRoutingModule: ModuleWithProviders<ClassModule> = RouterModule.forChild(routes);
