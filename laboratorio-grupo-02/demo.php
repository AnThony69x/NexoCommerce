<?php

declare(strict_types=1);

use Illuminate\Contracts\Http\Kernel;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Event;

require __DIR__.'/bootstrap.php';

function comprobar(bool $condicion, string $mensaje): void
{
    if (! $condicion) {
        throw new RuntimeException($mensaje);
    }
}

function enviarSolicitud(Kernel $kernel, array $datos): array
{
    $request = Request::create('/api/solicitudes', 'POST', [], [], [], [
        'CONTENT_TYPE' => 'application/json',
        'HTTP_ACCEPT' => 'application/json',
    ], json_encode($datos, JSON_THROW_ON_ERROR));
    $response = $kernel->handle($request);
    $kernel->terminate($request, $response);

    return ['http' => $response->getStatusCode(), 'datos' => json_decode($response->getContent(), true, 512, JSON_THROW_ON_ERROR)];
}

$directorio = sys_get_temp_dir().'/is803-grupo02-'.bin2hex(random_bytes(8));
$app = crearLaboratorio($directorio);
$kernel = $app->make(Kernel::class);
$kernel->bootstrap();

$observador = DB::connection('observador');
$trazas = [];
Event::listen(SolicitudCreada::class, function (SolicitudCreada $evento) use ($observador, &$trazas): void {
    $fila = $observador->table('solicitudes')->find($evento->solicitud_id);
    comprobar($fila !== null, 'El evento llegó antes del commit.');
    comprobar($fila->fecha === $evento->fecha, 'La fecha del evento difiere de la fila guardada.');
    $trazas[$evento->correlation_id] = [
        'evento' => get_object_vars($evento),
        'fila_visible_en_otra_conexion' => $fila,
        'nivel_transaccion_al_recibir' => DB::connection()->transactionLevel(),
    ];
});

$evidencia = [];
foreach (['Actualizar horario de tutorías', 'Solicitar acceso al laboratorio'] as $asunto) {
    $respuesta = enviarSolicitud($kernel, ['asunto' => $asunto]);
    comprobar($respuesta['http'] === 201, 'La creación no devolvió HTTP 201.');
    $correlacion = $respuesta['datos']['correlation_id'];
    comprobar(isset($trazas[$correlacion]), 'No se observó el evento publicado.');
    $traza = $trazas[$correlacion];
    $auditoria = $observador->table('auditorias')->where('correlation_id', $correlacion)->first();
    $aviso = $observador->table('notificaciones_simuladas')->where('correlation_id', $correlacion)->first();
    comprobar($traza['nivel_transaccion_al_recibir'] === 0, 'La transacción seguía abierta.');
    comprobar($traza['evento'] === $respuesta['datos'], 'El evento difiere de la respuesta.');
    comprobar($traza['fila_visible_en_otra_conexion']->asunto === $asunto, 'La fila no contiene el asunto enviado.');
    comprobar($auditoria !== null && $aviso !== null, 'Falta una reacción para esta correlación.');
    foreach ([$auditoria, $aviso] as $reaccion) {
        comprobar($reaccion->solicitud_id === $respuesta['datos']['solicitud_id'], 'La reacción apunta a otra solicitud.');
        comprobar($reaccion->fecha === $respuesta['datos']['fecha'], 'La reacción contiene otra fecha.');
    }
    $evidencia[] = [
        'http' => $respuesta['http'],
        ...$traza,
        'auditoria' => $auditoria,
        'notificacion_simulada' => $aviso,
    ];
}

$principal = DB::connection();
$principal->beginTransaction();
try {
    $revertida = enviarSolicitud($kernel, ['asunto' => 'Prueba de reversión']);
    comprobar($revertida['http'] === 201, 'No se pudo preparar la reversión controlada.');
    $id = $revertida['datos']['solicitud_id'];
    $correlacion = $revertida['datos']['correlation_id'];
    comprobar($principal->table('solicitudes')->find($id) !== null, 'No se insertó la fila en la transacción.');
    comprobar($observador->table('solicitudes')->find($id) === null, 'La fila no confirmada era visible.');
    comprobar(! isset($trazas[$correlacion]), 'El evento se emitió antes de confirmar la transacción externa.');
} finally {
    $principal->rollBack();
}

$reversion = [
    'solicitud_id' => $id,
    'correlation_id' => $correlacion,
    'fila_confirmada' => $observador->table('solicitudes')->where('id', $id)->exists(),
    'evento_emitido' => isset($trazas[$correlacion]),
    'auditorias' => $observador->table('auditorias')->where('correlation_id', $correlacion)->count(),
    'notificaciones' => $observador->table('notificaciones_simuladas')->where('correlation_id', $correlacion)->count(),
];
comprobar(! $reversion['fila_confirmada'] && ! $reversion['evento_emitido']
    && $reversion['auditorias'] === 0 && $reversion['notificaciones'] === 0, 'Se produjeron efectos tras revertir.');
comprobar(count($trazas) === 2, 'Se esperaban dos eventos con correlaciones distintas.');

echo json_encode([
    'laravel' => $app->version(),
    'solicitudes' => $evidencia,
    'control_reversion' => $reversion,
], JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR).PHP_EOL;
