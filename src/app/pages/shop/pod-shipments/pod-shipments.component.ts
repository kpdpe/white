import { Component, Input } from '@angular/core';
import { podShipmentSummaries } from '../../../services/print-on-demand';

@Component({
  selector: 'app-pod-shipments',
  templateUrl: './pod-shipments.component.html',
  styleUrls: ['./pod-shipments.component.css']
})
export class PodShipmentsComponent {
  shipments: ReturnType<typeof podShipmentSummaries> = [];
  @Input() set fulfillments(value: unknown) { this.shipments = podShipmentSummaries(value); }
}
