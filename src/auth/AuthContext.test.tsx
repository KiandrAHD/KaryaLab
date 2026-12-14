import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { AuthProvider, useAuth } from './AuthContext';
import { resetCsrf } from '../lib/api';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

type RouteHandler = (url: URL, init: RequestInit) => Response | Promise<Response>;

function mockFetch(routes: Record<string, RouteHandler>) {
  const fn = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input), 'http://localhost');
    const method = (init?.method ?? 'GET').toUpperCase();
    const handler = routes[`${method} ${url.pathname}`];
    if (!handler) throw new Error(`Tidak ada rute tiruan untuk ${method} ${url.pathname}`);
    return handler(url, init ?? {});
  });
  vi.stubGlobal('fetch', fn);
  return fn;
}

const studentUser = {
  id: 'u1',
  name: 'Raka Pratama',
  email: 'raka@example.sch.id',
  account_status: 'Active',
  email_verified: true,
  roles: ['student'],
  primary_role: 'student',
  permissions: ['project.create'],
  student_profile: { id: 'sp1', displayName: 'Raka', major: 'XI PPLG', grade: 'Kelas 11' },
  partner_organization: null,
};

const Probe: React.FC = () => {
  const auth = useAuth();
  return (
    <div>
      <span data-testid="status">{auth.status}</span>
      <span data-testid="role">{auth.role}</span>
      <span data-testid="name">{auth.user?.name ?? '-'}</span>
      <span data-testid="student">{auth.user?.studentProfile?.displayName ?? '-'}</span>
      <span data-testid="can">{String(auth.can('project.create'))}</span>
      <span data-testid="has-role">{String(auth.hasRole('student', 'admin'))}</span>
      <button
        type="button"
        onClick={() => {
          void auth.login('raka@example.sch.id', 'Secret123').catch(() => {
            // Galat ditampilkan oleh pemanggil (LoginPage); ujilah statusnya.
          });
        }}
      >
        login
      </button>
      <button type="button" onClick={() => void auth.logout()}>
        logout
      </button>
    </div>
  );
};

function renderProbe() {
  render(
    <AuthProvider>
      <Probe />
    </AuthProvider>
  );
}

describe('AuthProvider (sesi Sanctum)', () => {
  beforeEach(() => {
    resetCsrf();
    document.cookie = 'XSRF-TOKEN=; expires=Thu, 01 Jan 1970 00:00:00 GMT';
  });

  it('menetapkan status guest dan peran visitor saat belum ada sesi', async () => {
    mockFetch({
      'GET /sanctum/csrf-cookie': () => jsonResponse({}),
      'GET /api/auth/user': () => jsonResponse({ message: 'Unauthenticated.' }, 401),
    });

    renderProbe();

    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('guest'));
    expect(screen.getByTestId('role')).toHaveTextContent('visitor');
    expect(screen.getByTestId('name')).toHaveTextContent('-');
  });

  it('memuat pengguna dari sesi yang ada beserta profil dan permission', async () => {
    mockFetch({
      'GET /sanctum/csrf-cookie': () => jsonResponse({}),
      'GET /api/auth/user': () => jsonResponse({ user: studentUser }),
    });

    renderProbe();

    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('authenticated'));
    expect(screen.getByTestId('role')).toHaveTextContent('student');
    expect(screen.getByTestId('name')).toHaveTextContent('Raka Pratama');
    expect(screen.getByTestId('student')).toHaveTextContent('Raka');
    expect(screen.getByTestId('can')).toHaveTextContent('true');
    expect(screen.getByTestId('has-role')).toHaveTextContent('true');
  });

  it('login mengirim kredensial dan memperbarui peran dari server', async () => {
    const fetchMock = mockFetch({
      'GET /sanctum/csrf-cookie': () => jsonResponse({}),
      'GET /api/auth/user': () => jsonResponse({ message: 'Unauthenticated.' }, 401),
      'POST /api/auth/login': (_url, init) => {
        const body = JSON.parse(String(init.body));
        expect(body).toEqual({ email: 'raka@example.sch.id', password: 'Secret123' });
        return jsonResponse({ user: studentUser });
      },
    });

    renderProbe();
    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('guest'));

    fireEvent.click(screen.getByRole('button', { name: 'login' }));

    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('authenticated'));
    expect(screen.getByTestId('role')).toHaveTextContent('student');
    expect(fetchMock.mock.calls.some(([url]) => String(url).includes('/api/auth/login'))).toBe(true);
  });

  it('login gagal menyimpan status guest', async () => {
    mockFetch({
      'GET /sanctum/csrf-cookie': () => jsonResponse({}),
      'GET /api/auth/user': () => jsonResponse({ message: 'Unauthenticated.' }, 401),
      'POST /api/auth/login': () => jsonResponse({ message: 'Kredensial tidak cocok.' }, 422),
    });

    renderProbe();
    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('guest'));

    fireEvent.click(screen.getByRole('button', { name: 'login' }));

    await waitFor(() => expect(screen.getByTestId('role')).toHaveTextContent('visitor'));
    expect(screen.getByTestId('status')).toHaveTextContent('guest');
    expect(screen.getByTestId('name')).toHaveTextContent('-');
  });

  it('logout menghapus sesi lokal dan memanggil endpoint logout', async () => {
    let loggedOut = false;
    const fetchMock = mockFetch({
      'GET /sanctum/csrf-cookie': () => jsonResponse({}),
      'GET /api/auth/user': () => (loggedOut ? jsonResponse({ message: 'Unauthenticated.' }, 401) : jsonResponse({ user: studentUser })),
      'POST /api/auth/logout': () => {
        loggedOut = true;
        return jsonResponse({ message: 'Logged out.' });
      },
    });

    renderProbe();
    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('authenticated'));

    fireEvent.click(screen.getByRole('button', { name: 'logout' }));

    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('guest'));
    expect(screen.getByTestId('name')).toHaveTextContent('-');
    expect(fetchMock.mock.calls.some(([url]) => String(url).includes('/api/auth/logout'))).toBe(true);
  });
});
