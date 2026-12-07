import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Params, Router } from '@angular/router';
import { FacebookService } from '../../../../services/facebook.service';
import { Meta, SafeResourceUrl, Title } from '@angular/platform-browser';
import Swal from 'sweetalert2';
import { NgxSpinnerService } from 'ngx-spinner';
import { ToastMessage } from '../../../../_helpers/commonfunction';
import { environment } from '../../../../../environments/environment';
import { CommonService } from '../../../../services/common.service';
import { Subscription, timer } from 'rxjs';
declare const FB: any;

@Component({
  selector: 'app-spotlight-home',
  templateUrl: './spotlight-home.component.html',
  styleUrls: ['./spotlight-home.component.css']
})
export class SpotlightHomeComponent implements OnInit, OnDestroy {

  currentPage = 1;
  pageSize = 3;
  // qrcode_id: any;
  fetchedParams: any;
  organizationid: any;
  campaignsData: any;
  isActive!: number;
  showVideoFlag: boolean = false;
  youtubeVideoUrl: SafeResourceUrl = '';
  noCausesFound = false;
  showTxt = 'Show More';
  firstCount = 100;
  last_index = 100;
  counter = 100;
  status: any;
  campaignDataEventSubscription: any;
  isReadMoreRefresh = false;
  public subscription: Subscription;
  tempCampaignsData: any;
  emailId: any;
  actionId: any;
  spotlightId: any;
  spotlightHeadlines: any[] = [];
  spotlightCauses: any;
  spotlightOrganizations: any[] = [];
  domainName: string = environment.domain;
  domain_url = environment.domain_url;
  faceBookLikeUrl: string = '';
  twitterUrl: string = '';
  cause: any;
  spotlightItemId: any;

  constructor(
    private faceBook: FacebookService,
    private activatedRoute: ActivatedRoute,
    private router: Router,
    private meta: Meta,
    private title: Title,
    private toastMessage: ToastMessage,
    public common: CommonService,
    private spinnerService: NgxSpinnerService
  ) {

    this.activatedRoute.queryParams.subscribe((params: any) => {
      if (JSON.stringify(params) !== '{}') {
        this.organizationid = params.organizationid;
        this.fetchedParams = params;
      }
      this.spotlightId = params['spotlightid'];
    });

    this.activatedRoute.params.subscribe((params) => {
      this.spotlightItemId = params['spotlightitemid'];
      if (!this.spotlightCauses || this.spotlightCauses.length == 0) {
        this.getSpotlights();
      } else {
        const selectedCause = this.spotlightCauses.find((x: any) => {
          return x.spotlight_item_id === this.spotlightItemId;
        });

        if (selectedCause) {
          this.showCause(selectedCause, 0);
        } else {
          this.showCause(this.spotlightCauses[0], 0);
        }
      }
    })


  }

  ngOnInit() {
    this.campaignsData = this.common.campaignData;

    this.campaignDataEventSubscription = this.common.getCampaignInfoEventTrigger().subscribe((data: any) => {
      if (!data?.isLoading && data.data) {
        this.tempCampaignsData = data.data;
        // this.setMetaData();
      }
    });

    timer(200).subscribe(() => {
      this.isReadMoreRefresh = true;
    });

    // this.pageSettings = { pageSize: this.pageSize, currentPage: 1 };
    this.showVideoFlag = false;

  }

  ngOnDestroy(): void {
    if (this.campaignDataEventSubscription) {
      this.campaignDataEventSubscription?.unsubscribe();
    }
  }

  slideConfig = {
    slidesToShow: 4,
    slidesToScroll: 1,
    centerPadding: '20px',
    infinite: false,
    autoplay: false,
    arrows: false,
    dots: true,
    vertical: false,
    adaptiveHeight: true,
    autoplaySpeed: 1500,
    verticalSwiping: true,
    responsive: [
      {
        breakpoint: 1200,
        settings: {
          slidesToShow: 3,
          slidesToScroll: 1
        }
      },
      {
        breakpoint: 768,
        settings: {
          slidesToShow: 2,
          slidesToScroll: 1
        }
      },
      {
        breakpoint: 480,
        settings: {
          slidesToShow: 1,
          slidesToScroll: 1
        }
      }
    ]
  };

  causeconfig = {
    "slidesToShow": 4,
    "slidesToScroll": 1,
    'centerPadding': '20px',
    "infinite": false,
    "autoplay": false,
    'arrows': false,
    "dots": true,
    'vertical': false,
    "adaptiveHeight": true,
    "autoplaySpeed": 1500,
    "verticalSwiping": true,
    responsive: [
      {
        breakpoint: 1200,
        settings: {
          slidesToShow: 3,
          slidesToScroll: 1
        }
      },
      {
        breakpoint: 768,
        settings: {
          slidesToShow: 2,
          slidesToScroll: 1
        }
      },
      {
        breakpoint: 480,
        settings: {
          slidesToShow: 1,
          slidesToScroll: 1
        }
      }
    ]
  };

  // getCurrentCampaign(campaignsData) {
  //   let currentCampaign = campaignsData?.open_campaigns?.filter((x: any) => {
  //     return x.qrcode_id == this.qrcode_id?.trim()
  //   });
  //   if (currentCampaign && currentCampaign?.length > 0) {
  //     return currentCampaign[0];
  //   }
  //   else if (this.campaignsData?.open_campaigns?.length > 0) {
  //     return this.campaignsData?.open_campaigns[0];
  //   }
  // }

  getSpotlights() {
    this.common.getSpotlightData().subscribe((res: any) => {
      if (res) {
        this.spotlightCauses = res.causes || [];
        this.spotlightHeadlines = res.headlines || [];
        this.spotlightOrganizations = res.organizations || [];

        // this.spotlightCauses = res.causes?.filter((c: any) => c.spotlight_item_id === this.spotlightId);

        if (this.spotlightCauses.length > 0) {
          // this.common.showNavigationLink();
          // is selected
          let isSelected = false;

          this.spotlightCauses?.forEach((x: any, index: number) => {
            if (x.spotlight_item_id == this.spotlightItemId) {
              this.isActive = index;
              isSelected = true;
            }
          });

          if (this.spotlightCauses.length <= 2) {
            this.slideConfig = {
              slidesToShow: 4,
              slidesToScroll: 1,
              centerPadding: '20px',
              infinite: false,
              autoplay: false,
              arrows: false,
              dots: true,
              vertical: false,
              adaptiveHeight: true,
              autoplaySpeed: 1500,
              verticalSwiping: true,
              responsive: [
                {
                  breakpoint: 1200,
                  settings: {
                    slidesToShow: 3,
                    slidesToScroll: 1
                  }
                },
                {
                  breakpoint: 768,
                  settings: {
                    slidesToShow: 2,
                    slidesToScroll: 1
                  }
                },
                {
                  breakpoint: 480,
                  settings: {
                    slidesToShow: 1,
                    slidesToScroll: 1
                  }
                }
              ]
            };
          }
          if (isSelected) {
            let selectCause = this.spotlightCauses[this.isActive];
            if (this.isActive + 1 > this.pageSize) {
              let gotopage = this.spotlightCauses.length / this.pageSize + 1;
              let start = (gotopage - 1) * this.pageSize;

              this.currentPage = gotopage;
            }

            this.showCause(selectCause, this.isActive);
          } else {
            this.router.navigate(['/spotlight', this.spotlightCauses[0].spotlight_item_id], {
              queryParams: this.fetchedParams,
            });
            // this.showCause(this.eventList[0], 0)
          }
        } else {
          this.noCausesFound = true;
        }
      }
      else {
        this.noCausesFound = true;
      }
    },
      error => {
        this.spinnerService.hide();

      });
  }

  toggleSkil() {
    if (this.counter < 101) {
      this.counter = this.cause?.description.length;
      this.showTxt = 'Show less';
    } else {
      this.counter = this.last_index;
      this.showTxt = 'Show More';
    }
  }

  showCause(data: any, index: number) {
    this.showVideoFlag = false;
    this.cause = null;
    this.spinnerService.hide();
    const queryParams: Params = {
      spotlightid: this.spotlightId,
      organizationid: this.organizationid,
    };
    this.router.navigate([], {
      relativeTo: this.activatedRoute,
      queryParams: this.fetchedParams,
      queryParamsHandling: 'merge', // remove to replace all query params by provided
    });

    this.cause = data;

    const causeDesciption = this.cause?.description?.substring(0, this.firstCount)
    this.last_index = causeDesciption.lastIndexOf(' ');
    if (this.last_index > this.firstCount)
      this.last_index = this.firstCount;
    this.counter = this.last_index;

    this.showTxt = "Show More";

    timer(200).subscribe(() => {
      this.isReadMoreRefresh = true;
    });
    //this.isActive = index;

    // this.cause = this.spotlightCauses[index]
    this.title.setTitle(this.cause?.campaign_name?.trim() || "Spotlight Cause");
    this.meta.updateTag({ property: 'og:title', content: `${this.cause?.campaign_name?.trim()}` });
    this.meta.updateTag({ property: 'og:description', content: this.cause?.description });
    this.meta.updateTag({ property: 'og:url', content: this.cause?.learn_more_url?.trim() });
    this.meta.updateTag({ property: 'og:image', content: this.cause?.image_url });
    this.meta.updateTag({ property: 'og:image:width', content: '600' });
    this.meta.updateTag({ property: 'og:image:height', content: '315' });
    this.meta.updateTag({ property: 'og:type', content: 'website' });
    this.meta.updateTag({ property: 'fb:app_id', content: '818089353281779' });

    this.title.setTitle(this.cause?.campaign_name?.trim() || "Spotlight Cause");
    this.meta.updateTag({ property: 'twitter:title', content: `${this.cause?.campaign_name?.trim()}` });
    this.meta.updateTag({ property: 'twitter:description', content: this.cause?.description });
    this.meta.updateTag({ property: 'twitter:site', content: this.cause?.learn_more_url?.trim() }); // it will contain the live url
    this.meta.updateTag({ property: 'twitter:image', content: this.cause?.image_url });
    this.meta.updateTag({ property: 'twitter:card', content: 'summary_large_image' });

    this.faceBookLikeUrl = `https://www.facebook.com/plugins/like.php?href=${this.domain_url}${this.router.url}&width=108&layout=button_count&action=like&size=large&share=false&height=21&appId=818089353281779`;
  }

  onRowSelected(args: any) {
    if (args && args['spotlight_item_id'] && args['campaign_id']) {
      this.selectCause(args['spotlight_item_id'], args['campaign_id']);
    }
  }

  selectCause(spotlightItem_id: string, campaign_Id: string) {
    let url = `/spotlight/${spotlightItem_id}?spotlightid=${this.fetchedParams.spotlightid}`;

    if (this.fetchedParams.organizationid) {
      url += '&organizationid=' + this.fetchedParams.organizationid;
    }
    if (this.emailId && this.actionId) {
      url += '&emailid=' + this.emailId + '&actionid=' + this.actionId;
    }
    this.isReadMoreRefresh = false;
    let ele = document.querySelector("#mvLTabs");
    this.common.scrollTo(ele)
    // this.router.navigateByUrl(url);
    this.router.navigate(
      ['/spotlight', spotlightItem_id],
      {
        relativeTo: this.activatedRoute,
        queryParams: this.fetchedParams,

      });
  }

  openShareDialogue(): void {
    this.faceBook.share(this.cause?.learn_more_url);
  }

  twitterShare(): void {
    this.twitterUrl =
      'http://twitter.com/share?text=' +
      this.cause?.headline_message.replace(/&/g, '%26') +
      '%20&url=' +
      this.cause?.learn_more_url;
    window.open(this.twitterUrl);
  }
  instagramShare() {
    let instagramUrl =
      'https://www.instagram.com/accounts/login/?text=' +
      ':%20' +
      encodeURIComponent(this.cause?.learn_more_url);
    window.open(instagramUrl);
    return false;
  }
  whatsappShare(): void {
    let whatsappUrl = `https://api.whatsapp.com/send?phone=&text=` + this.cause?.learn_more_url;
    window.open(whatsappUrl);
  }
  threadShare() {
    navigator.clipboard.writeText(this.cause?.learn_more_url);
    let threadsUrl = `https://www.threads.net/login`;
    Swal.fire({
      title: 'Share on Threads!',
      text: '(Note: Before click, please make sure you are logged in into Threads)',
      iconHtml: '<img loading="lazy"  src="../../../assets/images/threads.png ">',
      buttonsStyling: false,
      confirmButtonText: "<i><img loading='lazy'  src=''></i> Copy Link",
      showCancelButton: false,
      showCloseButton: true,
      returnFocus: false,
      focusConfirm: true,
      cancelButtonText:
        "<i><img loading='lazy'  src='../../../assets/images/threads.png'></i> Instagram",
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
    navigator.clipboard.writeText(this.cause?.learn_more_url);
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
    let subject = this.cause?.headline_message;
    let description = `${this.cause.description} +\n+ Tap the link - ${this.cause?.learn_more_url}`;
    var str = '';
    str = description.replace('\n', '%0A%0A');
    let emailURL = `https://mail.google.com/mail/?view=cm&fs=1&tf=1&to=&su=${subject}&body=${str}&ui=2&tf=1&pli=1&bcc=`;
    let outlookURL = `https://outlook.office.com/?path=/mail/action/compose&to=&subject=${subject}&body=${str}`;
    Swal.fire({
      title: 'Choose the platform!',
      text: '(Note: Before click, please make sure you are logged in into outlook or email)',
      icon: 'question',
      buttonsStyling: false,
      confirmButtonText:
        "<i><img loading='lazy'  src='../../../assets/images/icons8-microsoft-outlook-2019.svg'></i> Outlook",
      showCancelButton: true,
      showCloseButton: true,
      returnFocus: false,
      focusConfirm: false,
      // allowOutsideClick:false,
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
    const bodyText = `${this.cause?.headline_message}\n\n${this.cause.description}\n\nClick the link - ${this.common.getTinyUrl(this.cause?.tiny_url_code, `${this.domain_url}${this.router.url}`)}`;
    const encodedText = encodeURIComponent(bodyText);
    const nextdoorUrl = `https://nextdoor.com/sharekit/?source={Share%20Source}&body=${encodedText}`;
    window.open(nextdoorUrl);
  }
  showVideo(videoURl: any) {
    this.showVideoFlag = !this.showVideoFlag;
    this.youtubeVideoUrl = this.common.getTrustedVideoURL(videoURl);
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
