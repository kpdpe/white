import { classRegistrationFieldVisible, isClassTransportationToggle } from './class-registration';
import { Component, EventEmitter, Input, OnDestroy, Output, TemplateRef, ViewChild, ChangeDetectorRef } from '@angular/core';
import { AbstractControl, FormControl, FormGroup, ValidationErrors, Validators } from '@angular/forms';
import { NgbModal, NgbModalRef } from '@ng-bootstrap/ng-bootstrap';
import { ClassService } from '../../services/class.service';
import { EventService } from '../../services/event.service';
import { CommonService } from '../../services/common.service';
import { Subscription, timeout } from 'rxjs';

@Component({
  selector: 'app-additional-info',
  templateUrl: './additional-info.component.html',
  styleUrls: ['./additional-info.component.css'],
})
export class AdditionalInfoComponent implements OnDestroy {

  @Input() organizationId!: string;
  @Input() moduleId!: string;
  @Input() tickettypeId!: string;
  @Input() module!: string;
  // @Input() tranportationDisclaimer!: any;
  @Output() saveFields = new EventEmitter<boolean>();
  @Output() isFieldDataAvailable = new EventEmitter<boolean>();

  fields: any[] = [];
  classFieldsLoading = false;
  private classFieldsRequest?: Subscription;
  registrationForm: FormGroup = new FormGroup({});
  modalRef!: NgbModalRef;
  @ViewChild('additionalInfoModal') additionalInfoModal!: TemplateRef<any>;
  private subscriptions = new Subscription();
  private transportationSubscription?: Subscription;
  private initialDefaultValues: Record<string, any> = {};
  listItems: any[] = [];
  isTransportationFieldsAvailable: boolean = false;
  transportationFields: any[] = [];
  dataFields: any[] = [];
  booleanFieldTypeDropDownFields: Object = { text: 'name', value: 'value' };
  booleanFieldTypeDropDown: any = [
    { value: true, name: 'Yes' },
    { value: false, name: 'No' },
  ];
  listFieldTypeDropDownFields: Object = { text: 'list_item_text', value: 'list_item_text' };

  constructor(
    private classService: ClassService,
    private eventService: EventService,
    private modalService: NgbModal,
    private common: CommonService,
    private cdr: ChangeDetectorRef
  ) { }

  ngOnDestroy(): void {
    this.transportationSubscription?.unsubscribe();
    this.subscriptions.unsubscribe();
    this.classFieldsRequest?.unsubscribe();
    this.closeAdditionalInfoModal();
  }

  private buildForm() {
    this.transportationSubscription?.unsubscribe();
    if (this.module === 'class') {
      const toggleIndex = this.fields.findIndex(field => this.isTransportationToggle(field));
      if (toggleIndex >= 0) {
        const [toggle] = this.fields.splice(toggleIndex, 1);
        const phoneIndex = this.fields.findIndex(field => this.normalizeName(field.label) === 'contact_phone');
        this.fields.splice(phoneIndex >= 0 ? phoneIndex + 1 : toggleIndex, 0, toggle);
      }
    }
    const group: Record<string, FormControl> = {};
    this.initialDefaultValues = {}; // Reset map

    this.fields.forEach(field => {
      const controlName = this.normalizeName(field.label);
      const validators = [];
      let initialValue: any = '';

      // Required condition
      if (field.required) {
        validators.push(Validators.required);
      }

      // Email validation
      if (field.type === 'Email') {
        if (field.reg_ex && field.reg_ex.trim() !== '') {
          validators.push(Validators.pattern(new RegExp(field.reg_ex)));
        } else {
          validators.push(Validators.email);
        }
      }

      // Phone Validation
      if (field.type === 'Phone' && field.reg_ex && field.reg_ex.trim() !== '') {
        validators.push(Validators.pattern(new RegExp(field.reg_ex)));
      }

      // Length constraints
      if (field.min_len) {
        validators.push(Validators.minLength(field.min_len));
      }
      if (field.max_len) {
        validators.push(Validators.maxLength(field.max_len));
      }

      if (field.type === 'Date') {
        if (field.min_date || field.max_date) {
          validators.push(this.dateRangeValidator(field.min_date, field.max_date));
        }
        // Set initial value for Date from default_date
        initialValue = field.default_date ? new Date(field.default_date) : '';
      }

      if (field.type === 'Time') {
        // Set initial value for Time from default_timeofday
        // initialValue = field.default_timeofday ? this.formatTimeForInput(field.default_timeofday) : '';
        initialValue = field.default_timeofday ? new Date(field.default_timeofday) : '';

        if (field.min_timeofday || field.max_timeofday) {
          validators.push(this.timeRangeValidator(field.min_timeofday, field.max_timeofday));
        }
      }

      if (field.type === 'Text') {
        initialValue = field.default_text?.trim() ? field.default_text : '';
      }

      // Numeric constraints (NEW)
      if (field.type === 'Numeric') {
        // if (field.min_number !== null) {
        //   validators.push(Validators.min(field.min_number));
        // }
        // if (field.max_number !== null) {
        //   validators.push(Validators.max(field.max_number));
        // }
        // Set initial value for Numeric from default_number
        initialValue = field.default_number !== 0 ? field.default_number : '';
      }

      // Boolean/List default
      if (field.type === 'Boolean' || field.type === 'List') {
        initialValue = '';
      }

      this.initialDefaultValues[controlName] = initialValue;

      group[controlName] = new FormControl(initialValue, validators);
    });
    this.registrationForm = new FormGroup(group);
    const toggle = this.module === 'class' && this.fields.find(field => this.isTransportationToggle(field));
    if (toggle) {
      const updatePickupControls = () => {
        this.fields.forEach(field => {
          const name = this.normalizeName(field.label);
          if (!['pickup_location', 'pickup_address', 'pickup_time'].includes(name)) return;
          const control = this.registrationForm.get(name)!;
          if (this.isFieldVisible(field)) {
            control.enable({ emitEvent: false });
          } else {
            control.reset('', { emitEvent: false });
            control.disable({ emitEvent: false });
          }
        });
      };
      this.transportationSubscription = this.registrationForm.get(this.normalizeName(toggle.label))!
        .valueChanges.subscribe(updatePickupControls);
      updatePickupControls();
    }
  }

  private isTransportationToggle(field: any): boolean {
    return isClassTransportationToggle(field);
  }

  isFieldVisible(field: any): boolean {
    return this.module !== 'class' || classRegistrationFieldVisible(field, this.fields,
      item => this.registrationForm.get(this.normalizeName(item.label))?.value);
  }

  get visibleFields(): any[] {
    return this.fields.filter(field => this.isFieldVisible(field));
  }

  normalizeName(label: string): string {
    return label.replace(/\s+/g, '_').replace(/[^a-zA-Z0-9_]/g, '').toLowerCase();
  }

  private refreshDropdownData(): void {
    this.cdr.detectChanges();
    this.fields = this.fields.map(field => {
      if (field.type === 'List' && field.list_items) {
        return { ...field, list_items: [...field.list_items] };
      }
      return field;
    });
    this.cdr.detectChanges();
  }

  fetchFields(module: string) {
    this.fields = [];
    this.transportationFields = [];

    // Define the sort function based on display_order
    const sortByDisplayOrder = (a: any, b: any) => {
      return (a.display_order || 0) - (b.display_order || 0);
    };

    switch (module) {
      case "class":
        this.classFieldsRequest?.unsubscribe();
        this.classFieldsLoading = true;
        this.isFieldDataAvailable.emit(false);
        this.classFieldsRequest = this.classService.classFields(this.organizationId, this.moduleId)
          .pipe(timeout(15000)).subscribe({
            next: (res: any) => {
              this.classFieldsLoading = false;
              this.fields = Array.isArray(res) ? [...res].sort(sortByDisplayOrder) : [];
              this.dataFields = this.fields;
              this.buildForm();
              this.refreshDropdownData();
              this.isFieldDataAvailable.emit(this.fields.length > 0);
            },
            error: () => {
              this.classFieldsLoading = false;
              this.fields = [];
              this.isFieldDataAvailable.emit(false);
            },
          });
        break;

      case "event":
        this.eventService.eventFields(this.moduleId).subscribe(
          (res: any) => {
            if (res && res?.length > 0) {
              // this.fields = res;
              this.fields = res.sort(sortByDisplayOrder);
              this.isFieldDataAvailable.emit(true);
              this.buildForm();
              this.refreshDropdownData();
            } else {
              this.isFieldDataAvailable.emit(false);
            }
          }
        );
        break;

      case "tickettype":
        if (!this.moduleId || !this.tickettypeId) {
          this.isFieldDataAvailable.emit(false);
          return;
        }
        this.eventService.ticketTypeFields(this.moduleId, this.tickettypeId).subscribe(
          (res: any) => {
            if (res && res?.length > 0) {
              // this.fields = res;
              this.fields = res.sort(sortByDisplayOrder);
              this.isFieldDataAvailable.emit(true);
              this.buildForm();
              this.refreshDropdownData();
            } else {
              this.isFieldDataAvailable.emit(false);
            }
          }
        );
        break;

      default:
        this.isFieldDataAvailable.emit(false);
        break;
    }
  }

  onRegistration() {
    if (this.registrationForm.valid) {
      const payload = this.visibleFields.map(f => {
        const controlName = this.normalizeName(f.label);
        const controlValue = this.registrationForm.get(controlName)?.value;

        let itemData = controlValue;
        let itemDataExt = "";
        let itemDataExtType = "";

        // Check if the field is a 'List' and the value is the list item object
        if (f.type === 'List' && f.list_items?.length) {
          let selectedItem = null;

          if (typeof controlValue === 'string') {
            selectedItem = f.list_items.find(li => li.list_item_text === controlValue);
          }

          if (typeof controlValue === 'object' && controlValue !== null) {
            selectedItem = f.list_items.find(li => li.list_item_text === controlValue.list_item_text);
          }
          // Extract required fields from the full list item object
          if (selectedItem) {
            itemData = selectedItem.list_item_text?.trim() ?? "";
            itemDataExt = selectedItem.data_ext?.trim() ?? "";
            itemDataExtType = selectedItem.data_ext_type?.trim() ?? "";
          }
        }

        return {
          datafield_id: f.datafield_id?.trim(),
          private_id: f.private_id?.trim(),
          label: f.label,
          type: f.type,
          required: f.required,
          item_data: itemData,
          item_data_ext: itemDataExt,
          item_data_exttype: itemDataExtType
        };
      });

      this.common.addAdditionalInfo(this.organizationId, this.module, this.moduleId, this.tickettypeId, payload);

      this.saveFields.emit(true);

      this.closeAdditionalInfoModal();
    } else {
      this.registrationForm.markAllAsTouched();
    }
  }

  openAdditionalInfoModal() {
    setTimeout(() => {
      this.modalRef = this.modalService.open(this.additionalInfoModal, {
        centered: true,
        backdrop: 'static',
        keyboard: false,
        animation: true,
        size: 'lg'
      });

      this.cdr.detectChanges();
    }, 0);
  }

  closeAdditionalInfoModal() {
    if (this.modalRef) {
      this.modalRef.close();
    }
    // const defaultValues: { [key: string]: any } = {};
    //   this.fields.forEach(field => {
    //   const controlName = this.normalizeName(field.label);

    //   // For Boolean fields, set the value to the placeholder value (which should be '' or null)
    //   if (field.type === 'Boolean') {
    //     defaultValues[controlName] = ''; // Assumes your placeholder option has value=""
    //   }
    //   // For all other fields (Text, Email, Phone, Date), reset to empty string
    //   else {
    //     defaultValues[controlName] = '';
    //   }
    // });
    this.registrationForm.reset(this.initialDefaultValues);
    this.registrationForm.updateValueAndValidity();
  }

  formatAndCleanPhoneNumber(evt: any, label: string): void {
    const input = evt.target;
    const controlName = this.normalizeName(label);
    const control = this.registrationForm.get(controlName);

    if (control) {
      let cleanValue = input.value.replace(/\D/g, ''); // Remove all non-digits

      let formattedValue = '';
      for (let i = 0; i < cleanValue.length; i++) {
        if (i === 0) {
          formattedValue = '(';
        } else if (i === 3) {
          formattedValue += ') ';
        } else if (i === 6) {
          formattedValue += '-';
        }
        formattedValue += cleanValue[i];
      }

      control.setValue(formattedValue);
    }
  }

  dateRangeValidator(minDate?: string, maxDate?: string) {
    return (control: AbstractControl): ValidationErrors | null => {
      if (!control.value) {
        return null;
      }

      const selectedDate = new Date(control.value);
      const min = minDate ? new Date(minDate) : null;
      const max = maxDate ? new Date(maxDate) : null;

      if (min && selectedDate < min) {
        return { minDate: { required: minDate } };
      }
      if (max && selectedDate > max) {
        return { maxDate: { required: maxDate } };
      }

      return null;
    }
  }

  formatTimeWithAMPM(timeString: string | null): string {
    if (!timeString) {
      return '';
    }

    const date = new Date(timeString);
    let hours = date.getHours();
    const minutes = date.getMinutes().toString().padStart(2, '0');
    const ampm = hours >= 12 ? 'PM' : 'AM';

    hours = hours % 12;
    hours = hours ? hours : 12; // The hour '0' should be '12' AM

    return `${hours}:${minutes} ${ampm}`;
  }

  // This existing function is still needed for the input value
  formatTimeForInput(time: string | null): string | null {
    if (!time) {
      return null;
    }
    const date = new Date(time);

    const hours = date.getHours().toString().padStart(2, '0');
    const minutes = date.getMinutes().toString().padStart(2, '0');

    return `${hours}:${minutes}`;
  }

  timeRangeValidator(minTime?: string, maxTime?: string) {
    return (control: AbstractControl): ValidationErrors | null => {
      const value: Date = control.value;
      if (!value){
        return null;
      }

      const getDate = (t: string) => this.toDateFromTimeString(t);

      if (minTime && value < getDate(minTime)) {
        return { minTime: { required: minTime } };
      }

      if (maxTime && value > getDate(maxTime)) {
        return { maxTime: { required: maxTime } };
      }

      return null;
    }
  }

  toDateFromTimeString(time: string) {
    if (!time){
      return null;
    }

    const date = new Date();
    const [hours, minutes] = time.split(':');

    const mins = Number(minutes.substring(0, 2));   // FIXED
    const ampm = minutes.substring(3).toUpperCase();

    let h = Number(hours);
    if (ampm === 'PM' && h !== 12) h += 12;
    if (ampm === 'AM' && h === 12) h = 0;

    date.setHours(h, mins, 0, 0);
    return date;
  }

  onDropdownOpen(args: any): void {
    if (args && args.popup && args.popup.element) {
      args.popup.element.style.setProperty('z-index', '999999', 'important');
      const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !(window as any).MSStream;
      const isSafari = /^((?!chrome|android).)*safari/i.test(navigator.userAgent);
      if (isIOS || isSafari) {
        const modalContent = document.querySelector('.modal-content') as HTMLElement;
        if (modalContent && args.popup.relateTo) {
          modalContent.appendChild(args.popup.element);
          const modalRect = modalContent.getBoundingClientRect();
          const inputRect = args.popup.relateTo.getBoundingClientRect();
          args.popup.element.style.position = 'absolute';
          args.popup.element.style.top = (inputRect.bottom - modalRect.top) + 'px';
          args.popup.element.style.left = (inputRect.left - modalRect.left) + 'px';
          args.popup.element.style.width = inputRect.width + 'px';
        }
      }
    }
  }

  onDropdownClose(args: any): void {
    if (args && args.popup && args.popup.element) {
      const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !(window as any).MSStream;
      const isSafari = /^((?!chrome|android).)*safari/i.test(navigator.userAgent);

      if (isIOS || isSafari) {
        args.popup.element.style.position = '';
        args.popup.element.style.top = '';
        args.popup.element.style.left = '';
        args.popup.element.style.width = '';
        args.popup.element.style.zIndex = '';
      }
    }
  }

}
