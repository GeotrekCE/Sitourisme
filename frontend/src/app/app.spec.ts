import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, UrlSerializer } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { routes, SitourismeUrlSerializer } from './app.routes';
import { Session, type User } from './session';

const user: User = {
  firstName: 'Camille',
  lastName: 'Martin',
  displayName: 'Camille Martin',
  email: 'camille@example.com',
  username: 'camille',
  provider: 'local',
};

function submitForm(root: HTMLElement, fields: Record<string, string>) {
  for (const [name, value] of Object.entries(fields)) {
    const input = root.querySelector<HTMLInputElement>(`input[name="${name}"]`)!;
    input.value = value;
    input.dispatchEvent(new Event('input'));
  }
  root.querySelector('form')!.dispatchEvent(new Event('submit'));
}

describe('Sitourisme routes', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes),
        { provide: UrlSerializer, useClass: SitourismeUrlSerializer },
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('redirects a guest requesting a private account page', async () => {
    const harness = await RouterTestingHarness.create('/settings/profile');

    expect(TestBed.inject(Router).url).toBe('/');
    expect(harness.routeNativeElement?.textContent).toContain('Se connecter');
  });

  it('loads a product list and displays the Geotrek and Apidae identifiers', async () => {
    const harness = await RouterTestingHarness.create('/products');
    const request = http.expectOne('/api/products');
    expect(request.request.method).toBe('GET');
    request.flush([{
      _id: 'record-1',
      name: 'Tour du lac',
      instanceStructureGeotrekId: 'site_42',
      specialIdSitra: '1234',
    }]);
    harness.detectChanges();

    expect(harness.routeNativeElement?.textContent).toContain('Tour du lac');
    expect(harness.routeNativeElement?.textContent).toContain('Geotrek ID site_42');
    expect(harness.routeNativeElement?.textContent).toContain('Apidae ID 1234');
  });

  it('keeps the parameters for imports, including links with a trailing slash', async () => {
    const harness = await RouterTestingHarness.create('/events/import/geotrek-api/0/');
    const firstRequest = http.expectOne('/api/events/import?type=geotrek-api&instance=0');
    expect(firstRequest.request.method).toBe('GET');
    firstRequest.flush({ message: 'Import démarré' });
    harness.detectChanges();
    expect(harness.routeNativeElement?.textContent).toContain('Import démarré');

    await harness.navigateByUrl('/events/import/geotrek-api/2');
    const secondRequest = http.expectOne('/api/events/import?type=geotrek-api&instance=2');
    secondRequest.flush({ message: 'Instance indisponible' }, { status: 400, statusText: 'Bad Request' });
    harness.detectChanges();
    expect(harness.routeNativeElement?.textContent).toContain('Instance indisponible');
  });

  it('initializes the profile from the session and submits only editable fields', async () => {
    TestBed.inject(Session).load().subscribe();
    http.expectOne('/api/users/me').flush(user);
    const harness = await RouterTestingHarness.create('/settings/profile');

    const input = harness.routeNativeElement?.querySelector<HTMLInputElement>('#first-name');
    expect(input?.value).toBe('Camille');
    submitForm(harness.routeNativeElement!, { firstName: 'Charlie' });

    const request = http.expectOne('/api/users');
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual({
      firstName: 'Charlie',
      lastName: 'Martin',
      email: 'camille@example.com',
      username: 'camille',
    });
    request.flush({ ...user, firstName: 'Charlie', displayName: 'Charlie Martin' });
    await harness.fixture.whenStable();
    harness.detectChanges();

    expect(TestBed.inject(Session).user()?.displayName).toBe('Charlie Martin');
    expect(harness.routeNativeElement?.textContent).toContain('Le profil a été enregistré.');
  });

  it('authenticates with the existing signin endpoint and returns home', async () => {
    const harness = await RouterTestingHarness.create('/authentication/signin');
    const credentials = { username: 'camille', password: 'example password' };
    submitForm(harness.routeNativeElement!, credentials);

    const request = http.expectOne('/api/auth/signin');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(credentials);
    request.flush(user);
    await harness.fixture.whenStable();

    expect(TestBed.inject(Session).user()).toEqual(user);
    expect(TestBed.inject(Router).url).toBe('/');
  });

  it('changes a local account password through the same-origin API', async () => {
    TestBed.inject(Session).load().subscribe();
    http.expectOne('/api/users/me').flush(user);
    const harness = await RouterTestingHarness.create('/settings/password');
    const passwordDetails = {
      currentPassword: 'example current',
      newPassword: 'example new',
      verifyPassword: 'example new',
    };
    submitForm(harness.routeNativeElement!, passwordDetails);

    const request = http.expectOne('/api/users/password');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(passwordDetails);
    request.flush({ message: 'Mot de passe modifié' });
    await harness.fixture.whenStable();
    harness.detectChanges();

    expect(harness.routeNativeElement?.textContent).toContain('Le mot de passe a été modifié.');
    expect(
      harness.routeNativeElement?.querySelector<HTMLInputElement>('#current-password')?.value,
    ).toBe('');
  });
});
