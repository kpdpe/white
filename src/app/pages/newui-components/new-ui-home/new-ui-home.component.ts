import { Component, Inject, OnInit, PLATFORM_ID } from '@angular/core';
import { ActivatedRoute, Params, Router } from '@angular/router';
// import { FacebookService } from '../../../services/facebook.service';
import { DomSanitizer, Meta, SafeResourceUrl, Title } from '@angular/platform-browser';
import { isPlatformBrowser } from '@angular/common';
import Swal from 'sweetalert2';
import { CampaignService } from '../../../services/campaign.service';
import { CarouselButtonVisibility, CarouselSwipeMode } from "@syncfusion/ej2-angular-navigations";
import { saveAs } from 'file-saver';
import { NgxSpinnerService } from 'ngx-spinner';
import { HandleErrors, ToastMessage } from '../../../_helpers/commonfunction';
import { environment } from '../../../../environments/environment';
import { CommonService } from '../../../services/common.service';
import { Subscription } from 'rxjs';
import { SqlService } from '../../../services/sql.service';
// import { SocialSharingService } from '../../../services/social-sharing.service';
declare const FB: any;

@Component({
  selector: 'app-new-ui-home',
  templateUrl: './new-ui-home.component.html',
  styleUrls: ['./new-ui-home.component.css']
})
export class NewUiHomeComponent implements OnInit {
  campaign: any;
  campaignsData: any;
  openCampaignsData: any;
  imageLoad: boolean = false;
  isActive!: number;
  domainName: string = environment.domain;
  faceBookLikeUrl: string = '';
  twitterUrl: string = '';
  whatsappUrl: string = '';
  threadsUrl: string = '';
  nextDoorUrl: string = '';
  qrId: any;
  qrcode_id: any;
  fatchedParams: any;
  isQrId: boolean = true;
  orgId = '';
  heading: any;
  description: any;
  img_url: any;
  emailURL: any;
  domain_url = environment.domain_url;
  outlookURL: any;
  instagramUrl: string = '';
  shareFoodId: any;
  showVideoFlag: boolean = false;
  youtubeVideoUrl: SafeResourceUrl = '';
  bulletinImageData: any;
  public buttonsVisibility: CarouselButtonVisibility = "VisibleOnHover";
  public autoPlay: Boolean = false;
  public loop: Boolean = true;
  public carouselSwipe: CarouselSwipeMode = ~CarouselSwipeMode.Touch & ~CarouselSwipeMode.Mouse;
  pageSize = 3;
  campaignViewDataList: any = [];
  currentPage = 1
  isSinglePageView = false;
  isAllCampaignView = false;
  last_index = 100;
  counter = 100;
  isLoggedIn: boolean = false;
  status: any;
  donataionData: any = [];
  bulletinVideosData: any = [];
  campaignUpdatesData: any = [];
  isCampaignUpdateLoading = false;
  isRecentGiftsLoading = false;
  hoverbtn = true;
  showTxt = "Show More"
  firstCount = 100
  emailId: any;
  actionId: any;
  organization_Id: any;
  public subscription: Subscription;
  tinyUrlCode: any;

  constructor(
    private campaignService: CampaignService,
    // private faceBook: FacebookService,
    private activatedRoute: ActivatedRoute,
    private router: Router,
    private meta: Meta,
    private title: Title,
    private toastMessage: ToastMessage,
    private domSanitizer: DomSanitizer,
    public common: CommonService,
    private spinnerService: NgxSpinnerService,
    private handleErrors: HandleErrors,
    public sqlService: SqlService,
    @Inject(PLATFORM_ID) private _platformId: Object,
    // private socialSharingService: SocialSharingService
  ) {

    this.activatedRoute.queryParams.subscribe((params: any) => {

      this.emailId = params['emailid'];
      this.actionId = params['actionid'];
      this.organization_Id = params['organizationid'];
      this.qrcode_id = params.qrcode_id;
      if (!this.campaignsData) {
        if (params.qrcode_id) {
          this.getCampaignInfo(params.qrcode_id);
          this.getDashboardInfo(params.qrcode_id, true);
        } else {
          this.getDashboardInfo(params.organizationid, false);
        }
      }
      else {
        let selectDataList = [];
        if (this.qrcode_id) {
          selectDataList = this.openCampaignsData.filter((x: any) => {
            return x.qrcode_id == this.qrcode_id?.trim()
          })
        }
        if (selectDataList?.length > 0) {
          this.showCampain(selectDataList[0], 0)
        }
        else if (this.openCampaignsData?.length > 0) {
          this.showCampain(this.openCampaignsData[0], 0)
        }
      }

    });

  }

  slideConfig = {
    "slidesToShow": 2,
    "slidesToScroll": 1,
    'centerPadding': '60px',
    "infinite": true,
    "autoplay": true,
    'arrows': false,
    'vertical': true,
    "adaptiveHeight": true,
    "autoplaySpeed": 1500,
    "verticalSwiping": true,
  };

  campaignconfig = {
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
  ngOnInit() {
    //this.subscription = this.common.campaignsData$.subscribe(data => {
    //  this.campaignsData$ = data;
    //  this.campaignsData = this.campaignsData$
    //  console.log("org", this.campaignsData)
    //});

    this.spinnerService.show()
    // this.iframeClicked();

    // this.activatedRoute.queryParams.subscribe((params: any) => {


    // });
    this.showVideoFlag = false;
  }

  toggleSkil() {
    if (this.counter < 101) {
      this.counter = this.campaign?.description.length;
      this.showTxt = "Show less";
    } else {
      this.counter = this.last_index;
      this.showTxt = "Show More"
    }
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

  getDashboardInfo(data: string, isQrId: boolean) {

    this.common.emitCampaignInfo({ isLoading: true, data: null });
    this.campaignService.getCampaigns(data, isQrId).subscribe(res => {
      this.common.emitCampaignInfo({ isLoading: false, data: res })
      this.campaignsData = res;
      if (res?.open_campaigns) {
        const openCampaigns = this.campaignsData?.open_campaigns
        this.openCampaignsData = openCampaigns?.filter(campaign => campaign?.show_campaign);
      }
      if (this.openCampaignsData.length == 2) {
        this.campaignconfig = {
          "slidesToShow": 4,
          "slidesToScroll": 1,
          'centerPadding': '20px',
          "infinite": false,
          "autoplay": false,
          'arrows': false,
          "dots": false,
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
        }
      }
      if (res) {
        if (res?.account_type == "user") {
          // this.campaignsData?.individual_campaigns.forEach((x: any, index: number) => {
          //   if (x.qrcode_id == this.campaignsData.selected_individual_campaign.qrcode_id) {
          //     this.isActive = index
          //   }

          // });
          // if (this.campaignsData?.individual_campaigns.length > 0) {
          //   if ((this.isActive + 1) > this.pageSize) {
          //     let gotopage = (this.campaignsData?.individual_campaigns.length / this.pageSize) + 1;
          //     this.pageSettings = { pageSize: this.pageSize, currentPage: gotopage };
          //     let start = (gotopage - 1) * this.pageSize;
          //     this.campaignViewDataList = this.campaignsData?.individual_campaigns.slice(start, start + this.pageSize);
          //     this.currentPage = gotopage;
          //   }
          //   else {
          //     this.campaignViewDataList = this.campaignsData?.individual_campaigns.slice(0, this.pageSize);
          //   }
          // }
          this.showCampain(this.campaignsData['selected_individual_campaign'], this.isActive)
          this.spinnerService.hide()
        }
        else if (res?.account_type == "organization") {
          let selectDataList = this.openCampaignsData?.filter((x: any) => {
            return x.qrcode_id == this.qrcode_id?.trim()
          })

          if (selectDataList?.length > 0) {
            this.showCampain(selectDataList[0], 0)
          }
          else if (this.openCampaignsData?.length > 0) {
            this.showCampain(this.openCampaignsData[0], 0)
          }
          this.spinnerService.hide()
          // this.common.showNavigationLink();
          // this.openCampaignsData.forEach((x: any, index: number) => {
          //   if (x.qrcode_id == this.campaignsData.selected_campaign.qrcode_id) {
          //     this.isActive = index
          //   }

          // })
          // if (this.openCampaignsData.length > 0) {
          //   if ((this.isActive + 1) > this.pageSize) {
          //     let gotopage = (this.openCampaignsData.length / this.pageSize) + 1;
          //     this.pageSettings = { pageSize: this.pageSize, currentPage: gotopage };
          //     let start = (gotopage - 1) * this.pageSize;
          //     this.campaignViewDataList = this.openCampaignsData.slice(start, start + this.pageSize);
          //     this.currentPage = gotopage;
          //   }
          //   else {
          //     this.campaignViewDataList = this.openCampaignsData.slice(0, this.pageSize);
          //   }
          // }

          //let selectCampaign = this.campaignsData['selected_campaign'];
          //this.showCampain(this.campaignsData['selected_campaign'], this.isActive)
        }
      }
    },
    error => {
      this.spinnerService.hide();
      this.handleErrors.HandleError(error);
    });
  }

  onPageChange(args: any) {

    if (args.currentPage) {
      let start = (args.currentPage - 1) * this.pageSize;
      this.campaignViewDataList = this.openCampaignsData.slice(start, start + this.pageSize);
    }
  }


  showCampain(data: any, index: number) {
    this.showVideoFlag = false;
    const queryParams: Params = { qrcode_id: data.qrcode_id, organizationid: data.owner_id };
    this.router.navigate(
      [],
      {
        relativeTo: this.activatedRoute,
        queryParams: queryParams,
        queryParamsHandling: 'merge', // remove to replace all query params by provided
      });

    if (data) {
      if (isPlatformBrowser(this._platformId)) {
        localStorage.removeItem('qrcode_id');
        localStorage.removeItem('organizationid');
        localStorage.setItem('qrcode_id', data.qrcode_id);
        localStorage.setItem('organizationid', data.owner_id);
      }

    }
    this.campaign = data;

    const campDesciption = this.campaign?.description?.substring(0, 100)
    this.last_index = campDesciption.lastIndexOf(' ');
    if (this.last_index > 100)
      this.last_index = 100;
    this.counter = this.last_index;

    //this.title.setTitle(this.campaign?.campaign);
    //this.meta.updateTag({ property: 'og:title', content: `Donate to ${this.campaign?.campaign}` });
    //this.meta.updateTag({ property: 'og:description', content: this.campaign?.description });
    //this.meta.updateTag({ property: 'og:url', content: `${this.domain_url}${this.router.url}` });    // it will contain the live url
    //this.meta.updateTag({ property: 'og:image', content: this.campaign?.image_url });
    //this.meta.updateTag({ property: 'og:image:width', content: '300' });
    //this.meta.updateTag({ property: 'og:image:height', content: '200' });
    //this.meta.updateTag({ property: 'og:type', content: 'website' });
    //this.meta.updateTag({ property: 'fb:app_id', content: '818089353281779' });
    //this.meta.updateTag({property: 'og:image:alt', content:'card image' });

    //this.title.setTitle(this.campaign.campaign);
    //this.meta.updateTag({ property: 'twitter:title', content: `Donate to ${this.campaign?.campaign}` });
    //this.meta.updateTag({ property: 'twitter:description', content: this.campaign?.description });
    //this.meta.updateTag({ property: 'twitter:site', content: `${this.domain_url}${this.router.url}` });    // it will contain the live url
    //this.meta.updateTag({ property: 'twitter:image', content: this.campaign?.image_url });
    //this.meta.updateTag({ property: 'twitter:card', content: 'summary_large_image' });
    this.faceBookLikeUrl = 'https://www.facebook.com/plugins/like.php?href=https%3A%2F%2F' + this.domainName + '.gogiveanywhere.com%2F%3Fqrcode_id%3D' + this.campaign.qrcode_id + '&width=108&layout=button_count&action=like&size=large&share=false&height=21&appId=818089353281779';
    this.twitterUrl = 'http://twitter.com/share?text=' + this.campaign.campaign.replace(/&/g, "%26") + '%20&url=https%3A%2F%2F' + this.domainName + '.gogiveanywhere.com%2F%3Fqrcode_id%3D' + this.campaign.qrcode_id;
    if (this.campaign?.show_full_page) {
      this.isSinglePageView = true;
      this.isAllCampaignView = false;
    }
    else {
      this.isSinglePageView = false;
      this.isAllCampaignView = true;
    }
    if (this.campaignsData?.account_type == "user") {
      this.setDefaultBulletinImages(this.campaignsData?.bulletin_items);
      this.setDefaultBulletinVideos(this.campaignsData?.bulletin_items);
    }
    else if (this.campaignsData?.account_type == "organization") {
      this.getBulletinImages(data.owner_id);
      this.getBulletnVideos(data.owner_id);
    }
    this.donataionData = [];
    this.campaignUpdatesData = []
    this.getCampaignUpdates(data.qrcode_id);
    this.getTransactionData();
    this.tinyUrlCode = this.campaign.tiny_url_code;

  }



  selectCampaign(qrcode_id: string, owner_id: string) {
    this.qrcode_id = qrcode_id;
    let url = `/home?qrcode_id=${this.qrcode_id}&organizationid=${owner_id}`;
    // window.location.href = `/home?qrcode_id=${this.qrcode_id}&organizationid=${owner_id}`;
    if (this.emailId && this.actionId) {
      url += '&emailid=' + this.emailId + '&actionid=' + this.actionId;
    }
    this.router.navigateByUrl(url);
  }

  share(platform: string) {
    const url = `${this.domain_url}${this.router.url}`;
    const title = this.campaign?.name;  // Or this.campaign.campaign in new-ui-home
    const description = this.campaign?.description; // Or this.campaign.description
    // this.socialSharingService.share(platform, url, this.tinyUrlCode, title, description);
  }

  // openShareDialogue(): void {
  //   const timestamp = new Date().getTime();
  //   const url = `${this.domain_url}${this.router.url}&timestamp=${timestamp}`;
  //   this.faceBook.share(url);
  // }

  // twitterShare(): void {
  //   this.twitterUrl = 'http://twitter.com/share?text=' + this.campaign.campaign.replace(/&/g, "%26") + '%20&url=' + `${this.domain_url}${this.router.url}`
  //   window.open(this.twitterUrl)
  // }

  // whatsappShare(): void {
  //   this.whatsappUrl = `https://api.whatsapp.com/send?phone=&text=` + `${this.domain_url}${this.router.url}`
  //   window.open(this.whatsappUrl)
  // }

  // threadShare() {
  //   // this.threadsUrl = 'https://www.threads.net/login?text='+ this.campaign.campaign.replace(/&/g, "%26") + '%20&url=' + `${this.domain_url}${this.router.url}`
  //   // window.open(this.threadsUrl)
  //   navigator.clipboard.writeText(`${this.domain_url}${this.router.url}`);
  //   this.threadsUrl = `https://www.threads.net/login`
  //   Swal.fire({
  //     title: "Share on Threads!",
  //     text: "(Note: Before click, please make sure you are logged in into Threads)",
  //     iconHtml: '<img loading='lazy'  src="../../../assets/images/threads.png ">',
  //     buttonsStyling: false,
  //     confirmButtonText: "<i><img loading='lazy'  src=''></i> Copy Link",
  //     showCancelButton: false,
  //     showCloseButton: true,
  //     returnFocus: false,
  //     focusConfirm: true,
  //     cancelButtonText: "<i><img loading='lazy'  src='../../../assets/images/threads.png'></i> Instagram",
  //     backdrop: 'swal2-backdrop-hide',
  //     customClass: {
  //       icon: 'no-border',
  //       confirmButton: "border-dark btn btn-light fw-semibold",
  //       cancelButton: "border-dark btn btn-light fw-semibold"
  //     }
  //   }).then((result) => {
  //     let dismissValue: any | undefined = result.dismiss
  //     if (dismissValue == 'cancel') {
  //       window.open(this.threadsUrl, "_blank")
  //     }
  //     if (result.isConfirmed) {
  //       window.open(this.threadsUrl, "_blank")
  //     }
  //   })


  // }

  // nextdoorShare() {
  //   const bodyText = `${this.campaign.campaign}\n\n${this.campaign.description}\n\nClick the link - https://${this.domainName}.gogiveanywhere.com${this.router.url}`;
  //   const encodedText = encodeURIComponent(bodyText);
  //   const nextdoorUrl = `https://nextdoor.com/sharekit/?source={Share%20Source}&body=${encodedText}`;
  //   window.open(nextdoorUrl);
  // }


  // instagramUrlShare() {
  //   navigator.clipboard.writeText(`${this.domain_url}${this.router.url}`);
  //   this.instagramUrl = `https://www.instagram.com/direct/inbox`
  //   Swal.fire({
  //     title: "Share on Instagram!",
  //     text: "(Note: Before click, please make sure you are logged in into Instagram)",
  //     iconHtml: '<img loading='lazy'  src="../../../assets/images/Instagram.png">',
  //     buttonsStyling: false,
  //     confirmButtonText: "<i><img loading='lazy'  src=''></i> Copy Link",
  //     showCancelButton: false,
  //     showCloseButton: true,
  //     returnFocus: false,
  //     focusConfirm: true,
  //     cancelButtonText: "<i><img loading='lazy'  src='../../../assets/images/Instagram.png'></i> Instagram",
  //     backdrop: 'swal2-backdrop-hide',
  //     customClass: {
  //       icon: 'no-border',
  //       confirmButton: "border-dark btn btn-light fw-semibold",
  //       cancelButton: "border-dark btn btn-light fw-semibold"
  //     }
  //   }).then((result) => {
  //     let dismissValue: any | undefined = result.dismiss
  //     if (dismissValue == 'cancel') {
  //       window.open(this.instagramUrl, "_blank")
  //     }
  //     if (result.isConfirmed) {
  //       window.open(this.instagramUrl, "_blank")
  //     }
  //   })
  // }

  getQRCodeURL(campaign: any) {
    if (campaign) {
      let param = '&whitelabel=0';
      if (this.emailId && this.actionId) {
        param +=  `&emailid=${this.emailId}&actionid=${this.actionId}` + `&qrcode_id=${this.qrcode_id}`;
      }
      param += `&organizationid=${campaign.owner_id}`;
      if (campaign?.give_now_url?.trim()) {
        window.location.href = campaign?.give_now_url?.trim() + param;
      }
      else {
        this.campaignService.getQRCodeURL(campaign.qrcode_id).subscribe(res => {
          this.spinnerService.hide();
          window.location.href = res + param;
        });
      }
    }
  }

  redirectToRecuringsetup(qrId: any) {
    let URL = environment.website_domain
    if (this.emailId && this.actionId) {
      let redirectingURL = `https://` + URL + `.com/individual/recuringsetup/${qrId}?iswhitelabel=true` + `&emailid=${this.emailId}&actionid=${this.actionId}`
      window.open(redirectingURL, "_blank");
    } else {
      let redirectingURL = `https://` + URL + `.com/individual/recuringsetup/${qrId}?iswhitelabel=true`
      window.open(redirectingURL, "_blank");
    }
  }

  redirectToFutureDonation(qrId: any) {
    let URL = environment.website_domain
    if (this.emailId && this.actionId) {
      let redirectingURL = `https://` + URL + `.com/individual/pledgedonation/${qrId}?iswhitelabel=true` + `&emailid=${this.emailId}&actionid=${this.actionId}`
      window.open(redirectingURL, "_blank");
    } else {
      let redirectingURL = `https://` + URL + `.com/individual/pledgedonation/${qrId}?iswhitelabel=true`
      window.open(redirectingURL, "_blank");
    }
  }

  redirectToSponsor(orgId: any, qrId: any) {
    let URL = environment.website_domain
    if (this.emailId && this.actionId) {
      let redirectingURL = `https://` + URL + `.com/sponsor/${orgId}/${qrId}` + '?emailid=' + this.emailId + '&actionid=' + this.actionId;
      window.open(redirectingURL, "_blank");
    } else {
      let redirectingURL = `https://` + URL + `.com/sponsor/${orgId}/${qrId}`
      window.open(redirectingURL, "_blank");
    }
  }

  emailUrl() {
    let subject = this.campaign.campaign
    let description = `${this.campaign.description} +\n+ Tap the link - https://${this.domainName}.gogiveanywhere.com${this.router.url}`
    var str = ""
    str = description.replace("\n", "%0A%0A");
    var dtr = ""
    dtr = str.replace("&", "and")
    this.emailURL = `https://mail.google.com/mail/?view=cm&fs=1&tf=1&to=&su=${subject}&body=${dtr}&ui=2&tf=1&pli=1&bcc=`
    this.outlookURL = `https://outlook.office.com/?path=/mail/action/compose&to=&subject=${subject}&body=${dtr}`
    Swal.fire({
      title: "Choose the platform!",
      text: "(Note: Before click, please make sure you are logged in into outlook or email)",
      icon: "question",
      buttonsStyling: false,
      confirmButtonText: "<i><img loading='lazy'  src='../../../assets/images/icons8-microsoft-outlook-2019.svg'></i> Outlook",
      showCancelButton: true,
      showCloseButton: true,
      returnFocus: false,
      focusConfirm: false,
      // allowOutsideClick:false,
      cancelButtonText: "<i><img loading='lazy'  src='../../../assets/images/icons8-gmail-30.svg'></i> Gmail",
      backdrop: 'swal2-backdrop-hide',
      customClass: {
        confirmButton: "border-dark btn btn-light fw-semibold",
        cancelButton: "border-dark btn btn-light fw-semibold",
      }
    }).then((result) => {
      let dismissValue: any | undefined = result.dismiss
      if (dismissValue == 'cancel') {
        window.open(this.emailURL, "_blank")
      }
      if (result.isConfirmed) {
        window.open(this.outlookURL, "_blank")

      }
    })
  }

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


  getBulletinImages(organizationid: string) {
    this.campaignService.getBulletinImage(organizationid).subscribe(res => {
      if (!res || !res?.images || res.total_count == 0) {
        this.setDefaultBulletinImages(this.campaignsData?.bulletin_items);
      }
      else { this.setBulletinImages(res) }
    },
      error => {
        this.setDefaultBulletinImages(this.campaignsData?.bulletin_items);
      });
  }

  downloadQrCode(qrCodeUrl: any) {
    window.saveAs(qrCodeUrl, 'QrCode');
  }

  downloadPoster(posterURL: any) {
    const pdfUrl = posterURL
    const pdfName = "poster.pdf";
    saveAs(posterURL, pdfName);
  }

  onRowSelected(index: any) {
    if (index && index['qrcode_id'] && index['owner_id']) {
      this.selectCampaign(index['qrcode_id'], index['owner_id']);
    }
  }

  pageViewChange(fromType: string) {
    if (fromType == 'isSinglePageView') {
      this.isAllCampaignView = !this.isSinglePageView;
    }
    else if (fromType == 'isAllCampaignView') {
      this.isSinglePageView = !this.isAllCampaignView;
    }
  }



  async getTransactionData() {
    try {
      this.isRecentGiftsLoading = true;

      let filterQuery = "(campaign = '" + this.campaign.campaign?.replace(/'/g, "''") + "' or campaignId = '" + this.campaign.qrcode_id + "' ) and organizationid = '" + this.campaign.owner_id + "' ";
      let query = "SELECT * FROM transactionreport where " + filterQuery + " order by transactionDate desc offset 0 rows limit 5";

      let request = {
        "sql_statement": query,
        "data_source": "postgres"
      };
      let resultData: any = await this.sqlService.getQueryResultAsync(request);

      this.donataionData = [];
      var resultDataAlter = [];
      let transactionDateColumnIndex = "transactiondate";
      let campaignNameColumnIndex = "campaign";
      let amountColumnIndex = "giveamount";
      let donorNameColumnIndex = "givername";
      let emailColumnIndex = "giveremail";
      let processingFeeColumnIndex = "processingfee";
      let recurringColumnIndex = "recurring";
      let payerProfileImage = "payerprofileimage";
      const defaultProfileImage = '../../../assets/images/default-profile.png'; // Replace with the path to your default image

      let donationTypeColumnIndex = "campaigntype";
      for (var i = 0; i < resultData?.data_set?.length; i++) {
        let data: any = {
          transactionDate: resultData?.data_set[i][transactionDateColumnIndex] ? new Date(resultData?.data_set[i][transactionDateColumnIndex]) : '',
          transactionDateDemo: resultData?.data_set[i][transactionDateColumnIndex],
          campaignName: resultData?.data_set[i][campaignNameColumnIndex],
          donorName: resultData?.data_set[i][donorNameColumnIndex],
          email: resultData?.data_set[i][emailColumnIndex],
          amount: resultData?.data_set[i][amountColumnIndex] ? parseFloat(resultData?.data_set[i][amountColumnIndex]) : 0.0,
          processingFee: resultData?.data_set[i][processingFeeColumnIndex] ? parseFloat(resultData?.data_set[i][processingFeeColumnIndex]) : 0.0,
          isRecurring: resultData?.data_set[i][recurringColumnIndex] ? (/true/).test(resultData?.data_set[i][recurringColumnIndex]) : false,
          profileImage: resultData?.data_set[i][payerProfileImage] ? resultData?.data_set[i][payerProfileImage] : defaultProfileImage,
          // profileImage: defaultProfileImage
          donationType: resultData?.data_set[i][donationTypeColumnIndex],
        }
        if (data.isRecurring) {
          data.payType = "Recurring";
        }
        else {
          data.payType = "One time"

        }
        if (!data.donorName || !data.donorName.trim()) {
          data.donorName = 'Anonymous';
        }
        data.totalAmount = data.amount - data.processingFee;
        if (data.donationType?.trim() == 'offering') {
          data.donationType = 'donate'
        }
        resultDataAlter.push(data);
      }
      this.donataionData = resultDataAlter;

      this.isRecentGiftsLoading = false;
    }
    catch (e) {

      this.isRecentGiftsLoading = false;
    }

  }

  getBulletnVideos(organizationid: any) {
    this.campaignService.getBulletinVideos(organizationid).subscribe(
      (res: any) => {

        if (res && res.length > 0) {
          res.forEach((x: any, index: number) => {
            if (x.video_url && x.video_url.trim()) {
              x.video_url_safe = this.getTrustedVideoURL(x.video_url.trim())
            }
            else {
              x.video_url = null;
            }
          })
          this.bulletinVideosData = res;
        }
        else {
          this.setDefaultBulletinVideos(this.campaignsData?.bulletin_items);
        }
      },
      error => {
        this.setDefaultBulletinVideos(this.campaignsData?.bulletin_items);
      }
    );
  }

  getCampaignUpdates(campaignId: any) {
    this.isCampaignUpdateLoading = true;
    this.campaignService.getCampaignUpdates(campaignId).subscribe(
      (res: any) => {
        this.isCampaignUpdateLoading = false;
        if (res && res.length > 0) {

          //this.campaignUpdatesData = res;
          this.campaignUpdatesData = res.sort((a: any, b: any) => {
            return new Date(b.create_date) ? -1 : new Date(a.create_date) ? 1 : 0;
          });
        }
      },
      error => {
        this.isCampaignUpdateLoading = false;
      }
    );
  }

  setDefaultBulletinImages(bulletinDefaultData: any) {
    //bulletin_items
    if (bulletinDefaultData && bulletinDefaultData.length > 0) {
      this.bulletinImageData = [];
      bulletinDefaultData.forEach((element: any) => {
        if (element?.bulletin_type == "image" && element?.bulletin_data.trim()) {
          let data = {
            Url: element.bulletin_data
          }
          this.bulletinImageData.push(data);
        }
      });
    }
  }

  setBulletinImages(imagesData: any) {
    //bulletinImageData?.images
    if (imagesData && imagesData.total_count > 0) {
      this.bulletinImageData = [];
      imagesData.images.forEach((element: { Url: any; }) => {
        let data = {
          Url: element.Url
        }
        this.bulletinImageData.push(data);
      });

    }
  }


  setDefaultBulletinVideos(bulletinDefaultData: any) {
    //bulletin_items
    if (bulletinDefaultData && bulletinDefaultData.length > 0) {
      let videosData: any = bulletinDefaultData.filter((x: any) => {
        if (x?.bulletin_type == "video" && x?.bulletin_data.trim()) {
          return x;
        }

      });
      //bulletinImageData?.images
      if (videosData && videosData.length > 0) {
        this.bulletinVideosData = [];

        for (var i = 0; i < videosData.length; i++) {
          let data = {
            video_url: videosData[i].bulletin_data,
            video_url_safe: this.getTrustedVideoURL(videosData[i].bulletin_data.trim())
          }
          this.bulletinVideosData.push(data);
        }
      }
    }
  }

  updateAutoplay(url): SafeResourceUrl {
    if (!url) return '';
    const newUrl = url.changingThisBreaksApplicationSecurity.replace('autoplay=1', 'autoplay=0');
    return this.domSanitizer.bypassSecurityTrustResourceUrl(newUrl);
  }

  afterChange(e) {
    //const elements = e.event.target.lastChild.firstChild.getElementsByClassName('slick-cloned');
    //for (const element of elements) {
    //  element.addEventListener('click', this.onRowSelected.bind(this));
    //}
  }

  getCampaignInfo(qrcode_id) {
    this.campaignService.getCampaignInfo(qrcode_id).subscribe(res => {
      if (res) {
        this.setMetaData(res);
      }
    },
      error => {
        this.spinnerService.hide();
        this.handleErrors.HandleError(error);
      });
  }

  setMetaData(campaign) {
    //if (campaign?.image_url && campaign?.image_url.trim()) {
    //  campaign.image_url = campaign?.image_url.trim() + "?datetime=" + new Date().getTime();
    //}
    this.title.setTitle(campaign?.campaign);

    this.meta.updateTag({ property: 'og:title', content: `Donate to ${campaign?.campaign}` });
    this.meta.updateTag({ property: 'og:description', content: campaign?.description });
    this.meta.updateTag({ property: 'og:url', content: `${this.domain_url}${this.router.url}` });    // it will contain the live url
    this.meta.updateTag({ property: 'og:image', content: campaign?.image_url });
    this.meta.updateTag({ property: 'og:image:width', content: '300' });
    this.meta.updateTag({ property: 'og:image:height', content: '300' });
    this.meta.updateTag({ property: 'og:type', content: 'website' });
    this.meta.updateTag({ property: 'fb:app_id', content: '818089353281779' });
    this.meta.updateTag({ property: 'og:image:alt', content: 'card image' });
    this.meta.updateTag({ property: 'twitter:title', content: `Donate to ${campaign?.campaign}` });
    this.meta.updateTag({ property: 'twitter:description', content: campaign?.description });
    this.meta.updateTag({ property: 'twitter:site', content: `${this.domain_url}${this.router.url}` });    // it will contain the live url
    this.meta.updateTag({ property: 'twitter:image', content: campaign?.image_url });
    this.meta.updateTag({ property: 'twitter:card', content: 'summary_large_image' });
  }
}
