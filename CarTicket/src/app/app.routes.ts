
import { Routes } from '@angular/router';

import { LoginComponent } from './auth/login/login';

export const routes: Routes = [

  {
    path: '',
    redirectTo: 'login',
    pathMatch: 'full'
  },

  {
    path: 'login',
    component: LoginComponent,
    title: 'Login | CAR Management System'
  },

  {
    path: '**',
    redirectTo: 'login'
  }

];
