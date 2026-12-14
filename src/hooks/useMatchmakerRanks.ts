import { useEffect, useState } from 'react';
import { api, toUserMessage } from '../lib/api';
import { adaptMatchResult } from '../lib/contracts';
import type { MatchResult, MatchWeights } from '../domain/types';

/**
 * Peringkat Matchmaker berasal dari server (`GET /matchmaker/rank`), bukan
 * duplikasi algoritma di klien. Bobot eksperimen dikirim sebagai query.
 */
export function buildRankQuery(needId: string, weights: MatchWeights): Record<string, string | number> {
  const query: Record<string, string | number> = { needId, limit: 50 };
  (Object.keys(weights) as (keyof MatchWeights)[]).forEach((key) => {
    query[`weights[${key}]`] = weights[key];
  });
  return query;
}

export function weightKey(weights: MatchWeights): string {
  return [weights.problemFit, weights.featureFit, weights.technologyFit, weights.readinessFit, weights.targetUserFit].join(',');
}

/** Ambil peringkat satu kebutuhan langsung (tanpa hook), untuk pemakaian non-render. */
export async function fetchRank(needId: string, weights: MatchWeights): Promise<MatchResult[]> {
  const payload = await api.get<{ results: unknown[] }>('/matchmaker/rank', {
    query: buildRankQuery(needId, weights),
  });
  return (payload?.results ?? []).map(adaptMatchResult);
}

/**
 * Peringkat untuk sekumpulan kebutuhan: `ranks[needId] = MatchResult[]`.
 * Digunakan halaman yang menampilkan beberapa kebutuhan sekaligus.
 */
export function useMatchmakerRanks(needIds: readonly string[], weights: MatchWeights) {
  const [ranks, setRanks] = useState<Record<string, MatchResult[]>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const idsKey = needIds.join('|');
  const weightsKey = weightKey(weights);

  useEffect(() => {
    const ids = idsKey ? idsKey.split('|') : [];
    if (ids.length === 0) {
      setRanks({});
      setLoading(false);
      setError(null);
      return;
    }

    let alive = true;
    setLoading(true);
    setError(null);
    const requestWeights = { ...weights };

    void Promise.all(
      ids.map(async (id) => {
        try {
          return [id, await fetchRank(id, requestWeights)] as const;
        } catch {
          return [id, [] as MatchResult[]] as const;
        }
      })
    )
      .then((entries) => {
        if (alive) setRanks(Object.fromEntries(entries));
      })
      .catch((cause: unknown) => {
        if (!alive) return;
        setRanks({});
        setError(toUserMessage(cause, 'Gagal memuat peringkat Matchmaker dari server.'));
      })
      .finally(() => {
        if (alive) setLoading(false);
      });

    return () => {
      alive = false;
    };
  }, [idsKey, weightsKey]);

  return { ranks, loading, error };
}