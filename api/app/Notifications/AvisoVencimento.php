<?php

namespace App\Notifications;

use App\Services\Produto;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;
use Illuminate\Support\Carbon;

/**
 * E-mail ao dono avisando que a mensalidade do cliente (barbearia, espaço...) está vencendo ou venceu.
 * Os dados vêm da API de administrador do produto: da lista (avisos automáticos) ou do detalhe do cliente
 * (reenvio da cobrança pelo portal, que traz também a próxima fatura com o valor).
 */
class AvisoVencimento extends Notification
{
    public function __construct(private Produto $produto, private array $cliente) {}

    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $acesso = $this->cliente['acesso'];
        $dias = (int) $acesso['dias_restantes'];
        $vence = Carbon::parse($acesso['vence_em'])->format('d/m/Y');
        $quem = $this->quem();
        $empresa = config('vencimento.empresa');
        $faturas = $this->produto->painelUrl().'/assinatura';
        $nome = $this->cliente['dono']['nome'] ?? '';

        $mensagem = (new MailMessage)->greeting($nome ? "Olá, {$nome}!" : 'Olá!');

        if ($dias > 0) {
            $mensagem
                ->subject($dias === 1 ? "A mensalidade {$quem} vence amanhã" : "A mensalidade {$quem} vence em {$dias} dias")
                ->line("O plano {$quem} vai até {$vence}.");
            $this->linhaFatura($mensagem);

            return $mensagem
                ->line('Para não ter a agenda interrompida, pague a próxima fatura por Pix pelo painel antes do vencimento.')
                ->action('Ver minhas faturas', $faturas)
                ->line('Se você já pagou, desconsidere este aviso.');
        }

        $bloqueia = filled($acesso['bloqueia_em'] ?? null) ? Carbon::parse($acesso['bloqueia_em'])->startOfDay() : null;

        $mensagem
            ->subject($dias === 0 ? "A mensalidade {$quem} vence hoje" : "A mensalidade {$quem} venceu")
            ->line($dias === 0 ? "O plano {$quem} vence hoje, {$vence}." : "O plano {$quem} venceu em {$vence}.");
        $this->linhaFatura($mensagem);

        return $mensagem
            ->line(match (true) {
                $bloqueia === null => 'Depois da carência, o painel e o agendamento online ficam bloqueados até a renovação.',
                $bloqueia->isPast() && ! $bloqueia->isToday() => "Desde {$bloqueia->format('d/m/Y')}, o painel e o agendamento online estão bloqueados até a renovação.",
                default => "O sistema continua funcionando até {$bloqueia->format('d/m/Y')}. Depois disso, o painel e o agendamento online ficam bloqueados até a renovação.",
            })
            ->line("Para renovar, pague a fatura por Pix pelo painel ou fale com a {$empresa}. Nenhum dado é apagado.")
            ->action('Ver minhas faturas', $faturas);
    }

    /** Valor da fatura em aberto, quando o portal buscou o detalhe do cliente. */
    private function linhaFatura(MailMessage $mensagem): void
    {
        $fatura = $this->cliente['proxima_fatura'] ?? null;
        if (! $fatura || blank($fatura['total'] ?? null)) {
            return;
        }

        $total = 'R$ '.number_format((float) $fatura['total'], 2, ',', '.');
        $periodo = filled($fatura['periodo_rotulo'] ?? null) ? " ({$fatura['periodo_rotulo']})" : '';
        $mensagem->line("Valor da fatura: **{$total}**{$periodo}, por Pix pelo painel.");
    }

    /** "da barbearia Studio X", "do espaço Zen". */
    private function quem(): string
    {
        $artigo = ($this->produto->cliente['feminino'] ?? false) ? 'da' : 'do';
        $singular = $this->produto->cliente['singular'] ?? 'cliente';

        return "{$artigo} {$singular} {$this->cliente['nome']}";
    }
}
