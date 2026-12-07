import { Component, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { FormArray, FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { NgxSpinnerService } from 'ngx-spinner';
import { CampaignService } from '../../../services/campaign.service';
import { CommonService } from '../../../services/common.service';
import { StoreService } from '../../../services/store.service';
import { ToastMessage } from '../../../_helpers/commonfunction';

@Component({
  selector: 'app-new-productdetail',
  templateUrl: './new-productdetail.component.html',
  styleUrls: ['./new-productdetail.component.css']
})
export class NewProductdetailComponent {
  storeItemId: any;
  storeId: any;
  qrcode_id: any;
  organizationid: any;
  value = "";
  storeDetail: any = [];
  fetchedParams: any;
  pageSize = 4;
  currentPage = 1
  storeItemDetail: any = [];
  storeitemSpinnerName = "storeitemSpinner"
  campaignsData: any;
  isStoreItemLoading = false;
  isStoreLoading = false;

  selectedAttributes: any;
  form: FormGroup;
  banner_url: any;
  banner_title: any;
  campaignID: any;
  emailId: any;
  actionId: any;
  campaignDataEventSubscription: any;

  constructor(private router: Router, private route: ActivatedRoute
    , private storeService: StoreService, private spinnerService: NgxSpinnerService
    , private campaignService: CampaignService, private _fb: FormBuilder
    , public common: CommonService,
    private toastMessage: ToastMessage) {
    this.route.params.subscribe(
      params => {
        this.emailId = params['emailid'];
        this.actionId = params['actionid'];
        if (this.storeItemId) {

          if (params['storeitemid'] != this.storeItemId) {
            this.storeItemId = params['storeitemid'];

            this.getOrganizationStoresItemDetails();
          }
        }
        if (this.storeId) {
          if (params['storeid'] != this.storeId) {
            this.storeId = params['storeid'];
            this.getStoreDetail();
          }
        }
        this.storeId = params['storeid'];
        this.storeItemId = params['storeitemid'];
        this.campaignID = params['qrcode_id'];

      }
    );



    this.route.queryParams.subscribe((params: any) => {
      this.fetchedParams = params;
      if (params.qrcode_id) {
        this.qrcode_id = params.qrcode_id;
      }
      if (params.organizationid) {
        this.organizationid = params.organizationid;
      }
    });

    if (!this.organizationid) {
      history.back();
    }


  }

  goBack() {
    history.back();
  }

  onSearchClick() {
    // this.router.navigate(['/searchorder']);
    this.router.navigate(['/shop/store/order'], { queryParams: this.fetchedParams });
    return;
    if (this.emailId && this.actionId) {
      this.router.navigate(['shop/store/searchorder', '?emailid=', this.emailId, '&actionid=', this.actionId, '&qrcode_id=', this.campaignID]);
    } else {
      this.router.navigate(['shop/store/searchorder']);
    }
  }

  ngOnDestroy(): void {
    this.spinnerService.hide();
    this.campaignDataEventSubscription?.unsubscribe();
  }

  ngOnInit(): void {
    this.form = new FormGroup({
      quantity: new FormControl(1, [Validators.required, Validators.min(1)]),
      attributes: this._fb.array([]),
      isOutOfStock: new FormControl(false)
    });
    // this.getDashboardInfo();
    if (this.fetchedParams.emailid && this.fetchedParams.actionid) {
      this.common.updateActionTracking(this.organizationid, this.fetchedParams.emailid, this.fetchedParams.actionid, 'Store-Item-Detail').subscribe(res => {

      },
        error => {

        });
    }
    this.getOrganizationStoresItemDetails();
    this.getStoreDetail();

  }

  getUrlParam(param: string): string | null {
    return this.route.snapshot.queryParamMap.get(param);
  }

  getStoreDetail() {
    this.isStoreItemLoading = true;

    this.storeService.getStoreDetail(this.organizationid, this.storeId).subscribe((res: any) => {
      this.storeDetail = res?.storefront;
      if (!this.storeDetail) {
        this.toastMessage.Error("Store not found");
        history.back();
      }
    },
      (error: any) => {
        this.toastMessage.Error("Store not found");
        history.back();
      }
    )
  }


  getAttributesControls(): any {
    if (this.form.get('attributes')) {
      let formarray = this.form.get('attributes') as FormArray;
      return formarray;
      //return (this.form.controls["attributes"] as FormArray).controls as FormGroup[];
    }
    return [];
  }
  getfieldForm(attributesForm: FormGroup): any {
    return attributesForm.controls["fields"] as FormGroup;
  }

  attributeFieldChange() {
    //this.form.controls["quantity"].clearValidators();
    //if (event.target.checked) {
    //  fieldFormGroup.controls["selectedData"].setValue(field);
    //  this.form.controls["quantity"].addValidators([Validators.required, Validators.min(1)])
    //}
    //else {
    //  fieldFormGroup.controls["selectedData"].setValue(null);
    //  this.form.controls["quantity"].addValidators([Validators.required, Validators.min(1)])
    //}
    //this.form.controls["quantity"].updateValueAndValidity();

    if (this.checkIfOutStock()?.outOfStock) {
      this.form.controls['isOutOfStock'].setValue(true);
    }
    else {
      this.form.controls['isOutOfStock'].setValue(false);
      this.form.controls['isOutOfStock'].updateValueAndValidity()

    }



  }

  checkIfOutStock() {
    if (!this.storeItemDetail?.manage_inventory) {
      return {
        outOfStock: false, data: null
      };
    }
    if(!this.checkIfChidlFormInvalid()) {
      const control = <FormArray>this.form.controls['attributes'];
      let selectedAttributesData = [];
      if (control.length > 0) {
        for (let i = 0; i < control.length; i++) {
          const formGroup = <FormGroup>control.controls[i];
          let attribute: any = {
            name: formGroup.value.name,
            storefront_item_attribute_id: formGroup.value.storefront_item_attribute_id
          }
          attribute.selectedData = formGroup.value.selectedData;
          selectedAttributesData.push(attribute);
        }
        // check for stock
        let inventoryData = this.storeItemDetail?.inventory_field_items;
        if (inventoryData?.length > 0) {
          // Function to compare arrays of objects
          const arraysEqual = (inventory: any[], selected: any[]): boolean => {
            if (inventory.length !== selected.length) return false;

            return inventory.every(item1 =>
              selected.some(item2 => item1.key === item2.name && item1.value === item2.selectedData.label)
            );
          };

          // Check if selecteddata exists in inventorydata
          const existsInInventory = inventoryData.some(item =>
            arraysEqual(item.key_values, selectedAttributesData) && item.number_on_hand > 0
          );
          const matchingRecord = inventoryData.find(item =>
            arraysEqual(item.key_values, selectedAttributesData)
          );
          if (existsInInventory) {

            return {
              outOfStock: false, data: matchingRecord
            };
          }
          else {
            return {
              outOfStock: true, data: matchingRecord
            };

          }

        }
      }

    }
    return {
      outOfStock: false, data: null
    };


  }

  setFormGroup() {

    if (this.storeItemDetail?.has_attributes && this.storeItemDetail.storefront_item_attributes?.length > 0) {
      //this.storeItemDetail.storefront_item_attributes.forEach((x: any, index: number) => {
      //  x.selected = false
      //});
      let mainAttributeFormGroupArray = <FormArray>this.form.controls['attributes'];
      for (var i = 0; i < this.storeItemDetail.storefront_item_attributes.length; i++) {
        let currentAtrribute = this.storeItemDetail.storefront_item_attributes[i];
        if (currentAtrribute.fields && currentAtrribute.fields.length > 0) {
          currentAtrribute.fields = currentAtrribute.fields.filter((x: any) => {
            return x.available
          });
          if (currentAtrribute.fields.length > 0) {
            let newFormgroup = new FormGroup({
              name: new FormControl(currentAtrribute.name),
              storefront_item_attribute_id: new FormControl(currentAtrribute.storefront_item_attribute_id),
              data: new FormControl(currentAtrribute.fields),
              selectedData: new FormControl(null, [Validators.required]),
              //fields: new FormGroup({
              //  //label: new FormControl(null, [Validators.required]),
              //  data: new FormControl(currentAtrribute.fields),
              //  selectedData: new FormControl(null, [Validators.required])
              //}),
              description: new FormControl(currentAtrribute.description),
            });
            // Register the parent so selecting an option updates overall form validity.
            mainAttributeFormGroupArray.push(newFormgroup);
          }



        }

      }

    }

  }
  getOrganizationStoresItemDetails() {
    this.isStoreItemLoading = true;
    this.spinnerService.show();
    this.storeService.getOrganizationStoreItemDetails(this.organizationid, this.storeItemId).subscribe((res: any) => {
      if (!res) {
        this.toastMessage.Error("Product not found");
        history.back();
        return;
      }
      this.isStoreItemLoading = false;
      this.spinnerService.hide();
      this.storeItemDetail = res;

      this.setFormGroup();

    },
      (error: any) => {
        this.isStoreItemLoading = false;
        this.spinnerService.hide(this.storeitemSpinnerName);
        this.toastMessage.Error("Product not found");
        history.back();
      }
    )
  }


  // getDashboardInfo() {
  //   this.campaignService.getCampaigns(this.organizationid, false).subscribe((res: any) => {
  //     this.campaignsData = res;
  //     this.banner_url = res.available_service_info[0].banner_icon;
  //     this.banner_title = res.available_service_info[0].banner_title;
  //     if (res) {
  //       if (res?.account_type == "user") {

  //         // go back
  //       }
  //       else if (res?.account_type == "organization") {


  //       }
  //     }
  //   },
  //     (error: any) => {

  //     }
  //   );
  // }

  checkIfChidlFormInvalid() {
    let isInvalid = false;
    const control = <FormArray>this.form.controls['attributes'];
    for (let i = 0; i < control.length; i++) {
      const formGroup = <FormGroup>control.controls[i];
      if (formGroup.invalid) {
        isInvalid = true;
        break;
      }
    }
    return isInvalid;

  }

  addToCart() {
    if (this.form.valid && !this.checkIfChidlFormInvalid()) {
      let data: any = {};
      data.name = this.storeItemDetail.name;
      data.image_url = this.storeItemDetail.image_url;
      data.price = this.storeItemDetail.price;
      data.description = this.storeItemDetail.description;
      data.quantity = this.form.value.quantity;
      data.storefront_item_id = this.storeItemDetail.storefront_item_id;
      data.storefront_id = this.storeItemDetail.storefront_id && this.storeItemDetail.storefront_id.trim() ? this.storeItemDetail.storefront_id.trim() : this.storeDetail.storefront_id.trim();
      data.attributes = [];
      data.temp_id = Math.floor(Math.random() * Date.now());
      data.require_shipping_address = this.storeItemDetail.require_shipping_address;
      const control = <FormArray>this.form.controls['attributes'];
      if (control.length > 0) {
        for (let i = 0; i < control.length; i++) {
          const formGroup = <FormGroup>control.controls[i];
          let attribute: any = {
            name: formGroup.value.name,
            storefront_item_attribute_id: formGroup.value.storefront_item_attribute_id
          }
          //let fieldGroup = formGroup.controls['fields'] as FormGroup
          //attribute.selectedData = fieldGroup.value.selectedData;
          attribute.selectedData = formGroup.value.selectedData;
          data.attributes.push(attribute);
        }
      }



      let cartData: any = this.common.getCart(this.organizationid, this.common.storeCartType);
      if (cartData) {
        if (cartData?.organization_id == this.common?.campaignData?.organization_id) {
          if (!cartData.products) {
            cartData.products = [];
          }
        }
        else {
          this.common.emptyCart(this.common.storeCartType);
          cartData = {
            organization_id: this.common?.campaignData?.organization_id,
            products: []
          }
        }

      }
      else {
        this.common.emptyCart(this.common.storeCartType);
        cartData = {
          organization_id: this.common?.campaignData?.organization_id,
          products: []
        }
      }

      let productItems = cartData.products.filter((x: any) => {
        return x.storefront_item_id == data.storefront_item_id;
      })
      if (productItems && productItems.length > 0) {

        for (var j = 0; j < productItems.length; j++) {
          let product = productItems[j];
          let isSame = true;
          if (data.attributes.length > 0) {

            for (var i = 0; i < data.attributes.length; i++) {


              let isSameFieldExist = product.attributes.some((x: any) => {
                return x.storefront_item_attribute_id == data.attributes[i].storefront_item_attribute_id
                  && x.selectedData?.label == data.attributes[i].selectedData?.label;
              })

              if (!isSameFieldExist) {
                isSame = false;
                break;
              }
            }
            if (isSame) {
              if (!this.checkIfallowToAddToCartForStock(product.quantity, data.quantity)) {
                return;
              }
              //let stockData = this.checkIfOutStock();
              //if (stockData.outOfStock) {
              //  this.toastMessage.Error(`Item is out of stock`, 6000);
              //  return;
              //}
              //else if (!stockData.outOfStock && stockData.data?.number_on_hand  < (product.quantity + data.quantity)) {
              //  this.toastMessage.Error(`Item is already added to cart with ${product.quantity} quantity, you cannot add more than ${stockData.data?.number_on_hand}`, 6000);
              //  return;
              //}
              product.quantity = product.quantity + data.quantity;
              break;
            }
            else if (!isSame && j == productItems.length - 1) {
              if (!this.checkIfallowToAddToCartForStock(product.quantity, data.quantity)) {
                return;
              }
              cartData.products.push(data);
            }

          }
          else {
            if (!this.checkIfallowToAddToCartForStock(product.quantity, data.quantity)) {
              return;
            }
            product.quantity = product.quantity + data.quantity;
          }

        }


      }
      else {
        if (!this.checkIfallowToAddToCartForStock(0, data.quantity)) {
          return;
        }
        cartData.products.push(data);
      }

      this.common.addToCart(cartData, this.common.storeCartType);

      this.toastMessage.Success("Item added to cart", 2000);
    }
    else {
      this.showErroFormErroMessage()
    }
  }

  checkIfallowToAddToCartForStock(exitingQuantity, addedQuantity) {
    let stockData = this.checkIfOutStock();
    if (stockData.outOfStock) {
      this.toastMessage.Error(`Item is out of stock`, 6000);
      return false;
    }
    else if (!stockData.outOfStock && stockData.data?.number_on_hand < (exitingQuantity + addedQuantity)) {
      this.toastMessage.Error(`Item is already added to cart with ${exitingQuantity} quantity, you cannot add more than ${stockData.data?.number_on_hand}`, 6000);
      return false;
    }
    return true;
  }

  getRadioValue(attributeName: any, fieldName: any) {
    let attribute: any = {};
    attribute[attributeName] = fieldName;
    //return { attributeName: fieldName };
    return attribute;
  }

  showErroFormErroMessage() {
    this.common.markAsTouchedFormControl(this.form);

    const control = <FormArray>this.form.controls['attributes'];
    for (let i = 0; i < control.length; i++) {
      const formGroup = <FormGroup>control.controls[i];
      if (formGroup?.invalid) {
        this.common.markAsTouchedFormControl(formGroup);
        //if (formGroup.controls['fields'] instanceof FormGroup) {
        //  let fieldGroup = formGroup.controls['fields'] as FormGroup
        //  this.common.markAsTouchedFormControl(fieldGroup);
        //}
      }

    }
  }


  backToShoping() {
    this.router.navigate(['/shop/products', this.storeId], { queryParams: this.fetchedParams });
  }


  inputnumber = 1;

  plus()
  {
   this.inputnumber = this.inputnumber+1;
  }
  minus()
  {
    if(this.inputnumber !>= 1)
  {
   this.inputnumber = this.inputnumber-1;
  }
}

}
