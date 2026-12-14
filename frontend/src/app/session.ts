import { HttpClient } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { catchError, of, tap } from 'rxjs';

export interface Profile {
  firstName: string;
  lastName: string;
  email: string;
  username: string;
}

export interface User extends Profile {
  displayName: string;
  provider: string;
}

@Injectable({ providedIn: 'root' })
export class Session {
  private readonly http = inject(HttpClient);
  private readonly currentUser = signal<User | null>(null);
  readonly user = this.currentUser.asReadonly();

  load() {
    return this.http.get<User | null>('/api/users/me').pipe(
      catchError(() => of(null)),
      tap((user) => this.currentUser.set(user)),
    );
  }

  signIn(credentials: { username: string; password: string }) {
    return this.http.post<User>('/api/auth/signin', credentials).pipe(
      tap((user) => this.currentUser.set(user)),
    );
  }

  updateProfile(profile: Profile) {
    return this.http.put<User>('/api/users', profile).pipe(
      tap((user) => this.currentUser.set(user)),
    );
  }
}
