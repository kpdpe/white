import { listingTimeZone, listingTicketAvailable } from './event-listing-presentation';
import { Component, Input, OnChanges, OnDestroy } from '@angular/core';
import { Subscription } from 'rxjs';
import { EventService } from '../../../services/event.service';
import { CommonService } from '../../../services/common.service';
import { eventText, validEventDate, formatEventDate } from './event-presentation';

@Component({
  selector: 'app-event-card',
  templateUrl: './event-card.component.html',
  styleUrls: ['../../../shared/channel-showcase/public-tile-header.css', './event-card.component.css', '../../../shared/public-featured/public-featured.css', '../../../shared/channel-detail/channel-detail-layout.css', '../../../shared/channel-showcase/showcase-detail-alignment.css']
})
export class EventCardComponent implements OnChanges, OnDestroy {
  @Input() event: any;
  @Input() queryParams: any = {};
  @Input() featured = false;
  @Input() sponsorship = false;
  @Input() sponsorshipSoldOut = false;
  @Input() showDetails = false;
  ticketState: 'loading' | 'available' | 'unavailable' | 'error' = 'loading';
  imageFailed = false;
  videoVisible = false;
  videoUrl: any;
  private loadedId = '';
  private request?: Subscription;
  readonly text = eventText;
  readonly validDate = validEventDate;

  constructor(private eventService: EventService, private common: CommonService) {}

 get highlights() {
  const items: {label:string;icon:string}[]=[];
  if(validEventDate(this.event?.event_datetime))items.push({label:this.format(this.event.event_datetime,'date'),icon:'bi-calendar-event'});
  const location=eventText(this.event?.location?.city)||eventText(this.event?.location_name);
  if(location)items.push({label:location,icon:'bi-geo-alt'});
  if(this.ticketState==='available')items.push({label:'Tickets available',icon:'bi-ticket-perforated'});
  else if(this.ticketState==='unavailable')items.push({label:'Tickets unavailable',icon:'bi-ticket-perforated'});
  const cause=eventText(this.event?.campaign_name);
  if(cause)items.push({label:'Supporting '+cause,icon:'bi-heart'});
  return items;
 }
 get description() { return eventText(this.event?.description).replace(/<br\s*\/?\s*>|<\/p>|<\/div>/gi,'\n').replace(/<[^>]*>/g,''); }

  format(value: unknown, kind: 'month' | 'day' | 'date'): string {
    return formatEventDate(value, listingTimeZone(this.common.campaignData), kind);
  }

  ngOnChanges(): void {
    if (!this.event?.event_id || this.loadedId === this.event.event_id) return;
    // Expansion belongs to the selected event, not the reused card instance.
    if (this.loadedId) this.showDetails = false;
    this.loadedId = this.event.event_id;
    this.imageFailed = false;
    this.videoVisible = false;
    this.ticketState = 'loading';
    this.request?.unsubscribe();
    this.request = this.eventService.getOrganizationEventTicketTypes(this.event.event_id).subscribe({
      next: types => this.ticketState = Array.isArray(types) && types.some(listingTicketAvailable)
        ? 'available' : 'unavailable',
      error: () => this.ticketState = 'error'
    });
  }

  toggleVideo(): void {
    this.videoVisible = !this.videoVisible;
    if (this.videoVisible) this.videoUrl = this.common.getTrustedVideoURL(this.event.video_url);
  }

  get recurrence(): string {
    const settings = this.event?.recurring_settings;
    if (!settings) return '';
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const selectedDays = Array.isArray(settings.days_in_week)
      ? [...settings.days_in_week].sort().map(day => days[day]).filter(Boolean).join(', ') : '';
    if (selectedDays) return 'Repeats on ' + selectedDays;
    if (settings.day_in_month && !settings.recurring_interval) return 'Repeats on day ' + settings.day_in_month + ' of the month';
    if (settings.day_in_month && settings.recurring_interval) {
      const day = new Date(new Date().getFullYear(), new Date().getMonth(), settings.day_in_month);
      return 'On the ' + ['first', 'second', 'third', 'fourth', 'fifth'][Math.ceil(day.getDate() / 7) - 1] + ' ' + days[day.getDay()];
    }
    return '';
  }

  ngOnDestroy(): void { this.request?.unsubscribe(); }
}
