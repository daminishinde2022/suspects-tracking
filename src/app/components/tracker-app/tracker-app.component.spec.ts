import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TrackerAppComponent } from './tracker-app.component';

describe('TrackerAppComponent', () => {
  let component: TrackerAppComponent;
  let fixture: ComponentFixture<TrackerAppComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TrackerAppComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(TrackerAppComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
