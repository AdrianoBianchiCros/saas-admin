import { Component, inject, OnInit } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AvisoService } from '../core/aviso.service';
import { PLATAFORMA } from '../core/plataforma';
import { SessaoService } from '../core/sessao.service';
import { TemaService } from '../core/tema.service';

/** Ícones do botão de tema (lua = ir para o escuro, sol = voltar ao claro). */
const ICONES = {
  lua: 'M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11Z',
  sol: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
};

/** Estrutura do portal: barra no topo com um item por produto e o conteúdo. */
@Component({
  selector: 'app-admin-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <header class="topo-admin">
      <a class="topo-admin-marca" routerLink="/">
        <img class="marca-logo" src="logo-rossum.png" alt="" width="34" height="34" />
        <span><strong>Administração</strong><small>{{ plataforma.nome }}</small></span>
      </a>
      <nav>
        <a routerLink="/" routerLinkActive="ativo" [routerLinkActiveOptions]="{ exact: true }">Início</a>
        @for (p of sessao.produtos(); track p.chave) {
          <a [routerLink]="['/', p.chave]" routerLinkActive="ativo">{{ p.nome }}</a>
        }
        <a routerLink="/administradores" routerLinkActive="ativo">Administradores</a>
      </nav>
      <div class="topo-admin-usuario">
        <small>{{ sessao.admin()?.nome }}</small>
        <a class="botao-link" routerLink="/conta" routerLinkActive="ativo">Minha conta</a>
        <button class="botao-icone" type="button" (click)="tema.alternar()"
          [title]="tema.tema() === 'escuro' ? 'Usar modo claro' : 'Usar modo escuro'"
          [attr.aria-label]="tema.tema() === 'escuro' ? 'Usar modo claro' : 'Usar modo escuro'">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path [attr.d]="icones[tema.tema() === 'escuro' ? 'sol' : 'lua']" /></svg>
        </button>
        <button class="botao botao-secundario botao-auto" type="button" (click)="sessao.logout()">Sair</button>
      </div>
    </header>
    <main class="conteudo conteudo-admin">
      <router-outlet />
    </main>

    @if (aviso.atual(); as a) {
      <div class="aviso" [class.aviso-erro]="a.tipo === 'erro'" role="status">{{ a.texto }}</div>
    }
  `,
})
export class AdminShell implements OnInit {
  protected readonly sessao = inject(SessaoService);
  protected readonly aviso = inject(AvisoService);
  protected readonly plataforma = PLATAFORMA;
  protected readonly tema = inject(TemaService);
  protected readonly icones = ICONES;

  ngOnInit(): void {
    this.sessao.produtosCarregados().subscribe();
  }
}
