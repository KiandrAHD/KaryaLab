import React, { useState } from 'react';
import { useAuth } from '../auth/AuthContext';
import { useKaryaLab } from '../store/KaryaLabContext';

/**
 * Halaman masuk berbasis sesi terautentikasi (cookie).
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
    <section className="vlt-soft-band py-14 sm:py-24">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-4">
            <span className="vlt-eyebrow">Akses Ruang Kerja</span>
            <h1 className="text-3xl sm:text-5xl font-medium leading-[1.12] tracking-[-0.035em]">
              Masuk ke KaryaLab
            </h1>
            <p className="text-sm sm:text-base leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
              Gunakan akun yang sudah terdaftar. Hak akses ruang kerja ditentukan langsung oleh server sesuai peran
              Siswa, Mitra UMKM, School Verifier, Readiness Curator, atau Platform Admin.
            </p>
          </div>

          <div className="lg:col-span-6">
            <form onSubmit={handleSubmit} className="surface-card p-6 sm:p-8 space-y-5">
              <div>
                <label htmlFor="login-email" className="block text-xs font-semibold mb-1.5">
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
                <label htmlFor="login-password" className="block text-xs font-semibold mb-1.5">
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
                  className="rounded-xl border p-3.5 text-sm font-medium"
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

              <p className="text-xs pt-1" style={{ color: 'var(--ink-secondary)' }}>
                Belum punya akun?{' '}
                <button
                  type="button"
                  onClick={() => navigate('register')}
                  className="hover:underline font-semibold cursor-pointer"
                  style={{ color: 'var(--brand-crimson)' }}
                >
                  Daftar sekarang
                </button>
              </p>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
};
