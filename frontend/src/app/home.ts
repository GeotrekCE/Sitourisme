import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Session } from './session';

@Component({
  imports: [RouterLink],
  template: `
    <h1>Sitourisme</h1>
    <p class="lead">Passerelle de synchronisation entre Geotrek et Apidae.</p>
    @if (session.user()) {
      <div class="d-flex flex-wrap gap-2">
        <a class="btn btn-outline-primary" routerLink="/products">Équipements</a>
        <a class="btn btn-outline-primary" routerLink="/events">Événements</a>
      </div>
    } @else {
      <a class="btn btn-primary" routerLink="/authentication/signin">Se connecter</a>
    }
  `,
})
export class Home {
  protected readonly session = inject(Session);
}
