<?php

declare(strict_types=1);

namespace Tests\Feature;

use Tests\TestCase;

final class SaludApiTest extends TestCase
{
    public function test_health_devuelve_ok(): void
    {
        config(['app.instance_id' => 'api-test']);
        $correlacion = '550e8400-e29b-41d4-a716-446655440000';

        $this->getJson('/api/health', ['X-Correlation-ID' => $correlacion])
            ->assertOk()
            ->assertExactJson(['status' => 'ok', 'instance_id' => 'api-test'])
            ->assertHeader('X-Correlation-ID', $correlacion)
            ->assertHeader('X-Instance-ID', 'api-test');
    }
}
