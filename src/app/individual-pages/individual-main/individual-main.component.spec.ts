import { ComponentFixture, TestBed } from '@angular/core/testing';

import { IndividualMainComponent } from './individual-main.component';

describe('IndividualMainComponent', () => {
  let component: IndividualMainComponent;
  let fixture: ComponentFixture<IndividualMainComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ IndividualMainComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(IndividualMainComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
