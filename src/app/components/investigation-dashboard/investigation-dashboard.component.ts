import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Subscription } from 'rxjs';
import { SimulationService } from '../../services/simulation.service';
import { TrackedEntity, ActivityLog, Note, Communication, Evidence } from '../../models/tracker.model';
import { MapComponent } from '../map/map.component';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-investigation-dashboard',
  templateUrl: './investigation-dashboard.component.html',
  styleUrl: './investigation-dashboard.component.scss'
})
export class InvestigationDashboardComponent implements OnInit, OnDestroy {
  suspects: TrackedEntity[] = [];
  private subE!: Subscription;
  private authSub!: Subscription; // Added for AuthService subscription

  // Aggregates for the dashboard
  allEvidence: Evidence[] = [];
  allNotes: Note[] = [];
  allComms: Communication[] = [];
  allLogs: ActivityLog[] = [];
  allTimelineEvents: ActivityLog[] = [];

  showFullMap = false;
  isAdmin = false; // Added isAdmin property

  constructor(
    public sim: SimulationService,
    private auth: AuthService // Injected AuthService
  ) { }

  ngOnInit() {
    this.subE = this.sim.entities$.subscribe(entities => {
      this.suspects = entities.filter(e => e.type === 'suspect');

      // Re-aggregate data across all suspects and attach suspectId
      this.allEvidence = this.suspects.flatMap(s => (s.evidence || []).map(e => ({ ...e, suspectId: s.id })));
      this.allNotes = this.suspects.flatMap(s => (s.notes || []).map(n => ({ ...n, suspectId: s.id })));
      this.allComms = this.suspects.flatMap(s => (s.communications || []).map(c => ({ ...c, suspectId: s.id })));
      this.allLogs = this.suspects.flatMap(s => (s.activityLogs || []).map(a => ({ ...a, suspectId: s.id })))
        .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
        .slice(0, 50); // Keep latest 50 logs global

      this.allTimelineEvents = this.suspects.flatMap(s => (s.timelineEvents || []).map(t => ({ ...t, suspectId: s.id })))
        .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
        .slice(0, 50);
    });
  }

  ngOnDestroy() {
    this.subE?.unsubscribe();
  }

  openFullMap() {
    console.log('openFullMap triggered');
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
  itemToDelete: { entityType: any, id: string, suspectId?: string } | null = null;

  openCrud(mode: 'add' | 'edit', entityType: 'Timeline Tracking' | 'Investigation Notes' | 'Communications' | 'Evidence Collected' | 'Activity Logs', data: any = {}) {
    this.crudMode = mode;
    this.crudEntityType = entityType;
    this.crudInitialData = { ...data };
    this.isCrudOpen = true;
  }

  saveCrud(data: any) {
    let sId = data.suspectId;

    // Fallback logic for Add mode on Dashboard
    if (this.crudMode === 'add') {
      if (!sId && this.suspects.length > 0) {
        // Default to first suspect if adding from dashboard
        sId = this.suspects[0].id;
      }
    }

    if (!sId) return;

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

  deleteItem(entityType: 'Timeline Tracking' | 'Investigation Notes' | 'Communications' | 'Evidence Collected' | 'Activity Logs', id: string, event: Event) {
    event.stopPropagation();

    // Find suspectId from aggregated data based on entityType and id
    let suspectId: string | undefined;
    if (entityType === 'Timeline Tracking') suspectId = (this.allTimelineEvents as any[]).find(e => e.id === id)?.suspectId;
    else if (entityType === 'Investigation Notes') suspectId = (this.allNotes as any[]).find(e => e.id === id)?.suspectId;
    else if (entityType === 'Communications') suspectId = (this.allComms as any[]).find(e => e.id === id)?.suspectId;
    else if (entityType === 'Evidence Collected') suspectId = (this.allEvidence as any[]).find(e => e.id === id)?.suspectId;
    else if (entityType === 'Activity Logs') suspectId = (this.allLogs as any[]).find(e => e.id === id)?.suspectId;

    this.itemToDelete = { entityType, id, suspectId };
    this.isDeleteConfirmOpen = true;
  }

  confirmDelete() {
    if (!this.itemToDelete || !this.itemToDelete.suspectId) {
      this.closeDeleteConfirm();
      return;
    }

    const { entityType, id, suspectId } = this.itemToDelete;

    if (entityType === 'Investigation Notes') this.sim.deleteNote(suspectId, id);
    else if (entityType === 'Communications') this.sim.deleteCommunication(suspectId, id);
    else if (entityType === 'Evidence Collected') this.sim.deleteEvidence(suspectId, id);
    else if (entityType === 'Activity Logs') this.sim.deleteActivityLog(suspectId, id);
    else if (entityType === 'Timeline Tracking') this.sim.deleteTimelineEvent(suspectId, id);

    this.closeDeleteConfirm();
  }

  closeDeleteConfirm() {
    this.isDeleteConfirmOpen = false;
    this.itemToDelete = null;
  }
}

