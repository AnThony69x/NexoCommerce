<?php

declare(strict_types=1);

namespace Tests\Feature;

use Tests\TestCase;

final class SaludApiTest extends TestCase
{
    public function test_health_devuelve_ok(): void
    {
        $this->getJson('/api/health')
            ->assertOk()
            ->assertExactJson(['status' => 'down']);
    }
}
