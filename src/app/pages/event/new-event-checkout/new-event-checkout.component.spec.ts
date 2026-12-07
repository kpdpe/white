import { ComponentFixture, TestBed } from '@angular/core/testing';

import { NewEventCheckoutComponent } from './new-event-checkout.component';

describe('NewEventCheckoutComponent', () => {
  let component: NewEventCheckoutComponent;
  let fixture: ComponentFixture<NewEventCheckoutComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ NewEventCheckoutComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(NewEventCheckoutComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
