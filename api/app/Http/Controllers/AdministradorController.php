<?php

namespace App\Http\Controllers;

use App\Models\Administrador;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;

/**
 * Administradores do portal: lista, cadastro de um novo e desativar/reativar.
 * Todo administrador ativo pode gerenciar os outros, mas não desativa a si mesmo.
 */
class AdministradorController extends Controller
{
    public function index(): JsonResponse
    {
        $administradores = Administrador::orderBy('nome')->get()->map(fn (Administrador $a) => $this->dados($a));

        return response()->json(['administradores' => $administradores]);
    }

    public function store(Request $request): JsonResponse
    {
        $dados = $request->validate([
            'nome' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', Rule::unique('administradores', 'email')],
            'password' => ['required', Password::min(8)->letters()->numbers()],
        ], [
            'email.unique' => 'Já existe um administrador com este e-mail.',
        ], ['email' => 'e-mail', 'password' => 'senha']);

        $admin = Administrador::create($dados + ['ativo' => true]);

        return response()->json(['administrador' => $this->dados($admin)], 201);
    }

    /** Desativa (encerra as sessões dele) ou reativa um administrador. */
    public function update(Request $request, Administrador $administrador): JsonResponse
    {
        $dados = $request->validate(['ativo' => ['required', 'boolean']]);

        if (! $dados['ativo'] && $administrador->is($request->user())) {
            throw ValidationException::withMessages(['ativo' => 'Você não pode desativar o seu próprio acesso.']);
        }

        $administrador->forceFill(['ativo' => $dados['ativo']])->save();
        if (! $dados['ativo']) {
            $administrador->tokens()->delete();
        }

        return response()->json(['administrador' => $this->dados($administrador)]);
    }

    private function dados(Administrador $admin): array
    {
        return $admin->only(['id', 'nome', 'email', 'ativo']) + [
            'duas_etapas' => $admin->usaDuasEtapas(),
            'criado_em' => $admin->created_at?->toDateString(),
        ];
    }
}
