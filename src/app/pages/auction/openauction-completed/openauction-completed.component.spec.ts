import { ComponentFixture, TestBed } from '@angular/core/testing';

import { OpenauctionCompletedComponent } from './openauction-completed.component';

describe('OpenauctionCompletedComponent', () => {
  let component: OpenauctionCompletedComponent;
  let fixture: ComponentFixture<OpenauctionCompletedComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ OpenauctionCompletedComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(OpenauctionCompletedComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
