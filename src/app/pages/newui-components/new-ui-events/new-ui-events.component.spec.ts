import { ComponentFixture, TestBed } from '@angular/core/testing';

import { NewUiEventsComponent } from './new-ui-events.component';

describe('NewUiEventsComponent', () => {
  let component: NewUiEventsComponent;
  let fixture: ComponentFixture<NewUiEventsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ NewUiEventsComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(NewUiEventsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
