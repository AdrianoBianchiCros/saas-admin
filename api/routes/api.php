<?php

use App\Http\Controllers\AdministradorController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\CobrancaController;
use App\Http\Controllers\DuasEtapasController;
use App\Http\Controllers\ProdutoController;
use Illuminate\Support\Facades\Route;

Route::post('auth/login', [AuthController::class, 'login'])->middleware('throttle:login');
Route::post('auth/codigo', [AuthController::class, 'codigo'])->middleware('throttle:codigo');
Route::post('auth/esqueci-senha', [AuthController::class, 'esqueciSenha'])->middleware('throttle:senha');
Route::post('auth/redefinir-senha', [AuthController::class, 'redefinirSenha'])->middleware('throttle:senha');

Route::middleware(['auth:sanctum', 'admin'])->group(function () {
    Route::get('auth/eu', [AuthController::class, 'eu']);
    Route::post('auth/logout', [AuthController::class, 'logout']);
    Route::put('auth/conta', [AuthController::class, 'atualizarConta']);

    // Administradores do portal.
    Route::get('administradores', [AdministradorController::class, 'index']);
    Route::post('administradores', [AdministradorController::class, 'store']);
    Route::patch('administradores/{administrador}', [AdministradorController::class, 'update']);

    // Verificação em duas etapas (app autenticador) do administrador logado.
    Route::post('auth/duas-etapas/iniciar', [DuasEtapasController::class, 'iniciar']);
    Route::post('auth/duas-etapas/ativar', [DuasEtapasController::class, 'ativar']);
    Route::post('auth/duas-etapas/desativar', [DuasEtapasController::class, 'desativar']);

    // Reenvio do e-mail de cobrança ao dono de um cliente (enviado pelo próprio portal).
    Route::post('cobrancas/{produto}/{id}', [CobrancaController::class, 'reenviar'])->whereNumber('id');

    // Menu do portal e repasse para a área de administrador de cada produto.
    Route::get('produtos', [ProdutoController::class, 'index']);
    Route::any('produtos/{produto}/{caminho}', [ProdutoController::class, 'repassar'])->where('caminho', '.*');
});
