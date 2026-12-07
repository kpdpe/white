import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SpotlightMainComponent } from './spotlight-main.component';

describe('SpotlightMainComponent', () => {
  let component: SpotlightMainComponent;
  let fixture: ComponentFixture<SpotlightMainComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ SpotlightMainComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SpotlightMainComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
