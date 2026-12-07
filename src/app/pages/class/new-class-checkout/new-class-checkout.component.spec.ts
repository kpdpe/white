import { ComponentFixture, TestBed } from '@angular/core/testing';

import { NewClassCheckoutComponent } from './new-class-checkout.component';

describe('NewClassCheckoutComponent', () => {
  let component: NewClassCheckoutComponent;
  let fixture: ComponentFixture<NewClassCheckoutComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ NewClassCheckoutComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(NewClassCheckoutComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
