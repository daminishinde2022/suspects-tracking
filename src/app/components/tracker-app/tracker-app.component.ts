import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SidebarComponent } from '../sidebar/sidebar.component';
import { RouterOutlet, Router } from '@angular/router';

@Component({
  selector: 'app-tracker-app',
  templateUrl: './tracker-app.component.html',
  styleUrl: './tracker-app.component.scss'
})
export class TrackerAppComponent {
  constructor(public router: Router) { }

  get isDashboardRoute(): boolean {
    return this.router.url.includes('/dashboard');
  }
}
