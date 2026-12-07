<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use PDOException;

final class ObservabilidadController extends Controller
{
    public function health(Request $request): JsonResponse
    {
        return $this->responder($request, ['status' => 'ok'], 200);
    }

    public function ready(Request $request): JsonResponse
    {
        try {
            DB::selectOne('SELECT 1');
        } catch (PDOException) {
            return $this->responder($request, ['ready' => false], 503);
        }

        return $this->responder($request, ['ready' => true], 200);
    }

    private function responder(Request $request, array $datos, int $codigo): JsonResponse
    {
        $correlacion = $request->headers->get('X-Correlation-ID');
        if ($correlacion === null || ! Str::isUuid($correlacion)) {
            $correlacion = (string) Str::uuid();
        }

        $instancia = (string) config('app.instance_id', gethostname());
        Log::log($codigo === 200 ? 'info' : 'warning', 'observabilidad.sonda', [
            'correlation_id' => $correlacion,
            'instance_id' => $instancia,
            'ruta' => $request->getPathInfo(),
            'http' => $codigo,
            'fecha' => now()->toISOString(),
        ]);

        return response()->json([...$datos, 'instance_id' => $instancia], $codigo)
            ->header('X-Correlation-ID', $correlacion)
            ->header('X-Instance-ID', $instancia)
            ->header('Cache-Control', 'no-store');
    }
}
