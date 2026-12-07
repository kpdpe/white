import { ComponentFixture, TestBed } from '@angular/core/testing';

import { NewEventDetailComponent } from './new-event-detail.component';

describe('NewEventDetailComponent', () => {
  let component: NewEventDetailComponent;
  let fixture: ComponentFixture<NewEventDetailComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ NewEventDetailComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(NewEventDetailComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
