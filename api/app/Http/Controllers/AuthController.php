<?php

namespace App\Http\Controllers;

use App\Models\Administrador;
use App\Support\Totp;
use Illuminate\Contracts\Auth\PasswordBroker;
use Illuminate\Contracts\Encryption\DecryptException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password as SenhaBroker;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;

/**
 * Login do administrador no portal. Com a verificação em duas etapas ativada,
 * a senha certa não entra direto: devolve um desafio e o código do app completa o login.
 */
class AuthController extends Controller
{
    /** Tempo para digitar o código depois da senha. */
    private const MINUTOS_CODIGO = 5;

    /** Tentativas de código por login. */
    private const TENTATIVAS_CODIGO = 5;

    public function login(Request $request): JsonResponse
    {
        $dados = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ], [], ['password' => 'senha']);

        $admin = Administrador::where('email', $dados['email'])->first();

        if (! $admin || ! $admin->ativo || ! Hash::check($dados['password'], $admin->password)) {
            throw ValidationException::withMessages(['email' => 'E-mail ou senha inválidos.']);
        }

        if ($admin->usaDuasEtapas()) {
            $desafio = Crypt::encryptString(json_encode([
                'id' => $admin->id,
                'ate' => now()->addMinutes(self::MINUTOS_CODIGO)->timestamp,
            ]));

            return response()->json(['precisa_codigo' => true, 'desafio' => $desafio]);
        }

        return $this->entrar($admin);
    }

    /** Segunda etapa: o código de 6 dígitos do app autenticador. */
    public function codigo(Request $request): JsonResponse
    {
        $dados = $request->validate([
            'desafio' => ['required', 'string'],
            'codigo' => ['required', 'string'],
        ], [], ['codigo' => 'código']);

        $expirou = ValidationException::withMessages([
            'codigo' => 'Tempo esgotado ou tentativas demais. Entre com e-mail e senha de novo.',
        ]);

        try {
            $desafio = json_decode(Crypt::decryptString($dados['desafio']), true);
        } catch (DecryptException) {
            throw $expirou;
        }

        $chaveLimite = 'codigo-login:'.sha1($dados['desafio']);
        if (($desafio['ate'] ?? 0) < now()->timestamp || RateLimiter::tooManyAttempts($chaveLimite, self::TENTATIVAS_CODIGO)) {
            throw $expirou;
        }

        $admin = Administrador::find($desafio['id'] ?? 0);
        $passo = $admin?->ativo && $admin->usaDuasEtapas()
            ? Totp::verificar($admin->totp_chave, $dados['codigo'], $admin->totp_passo)
            : null;

        if ($passo === null) {
            RateLimiter::hit($chaveLimite, self::MINUTOS_CODIGO * 60);
            throw ValidationException::withMessages(['codigo' => 'Código inválido. Confira o app autenticador.']);
        }

        $admin->forceFill(['totp_passo' => $passo])->save();
        RateLimiter::clear($chaveLimite);

        return $this->entrar($admin);
    }

    /**
     * Envia o link de redefinição para o e-mail do administrador.
     * Responde igual exista ou não o e-mail: não revela quem administra a plataforma.
     */
    public function esqueciSenha(Request $request): JsonResponse
    {
        $dados = $request->validate(['email' => ['required', 'email']], [], ['email' => 'e-mail']);

        try {
            $status = SenhaBroker::sendResetLink(['email' => $dados['email'], 'ativo' => true]);
        } catch (\Throwable $e) {
            report($e); // ex.: o servidor de e-mail recusou o login (SMTP 535)

            return response()->json([
                'message' => 'Não foi possível enviar o e-mail agora. Tente novamente em alguns minutos.',
            ], 503);
        }

        if ($status === PasswordBroker::RESET_THROTTLED) {
            throw ValidationException::withMessages(['email' => 'Já enviamos um link há pouco. Aguarde um minuto para pedir outro.']);
        }

        return response()->json([
            'message' => 'Se o e-mail for de um administrador, enviamos um link para criar uma nova senha. Confira sua caixa de entrada e o spam.',
        ]);
    }

    /** Grava a nova senha a partir do link do e-mail e encerra as sessões abertas. */
    public function redefinirSenha(Request $request): JsonResponse
    {
        $dados = $request->validate([
            'token' => ['required', 'string'],
            'email' => ['required', 'email'],
            'password' => ['required', 'confirmed', Password::min(8)->letters()->numbers()],
        ], [], ['email' => 'e-mail', 'password' => 'senha']);

        $status = SenhaBroker::reset($dados + ['ativo' => true], function (Administrador $admin, string $senha) {
            $admin->forceFill(['password' => $senha])->save();
            $admin->tokens()->delete();
        });

        if ($status !== PasswordBroker::PASSWORD_RESET) {
            throw ValidationException::withMessages([
                'token' => 'Este link é inválido ou já expirou. Peça um novo em "Esqueci a senha".',
            ]);
        }

        return response()->json(['message' => 'Senha alterada. Entre com a nova senha.']);
    }

    public function eu(Request $request): JsonResponse
    {
        return response()->json(['admin' => $this->dados($request->user())]);
    }

    /** Troca o nome e o e-mail de acesso do administrador logado; pede a senha atual para confirmar. */
    public function atualizarConta(Request $request): JsonResponse
    {
        $admin = $request->user();
        $dados = $request->validate([
            'nome' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', Rule::unique('administradores', 'email')->ignore($admin->id)],
            'senha' => ['required', 'string'],
        ], [
            'email.unique' => 'Já existe um administrador com este e-mail.',
        ], ['email' => 'e-mail']);

        if (! Hash::check($dados['senha'], $admin->password)) {
            throw ValidationException::withMessages(['senha' => 'Senha incorreta.']);
        }

        $admin->update(['nome' => $dados['nome'], 'email' => $dados['email']]);

        return response()->json(['admin' => $this->dados($admin)]);
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json(['message' => 'Sessão encerrada.']);
    }

    private function entrar(Administrador $admin): JsonResponse
    {
        $token = $admin->createToken('admin')->plainTextToken;

        return response()->json(['token' => $token, 'admin' => $this->dados($admin)]);
    }

    private function dados(Administrador $admin): array
    {
        return $admin->only(['id', 'nome', 'email']) + ['duas_etapas' => $admin->usaDuasEtapas()];
    }
}
