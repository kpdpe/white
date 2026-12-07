import { Component, Inject, OnDestroy, OnInit, PLATFORM_ID } from '@angular/core';
import { ActivatedRoute, Params, Router } from '@angular/router';
import { FacebookService } from '../../../../services/facebook.service';
import { DomSanitizer, Meta, SafeResourceUrl, Title } from '@angular/platform-browser';
import Swal from 'sweetalert2';
import { CampaignService } from '../../../../services/campaign.service';
import { CommonService } from '../../../../services/common.service';
import { environment } from '../../../../../environments/environment';
import { NgxSpinnerService } from 'ngx-spinner';
import { SqlService } from '../../../../services/sql.service';
import { HandleErrors, ToastMessage } from '../../../../_helpers/commonfunction';
import { CarouselButtonVisibility, CarouselSwipeMode } from '@syncfusion/ej2-angular-navigations';
import { Subscription, timer } from 'rxjs';
import { AuthenticationService } from '../../../../services/authentication.service';
import { TeamsService } from '../../../../services/teams.service';
import { ITextRenderEventArgs } from '@syncfusion/ej2-angular-progressbar';
declare const FB: any;

@Component({
  selector: 'app-teams-dashboard',
  templateUrl: './teams-dashboard.component.html',
  styleUrls: ['./teams-dashboard.component.css']
})
export class TeamsDashboardComponent implements OnInit, OnDestroy {
  campaign: any;
  faceBookLikeUrl: string = '';
  twitterUrl: string = '';
  whatsappUrl: string = '';
  threadsUrl: string = '';
  nextDoorUrl: string = '';
  fatchedParams: any;
  domain_url = environment.domain_url;
  outlookURL: any;
  instagramUrl: string = '';

  showVideoFlag: boolean = false;
  youtubeVideoUrl: SafeResourceUrl = '';

  public buttonsVisibility: CarouselButtonVisibility = "VisibleOnHover";
  public autoPlay: Boolean = false;
  public loop: Boolean = true;
  public carouselSwipe: CarouselSwipeMode = ~CarouselSwipeMode.Touch & ~CarouselSwipeMode.Mouse;
  donataionData: any = [];
  campaignUpdatesData: any = [];
  isCampaignUpdateLoading = false;
  isRecentGiftsLoading = false;
  isCampaignReadMoreRefresh = false
  isTeamReadMoreRefresh = false;
  public subscription: Subscription
  campaignDataEventSubscription: any;
  tempCampaignsData: any;
  teamid: any;
  teamInfo: any;
  teamMemberList = [];
  allTeamCollectionResult: any;
  constructor(
    private teamService: TeamsService,
    private campaignService: CampaignService,
    private faceBook: FacebookService,
    private activatedRoute: ActivatedRoute,
    private router: Router,
    private meta: Meta,
    private title: Title,
    private toastMessage: ToastMessage,
    private domSanitizer: DomSanitizer,
    public common: CommonService,
    private spinnerService: NgxSpinnerService,
    private handleErrors: HandleErrors, public sqlService: SqlService,
    @Inject(PLATFORM_ID) private _platformId: Object,
    public authService: AuthenticationService) {

    this.activatedRoute.queryParams.subscribe((params: any) => {
      this.fatchedParams = params
      this.teamid = this.fatchedParams?.teamid;

    });
    this.getCampaignTeamDashboardInfo();

  }
  ngOnDestroy(): void {
    if (this.campaignDataEventSubscription) {
      this.campaignDataEventSubscription?.unsubscribe();
    }
  }
  campaignconfig = {
    "slidesToShow": 3,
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
        breakpoint: 1040,
        settings: {
          slidesToShow: 2,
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
    if (!this.teamid?.trim()) {
      return;
    }
    this.tempCampaignsData = this.common.campaignData;
    //
    this.campaignDataEventSubscription = this.common.getCampaignInfoEventTrigger().subscribe((data: any) => {
      if (!data?.isLoading && data.data) {
        this.tempCampaignsData = data.data;
      }
    })
    this.showVideoFlag = false;
  }

  getCampaignTeamDashboardInfo() {
    this.spinnerService.show()
    this.teamService.getCampaignTeamDashboardInfo(this.fatchedParams.qrcode_id, this.teamid).subscribe(res => {

      this.teamInfo = res;
      this.campaign = this.teamInfo.campaign_info;
      this.setCurrentTeamMembers();
      this.setCurrentMember();
      this.getTransactionData();

      this.allTeamCollectionResult = this.teamInfo?.available_teams?.reduce(
        (acc, team) => {
          acc.amount += team.collection_result.amount;
          acc.gift_count += team.collection_result.gift_count;
          return acc;
        },
        { amount: 0, gift_count: 0 }
      );
      if (this.teamInfo?.available_teams?.length > 0) {
        this.teamInfo.available_teams = this.teamInfo?.available_teams.sort(
          (a, b) => b.collection_result.amount - a.collection_result.amount
        );
      }

      this.getCampaignUpdates(this.campaign.qrcode_id);
      timer(200).subscribe(() => {
        this.isTeamReadMoreRefresh = true;
        this.isCampaignReadMoreRefresh = true;
      });
      this.faceBookLikeUrl = `https://www.facebook.com/plugins/like.php?href=${this.domain_url}${this.router.url}&width=108&layout=button_count&action=like&size=large&share=false&height=21&appId=818089353281779`;
      this.setMetaData();

      this.spinnerService.hide();



    },
      error => {
        this.spinnerService.hide();
        this.handleErrors.HandleError(error);
      });
  }

  setMetaData() {

    let date = new Date().getTime().toString();
    let imageUrl = `${this.campaign?.image_url?.trim()}?datetime=${date}`;
    //let tinyurl = this.common.getTinyUrl(this.campaign?.tiny_url_code, `${this.domain_url}${this.router.url}`);
    let tinyurl = `${this.domain_url}${this.router.url}`;
    this.title.setTitle(this.teamInfo?.team?.name);
    this.meta.updateTag({ property: 'og:title', content: `Donate to ${this.teamInfo?.team?.name}` });
    this.meta.updateTag({ property: 'og:description', content: this.teamInfo?.team?.message });
    //this.meta.updateTag({ property: 'og:url', content: `${this.domain_url}${this.router.url}` });
    this.meta.updateTag({ property: 'og:url', content: `${tinyurl}` });
    this.meta.updateTag({ property: 'og:image', content: imageUrl });
    this.meta.updateTag({ property: 'og:image:width', content: '300' });
    this.meta.updateTag({ property: 'og:image:height', content: '300' });
    this.meta.updateTag({ property: 'og:type', content: 'website' });
    this.meta.updateTag({ property: 'fb:app_id', content: '818089353281779' });
    this.meta.updateTag({ property: 'og:image:alt', content: 'card image' });


    this.meta.updateTag({ property: 'twitter:title', content: `Donate to ${this.teamInfo?.team?.name}` });
    this.meta.updateTag({ property: 'twitter:description', content: this.teamInfo?.team?.message });
    this.meta.updateTag({ property: 'twitter:site', content: `${tinyurl}` });    // it will contain the live url
    this.meta.updateTag({ property: 'twitter:image', content: imageUrl });
    this.meta.updateTag({ property: 'twitter:card', content: 'summary_large_image' });


  }

  openShareDialogue(): void {
    const timestamp = new Date().getTime();
    //const url = `${this.domain_url}${this.router.url}&timestamp=${timestamp}`;
    const url = `${this.domain_url}${this.router.url}`;

    //this.faceBook.share(this.common.getTinyUrl(this.campaign?.tiny_url_code, `${this.domain_url}${this.router.url}`));
    this.faceBook.share(`${this.domain_url}${this.router.url}`);
  }

  twitterShare(): void {
    this.twitterUrl = 'http://twitter.com/share?text=' + this.teamInfo?.team?.name.replace(/&/g, "%26") + '%20&url=' + `${this.domain_url}${this.router.url}`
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
      iconHtml: '<img  loading="lazy" src="../../../assets/images/threads.png ">',
      buttonsStyling: false,
      confirmButtonText: "<i><img  loading='lazy' src=''></i> Copy Link",
      showCancelButton: false,
      showCloseButton: true,
      returnFocus: false,
      focusConfirm: true,
      cancelButtonText: "<i><img  loading='lazy' src='../../../assets/images/threads.png'></i> Instagram",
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
    const bodyText = `${this.teamInfo?.team?.name}\n\n${this.teamInfo?.team?.message}\n\nClick the link - ${this.domain_url}${this.router.url}`;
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
      iconHtml: '<img loading="lazy"  src="../../../assets/images/Instagram.png">',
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

  getQRCodeURL(campaign: any) {
    let accountInfo = this.authService.getAccount();
    const mergedParams = { ...this.fatchedParams };
    if (campaign) {
      // let param = '&whitelabel=0';
      mergedParams['whitelabel'] = 0;
      if (accountInfo) {
        mergedParams['payeraccountid'] = accountInfo?.id;
      }
      if (campaign?.give_now_url?.trim()) {
        window.location.href = this.common.getAttachQueryWithURL(campaign?.give_now_url?.trim(), mergedParams);
      }
      else {
        this.campaignService.getQRCodeURL(campaign.qrcode_id).subscribe(res => {
          this.spinnerService.hide();
          window.location.href = this.common.getAttachQueryWithURL(res?.trim(), mergedParams);
        });
      }
    }
  }

  redirectToRecuringsetup(orgId: any, qrId: any) {
    let URL = environment.website_domain
    const mergedParams = { ...this.fatchedParams };
    let redirectingurl = `https://` + URL + `.com/individual/recuringsetup/${qrId}`;
    mergedParams['iswhitelabel'] = true;
    mergedParams['ownerid'] = orgId;
    window.open(this.common.getAttachQueryWithURL(redirectingurl, mergedParams), "_blank");
  }

  redirectToFutureDonation(orgId: any, qrId: any) {
    let URL = environment.website_domain
    const mergedParams = { ...this.fatchedParams };
    let redirectingurl = `https://` + URL + `.com/individual/pledgedonation/${qrId}`;
    mergedParams['iswhitelabel'] = true;
    mergedParams['ownerid'] = orgId;
    window.open(this.common.getAttachQueryWithURL(redirectingurl, mergedParams), "_blank");
  }

  redirectToSponsor(orgId: any, qrId: any) {
    let URL = environment.website_domain
    const mergedParams = { ...this.fatchedParams };
    let redirectingurl = `https://` + URL + `.com/sponsor/${orgId}/${qrId}`;
    window.open(this.common.getAttachQueryWithURL(redirectingurl, mergedParams), "_blank");
  }

  emailUrl() {
    let subject = this.teamInfo?.team?.name;
    let description = `${this.teamInfo?.team?.message} +\n+ Tap the link - ${this.domain_url}${this.router.url}`
    var str = ""
    str = description.replace("\n", "%0A%0A");
    var dtr = ""
    dtr = str.replace("&", "and")
    let emailURL = `https://mail.google.com/mail/?view=cm&fs=1&tf=1&to=&su=${subject}&body=${dtr}&ui=2&tf=1&pli=1&bcc=`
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
        window.open(emailURL, "_blank")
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
  async getTransactionData() {
    try {
      this.isRecentGiftsLoading = true;

      let filterQuery = "( campaignId = '" + this.campaign.qrcode_id + "' or  campaign = '" + this.campaign.campaign?.replace(/'/g, "''") + "' ) and organizationid = '" + this.campaign.owner_id + "' ";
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

  updateAutoplay(url): SafeResourceUrl {
    if (!url) return '';
    const newUrl = url.changingThisBreaksApplicationSecurity.replace('autoplay=1', 'autoplay=0');
    return this.domSanitizer.bypassSecurityTrustResourceUrl(newUrl);
  }

  memberInfo: any;
  membersList = [];
  teamMemberListRank = []
  defaultProfileImage = '../../../assets/images/user-profile.webp'; // Replace with the path to your default image
  setCurrentTeamMembers() {
    this.membersList = [];
    let members = this.teamInfo?.team_members?.filter((x: any) => {
      return x.team_id == this.teamid?.trim()
    });
    //this.teamInfo.team.collection_result.gift_count = 500
    //this.teamInfo.team.collection_result.amount = 25000;
    //let i = 50;
    //members.forEach(item => {
    //  if (item.collection_result) {
    //    item.collection_result.gift_count += i;
    //    i = i + 50
    //  }
    //});
    this.membersList = members;
    this.teamMemberListRank = [...this.membersList].sort((a, b) => b?.collection_result?.amount - a?.collection_result?.amount);

  }
  setCurrentMember() {
    this.memberInfo = null
    let currentMember = this.membersList?.filter((x: any) => {
      return x.team_member_id == this.fatchedParams?.memberid?.trim()
    });
    if (currentMember && currentMember?.length > 0) {
      this.memberInfo = currentMember[0];
      this.moveToTopInPlace(this.membersList, this.memberInfo?.team_member_id);
    }


  }
  showCampaignBtn(name) {
    return this.teamInfo?.customize_team?.show_campaign_buttons[name]
  }
  teamMemberRankProgressBarLabel(args: ITextRenderEventArgs, value) {
    args.text = `$${value}`; // Example: "192 / 500"
  }

  moveToTopInPlace = (array: any[], team_member_id: number) => {
    const index = array.findIndex(item => item.team_member_id === team_member_id);
    if (index > -1) {
      const [element] = array.splice(index, 1); // remove
      array.unshift(element);                   // add to top
    }
  };

  selectedTab = '';
  isTeamBox = false;
  onTabClick(tabid, isTeamBox) {
    this.selectedTab = tabid;
    this.isTeamBox = isTeamBox;
  }
}
