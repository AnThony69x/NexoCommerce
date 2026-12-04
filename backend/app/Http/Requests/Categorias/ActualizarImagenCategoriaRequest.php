<?php

declare(strict_types=1);

namespace App\Http\Requests\Categorias;

use App\Dominio\Multimedia\Servicios\VisibilidadMultimedia;
use App\Infraestructura\Persistencia\Eloquent\Modelos\MultimediaModelo;
use Closure;
use Illuminate\Foundation\Http\FormRequest;

class ActualizarImagenCategoriaRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'imagen_id' => [
                'bail',
                'present',
                'nullable',
                'integer',
                static function (string $attribute, mixed $value, Closure $fail): void {
                    $imagen = MultimediaModelo::query()->where('activo', true)->find($value);
                    if ($imagen === null || ! str_starts_with($imagen->ruta_archivo, 'categorias/')
                        || ! VisibilidadMultimedia::rutaPublicaValida($imagen->ruta_archivo)
                        || ! in_array($imagen->tipo_mime, ['image/jpeg', 'image/png', 'image/webp'], true)) {
                        $fail('Selecciona una imagen activa subida para esta sección.');
                    }
                },
            ],
        ];
    }
}
