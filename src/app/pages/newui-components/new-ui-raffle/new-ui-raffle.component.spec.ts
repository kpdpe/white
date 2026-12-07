import { ComponentFixture, TestBed } from '@angular/core/testing';

import { NewUiRaffleComponent } from './new-ui-raffle.component';

describe('NewUiRaffleComponent', () => {
  let component: NewUiRaffleComponent;
  let fixture: ComponentFixture<NewUiRaffleComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ NewUiRaffleComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(NewUiRaffleComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
