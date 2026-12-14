<?php

namespace Database\Seeders;

use App\Enums\AccountStatus;
use App\Enums\NeedStatus;
use App\Enums\PartnerVerificationStatus;
use App\Enums\ProjectStatus;
use App\Enums\ReadinessStatus;
use App\Enums\UserRole;
use App\Models\Category;
use App\Models\PartnerNeed;
use App\Models\PartnerOrganization;
use App\Models\PartnerRepresentative;
use App\Models\Project;
use App\Models\ReadinessRubric;
use App\Models\Role;
use App\Models\StudentProfile;
use App\Models\Team;
use App\Models\Tag;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

/**
 * Konten demo katalog (karya & kebutuhan mitra) yang ditandai is_demo_sample.
 * Dipakai untuk pengembangan lokal & pengujian; tidak ada PII nyata.
 */
class DemoContentSeeder extends Seeder
{
    public function run(): void
    {
        $studentRole = Role::where('name', UserRole::Student->value)->firstOrFail();
        $partnerRole = Role::where('name', UserRole::Partner->value)->firstOrFail();
        $password = Hash::make(env('DEMO_SEED_PASSWORD', 'KaryaLab#2026'));
        $rubricVersion = ReadinessRubric::query()->where('is_active', true)->value('version') ?? 'KL-RL-0.9';

        $students = [
            ['Ayu Pratama', 'student@karyalab.test', 'Ayu Pratama (Demo Siswa)', 'XI PPLG', 'Kelas 11', 'SMK-TELKOM-2026-001', 6, 5],
            ['Bayu Nugroho', 'bayu@karyalab.test', 'Bayu Nugroho (Demo Siswa)', 'XI TJKT', 'Kelas 11', 'SMK-TELKOM-2026-002', 4, null],
            ['Citra Lestari', 'citra@karyalab.test', 'Citra Lestari (Demo Siswa)', 'XII DKV', 'Kelas 12', 'SMK-TELKOM-2026-003', 7, 7],
        ];

        $studentProfiles = [];
        foreach ($students as [$name, $email, $display, $major, $grade, $ref, $selfRl, $verifiedRl]) {
            $user = User::updateOrCreate(['email' => $email], [
                'name' => $name,
                'password' => $password,
                'account_status' => AccountStatus::Active->value,
                'email_verified_at' => now(),
            ]);
            $user->roles()->syncWithoutDetaching([$studentRole->id]);

            $profile = StudentProfile::updateOrCreate(['user_id' => $user->id], [
                'display_name' => $display,
                'major' => $major,
                'grade' => $grade,
                'graduation_year' => now()->year + 1,
                'bio' => 'Siswa SMK Telkom Purwokerto pengembang karya digital (data demo).',
                'school_reference_code' => $ref,
            ]);

            if ($profile->verifications()->count() === 0) {
                $profile->verifications()->create([
                    'status' => 'Approved',
                    'note' => 'Terverifikasi sekolah dan disetujui admin (data demo).',
                    'school_validated_at' => now(),
                    'admin_approved_at' => now(),
                ]);
            }

            $studentProfiles[] = ['profile' => $profile, 'selfRl' => $selfRl, 'verifiedRl' => $verifiedRl];
        }

        $team = Team::updateOrCreate(['name' => 'Tim StokTani'], [
            'team_type' => 'permanent',
            'description' => 'Tim kolaborasi karya digital UMKM pangan Banyumas.',
            'leader_user_id' => $studentProfiles[0]['profile']->user_id,
        ]);
        foreach ($studentProfiles as $index => $entry) {
            $team->members()->updateOrCreate(
                ['user_id' => $entry['profile']->user_id],
                ['team_role' => $index === 0 ? 'Team Leader' : 'Member', 'joined_at' => now()->toDateString(), 'active' => true],
            );
        }

        $organizations = [
            ['Sentra Keripik Tempe Sawangan (Contoh UMKM)', 'Industri Pangan UMKM', 'Purwokerto Barat, Banyumas', 'partner@karyalab.test', 'Rina Wati', 'Pemilik'],
            ['Koperasi Gula Semut Cilongok (Contoh UMKM)', 'Agroindustri', 'Cilongok, Banyumas', 'koperasi@karyalab.test', 'Bagas Sutarno', 'Ketua Koperasi'],
            ['Unit Kantin & Koperasi Kawasan D.I. Panjaitan (Contoh Mitra)', 'Jasa Pendidikan', 'Purwokerto Selatan, Banyumas', 'kantin@karyalab.test', 'Sari Melati', 'Koordinator Unit'],
        ];

        $partnerRecords = [];
        foreach ($organizations as [$name, $sector, $location, $email, $repName, $repRole]) {
            $user = User::updateOrCreate(['email' => $email], [
                'name' => $repName,
                'password' => $password,
                'account_status' => AccountStatus::Active->value,
                'email_verified_at' => now(),
            ]);
            $user->roles()->syncWithoutDetaching([$partnerRole->id]);

            $organization = PartnerOrganization::updateOrCreate(['name' => $name], [
                'sector' => $sector,
                'location' => $location,
                'description' => "Organisasi mitra KaryaLab (data demo) di {$location}.",
                'evidence_summary' => 'NIB, foto usaha, dan laporan penjualan sederhana (data demo).',
                'account_status' => AccountStatus::Active->value,
                'verification_status' => PartnerVerificationStatus::Verified->value,
                'verified_at' => now(),
            ]);

            PartnerRepresentative::updateOrCreate(
                ['partner_organization_id' => $organization->id, 'user_id' => $user->id],
                ['name' => $repName, 'role' => $repRole, 'email' => $email, 'is_primary' => true],
            );

            if ($organization->verifications()->count() === 0) {
                $organization->verifications()->create([
                    'status' => PartnerVerificationStatus::Verified->value,
                    'note' => 'Verifikasi dokumen usaha lengkap (data demo).',
                    'reviewed_at' => now(),
                ]);
            }

            $partnerRecords[] = $organization;
        }

        $projectSeeds = [
            [
                'slug' => 'stoktani-sawangan',
                'title' => 'StokTani Sawangan',
                'tagline' => 'Pencatatan stok bahan baku kedelai, minyak goreng, dan jadwal batch goreng untuk UMKM keripik.',
                'category' => 'software',
                'tags' => ['stok', 'umkm', 'pencatatan', 'batch'],
                'student' => 0,
                'technologies' => ['Laravel', 'Blade', 'MySQL', 'Tailwind CSS'],
                'problem' => 'Produsen keripik skala rumah tangga sering kehabisan bahan baku mendadak saat pesanan naik dan kesulitan menghitung penyusutan minyak serta harga pokok per batch.',
                'solution' => 'Web pencatatan stok masuk-keluar, pengingat batas minimum, kalkulasi biaya per batch, serta ekspor rekap harian yang bisa dipakai di ponsel.',
                'target' => 'Pelaku UMKM keripik, pengelola gudang kecil, dan koordinator produksi pangan Banyumas',
                'unique' => 'Input cepat tiga langkah tanpa istilah akuntansi rumit dan tetap berfungsi saat koneksi internet tidak stabil.',
                'selfRl' => 6,
                'verifiedRl' => 5,
                'readinessFeedback' => 'Verified RL5: alur stok dan validasi pengguna simulasi baik; pengujian beban transaksional musiman masih diperlukan untuk RL6.',
            ],
            [
                'slug' => 'antrikantin-panjaitan',
                'title' => 'AntriKantin Panjaitan',
                'tagline' => 'Nomor antrean digital dan katalog menu harian untuk gerai kantin sekolah.',
                'category' => 'software',
                'tags' => ['antrean', 'kantin', 'order', 'umkm'],
                'student' => 1,
                'technologies' => ['React', 'Tailwind CSS', 'MySQL'],
                'problem' => 'Antrean di depan gerai makan menumpuk pada jam istirahat sehingga sebagian siswa kehabisan waktu makan.',
                'solution' => 'Siswa dapat memesan lebih awal dan memantau nomor antrean digital berstatus jelas untuk pengambilan pesanan.',
                'target' => 'Siswa sekolah dan penjaga gerai kantin kawasan pendidikan',
                'unique' => 'Papan status antrean sederhana yang dapat dibaca dari jauh tanpa aplikasi tambahan bagi pembeli.',
                'selfRl' => 4,
                'verifiedRl' => null,
                'readinessFeedback' => null,
            ],
            [
                'slug' => 'jaringaman-audit-wifi',
                'title' => 'JariNgaman Audit Wi-Fi',
                'tagline' => 'Pemeriksaan keamanan dasar jaringan sekolah dan rekomendasi perbaikan berprioritas.',
                'category' => 'cybersecurity',
                'tags' => ['jaringan', 'keamanan', 'audit', 'pemeriksaan'],
                'student' => 1,
                'technologies' => ['Python', 'Linux', 'Nmap'],
                'problem' => 'Jaringan Wi-Fi sekolah belum pernah diaudit sehingga celah keamanan dasar tidak terdeteksi sejak dini.',
                'solution' => 'Panduan dan skrip pemeriksaan konfigurasi, daftar temuan berprioritas, serta mitigasi aman tanpa mengganggu layanan.',
                'target' => 'Tim IT sekolah dan pengelola jaringan kawasan pendidikan',
                'unique' => 'Cakupan pemeriksaan etis dengan dokumentasi temuan yang dapat langsung ditindaklanjuti.',
                'selfRl' => 5,
                'verifiedRl' => 5,
                'readinessFeedback' => 'Verified RL5: metodologi pemeriksaan etis dan dokumentasi temuan sudah jelas; perlu uji lapangan berulang untuk RL6.',
            ],
            [
                'slug' => 'sirekap-gula-semut',
                'title' => 'SiRekap Gula Semut',
                'tagline' => 'Pembukuan sederhana penjualan gula semut untuk koperasi desa.',
                'category' => 'digital_business',
                'tags' => ['catatan', 'koperasi', 'umkm', 'etalase'],
                'student' => 2,
                'technologies' => ['Laravel', 'MySQL', 'Tailwind CSS'],
                'problem' => 'Koperasi gula semut kesulitan memantau stok, harga jual, dan margin karena pencatatan masih manual.',
                'solution' => 'Aplikasi pembukuan ringkas dengan rekap penjualan harian, stok per petani, dan perhitungan margin sederhana.',
                'target' => 'Pengurus koperasi desa dan petani gula semut',
                'unique' => 'Format ringkas sesuai kebiasaan pencatatan koperasi, dapat berjalan pada perangkat sederhana.',
                'selfRl' => 7,
                'verifiedRl' => 7,
                'readinessFeedback' => 'Verified RL7: validasi kebutuhan pasar koperasi jelas dan rencana eksekusi terukur; perlu dokumentasi pemulihan data untuk RL8.',
            ],
            [
                'slug' => 'papan-pantau-iot-air',
                'title' => 'Papan Pantau Kualitas Air',
                'tagline' => 'Pemantauan sederhana pH dan kekeruhan air kolam desa dengan panel indikator.',
                'category' => 'iot_engineering',
                'tags' => ['iot', 'sensor', 'lingkungan', 'pemantauan'],
                'student' => 2,
                'technologies' => ['Arduino', 'ESP32', 'IoT'],
                'problem' => 'Pemilik kolam budidaya mengetahui kualitas air memburuk setelah ikan mulai sakit.',
                'solution' => 'Sensor pH dan kekeruhan dengan panel indikator warna, notifikasi ambang batas, dan catatan harian pemantauan.',
                'target' => 'Pembudidaya ikan skala kecil dan kelompok tani desa',
                'unique' => 'Panel indikator warna sederhana yang dapat dipahami tanpa pelatihan teknis.',
                'selfRl' => 3,
                'verifiedRl' => null,
                'readinessFeedback' => null,
            ],
            [
                'slug' => 'etalase-kriya-banyumas',
                'title' => 'Etalase Kriya Banyumas',
                'tagline' => 'Katalog digital produk kriya perajin lokal dengan profil singkat dan kontak resmi.',
                'category' => 'multimedia_design',
                'tags' => ['etalase', 'branding', 'kriya', 'umkm'],
                'student' => 0,
                'technologies' => ['Desain Grafis', 'Figma', 'Tailwind CSS'],
                'problem' => 'Perajin lokal kesulitan memasarkan produk karena tidak memiliki etalase digital yang mewakili identitas kerajinan.',
                'solution' => 'Etalase digital dengan fotografi produk terarah, deskripsi singkat, dan kanal kontak resmi koperasi perajin.',
                'target' => 'Perajin kriya Banyumas dan pengelola koperasi perajin',
                'unique' => 'Panduan visual siap pakai untuk perajin tanpa latar belakang desain.',
                'selfRl' => 4,
                'verifiedRl' => null,
                'readinessFeedback' => null,
            ],
        ];

        foreach ($projectSeeds as $seed) {
            $profile = $studentProfiles[$seed['student']]['profile'];
            $project = Project::updateOrCreate(['slug' => $seed['slug']], [
                'title' => $seed['title'],
                'tagline' => $seed['tagline'],
                'ownership_type' => 'individual',
                'owner_user_id' => $profile->user_id,
                'owner_team_id' => null,
                'project_leader_user_id' => $profile->user_id,
                'owner_display_name' => $profile->display_name,
                'project_leader_name' => $profile->display_name,
                'major' => $profile->major,
                'year' => (int) now()->year,
                'category_id' => $seed['category'],
                'problem_statement' => $seed['problem'],
                'solution_summary' => $seed['solution'],
                'target_users' => $seed['target'],
                'unique_value' => $seed['unique'],
                'technologies' => $seed['technologies'],
                'demo_url' => null,
                'repository_url' => null,
                'documentation_summary' => 'Dokumentasi ringkas penggunaan, catatan pengujian internal, dan panduan pemeliharaan (data demo).',
                'ip_ownership_statement' => 'Hak cipta karya dipegang oleh pencipta sesuai porsi kontribusi yang dikonfirmasi.',
                'ip_third_party_assets' => 'Perangkat lunak sumber terbuka (MIT/Apache). Tidak ada dataset berbayar (data demo).',
                'ip_default_rights_notice' => 'Publikasi di KaryaLab tidak otomatis memberikan izin komersial, modifikasi, atau akses kode sumber.',
                'self_readiness_level' => $seed['selfRl'],
                'self_evidence_summary' => 'Demo fungsional berjalan, diuji dengan skenario pengguna simulasi, dan dokumentasi pemakaian tersedia (data demo).',
                'verified_readiness_level' => $seed['verifiedRl'],
                'readiness_status' => $seed['verifiedRl'] !== null ? ReadinessStatus::Verified->value : ReadinessStatus::PendingCuratorReview->value,
                'readiness_feedback' => $seed['readinessFeedback'],
                'status' => ProjectStatus::Published->value,
                'published_at' => now()->subDays(rand(1, 20)),
                'is_demo_sample' => true,
            ]);

            $tagIds = collect($seed['tags'])->map(fn ($name) => Tag::firstOrCreate(['name' => $name])->id)->all();
            $project->tags()->sync($tagIds);

            $project->contributors()->updateOrCreate(
                ['project_id' => $project->id, 'user_id' => $profile->user_id],
                [
                    'display_name' => $profile->display_name,
                    'major' => $profile->major,
                    'project_role' => 'Project Owner',
                    'contribution_summary' => 'Pemilik administratif utama dan perancang inti karya.',
                    'confirmed_by_contributor' => true,
                    'active' => true,
                ],
            );

            if ($project->readinessReviews()->count() === 0) {
                $project->readinessReviews()->create([
                    'kind' => 'self_assessment',
                    'level' => $seed['selfRl'],
                    'rubric_version' => $rubricVersion,
                    'actor_user_id' => $profile->user_id,
                    'actor_name' => $profile->display_name,
                    'actor_role' => 'student',
                    'feedback' => 'Pengajuan self-assessment awal (data demo).',
                ]);

                if ($seed['verifiedRl'] !== null) {
                    $project->readinessReviews()->create([
                        'kind' => 'curator_verified',
                        'level' => $seed['verifiedRl'],
                        'rubric_version' => $rubricVersion,
                        'actor_user_id' => null,
                        'actor_name' => 'Kurator Kesiapan Demo',
                        'actor_role' => 'curator',
                        'feedback' => $seed['readinessFeedback'] ?? 'Verified oleh kurator (data demo).',
                    ]);
                }
            }
        }

        $needSeeds = [
            [
                'organization' => 0,
                'title' => 'Sistem Pencatatan Stok Bahan Baku & Batch Goreng Keripik',
                'category' => 'software',
                'priority' => 'Tinggi',
                'minRl' => 4,
                'problem' => 'Pencatatan kedelai, tepung, dan minyak goreng masih ditulis di buku terpisah sehingga saat pesanan liburan naik sering terjadi kekurangan bahan dan perhitungan biaya per batch tidak akurat.',
                'current' => 'Catatan manual di buku tulis; rekap akhir minggu memerlukan 3 sampai 4 jam.',
                'impact' => 'Produksi sempat tertunda saat stok habis mendadak dan margin sulit dipantau saat harga minyak naik.',
                'outcome' => 'Tersedia pencatatan stok harian yang sederhana di HP dan peringatan saat bahan mendekati batas minimum.',
                'capabilities' => ['pencatatan stok masuk keluar', 'peringatan batas minimum bahan', 'kalkulasi biaya per batch', 'ekspor rekap harian'],
                'technologies' => [],
                'target' => 'Koordinator produksi dan pengelola gudang UMKM keripik tempe',
                'timeline' => '2 bulan uji coba awal',
            ],
            [
                'organization' => 2,
                'title' => 'Pengurangan Antrean Pesanan Jam Istirahat Kantin',
                'category' => 'software',
                'priority' => 'Tinggi',
                'minRl' => 5,
                'problem' => 'Antrean di depan gerai makan menumpuk pada jam istirahat 09.45 dan 12.00 sehingga sebagian siswa kehabisan waktu makan.',
                'current' => 'Pemesanan dan pembayaran dilakukan langsung di meja kasir satu per satu.',
                'impact' => 'Sebagian pembeli batal pesan karena antrean panjang dan penjaga gerai kewalahan mencatat pesanan.',
                'outcome' => 'Siswa dapat memesan lebih awal atau mengambil nomor antrean digital yang jelas status siap ambilnya.',
                'capabilities' => ['katalog menu harian', 'nomor antrean otomatis', 'papan status pesanan siap', 'pencocokan bukti QRIS'],
                'technologies' => ['Web', 'Tailwind CSS'],
                'target' => 'Siswa sekolah dan penjaga gerai kantin kawasan pendidikan',
                'timeline' => '1 semester uji operasional',
            ],
            [
                'organization' => 1,
                'title' => 'Pembukuan Sederhana Penjualan Gula Semut',
                'category' => 'digital_business',
                'priority' => 'Sedang',
                'minRl' => 3,
                'problem' => 'Pencatatan penjualan koperasi masih dicampur dengan catatan stok per petani sehingga margin tidak terpantau.',
                'current' => 'Pembukuan dicatat pada buku besar koperasi dan direkap bulanan.',
                'impact' => 'Anggota koperasi tidak menerima laporan penjualan cepat dan penetapan harga jual kurang berbasis data.',
                'outcome' => 'Rekap penjualan harian per petani dan margin sederhana dapat dilihat tanpa istilah akuntansi rumit.',
                'capabilities' => ['catatan penjualan harian', 'rekap per petani', 'perhitungan margin sederhana'],
                'technologies' => ['Web', 'Analitik Data'],
                'target' => 'Pengurus koperasi desa dan petani gula semut',
                'timeline' => '1 semester pendampingan',
            ],
            [
                'organization' => 1,
                'title' => 'Pemantauan Kualitas Air Kolam Budidaya',
                'category' => 'iot_engineering',
                'priority' => 'Sedang',
                'minRl' => 3,
                'problem' => 'Pemilik kolam mengetahui kualitas air memburuk setelah ikan mulai sakit.',
                'current' => 'Pemeriksaan kualitas air dilakukan manual dan tidak rutin.',
                'impact' => 'Kerugian panen berkala karena kualitas air memburuk tanpa peringatan dini.',
                'outcome' => 'Panel indikator sederhana dan catatan harian pemantauan pH dan kekeruhan air.',
                'capabilities' => ['pengukuran pH', 'pengukuran kekeruhan', 'indikator ambang batas'],
                'technologies' => ['IoT', 'Sensor'],
                'target' => 'Pembudidaya ikan skala kecil dan kelompok tani desa',
                'timeline' => '3 bulan uji lapangan',
            ],
        ];

        foreach ($needSeeds as $seed) {
            $organization = $partnerRecords[$seed['organization']];
            $creator = $organization->representatives()->first()?->user_id;

            $need = PartnerNeed::updateOrCreate(
                ['partner_organization_id' => $organization->id, 'title' => $seed['title']],
                [
                    'created_by' => $creator,
                    'problem_statement' => $seed['problem'],
                    'current_condition' => $seed['current'],
                    'business_impact' => $seed['impact'],
                    'expected_outcome' => $seed['outcome'],
                    'category_id' => $seed['category'],
                    'target_users' => $seed['target'],
                    'priority' => $seed['priority'],
                    'estimated_timeline' => $seed['timeline'],
                    'min_readiness_level' => $seed['minRl'],
                    'collaboration_readiness' => 'Siap menyediakan data contoh non-rahasia dan sesi uji coba berkala didampingi sekolah (data demo).',
                    'status' => NeedStatus::Published->value,
                    'published_at' => now()->subDays(rand(1, 15)),
                    'is_demo_sample' => true,
                ],
            );

            $need->capabilities()->delete();
            foreach ($seed['capabilities'] as $capability) {
                $need->capabilities()->create(['capability' => $capability]);
            }

            $need->technologies()->delete();
            foreach ($seed['technologies'] as $technology) {
                $need->technologies()->create(['technology' => $technology]);
            }
        }
    }
}