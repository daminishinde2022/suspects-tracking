import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { authGuard } from './guards/auth.guard';

const routes: Routes = [
    {
        path: 'login',
        loadChildren: () => import('./components/login/auth.module').then(m => m.AuthModule)
    },
    {
        path: 'tracker',
        canActivate: [authGuard],
        loadChildren: () => import('./components/tracker/tracker.module').then(m => m.TrackerModule)
    },
    { path: '', redirectTo: '/tracker/dashboard', pathMatch: 'full' },
    { path: '**', redirectTo: '/tracker/dashboard' }
];

@NgModule({
    imports: [RouterModule.forRoot(routes)],
    exports: [RouterModule]
})
export class AppRoutingModule { }
