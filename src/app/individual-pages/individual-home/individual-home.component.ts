import { Component, Inject, OnInit, PLATFORM_ID } from '@angular/core';
import { CampaignService } from '../../services/campaign.service';
import { ActivatedRoute, Params, Router } from '@angular/router';
import { environment } from '../../../environments/environment';
import { FacebookService } from '../../services/facebook.service';
import { DomSanitizer, Meta, SafeResourceUrl, Title } from '@angular/platform-browser';
import { isPlatformBrowser } from '@angular/common';
import Swal from 'sweetalert2';
import { CarouselButtonVisibility, CarouselSwipeMode } from "@syncfusion/ej2-angular-navigations";
import { saveAs } from 'file-saver';
import { CommonService } from '../../services/common.service';
import { NgxSpinnerService } from 'ngx-spinner';

@Component({
  selector: 'app-individual-home',
  templateUrl: './individual-home.component.html',
  styleUrls: ['./individual-home.component.css']
})
export class IndividualHomeComponent implements OnInit {
  campaign: any;
  campaignsData: any;
  imageLoad: boolean = false;
  isActive!: number;
  domainName: string = environment.domain;
  faceBookLikeUrl: string = '';
  twitterUrl: string = '';
  whatsappUrl: string = '';
  threadsUrl: string = '';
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
  page = false;
  // showMore = false;
  last_index = 100;
  counter = 100;


  awsCredentials: any = environment.awsCredentials
  donataionData: any = [];
  bulletinVideosData: any = [];
  campaignUpdatesData: any = [];

  isCampaignUpdateLoading = false;
  isRecentGiftsLoading = false;
  hoverbtn = true;
  showTxt = "Show More"
  firstCount = 100
  constructor(
    private campaignService: CampaignService,
    private faceBook: FacebookService,
    private activatedRoute: ActivatedRoute,
    private router: Router,
    private meta: Meta,
    private title: Title,
    private domSanitizer: DomSanitizer,
    public common: CommonService,
    private spinnerService: NgxSpinnerService,
    @Inject(PLATFORM_ID) private _platformId: Object) {


  }

  slideConfig = {
    "slidesToShow": 3,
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
    "slidesToShow": 3,
    "slidesToScroll": 1,
    'centerPadding': '60px',
    "infinite": true,
    "autoplay": false,
    'arrows': false,
    "dots": true,
    'vertical': true,
    "adaptiveHeight": true,
    "autoplaySpeed": 1500,
    "verticalSwiping": true,
  };

  ngOnInit() {

    this.spinnerService.show();

    this.activatedRoute.queryParams.subscribe((params: any) => {
      if (JSON.stringify(params) !== "{}") {
        if (params.qrcode_id) {
          this.qrcode_id = params.qrcode_id;
          this.getDashboardInfo(params.qrcode_id, true);
        } else {
          this.getDashboardInfo(params.organizationid, false);
        }
      } else {
        this.getDashboardInfo(this.orgId, false);
      }
    });
    this.showVideoFlag = false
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


  getDashboardInfo(data: string, isQrId: boolean) {
    this.campaignService.getIndividualCampaigns(data, isQrId).subscribe(res => {
      this.campaignsData = res;
      this.spinnerService.hide()
      if (this.campaignsData?.length <= 3) {
        this.campaignconfig = {
          "slidesToShow": 3,
          "slidesToScroll": 1,
          'centerPadding': '60px',
          "infinite": true,
          "autoplay": false,
          'arrows': false,
          "dots": false,
          'vertical': true,
          "adaptiveHeight": true,
          "autoplaySpeed": 1500,
          "verticalSwiping": true,
        }
      }
    });
  }

  details() {
    if (this.page === false) {
      this.page = true;
      this.hoverbtn = false;
    }
  }

  detail() {
    if (this.page === true) {
      this.page = false;
      this.hoverbtn = true;
    }
  }

  onPageChange(args: any) {

    if (args.currentPage) {
      let start = (args.currentPage - 1) * this.pageSize;
      this.campaignViewDataList = this.campaignsData?.open_campaigns.slice(start, start + this.pageSize);
    }
  }


  showCampain(data: any, index: number) {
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

    this.heading = this.campaign.campaign;
    this.description = this.campaign.description;
    this.img_url = this.campaign.image_url
    this.imageLoad = true;
    this.isActive = index;
    //this.campaign = this.campaignsData.open_campaigns[index];

    if (this.campaignsData?.account_type == "user") {

      this.campaign = this.campaignsData.individual_campaigns[index];
    }
    else if (this.campaignsData?.account_type == "organization") {


      //let selectCampaign = this.campaignsData['selected_campaign'];
      this.campaign = this.campaignsData.open_campaigns[index];

    }
    this.title.setTitle(this.campaign.campaign);
    this.meta.updateTag({ property: 'og:title', content: `Donate to ${this.campaign.campaign}` });
    this.meta.updateTag({ property: 'og:description', content: this.campaign.description });
    this.meta.updateTag({ property: 'og:url', content: `${this.domain_url}${this.router.url}` });    // it will contain the live url
    this.meta.updateTag({ property: 'og:image', content: this.campaign.image_url });
    this.meta.updateTag({ property: 'og:image:width', content: '300' });
    this.meta.updateTag({ property: 'og:image:height', content: '200' });
    this.meta.updateTag({ property: 'og:type', content: 'website' });
    this.meta.updateTag({ property: 'fb:app_id', content: '818089353281779' });

    this.title.setTitle(this.campaign.campaign);
    this.meta.updateTag({ property: 'twitter:title', content: `Donate to ${this.campaign.campaign}` });
    this.meta.updateTag({ property: 'twitter:description', content: this.campaign.description });
    this.meta.updateTag({ property: 'twitter:site', content: `${this.domain_url}${this.router.url}` });    // it will contain the live url
    this.meta.updateTag({ property: 'twitter:image', content: this.campaign.image_url });
    this.meta.updateTag({ property: 'twitter:card', content: 'summary_large_image' });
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

    this.getCampaignUpdates(data.qrcode_id);
    this.getTransactionData();


  }



  selectCampaign(qrcode_id: string, owner_id: string) {
    this.qrcode_id = qrcode_id;
    window.location.href = `/individualhome?qrcode_id=${this.qrcode_id}&organizationid=${owner_id}`;
  }

  openShareDialogue(): void {
    const timestamp = new Date().getTime();
    const url = `${this.domain_url}${this.router.url}&timestamp=${timestamp}`;
    this.faceBook.share(url);
  }

  twitterShare(): void {
    this.twitterUrl = 'http://twitter.com/share?text=' + this.campaign.campaign.replace(/&/g, "%26") + '%20&url=' + `${this.domain_url}${this.router.url}`
    window.open(this.twitterUrl)
  }

  whatsappShare(): void {
    this.whatsappUrl = `https://api.whatsapp.com/send?phone=&text=` + `${this.domain_url}${this.router.url}`
    window.open(this.whatsappUrl)
  }

  threadShare() {
    // this.threadsUrl = 'https://www.threads.net/login?text='+ this.campaign.campaign.replace(/&/g, "%26") + '%20&url=' + `${this.domain_url}${this.router.url}`
    // window.open(this.threadsUrl)
    navigator.clipboard.writeText(`${this.domain_url}${this.router.url}`);
    this.threadsUrl = `https://www.threads.net/login`
    Swal.fire({
      title: "Share on Threads!",
      text: "(Note: Before click, please make sure you are logged in into Threads)",
      iconHtml: '<img loading="lazy"  src="../../../assets/images/threads.png ">',
      buttonsStyling: false,
      confirmButtonText: "<i><img loading='lazy'  src=''></i> Copy Link",
      showCancelButton: false,
      showCloseButton: true,
      returnFocus: false,
      focusConfirm: true,
      cancelButtonText: "<i><img loading='lazy'  src='../../../assets/images/threads.png'></i> Instagram",
      backdrop: 'swal2-backdrop-hide',
      customClass: {
        icon: 'no-border',
        confirmButton: "border-dark btn btn-light fw-semibold",
        cancelButton: "border-dark btn btn-light fw-semibold"
      }
    }).then((result) => {
      let dismissValue: any | undefined = result.dismiss
      if (dismissValue == 'cancel') {
        window.open(this.threadsUrl, "_blank")
      }
      if (result.isConfirmed) {
        window.open(this.threadsUrl, "_blank")
      }
    })


  }

  nextdoorShare() {
    const bodyText = `${this.campaignsData?.selected_individual_campaign?.campaign}\n\n${this.campaignsData?.selected_individual_campaign?.description}\n\nClick the link - https://${this.domainName}.gogiveanywhere.com${this.router.url}`;
    const encodedText = encodeURIComponent(bodyText);
    const nextdoorUrl = `https://nextdoor.com/sharekit/?source={Share%20Source}&body=${encodedText}`;
    window.open(nextdoorUrl);
  }


  instagramUrlShare() {
    navigator.clipboard.writeText(`${this.domain_url}${this.router.url}`);
    this.instagramUrl = `https://www.instagram.com/direct/inbox`
    Swal.fire({
      title: "Share on Instagram!",
      text: "(Note: Before click, please make sure you are logged in into Instagram)",
      iconHtml: '<img loading="lazy" src="../../../assets/images/Instagram.png">',
      buttonsStyling: false,
      confirmButtonText: "<i><img loading='lazy'  src=''></i> Copy Link",
      showCancelButton: false,
      showCloseButton: true,
      returnFocus: false,
      focusConfirm: true,
      cancelButtonText: "<i><img loading='lazy'  src='../../../assets/images/Instagram.png'></i> Instagram",
      backdrop: 'swal2-backdrop-hide',
      customClass: {
        icon: 'no-border',
        confirmButton: "border-dark btn btn-light fw-semibold",
        cancelButton: "border-dark btn btn-light fw-semibold"
      }
    }).then((result) => {
      let dismissValue: any | undefined = result.dismiss
      if (dismissValue == 'cancel') {
        window.open(this.instagramUrl, "_blank")
      }
      if (result.isConfirmed) {
        window.open(this.instagramUrl, "_blank")
      }
    })
  }



  allsocialmediaShare() { }

  getQRCodeURL(qrId: any) {
    var windowReference: any = window.open()
    this.campaignService.getQRCodeURL(qrId).subscribe(res => {

      //window.open(res, "_blank");
      windowReference.location = res + '&whitelabel=0';
    });
  }

  redirectToRecuringsetup(qrId: any) {
    let URL = environment.website_domain
    let redirectingURL = `https://` + URL + `.com/individual/recuringsetup/${qrId}?iswhitelabel=true`
    window.open(redirectingURL, "_blank");
  }
  redirectToSponsor(orgId: any, qrId: any) {
    let URL = environment.website_domain
    let redirectingURL = `https://` + URL + `.com/sponsor/${orgId}/${qrId}`
    window.open(redirectingURL, "_blank");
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

      let donationTypeColumnIndex = "campaigntype"; // Replace with the path to your default image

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
}
