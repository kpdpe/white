import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SilentauctionComponent } from './silentauction.component';

describe('SilentauctionComponent', () => {
  let component: SilentauctionComponent;
  let fixture: ComponentFixture<SilentauctionComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ SilentauctionComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SilentauctionComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
