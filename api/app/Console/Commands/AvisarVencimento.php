<?php

namespace App\Console\Commands;

use App\Models\AvisoVencimento as AvisoEnviado;
use App\Notifications\AvisoVencimento;
use App\Services\Produto;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Notification;

/**
 * Avisa por e-mail o dono de cada cliente, de todos os produtos, quando a mensalidade está para vencer
 * (dias em config/vencimento.php). Um produto novo em config/produtos.php entra sozinho.
 * Roda de hora em hora durante o dia (se um produto ou o e-mail falhar, tenta de novo); o mesmo aviso
 * não é enviado duas vezes.
 */
#[Signature('avisos:vencimento')]
#[Description('Envia por e-mail os avisos de vencimento da mensalidade dos clientes de todos os produtos')]
class AvisarVencimento extends Command
{
    public function handle(): int
    {
        $dias = config('vencimento.dias');
        $enviados = 0;
        $falhas = 0;

        foreach (Produto::todos() as $produto) {
            try {
                $clientes = $produto->clientes();
            } catch (\Throwable $e) {
                report($e); // produto fora do ar: os outros seguem
                $this->warn("{$produto->nome}: {$e->getMessage()}");
                $falhas++;

                continue;
            }

            foreach ($clientes as $cliente) {
                $acesso = $cliente['acesso'] ?? [];
                $email = $cliente['dono']['email'] ?? null;

                if (! ($cliente['ativo'] ?? false) || ($cliente['divulgacao'] ?? false) || blank($email)
                    || blank($acesso['vence_em'] ?? null) || ! in_array($acesso['dias_restantes'] ?? null, $dias, true)) {
                    continue;
                }

                $aviso = AvisoEnviado::firstOrCreate([
                    'produto' => $produto->chave,
                    'cliente_id' => $cliente['id'],
                    'vence_em' => $acesso['vence_em'],
                    'dias' => $acesso['dias_restantes'],
                ], ['email' => $email]);

                if (! $aviso->wasRecentlyCreated) {
                    continue; // já avisado hoje
                }

                try {
                    $nome = $cliente['dono']['nome'] ?? null;
                    Notification::route('mail', $nome ? [$email => $nome] : $email)
                        ->notify(new AvisoVencimento($produto, $cliente));
                    $enviados++;
                } catch (\Throwable $e) {
                    $aviso->delete(); // tenta de novo na próxima hora
                    report($e);
                    $falhas++;
                }
            }
        }

        $this->info("{$enviados} aviso(s) enviado(s).".($falhas ? " {$falhas} falha(s): veja o laravel.log." : ''));

        return self::SUCCESS;
    }
}
