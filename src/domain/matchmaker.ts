import type { MatchWeights } from './types.ts';

/**
 * Bobot hipotesis awal Matchmaker. Skor TIDAK dihitung di klien: server
 * (`GET /matchmaker/rank`, MatchmakerService) adalah satu-satunya penghitung,
 * sehingga bobot di sini hanya untuk tampilan dan nilai awal editor bobot.
 */
export const DEFAULT_MATCH_WEIGHTS: MatchWeights = {
  problemFit: 35,
  featureFit: 25,
  technologyFit: 15,
  readinessFit: 15,
  targetUserFit: 10,
};

export const MATCHMAKER_DISCLAIMER =
  'Matchmaker memakai aturan berbobot yang transparan (bobot hipotesis awal: Masalah 35%, Fitur 25%, Teknologi 15%, Readiness 15%, Target Pengguna 10%). Skor adalah alat bantu pencarian, bukan penilaian kualitas karya maupun jaminan kesiapan komersial.';
