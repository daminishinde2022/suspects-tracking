import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { SimulationService } from '../../services/simulation.service';
import { TrackedEntity } from '../../models/tracker.model';
import { MapComponent } from '../map/map.component';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-suspect-detail',
  templateUrl: './suspect-detail.component.html',
  styleUrl: './suspect-detail.component.scss'
})
export class SuspectDetailComponent implements OnInit, OnDestroy {
  suspect: TrackedEntity | undefined;
  private subRoute!: Subscription;
  private subSim!: Subscription;
  private authSub!: Subscription;
  showFullMap = false;
  isAdmin = false;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    public sim: SimulationService,
    private auth: AuthService
  ) { }

  ngOnInit() {
    this.subRoute = this.route.paramMap.subscribe(params => {
      const id = params.get('id');
      if (id) {
        // Subscribe to ongoing simulation updates to keep data fresh
        this.subSim?.unsubscribe();
        this.subSim = this.sim.entities$.subscribe(entities => {
          this.suspect = entities.find(e => e.id === id);
          if (!this.suspect) {
            this.backToDashboard();
          }
        });
      }
    });

    this.authSub = this.auth.currentUser$.subscribe(user => {
      this.isAdmin = user?.role === 'Admin';
    });
  }

  backToDashboard() {
    this.router.navigate(['/tracker/dashboard']);
  }

  ngOnDestroy() {
    if (this.subRoute) this.subRoute.unsubscribe();
    if (this.subSim) this.subSim.unsubscribe();
    if (this.authSub) this.authSub.unsubscribe();
  }

  openFullMap() {
    this.showFullMap = true;
  }

  closeFullMap() {
    this.showFullMap = false;
  }

  // --- CRUD Logic ---
  isCrudOpen = false;
  crudMode: 'add' | 'edit' = 'add';
  crudEntityType: 'Timeline Tracking' | 'Investigation Notes' | 'Communications' | 'Evidence Collected' | 'Activity Logs' = 'Investigation Notes';
  crudInitialData: any = {};

  // --- Delete Confirmation Logic ---
  isDeleteConfirmOpen = false;
  itemToDelete: { entityType: any, id: string } | null = null;

  deleteItem(entityType: 'Timeline Tracking' | 'Investigation Notes' | 'Communications' | 'Evidence Collected' | 'Activity Logs', id: string, event: Event) {
    event.stopPropagation();
    this.itemToDelete = { entityType, id };
    this.isDeleteConfirmOpen = true;
  }

  confirmDelete() {
    if (!this.suspect || !this.itemToDelete) return;
    const sId = this.suspect.id;
    const { entityType, id } = this.itemToDelete;

    if (entityType === 'Investigation Notes') this.sim.deleteNote(sId, id);
    else if (entityType === 'Communications') this.sim.deleteCommunication(sId, id);
    else if (entityType === 'Evidence Collected') this.sim.deleteEvidence(sId, id);
    else if (entityType === 'Activity Logs') this.sim.deleteActivityLog(sId, id);
    else if (entityType === 'Timeline Tracking') this.sim.deleteTimelineEvent(sId, id);

    this.closeDeleteConfirm();
  }

  closeDeleteConfirm() {
    this.isDeleteConfirmOpen = false;
    this.itemToDelete = null;
  }

  openCrud(mode: 'add' | 'edit', entityType: 'Timeline Tracking' | 'Investigation Notes' | 'Communications' | 'Evidence Collected' | 'Activity Logs', data: any = {}) {
    this.crudMode = mode;
    this.crudEntityType = entityType;
    this.crudInitialData = data;
    this.isCrudOpen = true;
  }

  saveCrud(data: any) {
    if (!this.suspect) return;
    const sId = this.suspect.id;
    if (this.crudMode === 'add') {
      if (this.crudEntityType === 'Investigation Notes') this.sim.addNote(sId, data);
      else if (this.crudEntityType === 'Communications') this.sim.addCommunication(sId, data);
      else if (this.crudEntityType === 'Evidence Collected') this.sim.addEvidence(sId, data);
      else if (this.crudEntityType === 'Activity Logs') this.sim.addActivityLog(sId, data);
      else if (this.crudEntityType === 'Timeline Tracking') this.sim.addTimelineEvent(sId, data);
    } else {
      if (this.crudEntityType === 'Investigation Notes') this.sim.updateNote(sId, data);
      else if (this.crudEntityType === 'Communications') this.sim.updateCommunication(sId, data);
      else if (this.crudEntityType === 'Evidence Collected') this.sim.updateEvidence(sId, data);
      else if (this.crudEntityType === 'Activity Logs') this.sim.updateActivityLog(sId, data);
      else if (this.crudEntityType === 'Timeline Tracking') this.sim.updateTimelineEvent(sId, data);
    }
    this.isCrudOpen = false;
  }



  getSuspicionBadgeClass(score: number): string {
    if (score > 75) return 'danger-badge';
    if (score > 40) return 'warning-badge';
    return 'badge'; // defaulting to standard styling for low/cleared
  }

  getSuspicionLevelText(score: number): string {
    if (score > 75) return 'HIGH SUSPICION';
    if (score > 40) return 'MEDIUM SUSPICION';
    return 'LOW SUSPICION';
  }
}