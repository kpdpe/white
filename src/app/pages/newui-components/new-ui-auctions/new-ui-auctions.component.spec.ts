import { ComponentFixture, TestBed } from '@angular/core/testing';

import { NewUiAuctionsComponent } from './new-ui-auctions.component';

describe('NewUiAuctionsComponent', () => {
  let component: NewUiAuctionsComponent;
  let fixture: ComponentFixture<NewUiAuctionsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ NewUiAuctionsComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(NewUiAuctionsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
