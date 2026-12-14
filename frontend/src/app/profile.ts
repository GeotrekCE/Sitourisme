import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { errorMessage } from './error-message';
import { Session } from './session';

@Component({
  imports: [ReactiveFormsModule],
  template: `
    <h2 class="h4 mb-3">Profil</h2>
    <form [formGroup]="form" (ngSubmit)="submit()" class="form-width">
      <div class="mb-3">
        <label for="first-name" class="form-label">Prénom</label>
        <input id="first-name" class="form-control" formControlName="firstName"
               name="firstName" autocomplete="given-name" required>
      </div>
      <div class="mb-3">
        <label for="last-name" class="form-label">Nom</label>
        <input id="last-name" class="form-control" formControlName="lastName"
               name="lastName" autocomplete="family-name" required>
      </div>
      <div class="mb-3">
        <label for="email" class="form-label">Adresse e-mail</label>
        <input id="email" type="email" class="form-control" formControlName="email"
               name="email" autocomplete="email" required>
      </div>
      <div class="mb-3">
        <label for="username" class="form-label">Identifiant</label>
        <input id="username" class="form-control" formControlName="username"
               name="username" autocomplete="username" required>
      </div>
      @if (error(); as message) {
        <div class="alert alert-danger" role="alert">{{ message }}</div>
      }
      @if (saved()) {
        <div class="alert alert-success" role="status">Le profil a été enregistré.</div>
      }
      <button type="submit" class="btn btn-primary" [disabled]="pending() || form.invalid">
        {{ pending() ? 'Enregistrement…' : 'Enregistrer le profil' }}
      </button>
    </form>
  `,
})
export class EditProfile {
  private readonly session = inject(Session);
  private readonly initialUser = this.session.user();
  protected readonly form = inject(FormBuilder).nonNullable.group({
    firstName: [this.initialUser?.firstName ?? '', Validators.required],
    lastName: [this.initialUser?.lastName ?? '', Validators.required],
    email: [this.initialUser?.email ?? '', [Validators.required, Validators.email]],
    username: [this.initialUser?.username ?? '', Validators.required],
  });
  protected readonly error = signal('');
  protected readonly pending = signal(false);
  protected readonly saved = signal(false);

  protected async submit() {
    if (this.form.invalid || this.pending()) {
      return;
    }

    this.pending.set(true);
    this.error.set('');
    this.saved.set(false);
    try {
      const updated = await firstValueFrom(this.session.updateProfile(this.form.getRawValue()));
      const { firstName, lastName, email, username } = updated;
      this.form.setValue({ firstName, lastName, email, username });
      this.saved.set(true);
    } catch (error) {
      this.error.set(errorMessage(error, 'Le profil n’a pas pu être enregistré.'));
    } finally {
      this.pending.set(false);
    }
  }
}
