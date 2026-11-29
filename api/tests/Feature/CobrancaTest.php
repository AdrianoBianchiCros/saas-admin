<?php

namespace Tests\Feature;

use App\Models\Administrador;
use App\Models\Registro;
use App\Notifications\AvisoVencimento;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Notification;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class CobrancaTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Notification::fake();

        config(['produtos' => [
            'barbearia' => [
                'nome' => 'Barbearias', 'url' => 'https://exemplo.test/saas/barbearia', 'email' => 'portal@exemplo.test', 'senha' => 'servico123',
                'recurso' => 'barbearias', 'item' => 'barbearia', 'cliente' => ['singular' => 'barbearia', 'plural' => 'barbearias', 'feminino' => true],
            ],
        ]]);

        Sanctum::actingAs(Administrador::create(['nome' => 'Adriano', 'email' => 'admin@exemplo.test', 'password' => 'segredo123', 'ativo' => true]));
    }

    /** Detalhe do cliente como a API de administrador do produto devolve. */
    private function detalhe(int $dias, array $extra = []): array
    {
        return array_replace_recursive([
            'id' => 7,
            'nome' => 'Studio Corte',
            'ativo' => true,
            'divulgacao' => false,
            'dono' => ['id' => 1, 'nome' => 'Carlos', 'email' => 'carlos@exemplo.test'],
            'acesso' => [
                'situacao' => 'vencida',
                'vence_em' => now()->addDays($dias)->toDateString(),
                'dias_restantes' => $dias,
                'bloqueia_em' => now()->addDays($dias + 5)->toDateString(),
            ],
            'proxima_fatura' => ['id' => 3, 'total' => '89.90', 'periodo_rotulo' => 'Mensal', 'vencimento' => now()->addDays($dias)->toDateString()],
        ], $extra);
    }

    private function fakeDetalhe(array $detalhe): void
    {
        Http::fake([
            '*/api/admin/auth/login' => Http::response(['token' => 'tok']),
            'exemplo.test/saas/barbearia/api/admin/barbearias/7' => Http::response($detalhe),
            'exemplo.test/saas/barbearia/api/admin/barbearias/99' => Http::response(['message' => 'Não encontrado'], 404),
        ]);
    }

    public function test_reenvia_a_cobranca_com_o_valor_da_fatura_em_qualquer_dia(): void
    {
        $this->fakeDetalhe($this->detalhe(-10)); // vencida há 10 dias, já bloqueada (fora dos dias automáticos)

        $this->postJson('/api/cobrancas/barbearia/7')->assertOk()
            ->assertJsonPath('message', 'E-mail de cobrança enviado para carlos@exemplo.test.');

        Notification::assertSentOnDemand(AvisoVencimento::class, function (AvisoVencimento $n, array $canais, object $quem) {
            $email = $n->toMail($quem);
            $texto = implode(' ', $email->introLines).' '.implode(' ', $email->outroLines);

            return array_key_first((array) $quem->routes['mail']) === 'carlos@exemplo.test'
                && $email->subject === 'A mensalidade da barbearia Studio Corte venceu'
                && str_contains($texto, 'R$ 89,90')
                && str_contains($texto, 'estão bloqueados')
                && $email->actionUrl === 'https://exemplo.test/saas/barbearia/painel/assinatura';
        });
        $this->assertSame('barbearias/7/reenviar-cobranca', Registro::first()->caminho);
    }

    public function test_nao_envia_sem_email_do_dono_ou_no_plano_divulgacao(): void
    {
        $this->fakeDetalhe($this->detalhe(5, ['dono' => ['email' => null]]));
        $this->postJson('/api/cobrancas/barbearia/7')->assertUnprocessable()->assertJsonValidationErrors(['cobranca']);

        $this->fakeDetalhe($this->detalhe(5, ['divulgacao' => true]));
        $this->postJson('/api/cobrancas/barbearia/7')->assertUnprocessable()->assertJsonValidationErrors(['cobranca']);

        Notification::assertNothingSent();
    }

    public function test_cliente_ou_produto_inexistente(): void
    {
        $this->fakeDetalhe($this->detalhe(5));

        $this->postJson('/api/cobrancas/barbearia/99')->assertNotFound();
        $this->postJson('/api/cobrancas/clinica/7')->assertNotFound();
    }
}
