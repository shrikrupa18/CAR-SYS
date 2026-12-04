
import {
  Component,
  inject,
  signal,
  DestroyRef
} from '@angular/core';

import {
  FormBuilder,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';

import {
  HttpClient,
  HttpErrorResponse
} from '@angular/common/http';

import { Router } from '@angular/router';

import { finalize } from 'rxjs';

import {
  takeUntilDestroyed
} from '@angular/core/rxjs-interop';


// ==========================================
// LOGIN REQUEST
// ==========================================

interface LoginRequest {
  userId: string;
  password: string;
  rememberMe: boolean;
}


// ==========================================
// LOGIN RESPONSE
// ==========================================

interface LoginResponse {
  userId: string;
  displayName: string;
  roles: string[];
}


// ==========================================
// COMPONENT
// ==========================================

@Component({
  selector: 'app-login',

  standalone: true,

  imports: [
    ReactiveFormsModule
  ],

  templateUrl: './login.html',

  styleUrl: './login.scss'
})

export class LoginComponent {

  // ==========================================
  // DEPENDENCY INJECTION
  // ==========================================

  private readonly fb = inject(FormBuilder);

  private readonly http = inject(HttpClient);

  private readonly router = inject(Router);

  private readonly destroyRef = inject(DestroyRef);


  // ==========================================
  // PROPERTIES
  // ==========================================

  readonly currentYear = new Date().getFullYear();

  readonly loading = signal(false);

  readonly showPassword = signal(false);

  readonly errorMessage = signal('');

  private readonly loginUrl = '/auth/login';

  private readonly allowedRoles = [
    'Car.Initiator',
    'Car.Owner',
    'Car.Approver'
  ];


  // ==========================================
  // REACTIVE FORM
  // ==========================================

  readonly loginForm = this.fb.nonNullable.group({

    email: [
      '',
      [
        Validators.required,
        Validators.email,
        Validators.maxLength(254)
      ]
    ],

    password: [
      '',
      [
        Validators.required
      ]
    ],

    rememberMe: [false]

  });


  // ==========================================
  // FORM VALIDATION
  // ==========================================

  isInvalid(
    controlName: 'email' | 'password'
  ): boolean {

    const control =
      this.loginForm.controls[controlName];

    return control.invalid &&
      (control.touched || control.dirty);

  }


  // ==========================================
  // SHOW / HIDE PASSWORD
  // ==========================================

  togglePassword(): void {

    this.showPassword.update(
      value => !value
    );

  }


  // ==========================================
  // LOGIN METHOD
  // ==========================================

  login(): void {

    if (this.loading()) {
      return;
    }

    this.errorMessage.set('');

    // Trim email before validation

    const emailControl =
      this.loginForm.controls.email;

    emailControl.setValue(
      emailControl.value.trim()
    );


    // Validate form

    if (this.loginForm.invalid) {

      this.loginForm.markAllAsTouched();

      return;

    }


    // Prepare login request

    const formValue =
      this.loginForm.getRawValue();

    const request: LoginRequest = {

      userId: formValue.email,

      password: formValue.password,

      rememberMe: formValue.rememberMe

    };


    // Start loading

    this.loading.set(true);


    // Call backend API

    this.http.post<LoginResponse>(

      this.loginUrl,

      request,

      {
        withCredentials: true
      }

    )
    .pipe(

      takeUntilDestroyed(this.destroyRef),

      finalize(() => {

        this.loading.set(false);

      })

    )
    .subscribe({

      next: response => {

        this.handleLoginSuccess(response);

      },

      error: (error: HttpErrorResponse) => {

        this.handleLoginError(error);

      }

    });

  }


  // ==========================================
  // LOGIN SUCCESS
  // ==========================================

  private handleLoginSuccess(
    response: LoginResponse
  ): void {

    this.loginForm.controls.password.reset('');

    this.showPassword.set(false);

    const roles = Array.isArray(response?.roles)
      ? response.roles
      : [];


    // Check CAR roles

    const hasCarRole = roles.some(

      role => this.allowedRoles.includes(role)

    );


    // Unauthorized role

    if (!hasCarRole) {

      void this.router.navigate(['/denied']);

      return;

    }


    // Redirect to dashboard

    void this.router.navigate(['/dashboard']);

  }


  // ==========================================
  // LOGIN ERROR
  // ==========================================

  private handleLoginError(
    error: HttpErrorResponse
  ): void {

    this.showPassword.set(false);

    switch (error.status) {

      case 0:

        this.errorMessage.set(
          'Unable to connect to the server. Please try again.'
        );

        break;


      case 400:

        this.errorMessage.set(
          'Please check your login details.'
        );

        break;


      case 401:

        this.loginForm.controls.password.reset('');

        this.errorMessage.set(
          'Invalid email address or password.'
        );

        break;


      case 403:

        this.errorMessage.set(
          'You are not authorized to access the CAR system.'
        );

        break;


      case 404:

        this.errorMessage.set(
          'Login service is currently unavailable.'
        );

        break;


      case 429:

        this.errorMessage.set(
          'Too many login attempts. Please try again later.'
        );

        break;


      default:

        this.errorMessage.set(
          'Unable to sign in. Please try again later.'
        );

        break;

    }

  }

}
