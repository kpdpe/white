import { ComponentFixture, TestBed } from '@angular/core/testing';

import { NewEventOrderComponent } from './new-event-order.component';

describe('NewEventOrderComponent', () => {
  let component: NewEventOrderComponent;
  let fixture: ComponentFixture<NewEventOrderComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ NewEventOrderComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(NewEventOrderComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
