import { ComponentFixture, TestBed } from '@angular/core/testing';

import { NewClassDetailComponent } from './new-class-detail.component';

describe('NewClassDetailComponent', () => {
  let component: NewClassDetailComponent;
  let fixture: ComponentFixture<NewClassDetailComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ NewClassDetailComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(NewClassDetailComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
