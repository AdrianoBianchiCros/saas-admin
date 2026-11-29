<?php

namespace App\Notifications;

use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

/**
 * E-mail de "Esqueci a senha" do administrador, com o link para a tela de nova senha do portal.
 */
class RedefinirSenha extends Notification
{
    public function __construct(private string $token) {}

    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $link = rtrim(config('app.painel_url'), '/').'/redefinir-senha?'.http_build_query([
            'token' => $this->token,
            'email' => $notifiable->email,
        ]);
        $minutos = config('auth.passwords.users.expire');

        return (new MailMessage)
            ->subject('Redefinição de senha do portal')
            ->greeting("Olá, {$notifiable->nome}!")
            ->line('Recebemos um pedido para redefinir a senha do portal de administração.')
            ->action('Criar nova senha', $link)
            ->line("O link vale por {$minutos} minutos.")
            ->line('Se não foi você que pediu, ignore este e-mail: sua senha atual continua valendo.');
    }
}
