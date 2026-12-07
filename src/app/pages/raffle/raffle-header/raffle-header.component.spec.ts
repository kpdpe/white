import { ComponentFixture, TestBed } from '@angular/core/testing';

import { RaffleHeaderComponent } from './raffle-header.component';

describe('RaffleHeaderComponent', () => {
  let component: RaffleHeaderComponent;
  let fixture: ComponentFixture<RaffleHeaderComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ RaffleHeaderComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(RaffleHeaderComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
