import { HttpClient } from '@angular/common/http';
import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { catchError, map, of, startWith, switchMap } from 'rxjs';
import { errorMessage } from './error-message';

type ImportStatus =
  | { status: 'pending' }
  | { status: 'started' | 'failed'; message: string };

@Component({
  template: `
    <h1 class="h2 mb-4">Import Geotrek</h1>
    @let result = state();
    @switch (result.status) {
      @case ('pending') {
        <p role="status">Demande d’import en cours…</p>
      }
      @case ('started') {
        <div class="alert alert-info" role="status">{{ result.message }}</div>
      }
      @case ('failed') {
        <div class="alert alert-danger" role="alert">{{ result.message }}</div>
      }
    }
  `,
})
export class ImportRecords {
  private readonly route = inject(ActivatedRoute);
  private readonly http = inject(HttpClient);
  private readonly collection = this.route.snapshot.data['collection'];
  protected readonly state = toSignal(
    this.route.paramMap.pipe(
      switchMap((parameters) => this.http.get<{ message?: string }>(`/api/${this.collection}/import`, {
        params: {
          type: parameters.get('importType') ?? '',
          instance: parameters.get('importInstance') ?? '',
        },
      }).pipe(
        map((result): ImportStatus => ({
          status: 'started',
          message: result.message || 'La demande d’import a démarré.',
        })),
        catchError((error: unknown) => of<ImportStatus>({
          status: 'failed',
          message: errorMessage(error, 'La demande d’import a échoué.'),
        })),
        startWith<ImportStatus>({ status: 'pending' }),
      )),
    ),
    { initialValue: { status: 'pending' } as ImportStatus },
  );
}
