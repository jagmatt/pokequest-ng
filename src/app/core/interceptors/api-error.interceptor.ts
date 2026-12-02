import { Injectable } from '@angular/core';
import {
  HttpErrorResponse,
  HttpEvent,
  HttpHandler,
  HttpInterceptor,
  HttpRequest,
} from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { ApiErrorBody, ApiException } from '../models/api-error.model';

@Injectable()
export class ApiErrorInterceptor implements HttpInterceptor {
  intercept(req: HttpRequest<unknown>, next: HttpHandler): Observable<HttpEvent<unknown>> {
    return next.handle(req).pipe(
      catchError((error: unknown) => throwError(() => this.toApiException(error)))
    );
  }

  private toApiException(error: unknown): ApiException {
    if (!(error instanceof HttpErrorResponse)) {
      return new ApiException(0, 'Une erreur inattendue est survenue.');
    }

    if (error.status === 0) {
      return new ApiException(
        0,
        'Impossible de contacter le serveur. Vérifiez que l’API est démarrée.'
      );
    }

    const body = this.asApiErrorBody(error.error);
    const message =
      body?.message?.trim() ||
      body?.error?.trim() ||
      error.message ||
      `Erreur HTTP ${error.status}`;

    return new ApiException(error.status, message, body, error.url ?? undefined);
  }

  private asApiErrorBody(error: unknown): ApiErrorBody | null {
    if (error && typeof error === 'object' && !Array.isArray(error)) {
      return error as ApiErrorBody;
    }
    if (typeof error === 'string' && error.trim()) {
      return { message: error };
    }
    return null;
  }
}
