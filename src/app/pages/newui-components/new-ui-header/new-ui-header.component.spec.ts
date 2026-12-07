import { ComponentFixture, TestBed } from '@angular/core/testing';

import { NewUiHeaderComponent } from './new-ui-header.component';

describe('NewUiHeaderComponent', () => {
  let component: NewUiHeaderComponent;
  let fixture: ComponentFixture<NewUiHeaderComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ NewUiHeaderComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(NewUiHeaderComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
