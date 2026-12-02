/**
 * Forme typique de la réponse d'erreur Spring Boot (BasicErrorController).
 * Certains champs peuvent être absents selon la version / la config.
 */
export interface ApiErrorBody {
  timestamp?: string;
  status?: number;
  error?: string;
  message?: string;
  path?: string;
}

export class ApiException extends Error {
  readonly status: number;
  readonly path?: string;
  readonly body: ApiErrorBody | null;

  constructor(status: number, message: string, body: ApiErrorBody | null = null, path?: string) {
    super(message);
    this.name = 'ApiException';
    this.status = status;
    this.body = body;
    this.path = path ?? body?.path;
  }
}
