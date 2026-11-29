<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

/**
 * Aviso de vencimento já enviado ao dono de um cliente de um produto (evita repetir o mesmo aviso).
 */
#[Fillable(['produto', 'cliente_id', 'vence_em', 'dias', 'email'])]
class AvisoVencimento extends Model
{
    const UPDATED_AT = null;

    protected $table = 'avisos_vencimento';

    // vence_em fica como texto (AAAA-MM-DD), igual vem da API do produto, para o firstOrCreate achar o aviso.
    protected function casts(): array
    {
        return [
            'dias' => 'integer',
        ];
    }
}
