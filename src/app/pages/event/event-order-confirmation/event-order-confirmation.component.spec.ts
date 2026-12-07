import { ComponentFixture, TestBed } from '@angular/core/testing';

import { EventOrderConfirmationComponent } from './event-order-confirmation.component';

describe('EventOrderConfirmationComponent', () => {
  let component: EventOrderConfirmationComponent;
  let fixture: ComponentFixture<EventOrderConfirmationComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ EventOrderConfirmationComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(EventOrderConfirmationComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
