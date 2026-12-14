import React from 'react';
import { getReadinessInfo } from '../domain/readiness';
import type { ReadinessLevel } from '../domain/types';
import { CheckIcon } from './Icons';

interface ReadinessMeterProps {
  selfLevel: ReadinessLevel;
  verifiedLevel: ReadinessLevel | null;
  compact?: boolean;
  showHeaderLabel?: boolean;
}

export const ReadinessMeter: React.FC<ReadinessMeterProps> = ({
  selfLevel,
  verifiedLevel,
  compact = false,
  showHeaderLabel = true,
}) => {
  const levels: ReadinessLevel[] = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  const verifiedInfo = verifiedLevel ? getReadinessInfo(verifiedLevel) : null;
  const selfInfo = getReadinessInfo(selfLevel);

  return (
    <div className={compact ? 'space-y-2' : 'space-y-3'}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        {showHeaderLabel && (
          <span className="text-xs font-medium" style={{ color: 'var(--ink-secondary)' }}>
            Tingkat Kesiapan Karya (Skala Internal RL1 sampai RL9)
          </span>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <span
            className="font-mono-code inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium border"
            style={{
              backgroundColor: verifiedLevel ? 'var(--brand-teal-soft)' : 'var(--bg-subtle)',
              color: verifiedLevel ? 'var(--brand-teal)' : 'var(--ink-secondary)',
              borderColor: verifiedLevel ? 'rgba(36, 93, 74, 0.24)' : 'var(--border-subtle)',
            }}
          >
            {verifiedLevel && <CheckIcon className="w-3.5 h-3.5" />}
            <span>{verifiedLevel ? `Verified RL${verifiedLevel}` : 'Belum Diverifikasi'}</span>
          </span>
          <span
            className="font-mono-code inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium border"
            style={{
              backgroundColor: 'var(--accent-ochre-soft)',
              color: 'var(--accent-ochre)',
              borderColor: 'rgba(140, 90, 32, 0.22)',
            }}
          >
            Self RL{selfLevel}
          </span>
        </div>
      </div>

      <div
        className="grid grid-cols-9 gap-1.5"
        role="img"
        aria-label={`Readiness Level: Self-Assessed RL${selfLevel}, Verified ${verifiedLevel ? `RL${verifiedLevel}` : 'belum diverifikasi kurator'}`}
      >
        {levels.map((lvl) => {
          const isVerifiedFilled = verifiedLevel !== null && lvl <= verifiedLevel;
          const isSelfOnly = lvl <= selfLevel && !isVerifiedFilled;
          return (
            <div key={lvl} className="flex flex-col items-center gap-1.5">
              <div
                className="h-3 w-full rounded-[4px]"
                style={{
                  backgroundColor: isVerifiedFilled
                    ? 'var(--brand-teal)'
                    : isSelfOnly
                      ? 'var(--accent-ochre-bar)'
                      : 'var(--bg-subtle)',
                }}
              />
              {!compact && (
                <span
                  className="font-mono-code text-[11px]"
                  style={{
                    color:
                      lvl === verifiedLevel || lvl === selfLevel
                        ? 'var(--ink-primary)'
                        : 'var(--ink-secondary)',
                    fontWeight: lvl === verifiedLevel || lvl === selfLevel ? 500 : 400,
                  }}
                >
                  RL{lvl}
                </span>
              )}
            </div>
          );
        })}
      </div>

      {!compact && (
        <p className="text-xs leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
          {verifiedInfo ? (
            <>
              <span className="font-medium" style={{ color: 'var(--ink-primary)' }}>
                {verifiedInfo.code} ({verifiedInfo.shortTitle}):
              </span>{' '}
              {verifiedInfo.description}
            </>
          ) : (
            <>
              <span className="font-medium" style={{ color: 'var(--ink-primary)' }}>
                Usulan mandiri {selfInfo.code} ({selfInfo.shortTitle}):
              </span>{' '}
              Menunggu peninjauan bukti oleh Readiness Curator.
            </>
          )}
        </p>
      )}
    </div>
  );
};

interface StatusTagProps {
  label: string;
  tone: 'teal' | 'crimson' | 'ochre' | 'neutral';
}

export const StatusTag: React.FC<StatusTagProps> = ({ label, tone }) => {
  const styles: Record<StatusTagProps['tone'], React.CSSProperties> = {
    teal: {
      backgroundColor: 'var(--brand-teal-soft)',
      color: 'var(--brand-teal)',
      borderColor: 'rgba(36, 93, 74, 0.22)',
    },
    crimson: {
      backgroundColor: 'var(--brand-crimson-soft)',
      color: 'var(--brand-crimson)',
      borderColor: 'rgba(184, 64, 32, 0.22)',
    },
    ochre: {
      backgroundColor: 'var(--accent-ochre-soft)',
      color: 'var(--accent-ochre)',
      borderColor: 'rgba(140, 90, 32, 0.22)',
    },
    neutral: {
      backgroundColor: 'var(--bg-subtle)',
      color: 'var(--ink-secondary)',
      borderColor: 'var(--border-subtle)',
    },
  };

  return (
    <span
      className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium border"
      style={styles[tone]}
    >
      {label}
    </span>
  );
};
