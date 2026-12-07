import { ComponentFixture, TestBed } from '@angular/core/testing';

import { NewClassOrderComponent } from './new-class-order.component';

describe('NewClassOrderComponent', () => {
  let component: NewClassOrderComponent;
  let fixture: ComponentFixture<NewClassOrderComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ NewClassOrderComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(NewClassOrderComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
