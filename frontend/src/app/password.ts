import { HttpClient } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { errorMessage } from './error-message';

@Component({
  imports: [ReactiveFormsModule],
  template: `
    <h2 class="h4 mb-3">Modifier le mot de passe</h2>
    <form [formGroup]="form" (ngSubmit)="submit()" class="form-width">
      <div class="mb-3">
        <label for="current-password" class="form-label">Mot de passe actuel</label>
        <input id="current-password" type="password" class="form-control"
               formControlName="currentPassword" name="currentPassword"
               autocomplete="current-password" required>
      </div>
      <div class="mb-3">
        <label for="new-password" class="form-label">Nouveau mot de passe</label>
        <input id="new-password" type="password" class="form-control"
               formControlName="newPassword" name="newPassword" autocomplete="new-password"
               aria-describedby="password-length" required minlength="7">
        <div id="password-length" class="form-text">Au moins 7 caractères.</div>
      </div>
      <div class="mb-3">
        <label for="verify-password" class="form-label">Confirmer le nouveau mot de passe</label>
        <input id="verify-password" type="password" class="form-control"
               formControlName="verifyPassword" name="verifyPassword" autocomplete="new-password" required>
      </div>
      @if (error(); as message) {
        <div class="alert alert-danger" role="alert">{{ message }}</div>
      }
      @if (saved()) {
        <div class="alert alert-success" role="status">Le mot de passe a été modifié.</div>
      }
      <button type="submit" class="btn btn-primary" [disabled]="pending() || form.invalid">
        {{ pending() ? 'Enregistrement…' : 'Enregistrer le mot de passe' }}
      </button>
    </form>
  `,
})
export class ChangePassword {
  private readonly http = inject(HttpClient);
  protected readonly form = inject(FormBuilder).nonNullable.group({
    currentPassword: ['', Validators.required],
    newPassword: ['', [Validators.required, Validators.minLength(7)]],
    verifyPassword: ['', Validators.required],
  });
  protected readonly error = signal('');
  protected readonly pending = signal(false);
  protected readonly saved = signal(false);

  protected async submit() {
    if (this.form.invalid || this.pending()) {
      return;
    }

    this.error.set('');
    this.saved.set(false);
    const details = this.form.getRawValue();
    if (details.newPassword !== details.verifyPassword) {
      this.error.set('Les nouveaux mots de passe ne correspondent pas.');
      return;
    }

    this.pending.set(true);
    try {
      await firstValueFrom(this.http.post('/api/users/password', details));
      this.form.reset();
      this.saved.set(true);
    } catch (error) {
      this.error.set(errorMessage(error, 'Le mot de passe n’a pas pu être modifié.'));
    } finally {
      this.pending.set(false);
    }
  }
}
