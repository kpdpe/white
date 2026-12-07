import { Component, OnDestroy, OnInit } from '@angular/core';
import { DomSanitizer, Meta, SafeResourceUrl, Title } from '@angular/platform-browser';
import { ActivatedRoute, Router } from '@angular/router';
import { NgxSpinnerService } from 'ngx-spinner';
import { HandleErrors, ToastMessage } from '../../../../_helpers/commonfunction';
import { CommonService } from '../../../../services/common.service';
import { FacebookService } from '../../../../services/facebook.service';
import { environment } from '../../../../../environments/environment';
import Swal from 'sweetalert2';
declare const FB: any;

@Component({
  selector: 'app-referral-home',
  templateUrl: './referral-home.component.html',
  styleUrls: ['./referral-home.component.css']
})
export class ReferralHomeComponent implements OnInit, OnDestroy {
  campaign: any;
  faceBookLikeUrl: string = '';
  twitterUrl: string = '';
  individualid: any;
  organizationid: any;
  campaignsData: any;
  programData: any;
  last_index = 100;
  counter = 100;
  showTxt = 'Show More';
  firstCount = 100;
  status: any;
  emailId: any;
  actionId: any;
  campaignID: any;
  noReferralFounds = false;
  campaignDataEventSubscription: any;
  shareTitle = 'Referral Program'
  showVideoFlag: boolean = false;
  youtubeVideoUrl: SafeResourceUrl = '';
  referralLink: any;
  openCampaignsData: any;
  isSinglePageView = false;
  isAllCampaignView = false;
  program_id: any;
  referralCode: any;
  domain_url = environment.domain_url;

  constructor(
    private faceBook: FacebookService,
    private activatedRoute: ActivatedRoute,
    private router: Router,
    private meta: Meta,
    private title: Title,
    private domSanitizer: DomSanitizer,
    private common: CommonService,
    private toastMessage: ToastMessage,
    private spinnerService: NgxSpinnerService,
    private handleErrors: HandleErrors,
  ) {
    this.activatedRoute.queryParams.subscribe((params: any) => {
      if (JSON.stringify(params) !== '{}') {
        this.organizationid = params.organizationid;
        this.individualid = params.individualid;
      }
      this.emailId = params['emailid'];
      this.actionId = params['actionid'];
      this.referralCode = params['referral_code'] ? params['referral_code'].toUpperCase() : '----';
      this.program_id = params['programid'];

      if (!this.programData) {
        if (params.programid) {
          this.getProgramInfo(params.programid);
        } else {
          this.noReferralFounds = true;
        }
      }
    });
  }

  ngOnInit(): void {
    this.campaignsData = this.common.campaignData;

    this.campaignDataEventSubscription = this.common.getCampaignInfoEventTrigger().subscribe((data: any) => {
      if (!data?.isLoading && data.data) {
        this.campaignsData = data.data;
        this.setMetaData();
      }
    });
    this.getReferralLinkForSharing(false);
  }

  ngOnDestroy(): void {
    this.spinnerService.hide();
    this.campaignDataEventSubscription?.unsubscribe();
  }

  // For referral video this can be needed
  showVideo(videoURl: any) {
    this.showVideoFlag = !this.showVideoFlag
    this.youtubeVideoUrl = this.getTrustedVideoURL(videoURl)
  }

  getTrustedVideoURL(videoURl: any): SafeResourceUrl {
    let srclink = videoURl;

    if (srclink.startsWith('https://www.youtube.com/watch?v=')) {
      let embedlink = srclink.replace('watch?v=', 'embed/')
      let embedlinkFunctions = embedlink + '?loop=1&autoplay=1&mute=1'
      return this.domSanitizer.bypassSecurityTrustResourceUrl(embedlinkFunctions);
    } else if (srclink.startsWith('https://youtu.be')) {
      let embedlink = srclink.replace('https://youtu.be', 'https://www.youtube.com/embed/')
      let embedlinkFunctions = embedlink + '?loop=1&autoplay=1&mute=1'
      return this.domSanitizer.bypassSecurityTrustResourceUrl(embedlinkFunctions);
    }
    else {
      return this.domSanitizer.bypassSecurityTrustResourceUrl(srclink);
    }
  }

  toggleSkil() {
    if (this.counter < 101) {
      this.counter = this.programData?.program_description.length;
      this.showTxt = "Show less";
    } else {
      this.counter = this.last_index;
      this.showTxt = "Show More"
    }
  }

  getReferralLinkForSharing(isBtnClick: boolean) {
    if (this.referralLink) {
      // If the referral link already exists, just copy it if the button is clicked.
      if (isBtnClick) {
        this.copyReferralLink();
      }
      return;
    }

    // this.spinnerService.show();
    this.common.getReferralLink(this.organizationid || this.individualid)?.subscribe((res) => {
      if (res) {
        this.referralLink = res; // Save the fetched referral link
      }
      this.spinnerService.hide();
      if (isBtnClick) {
        this.copyReferralLink(); // Copy the link if triggered by button click
      }
    },
      (error) => {
        // Handle error
        this.spinnerService.hide();
        this.toastMessage.Error("Getting Error While Fetching Referral Link!!");
        this.handleErrors.HandleError(<any>error);
      }
    );
  }

  copyReferralLink() {
    if (!this.referralLink) {
      this.toastMessage.Error("No referral link available.");
      return;
    }

    // Create a temporary input element to hold the referral link
    const tempInput = document.createElement('input');
    tempInput.value = this.referralLink; // Set the referral link as the input's value
    document.body.appendChild(tempInput); // Append the input to the DOM
    tempInput.select(); // Select the input's content

    try {
      // Execute the copy command
      document.execCommand('copy');
      // Notify the user that the link was copied
      this.toastMessage.Success("Referral link copied to clipboard.");
    } catch (error) {
      // Handle any errors during the copy operation
      this.toastMessage.Error(`Failed to copy text: ${error || 'Unknown error occurred'}`);
    } finally {
      // Clean up by removing the temporary input element
      document.body.removeChild(tempInput);
    }
  }

  getProgramInfo(programId: any) {
    // this.spinnerService.show();
    this.common.getReferralProgram(programId).subscribe((res: any) => {
      if (res) {
        this.programData = res;
        this.setMetaData();
      }
      if (!this.programData) {
        this.noReferralFounds = true;
      }
      this.spinnerService.hide();
    },
      error => {
        this.spinnerService.hide();
        this.handleErrors.HandleError(error);
      });
  }

  setMetaData() {

    if (this.programData) {
      let image_url = `${this.domain_url}/assets/images/Newui-image/referral_landing_page.webp`;


      this.title.setTitle(this.shareTitle);
      this.meta.updateTag({ property: 'og:title', content: `${this.shareTitle}` });
      this.meta.updateTag({ property: 'og:description', content: this.programData?.program_description });
      // this.meta.updateTag({ property: 'og:url', content: this.referralLink });

      this.meta.updateTag({ property: 'og:image', content: image_url });
      this.meta.updateTag({ property: 'og:image:width', content: '300' });
      this.meta.updateTag({ property: 'og:image:height', content: '200' });
      this.meta.updateTag({ property: 'og:type', content: 'website' });
      this.meta.updateTag({ property: 'fb:app_id', content: '818089353281779' });

      this.faceBookLikeUrl = `https://www.facebook.com/plugins/like.php?href=${this.domain_url}${this.router.url}&width=108&layout=button_count&action=like&size=large&share=false&height=21&appId=818089353281779`;

      this.meta.updateTag({ property: 'twitter:title', content: `${this.shareTitle}` });
      this.meta.updateTag({ property: 'twitter:description', content: this.programData?.program_description });

      this.meta.updateTag({ property: 'twitter:image', content: image_url });
      this.meta.updateTag({ property: 'twitter:card', content: 'summary_large_image' });
    }
    if (this.campaignsData) {
      let tinyurl = this.common.getTinyUrl(this.campaignsData?.referral_short_code, `${this.domain_url}${this.router.url}`);
      this.meta.updateTag({ property: 'og:url', content: `${tinyurl}` });
      this.meta.updateTag({ property: 'twitter:site', content: tinyurl });
    }

  }

  openShareDialogue(): void {
    this.faceBook.share(this.common.getTinyUrl(this.campaignsData?.referral_short_code, `${this.domain_url}${this.router.url}`));
  }

  twitterShare(): void {
    // this.twitterUrl =
    //   'http://twitter.com/share?text=' +
    //   this.programData?.program_name.replace(/&/g, '%26') +
    //   '%20&url=' +
    //   `${this.referralLink}`;
    // window.open(this.twitterUrl);

    const encodedProgramName = encodeURIComponent(this.programData?.program_name || '');
    const encodedReferralLink = encodeURIComponent(this.referralLink || '');
    this.twitterUrl =
      `https://twitter.com/share?text=${encodedProgramName}&url=${this.common.getTinyUrl(this.campaignsData?.referral_short_code, `${this.domain_url}${this.router.url}`)}`;
    window.open(this.twitterUrl);
  }
  instagramShare() {
    let instagramUrl =
      'https://www.instagram.com/accounts/login/?text=' +
      ':%20' +
      encodeURIComponent(`${this.common.getTinyUrl(this.campaignsData?.referral_short_code, `${this.domain_url}${this.router.url}`)}`);
    window.open(instagramUrl);
    return false;
  }
  whatsappShare(): void {
    let whatsappUrl = `https://api.whatsapp.com/send?phone=&text=` + `${this.common.getTinyUrl(this.campaignsData?.referral_short_code, `${this.domain_url}${this.router.url}`)}`;
    window.open(whatsappUrl);
  }

  threadShare() {
    navigator.clipboard.writeText(`${this.common.getTinyUrl(this.campaignsData?.referral_short_code, `${this.domain_url}${this.router.url}`)}`);
    let threadsUrl = `https://www.threads.net/login`;
    Swal.fire({
      title: 'Share on Threads!',
      text: '(Note: Before click, please make sure you are logged in into Threads)',
      iconHtml: '<img loading="lazy"  src="../../../assets/images/threads.png ">',
      buttonsStyling: false,
      confirmButtonText: "<i><img  loading='lazy' src=''></i> Copy Link",
      showCancelButton: false,
      showCloseButton: true,
      returnFocus: false,
      focusConfirm: true,
      cancelButtonText:
        "<i><img loading='lazy' src='../../../assets/images/threads.png'></i> Instagram",
      backdrop: 'swal2-backdrop-hide',
      customClass: {
        icon: 'no-border',
        confirmButton: 'border-dark btn btn-light fw-semibold',
        cancelButton: 'border-dark btn btn-light fw-semibold',
      },
    }).then((result) => {
      let dismissValue: any | undefined = result.dismiss;
      if (dismissValue == 'cancel') {
        window.open(threadsUrl, '_blank');
      }
      if (result.isConfirmed) {
        window.open(threadsUrl, '_blank');
      }
    });
  }

  instagramUrlShare() {
    navigator.clipboard.writeText(`${this.common.getTinyUrl(this.campaignsData?.referral_short_code, `${this.domain_url}${this.router.url}`)}`);
    let instagramUrl = `https://www.instagram.com/direct/inbox`;
    Swal.fire({
      title: 'Share on Instagram!',
      text: '(Note: Before click, please make sure you are logged in into Instagram)',
      iconHtml: '<img loading="lazy" src="../../../assets/images/Instagram.png">',
      buttonsStyling: false,
      confirmButtonText: "<i><img loading='lazy'  src=''></i> Copy Link",
      showCancelButton: false,
      showCloseButton: true,
      returnFocus: false,
      focusConfirm: true,
      cancelButtonText:
        "<i><img loading='lazy'  src='../../../assets/images/Instagram.png'></i> Instagram",
      backdrop: 'swal2-backdrop-hide',
      customClass: {
        icon: 'no-border',
        confirmButton: 'border-dark btn btn-light fw-semibold',
        cancelButton: 'border-dark btn btn-light fw-semibold',
      },
    }).then((result) => {
      let dismissValue: any | undefined = result.dismiss;
      if (dismissValue == 'cancel') {
        window.open(instagramUrl, '_blank');
      }
      if (result.isConfirmed) {
        window.open(instagramUrl, '_blank');
      }
    });
  }

  emailUrl() {
    let subject = this.programData?.program_name; // Fallback if undefined
    let description = `${this.programData?.program_description}\n\nTap the link - ${this.common.getTinyUrl(this.campaignsData?.referral_short_code, `${this.domain_url}${this.router.url}`)}`;

    // Directly encode the full description
    let encodedDescription = encodeURIComponent(description);

    // Encode the subject
    let encodedSubject = encodeURIComponent(subject);

    // Construct the email and Outlook URLs
    let emailURL = `https://mail.google.com/mail/?view=cm&fs=1&tf=1&to=&su=${encodedSubject}&body=${encodedDescription}&ui=2&tf=1&pli=1&bcc=`;
    let outlookURL = `https://outlook.office.com/?path=/mail/action/compose&to=&subject=${encodedSubject}&body=${encodedDescription}`;

    // Display the Swal modal
    Swal.fire({
      title: 'Choose the platform!',
      text: '(Note: Before clicking, please make sure you are logged into Outlook or Gmail)',
      icon: 'question',
      buttonsStyling: false,
      confirmButtonText:
        "<i><img loading='lazy'  src='../../../assets/images/icons8-microsoft-outlook-2019.svg'></i> Outlook",
      showCancelButton: true,
      showCloseButton: true,
      returnFocus: false,
      focusConfirm: false,
      cancelButtonText:
        "<i><img loading='lazy'  src='../../../assets/images/icons8-gmail-30.svg'></i> Gmail",
      backdrop: 'swal2-backdrop-hide',
      customClass: {
        confirmButton: 'border-dark btn btn-light fw-semibold',
        cancelButton: 'border-dark btn btn-light fw-semibold',
      },
    }).then((result) => {
      let dismissValue: any | undefined = result.dismiss;
      if (dismissValue == 'cancel') {
        window.open(emailURL, '_blank');
      }
      if (result.isConfirmed) {
        window.open(outlookURL, '_blank');
      }
    });
  }

  nextdoorShare() {
    const bodyText = `${this.programData?.program_name}\n\n${this.programData?.program_description}\n\nClick the link - ${this.common.getTinyUrl(this.campaignsData?.referral_short_code, `${this.domain_url}${this.router.url}`)}`;
    const encodedText = encodeURIComponent(bodyText);
    const nextdoorUrl = `https://nextdoor.com/sharekit/?source={Share%20Source}&body=${encodedText}`;
    window.open(nextdoorUrl);
  }

  async iframeClicked() {
    this.checkIfLoggedIn((isLoggedIn: boolean) => {

      if (!isLoggedIn) {
        setTimeout(() => {
          // window.open("https://www.facebook.com/login", "_blank")
        }, 1500);
      }
    });
  }

  checkIfLoggedIn(callback: (isLoggedIn: boolean) => void): void {
    FB.getLoginStatus(response => {
      this.status = response.status;
      if (response.status === 'connected') {
        callback(true);
      } else if (response.status === 'unknown') {
        // this.toastMessage.Error("Please login into your facebook account");
        callback(false);
      } else {
        // this.toastMessage.Error("Please login into your facebook account");
        callback(false);
      }
    });
  }

  likeButton() {
    if (this.status !== 'connected') {
      this.toastMessage.Error("Please login into your facebook account");
      setTimeout(() => {
        window.open("https://www.facebook.com/login", "_blank")
      }, 1500);
    }
  }
}
