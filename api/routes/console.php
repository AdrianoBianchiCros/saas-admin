<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

// Na HostGator um cron só roda "php artisan schedule:run" a cada minuto em todas as pastas de /saas (veja o README).
// Avisos de vencimento da mensalidade dos clientes de todos os produtos: de hora em hora no horário comercial,
// para tentar de novo se um produto ou o e-mail falhar; cada aviso sai uma vez só.
Schedule::command('avisos:vencimento')->hourlyAt(0)->between('9:00', '20:00')->timezone('America/Sao_Paulo')->withoutOverlapping();
