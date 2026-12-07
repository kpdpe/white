import { Component, EventEmitter, OnDestroy, OnInit, Output } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { NgxSpinnerService } from 'ngx-spinner';
import { AccountService } from '../../services/account.service';
import { AuthenticationService } from '../../services/authentication.service';
import { CommonService } from '../../services/common.service';
import { HandleErrors, ToastMessage } from '../../_helpers/commonfunction';
import { ValidatorService } from '../../_helpers/validator.service';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-signin',
  templateUrl: './signin.component.html',
  styleUrls: ['./signin.component.css']
})
export class SigninComponent implements OnInit, OnDestroy {

  form: FormGroup;
  @Output() SignInResultEvent = new EventEmitter<any>();
  @Output() ForceUpdatePasswordResultEvent = new EventEmitter<any>();
  signInSpinner ='signInSpinner';
  isMfaRequiredRes: boolean = false;
  constructor(private accountService: AccountService, private authService: AuthenticationService
    , private spinnerService: NgxSpinnerService, private common: CommonService, private toastMessage: ToastMessage, private handleErrors: HandleErrors) {
  }
  ngOnDestroy(): void {
      
  }
  ngOnInit(): void {
    this.form = new FormGroup({
      username: new FormControl('', [Validators.required, ValidatorService.noWhitespaceValidator]),
      password: new FormControl('', [
        Validators.required,
        ValidatorService.noWhitespaceValidator
      ])
    })

    this.authService.getForceUpdatePasswordEventTrigger().subscribe((data: any) => {
      if (data?.callSignIn) {
        this.signInCall(data.signInRequest);
      }
      
    });
  }
  
  onSignIn() {
    if (this.form.valid) {
      this.signInCall(this.form.value);
    }
    else {
      this.common.markAsTouchedFormControl(this.form);
    }
    
  }

  signInCall(request) {
    this.spinnerService.show(this.signInSpinner);

    this.accountService.signIn(request).subscribe((res: any) => {
      if (res) {
        if (res?.mfa_required_response) {
          this.isMfaRequiredRes = true;
          this.spinnerService.hide(this.signInSpinner);
          // If MFA is required, prompt for TOTP
          this.promptFor2faCode(res?.mfa_required_response, this.form.value);
        }
        else if (res.user_account_status == 'force_change_password'
          && res?.new_password_required_response) {
          this.spinnerService.hide();
          // show reset password
          // this.forceUpdatePasswordModal.show();
          let data: any = {
            isForceUpdatePassword: true,
            signInReponse: res,
            signInRequest: { ...request }
          }
          this.ForceUpdatePasswordResultEvent.next(data);
        }
        else {
          this.authService.setSignInResponse(res);
          let data: any = {
            isLoggedIn: true
          }
          this.SignInResultEvent.next(data);
        }
      }
      this.spinnerService.hide(this.signInSpinner);
    }, error => {
      // handle error
      this.spinnerService.hide(this.signInSpinner);
      this.handleErrors.HandleError(error);

    });
  }

  onCancel() {
    let data: any = {
      isCancel: true
    }
    this.SignInResultEvent.next(data);
  }

  onForgetPassword() {
    let data: any = {
      isCancel: true,
      isForgetPassword :true
    }
    this.SignInResultEvent.next(data);
  }

  onSignUpClick() {
    let data: any = {
      isCancel: true,
      isForgetPassword: false,
      isSignUp :true
    }
    this.SignInResultEvent.next(data);
  }

  private promptFor2faCode(mfaResponse: any, loginRequest: any): void {
    Swal.fire({
      title: "Two-Factor Authentication",
      text: "Enter the 6-digit code from your Authenticator App or SMS.",
      input: "text",
      inputPlaceholder: "Enter 6-digit code",
      inputAttributes: {
        maxlength: "6",
        inputmode: "numeric",
        pattern: "[0-9]{6}",
        autocapitalize: "off",
        autocorrect: "off",
        style: "text-align: center; font-size: 16px;"
      },
      showCancelButton: true,
      confirmButtonText: "Verify",
      cancelButtonText: "Cancel",
      icon: "info",
      didOpen: () => {
        const input = Swal.getInput();
        input.addEventListener("input", () => {
          input.value = input.value.replace(/[^0-9]/g, ""); // Enforce numeric input
        });
      }
    }).then((result) => {
      if (result.isConfirmed && result.value) {
        this.completeMfaLogin(mfaResponse, result.value, loginRequest);
      }
    });
  }

  private completeMfaLogin(mfaResponse: any, otpCode: string, loginRequest: any) {
    this.spinnerService.show(this.signInSpinner);
    const requestBody: any = {
      username: loginRequest?.username,
      password: loginRequest?.password,
      session: mfaResponse?.session,
      mfa_type: mfaResponse?.mfa_type,
      otp_code: otpCode
    };

    this.accountService.signIn(requestBody).subscribe(
      (res: any) => {
        if (res) {
          this.authService.setSignInResponse(res);
          let data: any = {
            isLoggedIn: true
          }
          this.SignInResultEvent.next(data);
        }
        this.spinnerService.hide(this.signInSpinner);
      },
      (error) => {
        this.spinnerService.hide(this.signInSpinner);
        this.handleErrors.HandleError(<any>error);
      }
    );
  }
}
