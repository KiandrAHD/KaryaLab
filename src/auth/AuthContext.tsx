import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { PartnerOrganization, RoleKey, StudentAccount } from '../domain/types';
import { api, ApiError, ensureCsrf, resetCsrf, toUserMessage } from '../lib/api';
import { adaptPartner, adaptStudent, asRecord, str } from '../lib/contracts';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  accountStatus: string;
  emailVerified: boolean;
  roles: RoleKey[];
  primaryRole: RoleKey;
  permissions: string[];
  studentProfile: StudentAccount | null;
  partnerOrganization: PartnerOrganization | null;
}

export type AuthStatus = 'loading' | 'authenticated' | 'guest';

export interface StudentRegistrationInput {
  name: string;
  email: string;
  password: string;
  passwordConfirmation: string;
  displayName: string;
  major: string;
  grade: string;
  graduationYear?: number;
  schoolReferenceCode: string;
  bio?: string;
}

export interface PartnerRegistrationInput {
  name: string;
  email: string;
  password: string;
  passwordConfirmation: string;
  organizationName: string;
  sector: string;
  location: string;
  representativeName: string;
  representativeRole: string;
  description?: string;
  evidenceSummary?: string;
}

const ROLE_KEYS: readonly RoleKey[] = ['visitor', 'student', 'partner', 'school_verifier', 'curator', 'admin'];

function normalizeRole(value: unknown): RoleKey {
  const candidate = str(value);
  return (ROLE_KEYS as readonly string[]).includes(candidate) ? (candidate as RoleKey) : 'visitor';
}

export function adaptAuthUser(payload: unknown): AuthUser {
  const raw = asRecord(Array.isArray(payload) ? payload[0] : payload);
  const roles = Array.isArray(raw.roles) ? raw.roles.map(normalizeRole) : [];
  const primaryRole = normalizeRole(raw.primary_role ?? raw.primaryRole ?? roles[0]);
  const studentRaw = raw.student_profile ?? raw.studentProfile;
  const partnerRaw = raw.partner_organization ?? raw.partnerOrganization;

  return {
    id: str(raw.id),
    name: str(raw.name),
    email: str(raw.email),
    accountStatus: str(raw.account_status ?? raw.accountStatus, 'Active'),
    emailVerified: raw.email_verified === true || raw.emailVerified === true,
    roles,
    primaryRole,
    permissions: Array.isArray(raw.permissions) ? raw.permissions.map((p) => str(p)) : [],
    studentProfile: studentRaw ? adaptStudent(Array.isArray(studentRaw) ? studentRaw[0] : studentRaw) : null,
    partnerOrganization: partnerRaw ? adaptPartner(Array.isArray(partnerRaw) ? partnerRaw[0] : partnerRaw) : null,
  };
}

interface AuthContextValue {
  status: AuthStatus;
  user: AuthUser | null;
  /** Peran utama pengguna sebenarnya dari server; 'visitor' bila belum masuk. */
  role: RoleKey;
  isAuthenticated: boolean;
  hasRole: (...roles: RoleKey[]) => boolean;
  can: (permission: string) => boolean;
  login: (email: string, password: string) => Promise<AuthUser>;
  logout: () => Promise<void>;
  registerStudent: (input: StudentRegistrationInput) => Promise<AuthUser>;
  registerPartner: (input: PartnerRegistrationInput) => Promise<AuthUser>;
  forgotPassword: (email: string) => Promise<void>;
  resetPassword: (input: { email: string; token: string; password: string; passwordConfirmation: string }) => Promise<void>;
  resendVerification: () => Promise<void>;
  /** Muat ulang sesi dari /api/auth/user. */
  refresh: () => Promise<AuthUser | null>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [user, setUser] = useState<AuthUser | null>(null);
  const bootstrapped = useRef(false);

  const refresh = useCallback(async (): Promise<AuthUser | null> => {
    try {
      const response = await api.get<{ user: unknown }>('/auth/user');
      const nextUser = adaptAuthUser(response?.user);
      setUser(nextUser);
      setStatus('authenticated');
      return nextUser;
    } catch (error) {
      if (error instanceof ApiError && (error.isUnauthorized || error.isForbidden)) {
        setUser(null);
        setStatus('guest');
        return null;
      }
      // Kegagalan jaringan: pertahankan status, jangan salah menandai sebagai guest
      // bila sesi sebelumnya ada. Tetap laporkan sebagai guest bila belum pernah masuk.
      setStatus((prev) => (prev === 'authenticated' ? prev : 'guest'));
      throw error;
    }
  }, []);

  useEffect(() => {
    if (bootstrapped.current) return;
    bootstrapped.current = true;
    void (async () => {
      await ensureCsrf();
      try {
        await refresh();
      } catch {
        setStatus('guest');
      }
    })();
  }, [refresh]);

  const login = useCallback(async (email: string, password: string) => {
    await ensureCsrf();
    const response = await api.post<{ user: unknown }>('/auth/login', { email, password });
    const nextUser = adaptAuthUser(response?.user);
    setUser(nextUser);
    setStatus('authenticated');
    return nextUser;
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      resetCsrf();
      setUser(null);
      setStatus('guest');
    }
  }, []);

  const registerStudent = useCallback(async (input: StudentRegistrationInput) => {
    await ensureCsrf();
    const response = await api.post<{ user: unknown }>('/auth/register/student', {
      name: input.name,
      email: input.email,
      password: input.password,
      password_confirmation: input.passwordConfirmation,
      display_name: input.displayName,
      major: input.major,
      grade: input.grade,
      graduation_year: input.graduationYear,
      school_reference_code: input.schoolReferenceCode,
      bio: input.bio,
    });
    const nextUser = adaptAuthUser(response?.user);
    setUser(nextUser);
    setStatus('authenticated');
    return nextUser;
  }, []);

  const registerPartner = useCallback(async (input: PartnerRegistrationInput) => {
    await ensureCsrf();
    const response = await api.post<{ user: unknown }>('/auth/register/partner', {
      name: input.name,
      email: input.email,
      password: input.password,
      password_confirmation: input.passwordConfirmation,
      organization_name: input.organizationName,
      sector: input.sector,
      location: input.location,
      representative_name: input.representativeName,
      representative_role: input.representativeRole,
      description: input.description,
      evidence_summary: input.evidenceSummary,
    });
    const nextUser = adaptAuthUser(response?.user);
    setUser(nextUser);
    setStatus('authenticated');
    return nextUser;
  }, []);

  const forgotPassword = useCallback(async (email: string) => {
    await ensureCsrf();
    await api.post('/auth/forgot-password', { email });
  }, []);

  const resetPassword = useCallback(
    async (input: { email: string; token: string; password: string; passwordConfirmation: string }) => {
      await ensureCsrf();
      await api.post('/auth/reset-password', {
        email: input.email,
        token: input.token,
        password: input.password,
        password_confirmation: input.passwordConfirmation,
      });
    },
    []
  );

  const resendVerification = useCallback(async () => {
    await api.post('/auth/email/verification-notification');
  }, []);

  const hasRole = useCallback(
    (...roles: RoleKey[]) => (user ? roles.some((role) => user.roles.includes(role) || user.primaryRole === role) : false),
    [user]
  );

  const can = useCallback(
    (permission: string) => (user ? user.permissions.includes(permission) : false),
    [user]
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      user,
      role: user?.primaryRole ?? 'visitor',
      isAuthenticated: status === 'authenticated' && user !== null,
      hasRole,
      can,
      login,
      logout,
      registerStudent,
      registerPartner,
      forgotPassword,
      resetPassword,
      resendVerification,
      refresh,
    }),
    [status, user, hasRole, can, login, logout, registerStudent, registerPartner, forgotPassword, resetPassword, resendVerification, refresh]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

export { toUserMessage };
