import { provideHttpClient } from '@angular/common/http';
import { registerLocaleData } from '@angular/common';
import localeFr from '@angular/common/locales/fr';
import {
  type ApplicationConfig,
  inject,
  LOCALE_ID,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideRouter, UrlSerializer } from '@angular/router';
import { routes, SitourismeUrlSerializer } from './app.routes';
import { Session } from './session';

registerLocaleData(localeFr);

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(),
    provideRouter(routes),
    { provide: UrlSerializer, useClass: SitourismeUrlSerializer },
    { provide: LOCALE_ID, useValue: 'fr-FR' },
    provideAppInitializer(() => inject(Session).load()),
  ],
};
