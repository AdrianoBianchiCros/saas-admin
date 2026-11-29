<?php

namespace Tests\Feature;

use App\Models\Administrador;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdministradoresTest extends TestCase
{
    use RefreshDatabase;

    private function admin(array $dados = []): Administrador
    {
        return Administrador::create($dados + ['nome' => 'Adriano', 'email' => 'admin@exemplo.test', 'password' => 'segredo123', 'ativo' => true]);
    }

    public function test_troca_nome_e_email_da_propria_conta_com_a_senha_atual(): void
    {
        $admin = $this->admin();
        $this->admin(['nome' => 'Outro', 'email' => 'outro@exemplo.test']);
        Sanctum::actingAs($admin);

        $this->putJson('/api/auth/conta', ['nome' => 'Adriano B.', 'email' => 'novo@exemplo.test', 'senha' => 'errada1'])
            ->assertUnprocessable()->assertJsonValidationErrors(['senha']);
        $this->putJson('/api/auth/conta', ['nome' => 'Adriano B.', 'email' => 'outro@exemplo.test', 'senha' => 'segredo123'])
            ->assertUnprocessable()->assertJsonValidationErrors(['email']);

        $this->putJson('/api/auth/conta', ['nome' => 'Adriano B.', 'email' => 'novo@exemplo.test', 'senha' => 'segredo123'])
            ->assertOk()->assertJsonPath('admin.email', 'novo@exemplo.test')->assertJsonPath('admin.nome', 'Adriano B.');

        // Mesmo e-mail de antes também vale (só trocar o nome).
        $this->putJson('/api/auth/conta', ['nome' => 'Adriano', 'email' => 'novo@exemplo.test', 'senha' => 'segredo123'])->assertOk();

        $this->postJson('/api/auth/login', ['email' => 'novo@exemplo.test', 'password' => 'segredo123'])->assertOk();
    }

    public function test_lista_e_cadastra_administrador_que_ja_consegue_entrar(): void
    {
        Sanctum::actingAs($this->admin());

        $this->postJson('/api/administradores', ['nome' => 'Maria', 'email' => 'admin@exemplo.test', 'password' => 'senha1234'])
            ->assertUnprocessable()->assertJsonValidationErrors(['email']);
        $this->postJson('/api/administradores', ['nome' => 'Maria', 'email' => 'maria@exemplo.test', 'password' => '123'])
            ->assertUnprocessable()->assertJsonValidationErrors(['password']);

        $this->postJson('/api/administradores', ['nome' => 'Maria', 'email' => 'maria@exemplo.test', 'password' => 'senha1234'])
            ->assertCreated()->assertJsonPath('administrador.ativo', true);

        $this->getJson('/api/administradores')->assertOk()
            ->assertJsonCount(2, 'administradores')
            ->assertJsonPath('administradores.1.email', 'maria@exemplo.test')
            ->assertJsonMissingPath('administradores.0.password');

        $this->postJson('/api/auth/login', ['email' => 'maria@exemplo.test', 'password' => 'senha1234'])->assertOk();
    }

    public function test_desativa_e_reativa_outro_administrador_mas_nao_a_si_mesmo(): void
    {
        $eu = $this->admin();
        $maria = $this->admin(['nome' => 'Maria', 'email' => 'maria@exemplo.test']);
        $maria->createToken('admin');
        Sanctum::actingAs($eu);

        $this->patchJson("/api/administradores/{$eu->id}", ['ativo' => false])
            ->assertUnprocessable()->assertJsonValidationErrors(['ativo']);

        $this->patchJson("/api/administradores/{$maria->id}", ['ativo' => false])->assertOk();
        $this->assertFalse($maria->fresh()->ativo);
        $this->assertSame(0, $maria->tokens()->count());
        $this->postJson('/api/auth/login', ['email' => 'maria@exemplo.test', 'password' => 'segredo123'])->assertUnprocessable();

        $this->patchJson("/api/administradores/{$maria->id}", ['ativo' => true])->assertOk();
        $this->postJson('/api/auth/login', ['email' => 'maria@exemplo.test', 'password' => 'segredo123'])->assertOk();
    }

    public function test_sem_login_nao_acessa(): void
    {
        $this->getJson('/api/administradores')->assertUnauthorized();
        $this->putJson('/api/auth/conta', [])->assertUnauthorized();
    }
}
