import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss'
})
export class LoginComponent {
  username = '';
  error = '';

  constructor(private authService: AuthService, private router: Router) {
    if (this.authService.isLoggedIn()) {
      this.router.navigate(['/tracker']);
    }
  }

  onSubmit() {
    if (this.authService.login(this.username)) {
      this.router.navigate(['/tracker']);
    } else {
      this.error = 'Invalid credentials. Use "admin" or "viewer".';
    }
  }
}
