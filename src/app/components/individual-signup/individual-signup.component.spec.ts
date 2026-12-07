import { ComponentFixture, TestBed } from '@angular/core/testing';

import { IndividualSignupComponent } from './individual-signup.component';

describe('IndividualSignupComponent', () => {
  let component: IndividualSignupComponent;
  let fixture: ComponentFixture<IndividualSignupComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ IndividualSignupComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(IndividualSignupComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
