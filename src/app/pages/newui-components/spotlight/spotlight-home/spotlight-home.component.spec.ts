import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SpotlightHomeComponent } from './spotlight-home.component';

describe('SpotlightHomeComponent', () => {
  let component: SpotlightHomeComponent;
  let fixture: ComponentFixture<SpotlightHomeComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ SpotlightHomeComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SpotlightHomeComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
