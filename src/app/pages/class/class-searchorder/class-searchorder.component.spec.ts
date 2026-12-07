import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ClassSearchorderComponent } from './class-searchorder.component';

describe('ClassSearchorderComponent', () => {
  let component: ClassSearchorderComponent;
  let fixture: ComponentFixture<ClassSearchorderComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ ClassSearchorderComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ClassSearchorderComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
