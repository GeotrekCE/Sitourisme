import { DatePipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { errorMessage } from './error-message';

interface GeotrekRecord {
  _id: string;
  name?: string;
  description?: string;
  created?: string;
  lastUpdate?: string;
  member?: number | string;
  state?: string;
  instanceStructureGeotrekId?: string;
  specialIdSitra?: string | number;
  rateCompletion?: number;
}

@Component({
  imports: [DatePipe],
  templateUrl: './records.html',
})
export class Records {
  private readonly http = inject(HttpClient);
  private readonly collection = inject(ActivatedRoute).snapshot.data['collection'];
  protected readonly title = this.collection === 'products' ? 'Équipements' : 'Événements';
  protected readonly result = toSignal(
    this.http.get<GeotrekRecord[]>(`/api/${this.collection}`).pipe(
      map((records) => ({ records, error: '' })),
      catchError((error: unknown) => of({
        records: [],
        error: errorMessage(error, 'La liste n’a pas pu être chargée.'),
      })),
    ),
  );

  protected isApidaeId(id: GeotrekRecord['specialIdSitra']): boolean {
    return /^\d+$/.test(String(id));
  }
}
