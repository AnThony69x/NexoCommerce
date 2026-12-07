<?php

declare(strict_types=1);

use App\Dominio\Notificaciones\Eventos\EstadoPedidoCambiado;
use App\Infraestructura\Persistencia\Eloquent\Modelos\DetalleModelo;
use App\Infraestructura\Persistencia\Eloquent\Modelos\NotificacionModelo;
use App\Infraestructura\Persistencia\Eloquent\Modelos\ProductoModelo;
use App\Infraestructura\Persistencia\Eloquent\Modelos\UsuarioModelo;
use Database\Seeders\RolesSeeder;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Event;
use Tests\TestCase;

final class EvidenciaPedidoTest extends TestCase
{
    use DatabaseTransactions;

    public function test_cambio_a_preparacion_emite_evento_y_avisa_al_cliente(): void
    {
        $this->seed(RolesSeeder::class);
        $cliente = UsuarioModelo::factory()->verificado()->create();
        $admin = UsuarioModelo::factory()->admin()->create();
        $this->autenticar($cliente);

        $producto = ProductoModelo::factory()->create(['tipo' => 'DETALLE', 'precio_base' => '5.00']);
        DetalleModelo::factory()->create(['producto_id' => $producto->id, 'stock' => 3]);
        $this->postJson('/api/v1/carrito/items', ['producto_id' => $producto->id, 'cantidad' => 1])->assertCreated();
        $pedidoId = $this->postJson('/api/v1/pedidos', [
            'fecha_entrega' => now()->addDay()->toDateString(),
            'total_esperado' => '5.00',
        ])->assertCreated()->json('data.id');
        $pagoId = $this->postJson('/api/v1/pagos', [
            'pedido_id' => $pedidoId,
            'metodo' => 'PASARELA',
            'monto' => '5.00',
            'referencia_pasarela' => 'REF-EVIDENCIA-34',
        ])->assertCreated()->json('data.id');

        $this->autenticar($admin);
        $this->patchJson("/api/v1/admin/pagos/{$pagoId}/verificar", ['estado' => 'APROBADO'])->assertOk();
        $anterior = $this->getJson("/api/v1/pedidos/{$pedidoId}")->assertOk()->json('data.estado');
        $avisos = NotificacionModelo::where('pedido_id', $pedidoId)
            ->where('usuario_id', $cliente->id)->where('tipo', 'PEDIDO_EN_PREPARACION');
        $this->assertSame('PENDIENTE', $anterior);
        $this->assertSame(0, $avisos->count());

        $eventos = [];
        Event::listen(EstadoPedidoCambiado::class, static function (EstadoPedidoCambiado $evento) use (&$eventos): void {
            $eventos[] = get_object_vars($evento);
        });

        $ruta = "/api/v1/admin/pedidos/{$pedidoId}/estado";
        $cuerpo = ['estado' => 'EN_PREPARACION'];
        $this->patchJson($ruta, $cuerpo)->assertOk()->assertJsonPath('data.estado', 'EN_PREPARACION');
        $this->assertSame([['pedidoId' => $pedidoId, 'usuarioId' => $cliente->id, ...$cuerpo]], $eventos);
        $this->assertSame(1, $avisos->count());
        $aviso = $avisos->firstOrFail();

        $this->autenticar($cliente);
        $listado = $this->getJson('/api/v1/notificaciones')->assertOk()->json('data');
        $reaccion = collect($listado)->firstWhere('id', $aviso->id);
        $this->assertNotNull($reaccion);
        $this->assertFalse($reaccion['leida']);

        fwrite(STDOUT, PHP_EOL.json_encode([
            'antes' => ['pedido_id' => $pedidoId, 'estado' => $anterior, 'avisos_de_este_tipo' => 0],
            'operacion' => ['ruta' => $ruta, 'cuerpo' => $cuerpo, 'http' => 200],
            'evento' => $eventos[0],
            'notificacion_del_cliente' => $reaccion,
        ], JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR).PHP_EOL);
    }

    private function autenticar(UsuarioModelo $usuario): void
    {
        Auth::forgetGuards();
        $this->withToken($usuario->createToken('evidencia-3.4')->plainTextToken);
    }
}
