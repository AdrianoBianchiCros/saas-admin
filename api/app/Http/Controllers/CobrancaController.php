<?php

namespace App\Http\Controllers;

use App\Models\Registro;
use App\Notifications\AvisoVencimento;
use App\Services\Produto;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Notification;
use Illuminate\Validation\ValidationException;

/**
 * Reenvio, pelo portal, do e-mail de cobrança ao dono de um cliente (o mesmo dos avisos automáticos
 * de vencimento, com o valor da fatura em aberto).
 */
class CobrancaController extends Controller
{
    public function reenviar(Request $request, string $produto, int $id): JsonResponse
    {
        $sistema = Produto::encontrar($produto);
        abort_if(! $sistema, 404, 'Produto não encontrado.');

        $cliente = $sistema->cliente($id);
        $email = $cliente['dono']['email'] ?? null;

        $motivo = match (true) {
            blank($email) => 'Este cliente não tem dono com e-mail cadastrado.',
            (bool) ($cliente['divulgacao'] ?? false) => 'Plano Divulgação não tem mensalidade para cobrar.',
            blank($cliente['acesso']['vence_em'] ?? null) => 'Este cliente não tem data de vencimento.',
            default => null,
        };
        if ($motivo) {
            throw ValidationException::withMessages(['cobranca' => $motivo]);
        }

        try {
            $nome = $cliente['dono']['nome'] ?? null;
            Notification::route('mail', $nome ? [$email => $nome] : $email)->notifyNow(new AvisoVencimento($sistema, $cliente));
        } catch (\Throwable $e) {
            report($e); // ex.: o servidor de e-mail recusou o login (SMTP 535)

            return response()->json(['message' => 'Não foi possível enviar o e-mail agora. Tente novamente em alguns minutos.'], 503);
        }

        Registro::create([
            'administrador_id' => $request->user()->id,
            'produto' => $sistema->chave,
            'metodo' => 'POST',
            'caminho' => "{$sistema->recurso}/{$id}/reenviar-cobranca",
            'status' => 200,
        ]);

        return response()->json(['message' => "E-mail de cobrança enviado para {$email}."]);
    }
}
