import { ComponentFixture, TestBed } from '@angular/core/testing';

import { NewUiShopComponent } from './new-ui-shop.component';

describe('NewUiShopComponent', () => {
  let component: NewUiShopComponent;
  let fixture: ComponentFixture<NewUiShopComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ NewUiShopComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(NewUiShopComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
