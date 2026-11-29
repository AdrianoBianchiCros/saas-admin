import { Routes } from '@angular/router';
import { exigeLogin, somenteVisitante } from './core/guards';

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [somenteVisitante],
    title: 'Entrar | Administração',
    loadComponent: () => import('./paginas/admin-login').then((m) => m.AdminLogin),
  },
  {
    path: 'esqueci-senha',
    canActivate: [somenteVisitante],
    title: 'Esqueci a senha | Administração',
    loadComponent: () => import('./paginas/esqueci-senha').then((m) => m.EsqueciSenha),
  },
  {
    // Sem o guard de visitante: o link do e-mail abre mesmo com uma sessão aberta.
    path: 'redefinir-senha',
    title: 'Nova senha | Administração',
    loadComponent: () => import('./paginas/redefinir-senha').then((m) => m.RedefinirSenha),
  },
  {
    path: '',
    canActivate: [exigeLogin],
    loadComponent: () => import('./paginas/admin-shell').then((m) => m.AdminShell),
    children: [
      {
        path: '',
        pathMatch: 'full',
        title: 'Início | Administração',
        loadComponent: () => import('./paginas/inicio').then((m) => m.Inicio),
      },
      {
        path: 'conta',
        title: 'Minha conta | Administração',
        loadComponent: () => import('./paginas/minha-conta').then((m) => m.MinhaConta),
      },
      {
        // Antes de ':produto', senão "administradores" seria lido como a chave de um produto.
        path: 'administradores',
        title: 'Administradores | Administração',
        loadComponent: () => import('./paginas/administradores').then((m) => m.Administradores),
      },
      // Cada produto (nicho) do menu: clientes, contrato e prazo de acesso. A chave do produto é o caminho
      // (/barbearia, /massagista...); um nicho novo só precisa entrar em api/config/produtos.php.
      {
        path: ':produto',
        title: 'Clientes | Administração',
        loadComponent: () => import('./paginas/produto/clientes').then((m) => m.Clientes),
      },
      {
        path: ':produto/novo',
        title: 'Novo cliente | Administração',
        loadComponent: () => import('./paginas/produto/novo-cliente').then((m) => m.NovoCliente),
      },
      {
        path: ':produto/:id',
        title: 'Cliente | Administração',
        loadComponent: () => import('./paginas/produto/cliente-detalhe').then((m) => m.ClienteDetalhe),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
