import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';

@Component({
    selector: 'app-crud-modal',
    templateUrl: './crud-modal.component.html',
    styleUrls: ['./crud-modal.component.scss']
})
export class CrudModalComponent implements OnInit {
    @Input() isOpen = false;
    @Input() mode: 'add' | 'edit' = 'add';
    @Input() entityType: 'Timeline Tracking' | 'Investigation Notes' | 'Communications' | 'Evidence Collected' | 'Activity Logs' = 'Investigation Notes';
    @Input() initialData: any = {};

    @Output() close = new EventEmitter<void>();
    @Output() save = new EventEmitter<any>();

    formData: any = {};

    ngOnInit(): void {
        if (this.mode === 'edit' && this.initialData) {
            this.formData = { ...this.initialData };
            // Handle parties array to comma separated string for easy editing
            if (this.entityType === 'Communications' && this.formData.parties) {
                this.formData.partiesStr = this.formData.parties.join(', ');
            }
            if (this.entityType === 'Evidence Collected' && this.formData.linkedSuspects) {
                this.formData.linkedSuspectsStr = this.formData.linkedSuspects.join(', ');
            }
        } else {
            // Defaults
            this.formData = {
                priority: 'MEDIUM',
                status: 'ANALYZING',
                type: this.entityType === 'Communications' ? 'Phone Call' :
                    this.entityType === 'Investigation Notes' ? 'OBSERVATION' : 'SURVEILLANCE',
                timestamp: new Date()
            };

            if (this.entityType === 'Timeline Tracking' || this.entityType === 'Activity Logs') {
                this.formData.officer = 'System';
            } else if (this.entityType === 'Investigation Notes') {
                this.formData.author = 'Officer';
            }
        }
    }

    onSave() {
        if (this.entityType === 'Communications' && this.formData.partiesStr) {
            this.formData.parties = this.formData.partiesStr.split(',').map((p: string) => p.trim()).filter((p: string) => p);
        }
        if (this.entityType === 'Evidence Collected' && this.formData.linkedSuspectsStr) {
            this.formData.linkedSuspects = this.formData.linkedSuspectsStr.split(',').map((p: string) => p.trim()).filter((p: string) => p);
        }
        this.save.emit(this.formData);
    }

    onClose() {
        this.close.emit();
    }
}
