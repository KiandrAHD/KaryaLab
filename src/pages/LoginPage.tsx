import React, { useState } from 'react';
import { useAuth } from '../auth/AuthContext';
import { useKaryaLab } from '../store/KaryaLabContext';

/**
 * Halaman masuk berbasis sesi Laravel Sanctum (cookie).
 * Tidak menyimpan kredensial atau token di localStorage.
 */
export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const { navigate } = useKaryaLab();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    try {
      await login(email, password);
      navigate('workspace');
    } catch (error) {
      setFeedback({ ok: false, message: error instanceof Error ? error.message : 'Gagal masuk.' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6 pb-16 pt-6 max-w-md mx-auto">
      <div className="space-y-2 border-b pb-5" style={{ borderColor: 'var(--border-subtle)' }}>
        <h1 className="font-serif-display text-3xl">Masuk ke KaryaLab</h1>
        <p className="text-sm" style={{ color: 'var(--ink-secondary)' }}>
          Gunakan akun yang sudah terdaftar. Hak akses ditentukan oleh server sesuai peran akun Anda.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="surface-card p-6 space-y-4">
        <div>
          <label htmlFor="login-email" className="block text-sm font-semibold mb-1">
            Email
          </label>
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="field-input"
            required
          />
        </div>
        <div>
          <label htmlFor="login-password" className="block text-sm font-semibold mb-1">
            Password
          </label>
          <input
            id="login-password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="field-input"
            required
          />
        </div>

        {feedback && (
          <div
            role="status"
            className="rounded border p-3 text-sm font-medium"
            style={{
              backgroundColor: feedback.ok ? 'var(--brand-teal-soft)' : 'var(--brand-crimson-soft)',
              borderColor: feedback.ok ? 'var(--brand-teal)' : 'var(--brand-crimson)',
            }}
          >
            {feedback.message}
          </div>
        )}

        <button type="submit" className="btn-primary w-full" disabled={busy}>
          {busy ? 'Memproses...' : 'Masuk'}
        </button>

        <p className="text-xs" style={{ color: 'var(--ink-secondary)' }}>
          Belum punya akun?{' '}
          <button type="button" onClick={() => navigate('register')} className="hover:underline font-semibold">
            Daftar sekarang
          </button>
        </p>
      </form>
    </div>
  );
};
