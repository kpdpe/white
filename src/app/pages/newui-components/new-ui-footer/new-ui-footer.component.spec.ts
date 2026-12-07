import { ComponentFixture, TestBed } from '@angular/core/testing';

import { NewUiFooterComponent } from './new-ui-footer.component';

describe('NewUiFooterComponent', () => {
  let component: NewUiFooterComponent;
  let fixture: ComponentFixture<NewUiFooterComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ NewUiFooterComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(NewUiFooterComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
