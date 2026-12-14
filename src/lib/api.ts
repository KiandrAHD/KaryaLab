/**
 * KaryaLab central API client.
 *
 * Satu-satunya jalur komunikasi React -> Laravel. Menangani:
 * - base URL dari env (default same-origin agar Vite proxy yang meneruskan di dev)
 * - cookie sesi Sanctum (credentials: 'include')
 * - CSRF Sanctum (GET /sanctum/csrf-cookie + header X-XSRF-TOKEN)
 * - parsing JSON, multipart, timeout, dan error terstandar.
 *
 * Tidak pernah menyimpan password/token/sesi di localStorage.
 */

const RAW_BASE = String(import.meta.env.VITE_API_BASE_URL ?? '').trim();
export const API_BASE_URL = RAW_BASE.replace(/\/+$/, '');

/** Path prefix API Laravel. */
const API_PREFIX = '/api';

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export interface RequestOptions {
  query?: Record<string, string | number | boolean | null | undefined>;
  body?: unknown;
  /** FormData untuk unggahan multipart; menimpa `body`. */
  formData?: FormData;
  headers?: Record<string, string>;
  signal?: AbortSignal;
  /** Milidetik sebelum request dibatalkan. Default 15000. */
  timeoutMs?: number;
  /** Set false untuk melewati bootstrap CSRF (mis. pada GET). */
  skipCsrf?: boolean;
}

export class ApiError extends Error {
  readonly status: number;
  /** Pesan error validasi 422: field -> daftar pesan. */
  readonly errors: Record<string, string[]>;
  readonly isNetworkError: boolean;
  readonly isTimeout: boolean;
  /** Seluruh payload JSON bila tersedia, untuk inspeksi lanjutan. */
  readonly payload: unknown;

  constructor(
    message: string,
    init: {
      status?: number;
      errors?: Record<string, string[]>;
      isNetworkError?: boolean;
      isTimeout?: boolean;
      payload?: unknown;
    } = {}
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = init.status ?? 0;
    this.errors = init.errors ?? {};
    this.isNetworkError = init.isNetworkError ?? false;
    this.isTimeout = init.isTimeout ?? false;
    this.payload = init.payload ?? null;
  }

  /** 401 — sesi tidak ada atau kedaluwarsa. */
  get isUnauthorized(): boolean {
    return this.status === 401;
  }

  /** 403 — terautentikasi namun tidak berwenang. */
  get isForbidden(): boolean {
    return this.status === 403;
  }

  /** 419 — CSRF token tidak cocok/kedaluwarsa. */
  get isCsrfFailure(): boolean {
    return this.status === 419;
  }

  /** 422 — validasi gagal; lihat `errors`. */
  get isValidationError(): boolean {
    return this.status === 422;
  }

  /** Pesan pertama untuk sebuah field, atau pesan umum. */
  fieldError(field: string): string | undefined {
    return this.errors[field]?.[0];
  }
}

/** Bentuk envelope standar ApiController: { data, meta, message }. */
export interface ApiEnvelope<T> {
  data: T;
  meta?: Record<string, unknown>;
  message?: string;
}

function buildUrl(path: string, query?: RequestOptions['query']): string {
  const base = path.startsWith('http') ? path : `${API_BASE_URL}${path}`;
  if (!query) return base;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === '') continue;
    params.append(key, String(value));
  }
  const qs = params.toString();
  return qs ? `${base}${base.includes('?') ? '&' : '?'}${qs}` : base;
}

function readCookie(name: string): string | null {
  if (typeof document === 'undefined') return null;
  const match = document.cookie.match(new RegExp(`(?:^|; )${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

/**
 * Bootstrap cookie CSRF Sanctum. Dipanggil sekali, dan diulang otomatis setelah 419.
 * Cookie XSRF-TOKEN (terenkripsi Laravel) dikirim kembali sebagai header X-XSRF-TOKEN.
 */
let csrfInitialized = false;

export async function ensureCsrf(force = false): Promise<void> {
  if (csrfInitialized && !force) return;
  try {
    await fetch(`${API_BASE_URL}/sanctum/csrf-cookie`, {
      credentials: 'include',
      headers: { Accept: 'application/json' },
    });
    csrfInitialized = true;
  } catch {
    // Biarkan request utama yang melaporkan kegagalan jaringan secara eksplisit.
  }
}

/** Hapus status CSRF (mis. setelah logout/ganti sesi). */
export function resetCsrf(): void {
  csrfInitialized = false;
}

const SAFE_METHODS = new Set<HttpMethod>(['GET']);

async function parseBody(response: Response): Promise<unknown> {
  if (response.status === 204) return null;
  const contentType = response.headers.get('content-type') ?? '';
  if (contentType.includes('application/json')) {
    const text = await response.text();
    if (!text) return null;
    try {
      return JSON.parse(text);
    } catch {
      throw new ApiError('Respons JSON tidak valid dari server.', {
        status: response.status,
        isNetworkError: false,
      });
    }
  }
  const text = await response.text();
  return text || null;
}

function errorFromResponse(status: number, payload: unknown): ApiError {
  const record = (payload && typeof payload === 'object' ? payload : {}) as Record<string, unknown>;
  const message =
    typeof record.message === 'string' && record.message
      ? record.message
      : `Permintaan gagal (HTTP ${status}).`;
  const rawErrors = record.errors;
  const errors: Record<string, string[]> = {};
  if (rawErrors && typeof rawErrors === 'object') {
    for (const [field, value] of Object.entries(rawErrors as Record<string, unknown>)) {
      errors[field] = Array.isArray(value) ? value.map(String) : [String(value)];
    }
  }
  return new ApiError(message, { status, errors, payload });
}

async function rawRequest<T>(method: HttpMethod, path: string, options: RequestOptions = {}): Promise<T> {
  const timeoutMs = options.timeoutMs ?? 15000;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  const abortExternal = () => controller.abort();
  if (options.signal) {
    if (options.signal.aborted) controller.abort();
    else options.signal.addEventListener('abort', abortExternal, { once: true });
  }

  const headers: Record<string, string> = { Accept: 'application/json', ...options.headers };

  if (!SAFE_METHODS.has(method) && !options.skipCsrf) {
    await ensureCsrf();
    const csrfToken = readCookie('XSRF-TOKEN');
    if (csrfToken) headers['X-XSRF-TOKEN'] = csrfToken;
  }

  let body: BodyInit | undefined;
  if (options.formData) {
    body = options.formData; // Jangan set Content-Type: browser menambah boundary.
  } else if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(options.body);
  }

  let response: Response;
  try {
    response = await fetch(buildUrl(path, options.query), {
      method,
      headers,
      body,
      credentials: 'include',
      signal: controller.signal,
    });
  } catch (error) {
    clearTimeout(timer);
    options.signal?.removeEventListener('abort', abortExternal);
    if (controller.signal.aborted && !(options.signal?.aborted ?? false)) {
      throw new ApiError('Permintaan melebihi batas waktu.', { isTimeout: true });
    }
    if (options.signal?.aborted) {
      throw new ApiError('Permintaan dibatalkan.', { isNetworkError: true });
    }
    throw new ApiError('Tidak dapat menghubungi server. Periksa koneksi Anda.', {
      isNetworkError: true,
      payload: error,
    });
  }

  clearTimeout(timer);
  options.signal?.removeEventListener('abort', abortExternal);

  if (response.status === 419 && !options.skipCsrf) {
    // CSRF kedaluwarsa: perbarui cookie lalu ulangi sekali.
    await ensureCsrf(true);
    return rawRequest<T>(method, path, { ...options, signal: undefined });
  }

  const payload = await parseBody(response);

  if (!response.ok) {
    throw errorFromResponse(response.status, payload);
  }

  return payload as T;
}

/**
 * Permintaan ke endpoint /api/*. Mengembalikan payload `data` dari envelope
 * ApiController bila ada, selain itu seluruh payload.
 */
export async function apiRequest<T = unknown>(
  method: HttpMethod,
  path: string,
  options: RequestOptions = {}
): Promise<T> {
  const fullPath = path.startsWith(API_PREFIX) || path.startsWith('http') ? path : `${API_PREFIX}${path}`;
  const payload = await rawRequest<unknown>(method, fullPath, options);
  if (payload && typeof payload === 'object' && 'data' in (payload as Record<string, unknown>)) {
    return (payload as ApiEnvelope<T>).data;
  }
  return payload as T;
}

/** Permintaan yang mengembalikan envelope utuh { data, meta, message }. */
export async function apiRequestFull<T = unknown>(
  method: HttpMethod,
  path: string,
  options: RequestOptions = {}
): Promise<ApiEnvelope<T>> {
  const fullPath = path.startsWith(API_PREFIX) || path.startsWith('http') ? path : `${API_PREFIX}${path}`;
  return rawRequest<ApiEnvelope<T>>(method, fullPath, options);
}

export const api = {
  get: <T = unknown>(path: string, options?: RequestOptions) => apiRequest<T>('GET', path, options),
  post: <T = unknown>(path: string, body?: unknown, options?: RequestOptions) =>
    apiRequest<T>('POST', path, { ...options, body }),
  put: <T = unknown>(path: string, body?: unknown, options?: RequestOptions) =>
    apiRequest<T>('PUT', path, { ...options, body }),
  patch: <T = unknown>(path: string, body?: unknown, options?: RequestOptions) =>
    apiRequest<T>('PATCH', path, { ...options, body }),
  del: <T = unknown>(path: string, options?: RequestOptions) => apiRequest<T>('DELETE', path, options),
  /** Unggah multipart; `body` diabaikan. */
  upload: <T = unknown>(path: string, formData: FormData, options?: RequestOptions) =>
    apiRequest<T>('POST', path, { ...options, formData }),
  full: apiRequestFull,
};

/** Dipakai saat error untuk memutuskan apakah sesi perlu dipulihkan. */
export function isUnauthorized(error: unknown): boolean {
  return error instanceof ApiError && error.isUnauthorized;
}

export function isForbidden(error: unknown): boolean {
  return error instanceof ApiError && error.isForbidden;
}

/** Pesan yang aman ditampilkan ke pengguna. */
export function toUserMessage(error: unknown, fallback = 'Terjadi kesalahan.'): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}
