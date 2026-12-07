import { Component, EventEmitter, OnDestroy, OnInit, Output } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { NgxSpinnerService } from 'ngx-spinner';
import { AccountService } from '../../services/account.service';
import { AuthenticationService } from '../../services/authentication.service';
import { CommonService } from '../../services/common.service';
import { HandleErrors, ToastMessage } from '../../_helpers/commonfunction';
import { ValidatorService } from '../../_helpers/validator.service';

@Component({
  selector: 'app-update-password',
  templateUrl: './update-password.component.html',
  styleUrls: ['./update-password.component.css']
})
export class UpdatePasswordComponent implements OnInit, OnDestroy {

  form: FormGroup;
  @Output() UpdatePasswordResultEvent = new EventEmitter<any>();
  signInSpinner = 'signInSpinner'
  constructor(private accountService: AccountService, private authService: AuthenticationService, private spinnerService: NgxSpinnerService
    , private common: CommonService, private toastMessage: ToastMessage, private handleErrors: HandleErrors) {
  }
  ngOnDestroy(): void {

  }
  ngOnInit(): void {
    this.form = new FormGroup({
      password: new FormControl('', [
        Validators.required,
        Validators.minLength(8),
        ValidatorService.PasswordValidator(new RegExp("(?=.*[0-9])"), {
          requiresDigit: true
        }),
        ValidatorService.PasswordValidator(new RegExp("(?=.*[A-Z])"), {
          requiresUppercase: true
        }),
        ValidatorService.PasswordValidator(new RegExp("(?=.*[a-z])"), {
          requiresLowercase: true
        }),
        ValidatorService.PasswordValidator(new RegExp("(?=.*[$@^!%*?&])"), {
          requiresSpecialChars: true
        })
      ]),
      confirmPassword: new FormControl('')
    })

    this.form.controls["confirmPassword"].addValidators([Validators.required, ValidatorService.PasswordMismatchValidator(this.form.controls["password"])])
  }

  onUpdatePassword() {
    if (this.form.valid) {
      this.spinnerService.show(this.signInSpinner);
      let data: any = {
        callSignIn: true,
        updatePasswordFormData: this.form.value
      }
      this.UpdatePasswordResultEvent.next(data);
      
    }
    else {
      this.common.markAsTouchedFormControl(this.form);
    }

  }

  onCancel() {
    let data: any = {
      isCancel: true
    }
    this.UpdatePasswordResultEvent.next(data);
  }


}
