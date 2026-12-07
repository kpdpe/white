import { ComponentFixture, TestBed } from '@angular/core/testing';

import { OpenauctionConfirmationComponent } from './openauction-confirmation.component';

describe('OpenauctionConfirmationComponent', () => {
  let component: OpenauctionConfirmationComponent;
  let fixture: ComponentFixture<OpenauctionConfirmationComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ OpenauctionConfirmationComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(OpenauctionConfirmationComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
