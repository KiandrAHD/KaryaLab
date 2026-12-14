<?php

namespace App\Services;

use App\Models\Category;

/**
 * Port dari src/domain/matchmaker.ts. Aturan berbobot transparan, dapat dijelaskan,
 * dan tidak menyembunyikan bobot. Skor adalah alat bantu pencarian.
 */
class MatchmakerService
{
    public const DISCLAIMER = 'Matchmaker memakai aturan berbobot yang transparan (bobot hipotesis awal: Masalah 35%, Fitur 25%, Teknologi 15%, Readiness 15%, Target Pengguna 10%). Skor adalah alat bantu pencarian, bukan penilaian kualitas karya maupun jaminan kesiapan komersial.';

    public const DEFAULT_WEIGHTS = [
        'problemFit' => 35,
        'featureFit' => 25,
        'technologyFit' => 15,
        'readinessFit' => 15,
        'targetUserFit' => 10,
    ];

    private const STOP_WORDS = [
        'yang', 'dan', 'di', 'ke', 'dari', 'untuk', 'pada', 'dengan', 'atau', 'dalam', 'secara',
        'agar', 'bisa', 'dapat', 'lebih', 'tidak', 'belum', 'sudah', 'akan', 'juga', 'oleh',
        'serta', 'karena', 'sehingga', 'saat', 'masih', 'para', 'unit', 'sistem', 'aplikasi',
        'platform', 'berbasis', 'digital', 'data', 'menggunakan', 'membutuhkan',
    ];

    private const SYNONYM_MAP = [
        'persediaan' => 'stok', 'gudang' => 'stok', 'inventaris' => 'stok', 'bahan' => 'stok',
        'antrian' => 'antrean', 'pesanan' => 'order', 'kasir' => 'transaksi',
        'pembukuan' => 'catatan', 'pencatatan' => 'catatan', 'laporan' => 'catatan',
        'pelajar' => 'siswa', 'murid' => 'siswa', 'sekolah' => 'kampus',
        'kantin' => 'umkm', 'warung' => 'umkm', 'toko' => 'umkm', 'usaha' => 'umkm',
        'perajin' => 'umkm', 'sentra' => 'umkm', 'pelanggan' => 'pembeli', 'konsumen' => 'pembeli',
        'wifi' => 'jaringan', 'sinyal' => 'jaringan', 'internet' => 'jaringan', 'router' => 'jaringan', 'lan' => 'jaringan',
        'kemasan' => 'branding', 'katalog' => 'etalase', 'promosi' => 'pemasaran',
        'phishing' => 'keamanan', 'sandi' => 'keamanan', 'password' => 'keamanan', 'audit' => 'pemeriksaan',
        'fasilitas' => 'sarpras', 'perbaikan' => 'perawatan', 'rusak' => 'gangguan', 'kerusakan' => 'gangguan',
    ];

    /** @return array<string, string> category id => name */
    private function categoryNames(): array
    {
        return Category::query()->pluck('name', 'id')->all();
    }

    /** @return array<string, true> */
    public function tokenize(string $text): array
    {
        $cleaned = preg_replace('/[^a-z0-9\s]/', ' ', mb_strtolower($text)) ?? '';
        $tokens = [];

        foreach (preg_split('/\s+/', trim($cleaned)) ?: [] as $word) {
            if ($word === '' || mb_strlen($word) < 3 || in_array($word, self::STOP_WORDS, true)) {
                continue;
            }
            $tokens[self::SYNONYM_MAP[$word] ?? $word] = true;
        }

        return $tokens;
    }

    /** @param array<string, true> $needTokens @param array<string, true> $projectTokens */
    private function overlapRatio(array $needTokens, array $projectTokens): array
    {
        if ($needTokens === []) {
            return ['ratio' => 0.5, 'matched' => []];
        }

        $matched = [];
        foreach (array_keys($needTokens) as $token) {
            if (isset($projectTokens[$token])) {
                $matched[] = $token;
            }
        }

        $denominator = min(count($needTokens), 8);

        return ['ratio' => min(1, count($matched) / max(1, $denominator)), 'matched' => $matched];
    }

    /**
     * @param  array<string, mixed>  $need
     * @param  array<string, mixed>  $project
     * @param  array<string, int>  $weights
     * @return array<string, mixed>
     */
    public function evaluate(array $need, array $project, array $weights = self::DEFAULT_WEIGHTS): array
    {
        $names = $this->categoryNames();
        $needCategory = $names[$need['categoryId']] ?? '';
        $projectCategory = $names[$project['categoryId']] ?? '';

        $totalWeight = array_sum($weights);
        $norm = $totalWeight > 0 ? 100 / $totalWeight : 1;

        $needProblem = $this->tokenize($need['title'].' '.$need['problemStatement'].' '.$need['businessImpact']);
        $projectProblem = $this->tokenize($project['title'].' '.$project['tagline'].' '.$project['problemStatement'].' '.$project['solutionSummary'].' '.implode(' ', $project['tags']));
        $problemOverlap = $this->overlapRatio($needProblem, $projectProblem);
        $sameCategory = $need['categoryId'] === $project['categoryId'];
        $problemScore = (int) round(min(100, ($sameCategory ? 45 : 10) + $problemOverlap['ratio'] * 55));

        $needFeature = $this->tokenize(implode(' ', $need['requiredCapabilities']).' '.$need['expectedOutcome']);
        $projectFeature = $this->tokenize($project['solutionSummary'].' '.$project['uniqueValue'].' '.implode(' ', $project['tags']).' '.$project['documentationSummary']);
        $featureOverlap = $this->overlapRatio($needFeature, $projectFeature);
        $featureScore = (int) round(min(100, 15 + $featureOverlap['ratio'] * 85));

        $techScore = 75;
        $techDetail = 'Mitra tidak memaksakan teknologi tertentu, karya dapat dievaluasi fleksibel.';
        $matchedTech = [];
        if (! empty($need['preferredTechnologies'])) {
            $projectTech = array_map(fn ($t) => mb_strtolower($t), $project['technologies']);
            foreach ($need['preferredTechnologies'] as $required) {
                $normalized = mb_strtolower($required);
                foreach ($projectTech as $candidate) {
                    if (str_contains($candidate, $normalized) || str_contains($normalized, $candidate)) {
                        $matchedTech[] = $required;
                        break;
                    }
                }
            }
            $techScore = (int) round(count($matchedTech) / count($need['preferredTechnologies']) * 100);
            $techDetail = $matchedTech !== []
                ? 'Teknologi cocok: '.implode(', ', $matchedTech).'.'
                : 'Preferensi mitra ('.implode(', ', $need['preferredTechnologies']).') belum tercantum pada teknologi karya.';
        }

        $effectiveRl = $project['verifiedReadinessLevel'] ?? $project['selfReadinessLevel'];
        $isVerifiedRl = $project['verifiedReadinessLevel'] !== null;
        $minRl = (int) $need['minReadinessLevel'];
        if ($effectiveRl >= $minRl) {
            $readinessScore = $isVerifiedRl ? 100 : 72;
            $readinessDetail = $isVerifiedRl
                ? "Verified RL{$effectiveRl} memenuhi kebutuhan minimum RL{$minRl}."
                : "Self-assessed RL{$effectiveRl} memenuhi batas RL{$minRl}, namun menunggu validasi kurator.";
        } else {
            $gap = $minRl - $effectiveRl;
            $readinessScore = max(20, ($isVerifiedRl ? 75 : 55) - $gap * 18);
            $readinessDetail = ($isVerifiedRl ? 'Verified' : 'Self-assessed')." RL{$effectiveRl} berada {$gap} tingkat di bawah target RL{$minRl}.";
        }

        $needUser = $this->tokenize($need['targetUsers']);
        $projectUser = $this->tokenize($project['targetUsers'].' '.implode(' ', $project['tags']));
        $userOverlap = $this->overlapRatio($needUser, $projectUser);
        $targetUserScore = (int) round(min(100, 20 + $userOverlap['ratio'] * 80));

        $points = fn (int $score, int $weight): float => round($score * $weight * $norm / 100, 1);

        $components = [
            [
                'key' => 'problemFit',
                'label' => 'Kesesuaian Masalah',
                'weight' => $weights['problemFit'],
                'score' => $problemScore,
                'weightedPoints' => $points($problemScore, $weights['problemFit']),
                'detail' => $sameCategory
                    ? "Kategori sama ({$projectCategory})".($problemOverlap['matched'] !== [] ? ' dengan kata kunci cocok: '.implode(', ', array_slice($problemOverlap['matched'], 0, 4)) : '').'.'
                    : ($problemOverlap['matched'] !== []
                        ? 'Lintas kategori, kata kunci masalah yang sama: '.implode(', ', array_slice($problemOverlap['matched'], 0, 4)).'.'
                        : 'Kategori berbeda dan irisan kata kunci masalah masih terbatas.'),
            ],
            [
                'key' => 'featureFit',
                'label' => 'Kesesuaian Fitur',
                'weight' => $weights['featureFit'],
                'score' => $featureScore,
                'weightedPoints' => $points($featureScore, $weights['featureFit']),
                'detail' => $featureOverlap['matched'] !== []
                    ? 'Kemampuan relevan ditemukan: '.implode(', ', array_slice($featureOverlap['matched'], 0, 5)).'.'
                    : 'Fitur karya perlu disesuaikan lebih lanjut dengan daftar kemampuan kebutuhan.',
            ],
            [
                'key' => 'technologyFit',
                'label' => 'Kesesuaian Teknologi',
                'weight' => $weights['technologyFit'],
                'score' => $techScore,
                'weightedPoints' => $points($techScore, $weights['technologyFit']),
                'detail' => $techDetail,
            ],
            [
                'key' => 'readinessFit',
                'label' => 'Kesiapan (Readiness)',
                'weight' => $weights['readinessFit'],
                'score' => $readinessScore,
                'weightedPoints' => $points($readinessScore, $weights['readinessFit']),
                'detail' => $readinessDetail,
            ],
            [
                'key' => 'targetUserFit',
                'label' => 'Target Pengguna',
                'weight' => $weights['targetUserFit'],
                'score' => $targetUserScore,
                'weightedPoints' => $points($targetUserScore, $weights['targetUserFit']),
                'detail' => $userOverlap['matched'] !== []
                    ? 'Sasaran pengguna beririsan pada: '.implode(', ', array_slice($userOverlap['matched'], 0, 4)).'.'
                    : "Sasaran karya ({$project['targetUsers']}) berbeda sebagian dari sasaran mitra ({$need['targetUsers']}).",
            ],
        ];

        $totalScore = (int) round(array_sum(array_column($components, 'weightedPoints')));

        $reasons = [];
        $gaps = [];
        if ($sameCategory) {
            $reasons[] = "Berada di kategori solusi yang sama: {$projectCategory}.";
        } else {
            $gaps[] = "Kategori karya ({$projectCategory}) berbeda dari kategori kebutuhan ({$needCategory}).";
        }
        if ($problemOverlap['matched'] !== []) {
            $reasons[] = 'Konteks masalah selaras pada topik: '.implode(', ', array_slice($problemOverlap['matched'], 0, 4)).'.';
        }
        if ($featureOverlap['matched'] !== []) {
            $reasons[] = 'Fitur utama karya menjawab kemampuan: '.implode(', ', array_slice($featureOverlap['matched'], 0, 4)).'.';
        } else {
            $gaps[] = 'Beberapa kemampuan yang diminta mitra belum tertulis eksplisit di deskripsi karya.';
        }
        if ($isVerifiedRl && $effectiveRl >= $minRl) {
            $reasons[] = "Tingkat kesiapan telah diverifikasi kurator (Verified RL{$effectiveRl}).";
        } elseif (! $isVerifiedRl) {
            $gaps[] = "Baru memiliki Self-Assessed RL{$project['selfReadinessLevel']} (belum diverifikasi kurator).";
        } else {
            $gaps[] = "Verified RL{$effectiveRl} masih di bawah target minimum RL{$minRl}.";
        }

        return [
            'projectId' => $project['id'],
            'needId' => $need['id'],
            'totalScore' => $totalScore,
            'components' => $components,
            'reasons' => $reasons,
            'gaps' => $gaps,
        ];
    }

    /**
     * @param  array<string, mixed>  $need
     * @param  list<array<string, mixed>>  $projects
     * @param  array<string, int>  $weights
     * @return list<array<string, mixed>>
     */
    public function rankProjects(array $need, array $projects, array $weights = self::DEFAULT_WEIGHTS): array
    {
        $results = array_map(fn (array $project) => $this->evaluate($need, $project, $weights), $projects);
        usort($results, fn ($a, $b) => $b['totalScore'] <=> $a['totalScore']);

        return $results;
    }
}
