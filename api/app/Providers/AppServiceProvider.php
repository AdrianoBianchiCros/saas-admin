<?php

namespace App\Providers;

use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Str;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        // Limita tentativas de login por e-mail + IP para dificultar ataques de senha.
        RateLimiter::for('login', function (Request $request) {
            $chave = Str::lower((string) $request->input('email')).'|'.$request->ip();

            return Limit::perMinute(5)->by($chave)->response(fn () => response()->json([
                'message' => 'Muitas tentativas de login. Aguarde um minuto e tente novamente.',
            ], 429));
        });

        // Código do app autenticador: além das 5 tentativas por login, um teto por IP.
        RateLimiter::for('codigo', fn (Request $request) => Limit::perMinute(10)->by($request->ip())
            ->response(fn () => response()->json([
                'message' => 'Muitas tentativas de código. Aguarde um minuto e tente novamente.',
            ], 429)));

        // Esqueci a senha / redefinir: evita disparar e-mails em massa e testar links por força bruta.
        RateLimiter::for('senha', fn (Request $request) => Limit::perHour(10)->by($request->ip())
            ->response(fn () => response()->json([
                'message' => 'Muitas tentativas seguidas. Aguarde um pouco e tente novamente.',
            ], 429)));
    }
}
