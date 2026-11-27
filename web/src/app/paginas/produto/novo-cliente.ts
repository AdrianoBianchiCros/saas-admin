import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule, NgForm } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { errosPorCampo, mensagemDeErro } from '../../core/erros';
import { anexarContratacao, CamposContratacao, contratacaoVazia } from './campos-contratacao';
import { CartaoAcesso } from './cartao-acesso';
import { ClienteAdmin, ClientesService, DadosAcesso, OpcoesAdmin } from './clientes.service';
import { produtoDaRota, Vocabulario } from './vocabulario';

const formVazio = () => ({ nome: '', telefone: '', documento: '', dono_nome: '', dono_email: '' });

/** Cadastro de um cliente de qualquer produto: dados, dono, período pago e contrato. */
@Component({
  selector: 'app-novo-cliente',
  imports: [FormsModule, RouterLink, CamposContratacao, CartaoAcesso],
  template: `
    @if (naoEncontrado()) {
      <div class="vazio">Sistema não encontrado no portal. <a class="botao-link" routerLink="/">Voltar ao início</a></div>
    } @else if (v(); as v) {
      <a class="voltar botao-link" [routerLink]="['/', v.p.chave]">← {{ v.p.nome }}</a>

      @if (criado(); as c) {
        <div class="cabecalho-pagina">
          <div>
            <h1>{{ c.cliente.nome }} {{ v.f('cadastrad') }}</h1>
            <p class="texto-suave">Acesso liberado até {{ formatarData(c.cliente.acesso.vence_em) }}.</p>
          </div>
          <a class="botao botao-auto" [routerLink]="['/', v.p.chave, c.cliente.id]">Ver {{ v.cliente }}</a>
        </div>
        <app-cartao-acesso [acesso]="c.acesso" [vocabulario]="v" />
        <button class="botao-link" type="button" (click)="novoCadastro()">Cadastrar {{ v.outro }} {{ v.cliente }}</button>
      } @else {
        <div class="cabecalho-pagina">
          <div>
            <h1>{{ v.Novo }} {{ v.cliente }}</h1>
            <p class="texto-suave">Cria {{ v.o }} {{ v.cliente }}, o login do dono e libera o acesso pelo período contratado.</p>
          </div>
        </div>

        <form #f="ngForm" (ngSubmit)="salvar(f, v)" novalidate>
          @if (erro()) {<div class="alerta" role="alert">{{ erro() }}</div>}

          <section class="cartao-secao">
            <h2>{{ v.Cliente }}</h2>
            <label class="campo">
              <span>Nome {{ v.do }} {{ v.cliente }}</span>
              <input name="nome" [(ngModel)]="form.nome" required maxlength="120" />
              @if (erros()['nome']) {<small class="erro-campo">{{ erros()['nome'] }}</small>}
            </label>
            <div class="grade-2">
              <label class="campo">
                <span>WhatsApp <em>(opcional)</em></span>
                <input type="tel" name="telefone" [(ngModel)]="form.telefone" placeholder="(11) 99999-0000" maxlength="20" />
              </label>
              <label class="campo">
                <span>CNPJ ou CPF <em>(opcional)</em></span>
                <input name="documento" [(ngModel)]="form.documento" maxlength="20" />
              </label>
            </div>
          </section>

          <section class="cartao-secao">
            <h2>Dono</h2>
            <p class="texto-suave">O sistema gera uma senha provisória para o primeiro acesso.</p>
            <div class="grade-2">
              <label class="campo">
                <span>Nome</span>
                <input name="dono_nome" [(ngModel)]="form.dono_nome" required maxlength="120" />
                @if (erros()['dono_nome']) {<small class="erro-campo">{{ erros()['dono_nome'] }}</small>}
              </label>
              <label class="campo">
                <span>E-mail (login)</span>
                <input type="email" name="dono_email" [(ngModel)]="form.dono_email" required maxlength="180" />
                @if (erros()['dono_email']) {<small class="erro-campo">{{ erros()['dono_email'] }}</small>}
              </label>
            </div>
          </section>

          <section class="cartao-secao">
            <h2>Plano e contrato</h2>
            <app-campos-contratacao [dados]="contratacao" [opcoes]="opcoes()" [erros]="erros()" />
            <div class="rodape-secao">
              <a class="botao botao-secundario botao-auto" [routerLink]="['/', v.p.chave]">Cancelar</a>
              <button class="botao botao-auto" type="submit" [disabled]="salvando()">
                {{ salvando() ? 'Cadastrando…' : 'Cadastrar e liberar acesso' }}
              </button>
            </div>
          </section>
        </form>
      }
    } @else {
      <div class="vazio">Carregando…</div>
    }
  `,
})
export class NovoCliente implements OnInit {
  private readonly api = inject(ClientesService);
  private readonly destroy = inject(DestroyRef);
  private readonly produto$ = produtoDaRota();

  protected readonly v = signal<Vocabulario | null>(null);
  protected readonly naoEncontrado = signal(false);
  protected readonly opcoes = signal<OpcoesAdmin | null>(null);
  protected readonly salvando = signal(false);
  protected readonly erro = signal('');
  protected readonly erros = signal<Record<string, string>>({});
  protected readonly criado = signal<{ cliente: ClienteAdmin; acesso: DadosAcesso } | null>(null);
  protected form = formVazio();
  protected contratacao = contratacaoVazia();

  ngOnInit(): void {
    this.produto$.pipe(takeUntilDestroyed(this.destroy)).subscribe((p) => {
      this.naoEncontrado.set(!p);
      this.v.set(p ? new Vocabulario(p) : null);
      this.novoCadastro();
      if (p) this.api.opcoes(p).subscribe((o) => this.opcoes.set(o));
    });
  }

  salvar(f: NgForm, v: Vocabulario): void {
    if (f.invalid) {
      f.control.markAllAsTouched();
      this.erro.set(`Preencha o nome ${v.do} ${v.cliente}, o nome e o e-mail do dono e o valor.`);
      return;
    }
    this.salvando.set(true);
    this.erro.set('');
    this.erros.set({});
    const dados = new FormData();
    Object.entries(this.form).forEach(([campo, valor]) => valor && dados.append(campo, valor));
    anexarContratacao(dados, this.contratacao);
    this.api.criar(v.p, dados).subscribe({
      next: (r) => {
        this.criado.set(r);
        this.salvando.set(false);
      },
      error: (e) => {
        this.erros.set(errosPorCampo(e));
        this.erro.set(mensagemDeErro(e));
        this.salvando.set(false);
      },
    });
  }

  novoCadastro(): void {
    this.form = formVazio();
    this.contratacao = contratacaoVazia();
    this.erro.set('');
    this.erros.set({});
    this.criado.set(null);
  }

  formatarData(data: string | null): string {
    return data ? data.split('-').reverse().join('/') : '—';
  }
}
