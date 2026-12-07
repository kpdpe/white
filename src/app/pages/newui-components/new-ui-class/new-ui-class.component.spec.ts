import { ComponentFixture, TestBed } from '@angular/core/testing';

import { NewUiClassComponent } from './new-ui-class.component';

describe('NewUiClassComponent', () => {
  let component: NewUiClassComponent;
  let fixture: ComponentFixture<NewUiClassComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ NewUiClassComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(NewUiClassComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
