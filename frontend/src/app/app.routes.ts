import { inject, Injectable } from '@angular/core';
import { type CanActivateFn, DefaultUrlSerializer, Router, type Routes } from '@angular/router';
import { Home } from './home';
import { Session } from './session';

@Injectable()
export class SitourismeUrlSerializer extends DefaultUrlSerializer {
  override parse(url: string) {
    // The AngularJS import links used a trailing slash.
    return super.parse(url.replace(/^(\/[^?#]*?)\/+(?=[?#]|$)/, '$1'));
  }
}

const requireSession: CanActivateFn = () => {
  return !!inject(Session).user() || inject(Router).createUrlTree(['/']);
};

const requireLocalUser: CanActivateFn = () => {
  return inject(Session).user()?.provider === 'local' ||
    inject(Router).createUrlTree(['/settings/profile']);
};

const requireGuest: CanActivateFn = () => {
  return !inject(Session).user() || inject(Router).createUrlTree(['/']);
};

export const routes: Routes = [
  { path: '', component: Home, title: 'Sitourisme' },
  {
    path: 'authentication/signin',
    canActivate: [requireGuest],
    loadComponent: () => import('./signin').then((module) => module.Signin),
    title: 'Connexion – Sitourisme',
  },
  { path: 'signin', pathMatch: 'full', redirectTo: 'authentication/signin' },
  {
    path: 'settings',
    canActivate: [requireSession],
    loadComponent: () => import('./settings').then((module) => module.Settings),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'profile' },
      {
        path: 'profile',
        loadComponent: () => import('./profile').then((module) => module.EditProfile),
        title: 'Profil – Sitourisme',
      },
      {
        path: 'password',
        canActivate: [requireLocalUser],
        loadComponent: () => import('./password').then((module) => module.ChangePassword),
        title: 'Mot de passe – Sitourisme',
      },
    ],
  },
  {
    path: 'products',
    pathMatch: 'full',
    data: { collection: 'products' },
    loadComponent: () => import('./records').then((module) => module.Records),
    title: 'Équipements – Sitourisme',
  },
  {
    path: 'events',
    pathMatch: 'full',
    data: { collection: 'events' },
    loadComponent: () => import('./records').then((module) => module.Records),
    title: 'Événements – Sitourisme',
  },
  {
    path: 'products/import/:importType/:importInstance',
    data: { collection: 'products' },
    loadComponent: () => import('./import-records').then((module) => module.ImportRecords),
    title: 'Import des équipements – Sitourisme',
  },
  {
    path: 'events/import/:importType/:importInstance',
    data: { collection: 'events' },
    loadComponent: () => import('./import-records').then((module) => module.ImportRecords),
    title: 'Import des événements – Sitourisme',
  },
  { path: '**', redirectTo: '' },
];
