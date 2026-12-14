import { HttpBackend, HttpErrorResponse, HttpInterceptorFn, HttpRequest, HttpResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, catchError, filter, finalize, map, shareReplay, switchMap, throwError } from 'rxjs';
import { API_URL, ApiEnvelope } from './api';
import { Session } from './session';

/** Endpoints that never carry a Bearer token nor trigger a refresh. */
const PUBLIC = ['/login', '/refresh'];

let refreshing$: Observable<string> | null = null;

/**
 * Adds the Bearer token to API calls. On a 401, tries once to get a new access token
 * from POST /refresh (refresh token travels in the httpOnly cookie), then replays the request.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith(API_URL)) return next(req);

  const session = inject(Session);
  const router = inject(Router);
  // Raw backend (no interceptors) for the refresh call, to avoid loops
  const backend = inject(HttpBackend);

  const path = req.url.slice(API_URL.length);
  const isPublic = PUBLIC.some((p) => path.startsWith(p)) || (path === '/users' && req.method === 'POST');
  const withToken = (r: HttpRequest<unknown>, token: string | null) =>
    token ? r.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : r;

  if (isPublic) return next(req.clone({ withCredentials: true }));

  return next(withToken(req, session.token())).pipe(
    catchError((error: unknown) => {
      if (!(error instanceof HttpErrorResponse) || error.status !== 401 || !session.token()) {
        return throwError(() => error);
      }

      refreshing$ ??= backend
        .handle(new HttpRequest('POST', `${API_URL}/refresh`, {}, { withCredentials: true }))
        .pipe(
          filter((event) => event instanceof HttpResponse),
          map((res) => (res as HttpResponse<ApiEnvelope<{ access_token: string }>>).body!.data.access_token),
          finalize(() => (refreshing$ = null)),
          shareReplay(1),
        );

      return refreshing$.pipe(
        catchError((refreshError) => {
          // Session is over: back to login
          session.clear();
          router.navigate(['/login'], { queryParams: { redirect: router.url } });
          return throwError(() => refreshError);
        }),
        switchMap((token) => {
          session.setToken(token);
          return next(withToken(req, token));
        }),
      );
    }),
  );
};
