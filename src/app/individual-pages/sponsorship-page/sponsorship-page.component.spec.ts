import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SponsorshipPageComponent } from './sponsorship-page.component';

describe('SponsorshipPageComponent', () => {
  let component: SponsorshipPageComponent;
  let fixture: ComponentFixture<SponsorshipPageComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ SponsorshipPageComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SponsorshipPageComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
