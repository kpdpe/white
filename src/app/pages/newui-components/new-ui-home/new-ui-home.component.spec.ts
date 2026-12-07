import { ComponentFixture, TestBed } from '@angular/core/testing';

import { NewUiHomeComponent } from './new-ui-home.component';

describe('NewUiHomeComponent', () => {
  let component: NewUiHomeComponent;
  let fixture: ComponentFixture<NewUiHomeComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ NewUiHomeComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(NewUiHomeComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
