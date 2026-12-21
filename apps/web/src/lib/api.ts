import { BetaHttpError, handleBetaApiRequest } from './betaStore';

const RAW_API_BASE = (process.env.NEXT_PUBLIC_API_URL ?? '').trim().replace(/\/+$/, '');
const TOKEN_KEY = 'fixflow_demo_token';

function shouldUseStandaloneBeta(): boolean {
  if (RAW_API_BASE) return false;
  if (typeof window === 'undefined') return true;
  const host = window.location.hostname;
  const isLocal = host === 'localhost' || host === '127.0.0.1';
  return !isLocal;
}

export function isStandaloneBetaMode(): boolean {
  return shouldUseStandaloneBeta();
}

export function getStoredToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null): void {
  if (typeof window === 'undefined') return;
  if (token) {
    window.localStorage.setItem(TOKEN_KEY, token);
  } else {
    window.localStorage.removeItem(TOKEN_KEY);
  }
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const token = getStoredToken();

  // On Vercel (or any deployed preview without NEXT_PUBLIC_API_URL), run built-in interactive Beta store
  if (shouldUseStandaloneBeta()) {
    try {
      return await handleBetaApiRequest<T>(normalizedPath, options, token);
    } catch (err) {
      if (err instanceof BetaHttpError) {
        throw new ApiError(err.message, err.status);
      }
      throw new ApiError('حدث خطأ في وضع النسخة التجريبية', 500);
    }
  }

  const apiBase = RAW_API_BASE || 'http://localhost:4000';
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const controller = new AbortController();
  const externalSignal = options.signal;
  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener('abort', () => controller.abort(), { once: true });
    }
  }
  const timeout = setTimeout(() => controller.abort(), 12000);

  try {
    const res = await fetch(`${apiBase}${normalizedPath}`, {
      ...options,
      headers,
      credentials: 'include',
      cache: 'no-store',
      signal: controller.signal,
    });

    const data = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) {
      throw new ApiError(data.error ?? 'حدث خطأ في الاتصال بالخادم', res.status);
    }
    return data as T;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    if (err instanceof Error && err.name === 'AbortError') {
      if (externalSignal?.aborted) {
        throw err;
      }
      throw new ApiError('انتهت مهلة الاتصال بالخادم، يرجى المحاولة مجدداً', 408);
    }
    // Graceful local fallback if developer runs `next dev` without starting `apps/api`
    if (!RAW_API_BASE && typeof window !== 'undefined') {
      try {
        return await handleBetaApiRequest<T>(normalizedPath, options, token);
      } catch (betaErr) {
        if (betaErr instanceof BetaHttpError) {
          throw new ApiError(betaErr.message, betaErr.status);
        }
      }
    }
    throw new ApiError('تعذر الاتصال بالخادم حالياً، تأكد من اتصال الإنترنت وحاول مرة أخرى', 0);
  } finally {
    clearTimeout(timeout);
  }
}

export function formatEgp(amount: number): string {
  return `${amount.toLocaleString('ar-EG')} ج.م`;
}

export function formatDateAr(iso: string): string {
  try {
    return new Intl.DateTimeFormat('ar-EG', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function paymentMethodLabel(method: string): string {
  switch (method) {
    case 'vodafone_cash':
      return 'فودافون كاش';
    case 'fawry':
      return 'فوري';
    case 'card':
      return 'بطاقة بنكية';
    case 'activation_code':
      return 'كارت سنتر';
    default:
      return method;
  }
}

export function formatPointsAr(points: number): string {
  if (points === 1) return 'درجة واحدة';
  if (points === 2) return 'درجتان';
  if (points <= 10) return `${points} درجات`;
  return `${points} درجة`;
}
