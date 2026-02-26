import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { SharedModule } from '../../shared/shared.module';

import { TrackerAppComponent } from '../tracker-app/tracker-app.component';
import { InvestigationDashboardComponent } from '../investigation-dashboard/investigation-dashboard.component';
import { SuspectDetailComponent } from '../suspect-detail/suspect-detail.component';
import { MapComponent } from '../map/map.component';
import { CrudModalComponent } from '../crud-modal/crud-modal.component';
import { FormsModule } from '@angular/forms';

const routes: Routes = [
    {
        path: '',
        component: TrackerAppComponent,
        children: [
            { path: 'dashboard', component: InvestigationDashboardComponent },
            { path: 'suspect/:id', component: SuspectDetailComponent },
            { path: '', redirectTo: 'dashboard', pathMatch: 'full' }
        ]
    }
];

@NgModule({
    declarations: [
        TrackerAppComponent,
        InvestigationDashboardComponent,
        SuspectDetailComponent,
        MapComponent,
        CrudModalComponent
    ],
    imports: [
        SharedModule,
        FormsModule,
        RouterModule.forChild(routes)
    ]
})
export class TrackerModule { }
