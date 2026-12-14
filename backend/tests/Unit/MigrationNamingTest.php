<?php

namespace Tests\Unit;

use PHPUnit\Framework\Attributes\Test;
use PHPUnit\Framework\TestCase;

class MigrationNamingTest extends TestCase
{
    #[Test]
    public function collaboration_history_compound_index_name_fits_mysql_identifier_limit(): void
    {
        $migration = file_get_contents(__DIR__.'/../../database/migrations/2026_12_14_100800_create_collaboration_tables.php');
        self::assertStringContainsString("index(['collaboration_request_id', 'occurred_at'], 'collab_history_request_time_idx')", $migration);
        self::assertStringContainsString("constrained('collaboration_consents', 'id', 'consent_perm_consent_fk')", $migration);
    }
}
