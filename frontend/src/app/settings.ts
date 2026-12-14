import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Session } from './session';

@Component({
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  template: `
    <h1 class="h2 mb-4">Paramètres du compte</h1>
    <div class="row gy-4">
      <nav class="col-md-4 col-lg-3" aria-label="Paramètres du compte">
        <div class="nav nav-pills flex-column gap-1">
          <a class="nav-link" routerLink="profile" routerLinkActive="active"
             ariaCurrentWhenActive="page">
            Modifier le profil
          </a>
          @if (session.user()?.provider === 'local') {
            <a class="nav-link" routerLink="password" routerLinkActive="active"
               ariaCurrentWhenActive="page">
              Modifier le mot de passe
            </a>
          }
        </div>
      </nav>
      <section class="col-md-8">
        <router-outlet />
      </section>
    </div>
  `,
})
export class Settings {
  protected readonly session = inject(Session);
}
