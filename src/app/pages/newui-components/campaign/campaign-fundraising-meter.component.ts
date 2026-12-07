import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
@Component({
  selector: 'app-campaign-fundraising-meter',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './campaign-fundraising-meter.component.html',
  styleUrls: ['./campaign-fundraising-meter.component.css']
})
export class CampaignFundraisingMeterComponent {
  @Input() campaign: any;
  private nonnegative(value: any): number | null {
    if (value == null || (typeof value === 'string' && !value.trim())) return null;
    const number = Number(value);
    return Number.isFinite(number) && number >= 0 ? number : null;
  }
  get raised(): number | null { return this.nonnegative(this.campaign?.received_amount); }
  get goal(): number | null { return this.nonnegative(this.campaign?.goal_amount); }
  get gifts(): number | null { const count = this.nonnegative(this.campaign?.gifts); return count === null ? null : Math.floor(count); }
  get hasGoal(): boolean { return !!this.campaign?.has_target_goal && this.goal !== null && this.goal > 0; }
  get percent(): number { return this.hasGoal && this.raised !== null ? this.raised / this.goal! * 100 : 0; }
  get barPercent(): number { return Math.min(100, this.percent); }
}
