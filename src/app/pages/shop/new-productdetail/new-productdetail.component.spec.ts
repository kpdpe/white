import { ComponentFixture, TestBed } from '@angular/core/testing';

import { NewProductdetailComponent } from './new-productdetail.component';

describe('NewProductdetailComponent', () => {
  let component: NewProductdetailComponent;
  let fixture: ComponentFixture<NewProductdetailComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ NewProductdetailComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(NewProductdetailComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
