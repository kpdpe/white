import { classNeedsRegistrationInfo, classFieldsReady } from '../../../shared/additional-info/class-registration';
import { Component, Renderer2, OnInit, ViewChild } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { NgxSpinnerService } from 'ngx-spinner';
import { ToastMessage } from '../../../_helpers/commonfunction';
import { ClassService } from '../../../services/class.service';
import { CommonService } from '../../../services/common.service';
import { AdditionalInfoComponent } from '../../../shared/additional-info/additional-info.component';

declare const ej: any;

@Component({
  selector: 'app-new-class-detail',
  templateUrl: './new-class-detail.component.html',
  styleUrls: ['./new-class-detail.component.css'],
})
export class NewClassDetailComponent implements OnInit {
  classList: any = [];
  classId: any;
  qrcode_id: any;
  organizationid: any;
  fetchedParams: any;
  classData: any;
  classDropDownFields: Object = { text: 'name', value: 'class_id' };
  classTypeList: any = [];
  form: FormGroup;
  selectedDatesList: Date[] = [];
  reChosenDatesList: Date[] = [];
  additionalInfoRequired: boolean = false;
  @ViewChild('additionalInfo') additionalInfo!: AdditionalInfoComponent;
  fieldDataAvailable: boolean = false;
  tranportationDisclaimer: any = null;

  constructor(
    private renderer: Renderer2,
    private route: ActivatedRoute,
    private router: Router,
    private spinnerService: NgxSpinnerService,
    public common: CommonService,
    private classService: ClassService,
    private toastMessage: ToastMessage,
  ) {
    this.route.queryParams.subscribe((params: any) => {
      this.fetchedParams = params;
      if (params.organizationid) {
        this.organizationid = params.organizationid;
      }
    });

    this.route.params.subscribe((params) => {
      this.classId = params['classid'];
      if (this.organizationid) {
        this.getOrganizationclass();
      }
    });

    if (!this.organizationid) {
      history.back();
    }
  }

  ngOnInit(): void {
    this.form = new FormGroup({
      classId: new FormControl(null, [Validators.required]),
      price: new FormControl(null),
    });
  }

  getOrganizationclass() {
    this.fieldDataAvailable = false;
    this.additionalInfoRequired = true;
    this.classData = null;
    this.spinnerService.show();
    this.classService.getOrganizationClass(this.organizationid, this.classId).subscribe(
      (res: any) => {
        this.spinnerService.hide();

        if (!res || !res.display || !res.start_date) {
          this.classList = [];
          return;
        }

        const now = new Date();
        const startDate = new Date(res.start_date);
        const endDate = res.end_date ? new Date(res.end_date) : null;

        // Convert to date-only for comparison
        const todayDateOnly = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const startDateOnly = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate());
        const endDateOnly = endDate ? new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate()) : null;

        // Apply the same filtering logic as before
        if (endDateOnly && endDateOnly < todayDateOnly) {
          this.classList = [];
        } else {
          this.classList = [res];
        }

        // Proceed only if valid class exists
        const selectedClassData = res.class_id === this.classId ? res : null;

        if (selectedClassData) {
          this.classData = selectedClassData;

          // Build full address
          const address: string[] = [];
          if (this.classData?.location) {
            ['street_1', 'street_2', 'city', 'state', 'country_name', 'postal_code'].forEach((field) => {
              const value = this.classData.location[field]?.trim();
              if (value) address.push(value);
            });
            this.classData.locationAddress = address.join(', ');
          }

          // Check expiration
          const endTime = this.classData.class_end_time ? new Date(this.classData.class_end_time) : null;
          this.classData.isExpired = endTime ? endTime.getTime() <= now.getTime() : true;

          // Other logic
          this.calenderDate();

          if (classNeedsRegistrationInfo(this.classData)) {
            this.additionalInfoRequired = true;
            this.additionalInfo.fetchFields('class');
          } else {
            this.additionalInfoRequired = false;
          }
          
          // if (selectedClassData?.require_transportation_service) {
          //   this.tranportationDisclaimer = selectedClassData?.disclaimer?.trim();
          // }

        } else if (this.classList.length > 0) {
          this.router.navigate(['/class/classdetail', this.classList[0].class_id], {
            queryParams: this.fetchedParams,
          });
        }
      },
      (error) => {
        this.spinnerService.hide();
        console.error('Error fetching organization class:', error);
      }
    );
  }

  setDate(date: any) {
    const localDate = new Date(date);
    const onlyDate = new Date(
      localDate.getUTCFullYear(),
      localDate.getUTCMonth(),
      localDate.getUTCDate()
    );
    return onlyDate;
  }

  calenderDate(): void {
    const classObj = this.classList?.[0];
    if (!classObj) return;

    const style = this.renderer.createElement('style');
    style.innerHTML = `
    .e-header.e-month { background: #663399; padding: 5px 10px !important; color: white; }
    .e-calendar { width: 100% !important; }
    .selected-dates span { background: #663399; border: 1px solid #b4a5c3; margin: 5px; padding: 6px 10px; display: inline-block; border-radius: 4px; font-size: 14px; color: white; }
    .selected-dates span button { margin-left: 8px; background: transparent; border: none; color: #cfbae3; font-weight: bold; cursor: pointer; }
    .selected-dates span button:hover { color: white; }
    .e-header.e-month div, .e-header.e-month button span:before { color: white !important; }

    /* Selected date highlight */
    .e-calendar .e-content td.e-selected span.e-day {
      background-color: #e3165b !important;
      color: #fff !important;
      border-radius: 50%;
      width: 30px !important;
      height: 30px !important;
      line-height: 30px !important;
      display: inline-block;
      text-align: center;
    }
    /* Default allowed date style */
    .e-calendar .e-content span.e-day {
      border: none;
      font-size: 13px;
      height: 30px;
      line-height: 30px;
      width: 30px;
      background-color: #eee !important;
      border-radius: 50%;
      display: inline-block;
      text-align: center;
    }
    /* Disabled dates look grayed */
    .e-calendar .e-content td.e-disabled span.e-day {
      background-color: #f5f5f5 !important;
      color: #bdbdbd !important;
    }
  `;
    this.renderer.appendChild(document.head, style);

    const selectedDatesContainer = document.getElementById('selectedDates');

    // --- Helpers & maps ---
    const dayMapLower: Record<string, number> = {
      sunday: 0, monday: 1, tuesday: 2, wednesday: 3,
      thursday: 4, friday: 5, saturday: 6,
    };
    const dayNamesLower = Object.keys(dayMapLower);

    const getDatesDaily = (from: Date, interval: number = 1, to?: Date): Date[] => {
      const dates: Date[] = [];
      const current = new Date(from);
      current.setHours(0, 0, 0, 0);
      while ((!to || current <= to)) {
        dates.push(new Date(current));
        current.setDate(current.getDate() + interval);
      }
      return dates;
    };

    const getDatesByDay = (from: Date, to?: Date, byDays: string[] = []): Date[] => {
      const dates: Date[] = [];
      const targetDays = byDays.map((d) => {
        const key = d.trim().toLowerCase();
        return dayMapLower[key];
      }).filter((n) => typeof n === 'number') as number[];
      const current = new Date(from);
      current.setHours(0, 0, 0, 0);
      while ((!to || current <= to)) {
        if (targetDays.includes(current.getDay())) {
          dates.push(new Date(current));
        }
        current.setDate(current.getDate() + 1);
      }
      return dates;
    };

    const getDatesByMonthDay = (from: Date, to?: Date, byDays: string[] = []): Date[] => {
      const dates: Date[] = [];
      const current = new Date(from.getFullYear(), from.getMonth(), 1);
      current.setHours(0, 0, 0, 0);

      const targetDays = byDays
        .map((d) => {
          const m = d.match(/day\s+(\d+)/i);
          return m ? parseInt(m[1], 10) : null;
        })
        .filter((n): n is number => n !== null);

      while ((!to || current <= (to ?? current))) {
        targetDays.forEach((dayNum) => {
          const candidate = new Date(current.getFullYear(), current.getMonth(), dayNum);
          if (!isNaN(candidate.getTime()) && candidate >= from && (!to || candidate <= to)) {
            dates.push(candidate);
          }
        });
        current.setMonth(current.getMonth() + 1);
      }
      return dates;
    };

    const getLastDayOfMonth = (year: number, month: number): Date => {
      return new Date(year, month + 1, 0);
    };

    const getLastWeekdayOfMonth = (year: number, month: number, weekday: number): Date | null => {
      let lastDate: Date | null = null;
      for (let d = 1; d <= 31; d++) {
        const date = new Date(year, month, d);
        if (date.getMonth() !== month) break;
        if (date.getDay() === weekday) lastDate = date;
      }
      return lastDate;
    };

    const getNthWeekdayOfMonth = (year: number, month: number, weekday: number, n: number): Date | null => {
      let count = 0;
      for (let d = 1; d <= 31; d++) {
        const date = new Date(year, month, d);
        if (date.getMonth() !== month) break;
        if (date.getDay() === weekday) {
          count++;
          if (count === n) return date;
        }
      }
      return null;
    };

    // --- Schedule values ---
    const startDate = this.setDate(classObj.start_date);

    // Fix: if end_date is missing, default to +1 year
    let endDate: Date | undefined;
    if (classObj.end_date) {
      endDate = this.setDate(classObj.end_date);
    } else {
      endDate = new Date(startDate);
      endDate.setFullYear(endDate.getFullYear() + 1);
    }

    const byDay: string[] = classObj?.schedule?.by_day || [];
    const count: number | undefined = classObj?.schedule?.count;
    const frequency = classObj?.schedule?.frequency;
    const interval = classObj?.schedule?.interval ?? 1;

    // --- Get allowed scheduled dates ---
    let scheduledDates: Date[] = [];
    if (frequency === 'daily') {
      scheduledDates = getDatesDaily(startDate, interval, endDate);
    } else if (frequency === 'weekly') {
      scheduledDates = byDay.length > 0 ? getDatesByDay(startDate, endDate, byDay) : [startDate];
    } else if (frequency === 'monthly') {
      const byMonthDay: number[] = classObj?.schedule?.by_month_day || [];
      const byPosition: number | null = classObj?.schedule?.by_position ?? null;

      // Case 1: by_month_day has values (Day of month scenarios)
      if (byMonthDay.length > 0) {
        let current = new Date(startDate.getFullYear(), startDate.getMonth(), 1);
        current.setHours(0, 0, 0, 0);

        while (!endDate || current <= endDate) {
          const year = current.getFullYear();
          const month = current.getMonth();

          byMonthDay.forEach((dayNum) => {
            let candidate: Date;

            if (dayNum === -1) {
              // Last day of the month
              candidate = getLastDayOfMonth(year, month);
            } else if (dayNum > 0) {
              // Specific day of month
              candidate = new Date(year, month, dayNum);
            }

            if (candidate && !isNaN(candidate.getTime()) &&
              candidate >= startDate && (!endDate || candidate <= endDate)) {
              scheduledDates.push(candidate);
            }
          });

          current.setMonth(current.getMonth() + interval);
        }
      }
      // Case 2: by_day with by_position (Weekday position scenarios)
      else if (byDay.length > 0 && byPosition !== null) {
        let current = new Date(startDate.getFullYear(), startDate.getMonth(), 1);
        current.setHours(0, 0, 0, 0);

        while (!endDate || current <= endDate) {
          const year = current.getFullYear();
          const month = current.getMonth();

          byDay.forEach((weekdayName) => {
            const weekdayLower = weekdayName.trim().toLowerCase();
            const weekdayIndex = dayMapLower[weekdayLower];

            if (weekdayIndex !== undefined) {
              let candidate: Date | null;

              if (byPosition === -1) {
                // Last occurrence of weekday in month
                candidate = getLastWeekdayOfMonth(year, month, weekdayIndex);
              } else if (byPosition > 0) {
                // Nth occurrence of weekday in month (1st, 2nd, 3rd, etc.)
                candidate = getNthWeekdayOfMonth(year, month, weekdayIndex, byPosition);
              }

              if (candidate && candidate >= startDate && (!endDate || candidate <= endDate)) {
                scheduledDates.push(candidate);
              }
            }
          });

          current.setMonth(current.getMonth() + interval);
        }
      }
      // Case 3: No by_day or by_month_day - use start date's day of month
      else {
        let current = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate());
        while (!endDate || current <= endDate) {
          scheduledDates.push(new Date(current));
          current.setMonth(current.getMonth() + interval);
        }
      }
    } else {
      scheduledDates = [startDate];
    }

    // deduplicate & sort
    const uniqueMap = new Map<number, Date>();
    scheduledDates.forEach(d => {
      const t = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
      uniqueMap.set(t, new Date(t));
    });
    scheduledDates = Array.from(uniqueMap.values()).sort((a, b) => a.getTime() - b.getTime());

    scheduledDates = scheduledDates.filter(date => !this.isPastSession(date));
    this.hasUpcomingSessions = scheduledDates.length > 0;
    this.selectedDatesList = this.selectedDatesList.filter(date => !this.isPastSession(date));
    const self = this;

    const formatDate = (date: Date): string => {
      return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: '2-digit' });
    };

    const renderSelectedDates = (dates: Date[]) => {
      if (!selectedDatesContainer) return;
      selectedDatesContainer.innerHTML = '';
      dates.forEach((date) => {
        const span = document.createElement('span');
        const dateText = formatDate(date);
        span.innerHTML = `<strong>${dateText}</strong>`;
        const btn = document.createElement('button');
        btn.innerHTML = '&#10006;';
        btn.onclick = () => {
          const updatedDates = calendar.values.filter((d: Date) => d.getTime() !== date.getTime());
          calendar.values = updatedDates;
          self.selectedDatesList = [...updatedDates];
          renderSelectedDates(updatedDates);
        };
        span.appendChild(btn);
        selectedDatesContainer.appendChild(span);
      });
    };

    const calendar = new ej.calendars.Calendar({
      isMultiSelection: true,
      values: [],
      min: new Date(Math.max(startDate.getTime(), new Date().setHours(0, 0, 0, 0))),
      max: endDate ?? undefined,
      showTodayButton: false,
      renderDayCell: (args: any) => {
        const isAllowed = scheduledDates.some(
          (d) =>
            d.getFullYear() === args.date.getFullYear() &&
            d.getMonth() === args.date.getMonth() &&
            d.getDate() === args.date.getDate()
        );
        if (!isAllowed || this.isPastSession(args.date)) {
          args.isDisabled = true;
          args.element.classList.add('e-disabled');
        }
      },
      change: (args: any) => {
        const maxCount = count ?? Infinity;
        let newList = [...args.values].filter(date => !this.isPastSession(date));
        if (newList.length > maxCount) {
          newList = newList.slice(0, maxCount);
          calendar.values = newList;
        }
        self.selectedDatesList = [...newList];
        renderSelectedDates(newList);
      },
    });

    calendar.appendTo('#multidatecalendar');
    this.selectedDatesList = [];
    this.reChosenDatesList = [];
    renderSelectedDates([]);
  }

  combineDateTime(date: Date, timeString: string): string {
    if (!date || !timeString) return '';

    // Get selected LOCAL calendar values
    const year = date.getFullYear();
    const month = date.getMonth();
    const day = date.getDate();

    const timePart = new Date(timeString);

    // Build datetime in UTC (prevents shifting back a day)
    const combinedUTC = new Date(Date.UTC(
      year,
      month,
      day,
      timePart.getUTCHours(),
      timePart.getUTCMinutes(),
      timePart.getUTCSeconds()
    ));

    return combinedUTC.toISOString();
  }

  hasUpcomingSessions = true;
  isPastSession(date: Date): boolean {
    const now = new Date();
    if (!date || !Number.isFinite(date.getTime())) return true;
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    if (date < today) return true;
    const start = this.classData?.class_start_time;
    if (!start || !Number.isFinite(new Date(start).getTime())) return false;
    return new Date(this.combineDateTime(date, start)).getTime() <= now.getTime();
  }

  addToCart() {
    if (!this.selectedDatesList.length || this.selectedDatesList.some(date => this.isPastSession(date))) {
      this.toastMessage.Error('Choose an upcoming session before adding this class to your cart.', 4000);
      return;
    }
    if (!this.classData) return;
    if (classNeedsRegistrationInfo(this.classData) &&
        (!this.fieldDataAvailable || !classFieldsReady(this.classData, this.additionalInfo.fields))) {
      this.toastMessage.Error(this.additionalInfo.classFieldsLoading
        ? 'Registration questions are still loading. Please wait.'
        : 'Required registration questions are unavailable. Please retry or contact the organizer.', 5000);
      if (!this.additionalInfo.classFieldsLoading) this.additionalInfo.fetchFields('class');
      return;
    }
    if (this.additionalInfoRequired && this.fieldDataAvailable) {
      this.additionalInfo.openAdditionalInfoModal();
      return;
    } else {
      if (!this.classData || !this.classData.class_id) return;
      // Check if class is full
      if (
        this.classData.available_capacity !== undefined &&
        this.classData.available_capacity <= 0
      ) {
        this.toastMessage.Error('This class is full and cannot be added to the cart.', 4000);
        return;
      }

      const availabilityPayload = {
        account_id: this.classData?.account_id,
        owner_account_id: this.classData?.account_id,
        class_id: this.classData.class_id,
        signup_classes: this.selectedDatesList.map((date: Date) => ({
          account_id: this.classData?.account_id,
          class_id: this.classData.class_id,
          class_date: this.combineDateTime(date, this.classData.class_start_time),
          quantity: 1,
          recurring: this.classData?.schedule?.frequency !== 'onetime',
          repeat_count: this.classData?.schedule?.count || 0,
          notes: this.form?.value?.notes || '',
        })),
      };

      const schedulePayload = {
        account_id: this.classData?.account_id,
        owner_account_id: this.classData?.account_id,
        class_id: this.classData.class_id,
        start_date: this.classData.class_start_time,
      };

      this.spinnerService.show();

      // Fetch schedule (if needed)
      this.classService
        .getSchedule(this.organizationid, this.classList[0].class_id, schedulePayload)
        .subscribe({
          next: (res: any) => {
            if (res?.schedule?.length > 0) {
              // You can use schedule data here if needed
            }
          },
          error: (err) => {
            console.error('Schedule fetch failed', err);
            this.toastMessage.Error('Could not fetch schedule', 5000);
          },
        });

      // Check class availability
      this.classService
        .getAvailability(this.organizationid, this.classList[0].class_id, availabilityPayload)
        .subscribe({
          next: (res: any) => {
            this.spinnerService.hide();

            const hasAvailableClass = res?.some(
              (item: any) => item.available_capacity > 0
            );

            if (!hasAvailableClass) {
              this.toastMessage.Error('This class is full and cannot be added to the cart.', 4000);
              return;
            }

            if (res && res.length > 0) {
              // Prepare cart entry data
              let data: any = {
                ...this.classData,
                selectedDates: res
                  .filter((item: any) => item.available_capacity > 0)
                  .map((item: any) => item.class_date_time),
                quantity: 1,
              };

              let cartData: any = this.common.getCart(
                this.organizationid,
                this.common.classCartType
              );

              // Ensure valid cart object
              if (cartData) {
                if (cartData?.organization_id == this.common.campaignData.organization_id) {
                  if (!cartData.classTypes) cartData.classTypes = [];
                } else {
                  this.common.emptyCart(this.common.classCartType);
                  cartData = {
                    organization_id: this.common?.campaignData?.organization_id,
                    classTypes: [],
                  };
                }
              } else {
                this.common.emptyCart(this.common.classCartType);
                cartData = {
                  organization_id: this.common?.campaignData?.organization_id,
                  classTypes: [],
                };
              }

              //Check if same class already exists in cart
              const existingClassForSameDate = cartData.classTypes.find(
                (c: any) =>
                  c.class_id === this.classData.class_id &&
                  c.selectedDates?.some((date: string) =>
                    data.selectedDates.includes(date)
                  )
              );

              if (existingClassForSameDate) {
                this.toastMessage.Error('This class is already added for the selected date(s).', 4000);
                return;
              }

              //If same class exists but for different dates → merge new ones
              const sameClassEntry = cartData.classTypes.find(
                (c: any) => c.class_id === this.classData.class_id
              );

              if (sameClassEntry) {
                const mergedDates = [
                  ...new Set([...sameClassEntry.selectedDates, ...data.selectedDates]),
                ];
                sameClassEntry.selectedDates = mergedDates;
                this.toastMessage.Success('Additional date(s) added for this class.', 2000);
              } else {
                // Otherwise add as a new class entry
                cartData.classTypes.push(data);
                this.toastMessage.Success('Class added to cart.', 2000);
              }

              // Save updated cart
              this.common.addToCart(cartData, this.common.classCartType);

              // Check if additional info required
              if (classNeedsRegistrationInfo(this.classData)) {
                this.additionalInfoRequired = true;
              }
            } else {
              this.toastMessage.Error('Check your class availability', 5000);
            }
          },
          error: (err) => {
            this.spinnerService.hide();
            console.error('Availability check failed', err);
            this.toastMessage.Error('Check your class availability', 5000);
          },
        });
    }
  }

  handleAdditionalInfoSubmit(data: any) {
    if (data) {
      this.additionalInfoRequired = false;
      this.addToCart();
    }
  }

  handleFieldDataAvailibility(isAvailable: boolean) {
    this.fieldDataAvailable = isAvailable;
    // Empty or failed responses must never turn off the class's requirement.
    this.additionalInfoRequired = classNeedsRegistrationInfo(this.classData);
  }

  onClassChange(args: any): void {
    this.classTypeList = [];
    this.form.reset();
    this.router.navigate(['/class/classdetail', args.value], {
      queryParams: this.fetchedParams,
    });
  }

  goBack() {
    history.back();
  }
}
