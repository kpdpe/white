import { ComponentFixture, TestBed } from '@angular/core/testing';

import { IndividualHomeComponent } from './individual-home.component';

describe('IndividualHomeComponent', () => {
  let component: IndividualHomeComponent;
  let fixture: ComponentFixture<IndividualHomeComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ IndividualHomeComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(IndividualHomeComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
