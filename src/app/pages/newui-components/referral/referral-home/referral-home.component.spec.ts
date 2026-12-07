import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ReferralHomeComponent } from './referral-home.component';

describe('ReferralHomeComponent', () => {
  let component: ReferralHomeComponent;
  let fixture: ComponentFixture<ReferralHomeComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ ReferralHomeComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ReferralHomeComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
