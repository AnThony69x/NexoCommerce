<?php

declare(strict_types=1);

use Illuminate\Database\Schema\Blueprint;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Bootstrap\LoadConfiguration;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

require __DIR__.'/../backend/vendor/autoload.php';

final readonly class SolicitudCreada
{
    public function __construct(
        public int $solicitud_id,
        public string $fecha,
        public string $correlation_id,
    ) {}
}

final class RegistrarAuditoria
{
    public function handle(SolicitudCreada $evento): void
    {
        DB::table('auditorias')->insert([
            ...get_object_vars($evento),
            'accion' => 'SOLICITUD_CREADA',
        ]);
    }
}

final class NotificarResponsable
{
    public function handle(SolicitudCreada $evento): void
    {
        DB::table('notificaciones_simuladas')->insert([
            ...get_object_vars($evento),
            'mensaje' => "Se recibió la solicitud #{$evento->solicitud_id}.",
        ]);
    }
}

function crearLaboratorio(string $directorio): Application
{
    $database = $directorio.'/laboratorio.sqlite';
    mkdir($directorio.'/bootstrap/cache', 0777, true);
    touch($database);

    $app = Application::configure(basePath: __DIR__)
        ->withEvents(discover: false)
        ->withRouting(using: function (): void {
            Route::post('/api/solicitudes', function (Request $request) {
                $datos = $request->validate(['asunto' => ['required', 'string', 'max:120']]);
                $conexion = DB::connection();

                $evento = $conexion->transaction(function () use ($conexion, $datos): SolicitudCreada {
                    $fecha = now()->toISOString();
                    $id = $conexion->table('solicitudes')->insertGetId(['asunto' => $datos['asunto'], 'fecha' => $fecha]);
                    $evento = new SolicitudCreada($id, $fecha, (string) Str::uuid());

                    $conexion->afterCommit(fn () => Event::dispatch($evento));

                    return $evento;
                });

                return response()->json(get_object_vars($evento), 201);
            });
        })
        ->create();

    $app->useBootstrapPath($directorio.'/bootstrap');
    $app->useStoragePath($directorio.'/storage');
    $app->afterBootstrapping(LoadConfiguration::class, function (Application $app) use ($database): void {
        $sqlite = ['driver' => 'sqlite', 'database' => $database, 'foreign_key_constraints' => true];
        $app['config']->set([
            'app.debug' => false,
            'database.default' => 'principal',
            'database.connections.principal' => $sqlite,
            'database.connections.observador' => $sqlite,
        ]);
    });

    $app->booted(function (): void {
        Schema::create('solicitudes', function (Blueprint $tabla): void {
            $tabla->id();
            $tabla->string('asunto', 120);
            $tabla->string('fecha');
        });

        foreach (['auditorias' => 'accion', 'notificaciones_simuladas' => 'mensaje'] as $nombre => $campo) {
            Schema::create($nombre, function (Blueprint $tabla) use ($campo): void {
                $tabla->id();
                $tabla->foreignId('solicitud_id')->constrained('solicitudes');
                $tabla->uuid('correlation_id')->unique();
                $tabla->string('fecha');
                $tabla->string($campo);
            });
        }

        Event::listen(SolicitudCreada::class, RegistrarAuditoria::class);
        Event::listen(SolicitudCreada::class, NotificarResponsable::class);
    });

    return $app;
}
