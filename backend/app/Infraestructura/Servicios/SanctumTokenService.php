<?php

declare(strict_types=1);

namespace App\Infraestructura\Servicios;

use App\Aplicacion\Autenticacion\Contratos\TokenServiceInterface;
use App\Dominio\Autenticacion\Excepciones\UsuarioInactivoException;
use App\Infraestructura\Persistencia\Eloquent\Modelos\UsuarioModelo;
use Illuminate\Support\Facades\DB;

class SanctumTokenService implements TokenServiceInterface
{
    public function emitir(int $usuario_id, ?string $nombreDispositivo): string
    {
        return DB::transaction(function () use ($usuario_id, $nombreDispositivo): string {
            $modelo = UsuarioModelo::query()->lockForUpdate()->findOrFail($usuario_id);

            if (! $modelo->activo) {
                throw new UsuarioInactivoException;
            }

            return $modelo->createToken($nombreDispositivo ?? 'api')->plainTextToken;
        });
    }

    public function revocarTodos(int $usuario_id): void
    {
        /** @var UsuarioModelo $modelo */
        $modelo = UsuarioModelo::findOrFail($usuario_id);
        $modelo->tokens()->delete();
    }
}
