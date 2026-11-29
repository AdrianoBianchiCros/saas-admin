<?php

namespace App\Notifications;

use App\Services\Produto;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;
use Illuminate\Support\Carbon;

/**
 * E-mail ao dono avisando que a mensalidade do cliente (barbearia, espaço...) está vencendo ou venceu.
 * Os dados vêm da lista de clientes da API de administrador do produto.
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
            return $mensagem
                ->subject($dias === 1 ? "A mensalidade {$quem} vence amanhã" : "A mensalidade {$quem} vence em {$dias} dias")
                ->line("O plano {$quem} vai até {$vence}.")
                ->line('Para não ter a agenda interrompida, pague a próxima fatura por Pix pelo painel antes do vencimento.')
                ->action('Ver minhas faturas', $faturas)
                ->line('Se você já pagou, desconsidere este aviso.');
        }

        $bloqueia = filled($acesso['bloqueia_em'] ?? null) ? Carbon::parse($acesso['bloqueia_em'])->format('d/m/Y') : null;

        return $mensagem
            ->subject($dias === 0 ? "A mensalidade {$quem} vence hoje" : "A mensalidade {$quem} venceu")
            ->line("O plano {$quem} vence em {$vence}.")
            ->line($bloqueia
                ? "O sistema continua funcionando até {$bloqueia}. Depois disso, o painel e o agendamento online ficam bloqueados até a renovação."
                : 'Depois da carência, o painel e o agendamento online ficam bloqueados até a renovação.')
            ->line("Para renovar, pague a fatura por Pix pelo painel ou fale com a {$empresa}. Nenhum dado é apagado.")
            ->action('Ver minhas faturas', $faturas);
    }

    /** "da barbearia Studio X", "do espaço Zen". */
    private function quem(): string
    {
        $artigo = ($this->produto->cliente['feminino'] ?? false) ? 'da' : 'do';
        $singular = $this->produto->cliente['singular'] ?? 'cliente';

        return "{$artigo} {$singular} {$this->cliente['nome']}";
    }
}
