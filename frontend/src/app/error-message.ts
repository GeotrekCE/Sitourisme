import { HttpErrorResponse } from '@angular/common/http';

export function errorMessage(error: unknown, fallback: string): string {
  if (!(error instanceof HttpErrorResponse)) {
    return fallback;
  }

  const response: unknown = error.error;
  if (
    typeof response === 'object' && response !== null &&
    'message' in response && typeof response.message === 'string'
  ) {
    return response.message;
  }

  return fallback;
}
