<?php

/*
 * Produtos (SaaS) gerenciados pelo portal: cada nicho vira um item no menu do topo. Para cada um:
 * - nome: como aparece no menu;
 * - url: endereço do sistema (a API fica em {url}/api/admin);
 * - email/senha: administrador "de serviço" criado no produto com "php artisan admin:criar";
 * - recurso: caminho da lista de clientes na API do produto (também é a chave da lista no JSON);
 * - item: chave do cliente no JSON da resposta do cadastro;
 * - cliente: como o produto chama o seu cliente (singular, plural e se é palavra feminina).
 * Produto sem url no .env não aparece no menu.
 */
return [

    'barbearia' => [
        'nome' => 'Barbearias',
        'url' => env('BARBEARIA_URL'),
        'email' => env('BARBEARIA_ADMIN_EMAIL'),
        'senha' => env('BARBEARIA_ADMIN_SENHA'),
        'recurso' => 'barbearias',
        'item' => 'barbearia',
        'cliente' => ['singular' => 'barbearia', 'plural' => 'barbearias', 'feminino' => true],
    ],

    'massagista' => [
        'nome' => 'Massagistas',
        'url' => env('MASSAGISTA_URL'),
        'email' => env('MASSAGISTA_ADMIN_EMAIL'),
        'senha' => env('MASSAGISTA_ADMIN_SENHA'),
        'recurso' => 'espacos',
        'item' => 'espaco',
        'cliente' => ['singular' => 'espaço', 'plural' => 'espaços', 'feminino' => false],
    ],

    'clinica' => [
        'nome' => 'Clínicas',
        'url' => env('CLINICA_URL'),
        'email' => env('CLINICA_ADMIN_EMAIL'),
        'senha' => env('CLINICA_ADMIN_SENHA'),
        'recurso' => 'clinicas',
        'item' => 'clinica',
        'cliente' => ['singular' => 'clínica', 'plural' => 'clínicas', 'feminino' => true],
    ],

];
