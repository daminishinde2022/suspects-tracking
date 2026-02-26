import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SuspectDetailComponent } from './suspect-detail.component';

describe('SuspectDetailComponent', () => {
  let component: SuspectDetailComponent;
  let fixture: ComponentFixture<SuspectDetailComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SuspectDetailComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(SuspectDetailComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
