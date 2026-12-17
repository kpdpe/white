import { listingTimeZone, listingVenue } from './event-listing-presentation';
import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { eventAddress, eventEnd, eventLocation, eventText, validEventDate, eventTimeZone, formatEventDate } from './event-presentation';
import { CommonService } from '../../../services/common.service';

@Component({
  selector: 'app-event-metadata',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './event-metadata.component.html',
  styleUrls: ['./event-metadata.component.css']
})
export class EventMetadataComponent {
  @Input() event: any;
  @Input() full = false;
  @Input() listing = false;
  @Input() checkout = false;
  readonly listingVenue = listingVenue;
  readonly text = eventText;
  readonly validDate = validEventDate;
  readonly end = eventEnd;
  readonly location = eventLocation;
  readonly address = eventAddress;
  constructor(private common: CommonService) {}
  format(value: unknown, kind: 'date' | 'time'): string {
    return formatEventDate(value, this.listing || this.checkout ? listingTimeZone(this.common.campaignData) : eventTimeZone(this.common.campaignData), kind);
  }
  get endLabel(): string {
    // A recurrence cutoff is not the end time of the purchased occurrence.
    const finish = this.checkout ? validEventDate(this.event?.event_end_datetime) : eventEnd(this.event);
    if (!finish) return '';
    return (this.format(this.event?.event_datetime, 'date') === this.format(finish, 'date')
      ? '' : this.format(finish, 'date') + ', ') + this.format(finish, 'time');
  }
}
