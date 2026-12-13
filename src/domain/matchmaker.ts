import type { MatchComponentScore, MatchResult, MatchWeights, PartnerNeed, Project } from './types.ts';
import { getCategoryById } from './readiness.ts';

export const DEFAULT_MATCH_WEIGHTS: MatchWeights = {
  problemFit: 35,
  featureFit: 25,
  technologyFit: 15,
  readinessFit: 15,
  targetUserFit: 10,
};

export const MATCHMAKER_DISCLAIMER =
  'Matchmaker memakai aturan berbobot yang transparan (bobot hipotesis awal: Masalah 35%, Fitur 25%, Teknologi 15%, Readiness 15%, Target Pengguna 10%). Skor adalah alat bantu pencarian, bukan penilaian kualitas karya maupun jaminan kesiapan komersial.';

const STOP_WORDS = new Set([
  'yang', 'dan', 'di', 'ke', 'dari', 'untuk', 'pada', 'dengan', 'atau', 'dalam', 'secara',
  'agar', 'bisa', 'dapat', 'lebih', 'tidak', 'belum', 'sudah', 'akan', 'juga', 'oleh',
  'serta', 'karena', 'sehingga', 'saat', 'masih', 'para', 'unit', 'sistem', 'aplikasi',
  'platform', 'berbasis', 'digital', 'data', 'secara', 'menggunakan', 'membutuhkan',
]);

const SYNONYM_MAP: Record<string, string> = {
  persediaan: 'stok',
  gudang: 'stok',
  inventaris: 'stok',
  bahan: 'stok',
  antrian: 'antrean',
  pesanan: 'order',
  kasir: 'transaksi',
  pembukuan: 'catatan',
  pencatatan: 'catatan',
  laporan: 'catatan',
  pelajar: 'siswa',
  murid: 'siswa',
  sekolah: 'kampus',
  kantin: 'umkm',
  warung: 'umkm',
  toko: 'umkm',
  usaha: 'umkm',
  perajin: 'umkm',
  sentra: 'umkm',
  pelanggan: 'pembeli',
  konsumen: 'pembeli',
  wifi: 'jaringan',
  sinyal: 'jaringan',
  internet: 'jaringan',
  router: 'jaringan',
  lan: 'jaringan',
  kemasan: 'branding',
  katalog: 'etalase',
  promosi: 'pemasaran',
  phishing: 'keamanan',
  sandi: 'keamanan',
  password: 'keamanan',
  audit: 'pemeriksaan',
  fasilitas: 'sarpras',
  perbaikan: 'perawatan',
  rusak: 'gangguan',
  kerusakan: 'gangguan',
};

function tokenize(text: string): Set<string> {
  const cleaned = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w))
    .map((w) => SYNONYM_MAP[w] ?? w);
  return new Set(cleaned);
}

function overlapRatio(needTokens: Set<string>, projectTokens: Set<string>): { ratio: number; matched: string[] } {
  if (needTokens.size === 0) return { ratio: 0.5, matched: [] };
  const matched: string[] = [];
  for (const token of needTokens) {
    if (projectTokens.has(token)) {
      matched.push(token);
    }
  }
  const denominator = Math.min(needTokens.size, 8);
  const ratio = Math.min(1, matched.length / Math.max(1, denominator));
  return { ratio, matched };
}

export function evaluateMatch(
  need: PartnerNeed,
  project: Project,
  weights: MatchWeights = DEFAULT_MATCH_WEIGHTS
): MatchResult {
  const totalWeight =
    weights.problemFit +
    weights.featureFit +
    weights.technologyFit +
    weights.readinessFit +
    weights.targetUserFit;
  const norm = totalWeight > 0 ? 100 / totalWeight : 1;

  // 1. Problem Fit (category match + problem keyword overlap)
  const needProblemTokens = tokenize(`${need.title} ${need.problemStatement} ${need.businessImpact}`);
  const projectProblemTokens = tokenize(
    `${project.title} ${project.tagline} ${project.problemStatement} ${project.solutionSummary} ${project.tags.join(' ')}`
  );
  const problemOverlap = overlapRatio(needProblemTokens, projectProblemTokens);
  const sameCategory = need.categoryId === project.categoryId;
  const problemScore = Math.round(Math.min(100, (sameCategory ? 45 : 10) + problemOverlap.ratio * 55));

  // 2. Feature / Capability Fit
  const needFeatureTokens = tokenize(`${need.requiredCapabilities.join(' ')} ${need.expectedOutcome}`);
  const projectFeatureTokens = tokenize(
    `${project.solutionSummary} ${project.uniqueValue} ${project.tags.join(' ')} ${project.documentationSummary}`
  );
  const featureOverlap = overlapRatio(needFeatureTokens, projectFeatureTokens);
  const featureScore = Math.round(Math.min(100, 15 + featureOverlap.ratio * 85));

  // 3. Technology Fit (flexible if partner does not force specific tech, per Partner-Flow.md)
  let techScore = 75;
  let techDetail = 'Mitra tidak memaksakan teknologi tertentu, karya dapat dievaluasi fleksibel.';
  const matchedTech: string[] = [];
  if (need.preferredTechnologies.length > 0) {
    const projTechLower = project.technologies.map((t) => t.toLowerCase());
    for (const reqTech of need.preferredTechnologies) {
      const normalized = reqTech.toLowerCase();
      if (projTechLower.some((pt) => pt.includes(normalized) || normalized.includes(pt))) {
        matchedTech.push(reqTech);
      }
    }
    techScore = Math.round((matchedTech.length / need.preferredTechnologies.length) * 100);
    techDetail =
      matchedTech.length > 0
        ? `Teknologi cocok: ${matchedTech.join(', ')}.`
        : `Preferensi mitra (${need.preferredTechnologies.join(', ')}) belum tercantum pada teknologi karya.`;
  }

  // 4. Readiness Fit (prefer verified RL when available, clearly note self-assessed if unverified)
  const effectiveRL = project.verifiedReadinessLevel ?? project.selfReadinessLevel;
  const isVerifiedRL = project.verifiedReadinessLevel !== null;
  let readinessScore = 0;
  let readinessDetail = '';
  if (effectiveRL >= need.minReadinessLevel) {
    readinessScore = isVerifiedRL ? 100 : 72;
    readinessDetail = isVerifiedRL
      ? `Verified RL${effectiveRL} memenuhi kebutuhan minimum RL${need.minReadinessLevel}.`
      : `Self-assessed RL${effectiveRL} memenuhi batas RL${need.minReadinessLevel}, namun menunggu validasi kurator.`;
  } else {
    const gap = need.minReadinessLevel - effectiveRL;
    readinessScore = Math.max(20, (isVerifiedRL ? 75 : 55) - gap * 18);
    readinessDetail = `${isVerifiedRL ? 'Verified' : 'Self-assessed'} RL${effectiveRL} berada ${gap} tingkat di bawah target RL${need.minReadinessLevel}.`;
  }

  // 5. Target-User Fit
  const needUserTokens = tokenize(need.targetUsers);
  const projectUserTokens = tokenize(`${project.targetUsers} ${project.tags.join(' ')}`);
  const userOverlap = overlapRatio(needUserTokens, projectUserTokens);
  const targetUserScore = Math.round(Math.min(100, 20 + userOverlap.ratio * 80));

  const components: MatchComponentScore[] = [
    {
      key: 'problemFit',
      label: 'Kesesuaian Masalah',
      weight: weights.problemFit,
      score: problemScore,
      weightedPoints: Number(((problemScore * weights.problemFit * norm) / 100).toFixed(1)),
      detail: sameCategory
        ? `Kategori sama (${getCategoryById(project.categoryId).name})${problemOverlap.matched.length > 0 ? ` dengan kata kunci cocok: ${problemOverlap.matched.slice(0, 4).join(', ')}` : ''}.`
        : problemOverlap.matched.length > 0
          ? `Lintas kategori, kata kunci masalah yang sama: ${problemOverlap.matched.slice(0, 4).join(', ')}.`
          : 'Kategori berbeda dan irisan kata kunci masalah masih terbatas.',
    },
    {
      key: 'featureFit',
      label: 'Kesesuaian Fitur',
      weight: weights.featureFit,
      score: featureScore,
      weightedPoints: Number(((featureScore * weights.featureFit * norm) / 100).toFixed(1)),
      detail:
        featureOverlap.matched.length > 0
          ? `Kemampuan relevan ditemukan: ${featureOverlap.matched.slice(0, 5).join(', ')}.`
          : 'Fitur karya perlu disesuaikan lebih lanjut dengan daftar kemampuan kebutuhan.',
    },
    {
      key: 'technologyFit',
      label: 'Kesesuaian Teknologi',
      weight: weights.technologyFit,
      score: techScore,
      weightedPoints: Number(((techScore * weights.technologyFit * norm) / 100).toFixed(1)),
      detail: techDetail,
    },
    {
      key: 'readinessFit',
      label: 'Kesiapan (Readiness)',
      weight: weights.readinessFit,
      score: readinessScore,
      weightedPoints: Number(((readinessScore * weights.readinessFit * norm) / 100).toFixed(1)),
      detail: readinessDetail,
    },
    {
      key: 'targetUserFit',
      label: 'Target Pengguna',
      weight: weights.targetUserFit,
      score: targetUserScore,
      weightedPoints: Number(((targetUserScore * weights.targetUserFit * norm) / 100).toFixed(1)),
      detail:
        userOverlap.matched.length > 0
          ? `Sasaran pengguna beririsan pada: ${userOverlap.matched.slice(0, 4).join(', ')}.`
          : `Sasaran karya (${project.targetUsers}) berbeda sebagian dari sasaran mitra (${need.targetUsers}).`,
    },
  ];

  const totalScore = Math.round(components.reduce((sum, c) => sum + c.weightedPoints, 0));

  const reasons: string[] = [];
  const gaps: string[] = [];

  if (sameCategory) {
    reasons.push(`Berada di kategori solusi yang sama: ${getCategoryById(project.categoryId).name}.`);
  } else {
    gaps.push(`Kategori karya (${getCategoryById(project.categoryId).name}) berbeda dari kategori kebutuhan (${getCategoryById(need.categoryId).name}).`);
  }

  if (problemOverlap.matched.length > 0) {
    reasons.push(`Konteks masalah selaras pada topik: ${problemOverlap.matched.slice(0, 4).join(', ')}.`);
  }
  if (featureOverlap.matched.length > 0) {
    reasons.push(`Fitur utama karya menjawab kemampuan: ${featureOverlap.matched.slice(0, 4).join(', ')}.`);
  } else {
    gaps.push('Beberapa kemampuan yang diminta mitra belum tertulis eksplisit di deskripsi karya.');
  }

  if (isVerifiedRL && effectiveRL >= need.minReadinessLevel) {
    reasons.push(`Tingkat kesiapan telah diverifikasi kurator (Verified RL${effectiveRL}).`);
  } else if (!isVerifiedRL) {
    gaps.push(`Baru memiliki Self-Assessed RL${project.selfReadinessLevel} (belum diverifikasi kurator).`);
  } else {
    gaps.push(`Verified RL${effectiveRL} masih di bawah target minimum RL${need.minReadinessLevel}.`);
  }

  return {
    projectId: project.id,
    needId: need.id,
    totalScore,
    components,
    reasons,
    gaps,
  };
}

export function rankProjectsForNeed(
  need: PartnerNeed,
  projects: Project[],
  weights: MatchWeights = DEFAULT_MATCH_WEIGHTS
): MatchResult[] {
  return projects
    .filter((p) => p.status === 'Published')
    .map((p) => evaluateMatch(need, p, weights))
    .sort((a, b) => b.totalScore - a.totalScore);
}
