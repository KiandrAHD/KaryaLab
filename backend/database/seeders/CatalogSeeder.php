<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\SystemSetting;
use App\Models\Tag;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class CatalogSeeder extends Seeder
{
    public function run(): void
    {
        $categories = [
            ['software', 'Software & Aplikasi', 'Pengujian fitur inti, penanganan error, keamanan dasar, dan kemudahan pakai.'],
            ['ai_data', 'AI & Data', 'Kejelasan sumber data, metrik evaluasi, batasan akurasi, dan transparansi hasil.'],
            ['cybersecurity', 'Cybersecurity', 'Cakupan pengujian etis, dokumentasi temuan, dan langkah mitigasi yang aman.'],
            ['iot_engineering', 'IoT & Rekayasa', 'Bukti uji perangkat, keselamatan kelistrikan, dan keandalan pembacaan.'],
            ['multimedia_design', 'Multimedia & Desain', 'Kesesuaian pesan, konsistensi visual, hak pakai aset, dan kesiapan format cetak/digital.'],
            ['digital_business', 'Bisnis Digital & Kewirausahaan', 'Validasi kebutuhan pasar, perhitungan kelayakan sederhana, dan rencana eksekusi.'],
            ['social_env', 'Sosial & Lingkungan', 'Keterlibatan pihak terdampak, kejelasan manfaat sosial, dan keberlanjutan kegiatan.'],
        ];

        foreach ($categories as $position => [$id, $name, $focus]) {
            Category::updateOrCreate(['id' => $id], [
                'name' => $name,
                'curator_focus' => $focus,
                'requires_repository' => false,
                'position' => $position,
            ]);
        }

        foreach (['Web', 'Mobile', 'IoT', 'Machine Learning', 'Desain Grafis', 'Analitik Data', 'Kewirausahaan'] as $tag) {
            Tag::firstOrCreate(['name' => $tag]);
        }

        DB::table('readiness_rubrics')->updateOrInsert(
            ['version' => 'KL-RL-0.9'],
            ['is_active' => true, 'updated_at' => now(), 'created_at' => now()],
        );

        SystemSetting::setValue('match_weights', [
            'problemFit' => 35,
            'featureFit' => 25,
            'technologyFit' => 15,
            'readinessFit' => 15,
            'targetUserFit' => 10,
        ]);
    }
}
