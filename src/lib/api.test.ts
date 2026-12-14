import { beforeEach, describe, expect, it, vi } from 'vitest';
import { api, ApiError, ensureCsrf, resetCsrf, toUserMessage } from './api';

/** Buat Response palsu dengan header JSON. */
function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

type RouteHandler = (url: URL, init: RequestInit) => Response | Promise<Response>;

/**
 * fetch tiruan yang merutekan per "METHOD /path", sehingga bootstrap CSRF
 * tidak ikut memakan respons skenario uji.
 */
function mockFetch(routes: Record<string, RouteHandler>, fallback?: RouteHandler) {
  const fn = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input), 'http://localhost');
    const method = (init?.method ?? 'GET').toUpperCase();
    const handler = routes[`${method} ${url.pathname}`] ?? fallback;
    if (!handler) throw new Error(`Tidak ada rute tiruan untuk ${method} ${url.pathname}`);
    return handler(url, init ?? {});
  });
  vi.stubGlobal('fetch', fn);
  return fn;
}

const csrfOk = () => jsonResponse({});

function calledPaths(fn: ReturnType<typeof vi.fn>): string[] {
  return fn.mock.calls.map((call) => {
    const url = new URL(String(call[0]), 'http://localhost');
    const init = (call[1] ?? {}) as RequestInit;
    return `${(init.method ?? 'GET').toUpperCase()} ${url.pathname}`;
  });
}

describe('api client (Sanctum cookie session)', () => {
  beforeEach(() => {
    resetCsrf();
    document.cookie = 'XSRF-TOKEN=; expires=Thu, 01 Jan 1970 00:00:00 GMT';
  });

  it('membuka envelope { data } dari ApiController', async () => {
    mockFetch({ 'GET /api/projects/p1': () => jsonResponse({ data: { id: 'p1' } }) });

    await expect(api.get<{ id: string }>('/projects/p1')).resolves.toEqual({ id: 'p1' });
  });

  it('mengembalikan seluruh payload bila tidak ada envelope', async () => {
    mockFetch({ 'GET /api/auth/user': () => jsonResponse({ user: { id: 'u1' } }) });

    await expect(api.get('/auth/user')).resolves.toEqual({ user: { id: 'u1' } });
  });

  it('mengirim credentials include dan header X-XSRF-TOKEN pada mutasi', async () => {
    const fetchMock = mockFetch({
      'GET /sanctum/csrf-cookie': csrfOk,
      'POST /api/projects': () => jsonResponse({ data: null }),
    });
    document.cookie = 'XSRF-TOKEN=token-123';

    await api.post('/projects', { title: 'X' });

    expect(calledPaths(fetchMock)).toEqual(['GET /sanctum/csrf-cookie', 'POST /api/projects']);
    const [, init] = fetchMock.mock.calls[1] as [string, RequestInit];
    expect(init.credentials).toBe('include');
    expect((init.headers as Record<string, string>)['X-XSRF-TOKEN']).toBe('token-123');
    expect(init.body).toBe(JSON.stringify({ title: 'X' }));
  });

  it('tidak mengambil CSRF untuk GET dan menambahkan query string', async () => {
    const fetchMock = mockFetch({ 'GET /api/catalog/projects': () => jsonResponse({ data: [] }) });

    await api.get('/catalog/projects', { query: { perPage: 100, category: 'software' } });

    expect(calledPaths(fetchMock)).toEqual(['GET /api/catalog/projects']);
    expect(String(fetchMock.mock.calls[0][0])).toContain('?perPage=100&category=software');
  });

  it('memetakan 422 menjadi ApiError validasi dengan pesan per field', async () => {
    mockFetch({
      'GET /sanctum/csrf-cookie': csrfOk,
      'POST /api/auth/register/student': () =>
        jsonResponse({ message: 'Data tidak valid.', errors: { email: ['Email sudah terdaftar.'] } }, 422),
    });

    const error = await api.post('/auth/register/student', {}).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ApiError);
    const apiError = error as ApiError;
    expect(apiError.isValidationError).toBe(true);
    expect(apiError.fieldError('email')).toBe('Email sudah terdaftar.');
    expect(apiError.message).toBe('Data tidak valid.');
  });

  it('menandai 401 sebagai sesi tidak sah dan 403 sebagai terlarang', async () => {
    mockFetch({ 'GET /api/workspace': () => jsonResponse({ message: 'Unauthenticated.' }, 401) });
    const unauthorized = (await api.get('/workspace').catch((e: unknown) => e)) as ApiError;
    expect(unauthorized.isUnauthorized).toBe(true);

    resetCsrf();
    mockFetch({ 'GET /api/admin/users': () => jsonResponse({ message: 'Forbidden.' }, 403) });
    const forbidden = (await api.get('/admin/users').catch((e: unknown) => e)) as ApiError;
    expect(forbidden.isForbidden).toBe(true);
  });

  it('menyegarkan CSRF lalu mengulang sekali saat 419', async () => {
    let profileCalls = 0;
    const fetchMock = mockFetch({
      'GET /sanctum/csrf-cookie': csrfOk,
      'PUT /api/student/profile': () => {
        profileCalls += 1;
        return profileCalls === 1
          ? jsonResponse({ message: 'CSRF token mismatch.' }, 419)
          : jsonResponse({ data: { ok: true } });
      },
    });

    await expect(api.put('/student/profile', { privacy: {} })).resolves.toEqual({ ok: true });

    expect(calledPaths(fetchMock)).toEqual([
      'GET /sanctum/csrf-cookie',
      'PUT /api/student/profile',
      'GET /sanctum/csrf-cookie',
      'PUT /api/student/profile',
    ]);
  });

  it('melaporkan kegagalan jaringan sebagai ApiError jaringan', async () => {
    mockFetch(
      {},
      () => {
        throw new TypeError('Failed to fetch');
      }
    );

    const error = (await api.get('/workspace').catch((e: unknown) => e)) as ApiError;

    expect(error.isNetworkError).toBe(true);
    expect(error.message).toContain('Tidak dapat menghubungi server');
  });

  it('ensureCsrf hanya memanggil sekali sampai direset', async () => {
    const fetchMock = mockFetch({ 'GET /sanctum/csrf-cookie': csrfOk });

    await ensureCsrf();
    await ensureCsrf();
    expect(calledPaths(fetchMock)).toEqual(['GET /sanctum/csrf-cookie']);

    resetCsrf();
    await ensureCsrf();
    expect(calledPaths(fetchMock)).toHaveLength(2);
  });

  it('toUserMessage memakai pesan server dan fallback untuk galat tak dikenal', () => {
    expect(toUserMessage(new ApiError('Email sudah terdaftar.'), 'Gagal.')).toBe('Email sudah terdaftar.');
    expect(toUserMessage(new Error(''), 'Gagal.')).toBe('Gagal.');
    expect(toUserMessage('boom', 'Gagal.')).toBe('Gagal.');
  });
});
