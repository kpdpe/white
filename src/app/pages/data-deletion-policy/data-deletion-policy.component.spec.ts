import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DataDeletionPolicyComponent } from './data-deletion-policy.component';

describe('DataDeletionPolicyComponent', () => {
  let component: DataDeletionPolicyComponent;
  let fixture: ComponentFixture<DataDeletionPolicyComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [DataDeletionPolicyComponent]
    });
    fixture = TestBed.createComponent(DataDeletionPolicyComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
