<?php

namespace Tests\Feature;

use App\Notifications\AvisoVencimento;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class AvisoVencimentoTest extends TestCase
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
            'massagista' => [
                'nome' => 'Massagistas', 'url' => 'https://exemplo.test/saas/massagista', 'email' => 'portal@exemplo.test', 'senha' => 'servico456',
                'recurso' => 'espacos', 'item' => 'espaco', 'cliente' => ['singular' => 'espaço', 'plural' => 'espaços', 'feminino' => false],
            ],
        ]]);
    }

    /** Cliente como a API de administrador do produto devolve na lista. */
    private function cliente(int $id, string $nome, ?int $dias, array $extra = []): array
    {
        return array_replace_recursive([
            'id' => $id,
            'nome' => $nome,
            'ativo' => true,
            'divulgacao' => false,
            'dono' => ['id' => $id, 'nome' => "Dono {$id}", 'email' => "dono{$id}@exemplo.test"],
            'acesso' => [
                'situacao' => 'em_dia',
                'vence_em' => $dias === null ? null : now()->addDays($dias)->toDateString(),
                'dias_restantes' => $dias,
                'bloqueia_em' => $dias === null ? null : now()->addDays($dias + 5)->toDateString(),
            ],
        ], $extra);
    }

    private function fakeProdutos(array $barbearias, array $espacos): void
    {
        Http::fake([
            '*/api/admin/auth/login' => Http::response(['token' => 'tok']),
            'exemplo.test/saas/barbearia/api/admin/barbearias' => Http::response(['barbearias' => $barbearias]),
            'exemplo.test/saas/massagista/api/admin/espacos' => Http::response(['espacos' => $espacos]),
        ]);
    }

    public function test_avisa_os_donos_de_todos_os_produtos_nos_dias_da_regra_uma_vez_so(): void
    {
        $this->fakeProdutos(
            [
                $this->cliente(1, 'Studio Corte', 15),
                $this->cliente(2, 'Navalha', 14),                                   // fora da regra
                $this->cliente(3, 'Desativada', 15, ['ativo' => false]),
                $this->cliente(4, 'Parceira', null, ['divulgacao' => true]),       // sem vencimento
                $this->cliente(5, 'Sem dono', 7, ['dono' => ['email' => null]]),
                $this->cliente(6, 'Vencida ontem', -1),
            ],
            [$this->cliente(10, 'Zen', 0)],
        );

        $this->artisan('avisos:vencimento')->expectsOutputToContain('3 aviso(s) enviado(s).')->assertSuccessful();

        $emails = [];
        Notification::assertSentOnDemand(AvisoVencimento::class, function (AvisoVencimento $n, array $canais, object $quem) use (&$emails) {
            $emails[] = array_key_first((array) $quem->routes['mail']);

            return true;
        });
        sort($emails);
        $this->assertSame(['dono10@exemplo.test', 'dono1@exemplo.test', 'dono6@exemplo.test'], $emails);
        $this->assertDatabaseCount('avisos_vencimento', 3);

        // Rodou de novo na hora seguinte: ninguém recebe o mesmo aviso duas vezes.
        $this->artisan('avisos:vencimento')->expectsOutputToContain('0 aviso(s) enviado(s).');
        Notification::assertSentOnDemandTimes(AvisoVencimento::class, 3);
    }

    public function test_texto_do_email_concorda_com_o_nicho_e_leva_para_as_faturas(): void
    {
        $this->fakeProdutos([$this->cliente(1, 'Studio Corte', 15)], [$this->cliente(10, 'Zen', 1)]);

        $this->artisan('avisos:vencimento')->assertSuccessful();

        $mensagens = [];
        Notification::assertSentOnDemand(AvisoVencimento::class, function (AvisoVencimento $n, array $canais, object $quem) use (&$mensagens) {
            $mensagens[] = $n->toMail($quem);

            return true;
        });
        $assuntos = collect($mensagens)->pluck('subject')->sort()->values()->all();

        $this->assertSame(['A mensalidade da barbearia Studio Corte vence em 15 dias', 'A mensalidade do espaço Zen vence amanhã'], $assuntos);
        $links = collect($mensagens)->pluck('actionUrl')->sort()->values()->all();
        $this->assertSame([
            'https://exemplo.test/saas/barbearia/painel/assinatura',
            'https://exemplo.test/saas/massagista/painel/assinatura',
        ], $links);
    }

    public function test_produto_fora_do_ar_nao_impede_os_outros(): void
    {
        Http::fake([
            '*/api/admin/auth/login' => Http::response(['token' => 'tok']),
            'exemplo.test/saas/barbearia/*' => Http::response(['message' => 'Erro'], 500),
            'exemplo.test/saas/massagista/api/admin/espacos' => Http::response(['espacos' => [$this->cliente(10, 'Zen', 3)]]),
        ]);

        $this->artisan('avisos:vencimento')->expectsOutputToContain('1 aviso(s) enviado(s). 1 falha(s)')->assertSuccessful();
    }

    public function test_falha_no_envio_libera_o_aviso_para_a_proxima_tentativa(): void
    {
        $this->fakeProdutos([$this->cliente(1, 'Studio Corte', 15)], []);
        Notification::shouldReceive('route')->andThrow(new \RuntimeException('535 authentication failed'));

        $this->artisan('avisos:vencimento')->expectsOutputToContain('0 aviso(s) enviado(s). 1 falha(s)');
        $this->assertDatabaseCount('avisos_vencimento', 0);
    }
}
