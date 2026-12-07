import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PackagePurchaseComponent } from './package-purchase.component';

describe('PackagePurchaseComponent', () => {
  let component: PackagePurchaseComponent;
  let fixture: ComponentFixture<PackagePurchaseComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ PackagePurchaseComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PackagePurchaseComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
