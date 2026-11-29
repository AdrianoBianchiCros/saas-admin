<?php

namespace Tests\Feature;

use App\Models\Administrador;
use App\Notifications\RedefinirSenha;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class SenhaTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Notification::fake();
        config(['app.painel_url' => 'https://app.rossum.com.br/saas/admin']);
    }

    private function admin(array $dados = []): Administrador
    {
        return Administrador::create($dados + ['nome' => 'Adriano', 'email' => 'admin@exemplo.test', 'password' => 'segredo123', 'ativo' => true]);
    }

    public function test_esqueci_a_senha_envia_link_para_o_portal_e_redefine(): void
    {
        $admin = $this->admin();
        $admin->createToken('admin');

        $this->postJson('/api/auth/esqueci-senha', ['email' => 'admin@exemplo.test'])->assertOk();

        $token = null;
        Notification::assertSentTo($admin, RedefinirSenha::class, function (RedefinirSenha $n) use ($admin, &$token) {
            $url = $n->toMail($admin)->actionUrl;
            parse_str(parse_url($url, PHP_URL_QUERY), $query);
            $token = $query['token'];

            return str_starts_with($url, 'https://app.rossum.com.br/saas/admin/redefinir-senha?')
                && $query['email'] === 'admin@exemplo.test';
        });

        $this->postJson('/api/auth/redefinir-senha', [
            'token' => $token,
            'email' => 'admin@exemplo.test',
            'password' => 'novaSenha123',
            'password_confirmation' => 'novaSenha123',
        ])->assertOk();

        $this->assertTrue(Hash::check('novaSenha123', $admin->fresh()->password));
        $this->assertSame(0, $admin->tokens()->count());
        $this->postJson('/api/auth/login', ['email' => 'admin@exemplo.test', 'password' => 'novaSenha123'])->assertOk();

        // O link só vale uma vez.
        $this->postJson('/api/auth/redefinir-senha', [
            'token' => $token,
            'email' => 'admin@exemplo.test',
            'password' => 'outraSenha123',
            'password_confirmation' => 'outraSenha123',
        ])->assertUnprocessable()->assertJsonValidationErrors(['token']);
    }

    public function test_nao_revela_se_o_email_e_de_um_administrador(): void
    {
        $this->admin(['email' => 'inativo@exemplo.test', 'ativo' => false]);

        foreach (['ninguem@exemplo.test', 'inativo@exemplo.test'] as $email) {
            $this->postJson('/api/auth/esqueci-senha', ['email' => $email])->assertOk();
        }

        Notification::assertNothingSent();
    }

    public function test_pede_para_aguardar_entre_pedidos_e_valida_a_senha(): void
    {
        $this->admin();

        $this->postJson('/api/auth/esqueci-senha', ['email' => 'admin@exemplo.test'])->assertOk();
        $this->postJson('/api/auth/esqueci-senha', ['email' => 'admin@exemplo.test'])
            ->assertUnprocessable()->assertJsonValidationErrors(['email']);

        $this->postJson('/api/auth/redefinir-senha', [
            'token' => 'qualquer',
            'email' => 'admin@exemplo.test',
            'password' => '123',
            'password_confirmation' => '123',
        ])->assertUnprocessable()->assertJsonValidationErrors(['password']);
    }

    public function test_falha_no_envio_do_email_responde_503(): void
    {
        $this->admin();
        Notification::shouldReceive('send')->andThrow(new \RuntimeException('535 authentication failed'));

        $this->postJson('/api/auth/esqueci-senha', ['email' => 'admin@exemplo.test'])->assertStatus(503);
    }
}
