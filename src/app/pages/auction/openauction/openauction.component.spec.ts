import { ComponentFixture, TestBed } from '@angular/core/testing';

import { OpenauctionComponent } from './openauction.component';

describe('OpenauctionComponent', () => {
  let component: OpenauctionComponent;
  let fixture: ComponentFixture<OpenauctionComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ OpenauctionComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(OpenauctionComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
