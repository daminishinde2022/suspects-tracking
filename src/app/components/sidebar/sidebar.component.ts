import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { SimulationService } from '../../services/simulation.service';
import { TrackedEntity } from '../../models/tracker.model';

@Component({
  selector: 'app-sidebar',
  templateUrl: './sidebar.component.html',
  styleUrl: './sidebar.component.scss'
})
export class SidebarComponent implements OnInit, OnDestroy {
  suspects: TrackedEntity[] = [];
  selectedSuspectId: string | null = null;
  private subE!: Subscription;

  constructor(
    public sim: SimulationService,
    private router: Router
  ) { }

  ngOnInit() {
    this.subE = this.sim.entities$.subscribe(entities => {
      this.suspects = entities.filter(e => e.type === 'suspect');
    });
  }

  select(suspect: TrackedEntity): void {
    this.selectedSuspectId = suspect.id;
    this.router.navigate(['/tracker/suspect', suspect.id]);
  }

  togglePath(suspect: TrackedEntity, event: Event): void {
    event.stopPropagation();
    this.sim.togglePath(suspect.id);
  }

  ngOnDestroy() {
    this.subE?.unsubscribe();
  }
}
