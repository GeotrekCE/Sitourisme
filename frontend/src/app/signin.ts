import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { errorMessage } from './error-message';
import { Session } from './session';

@Component({
  imports: [ReactiveFormsModule],
  template: `
    <section class="form-width mx-auto">
      <h1 class="h2 mb-4">Se connecter</h1>
      <form [formGroup]="form" (ngSubmit)="submit()">
        <div class="mb-3">
          <label for="signin-username" class="form-label">Identifiant</label>
          <input id="signin-username" name="username" class="form-control"
                 formControlName="username" autocomplete="username" required>
        </div>
        <div class="mb-3">
          <label for="signin-password" class="form-label">Mot de passe</label>
          <input id="signin-password" type="password" name="password" class="form-control"
                 formControlName="password" autocomplete="current-password" required>
        </div>
        @if (error(); as message) {
          <div class="alert alert-danger" role="alert">{{ message }}</div>
        }
        <button type="submit" class="btn btn-primary" [disabled]="pending() || form.invalid">
          {{ pending() ? 'Connexion…' : 'Se connecter' }}
        </button>
      </form>
    </section>
  `,
})
export class Signin {
  private readonly session = inject(Session);
  private readonly router = inject(Router);
  protected readonly form = inject(FormBuilder).nonNullable.group({
    username: ['', Validators.required],
    password: ['', Validators.required],
  });
  protected readonly error = signal('');
  protected readonly pending = signal(false);

  protected async submit() {
    if (this.form.invalid || this.pending()) {
      return;
    }

    this.pending.set(true);
    this.error.set('');
    try {
      await firstValueFrom(this.session.signIn(this.form.getRawValue()));
      await this.router.navigateByUrl('/');
    } catch (error) {
      this.error.set(errorMessage(error, 'La connexion a échoué.'));
    } finally {
      this.pending.set(false);
    }
  }
}
