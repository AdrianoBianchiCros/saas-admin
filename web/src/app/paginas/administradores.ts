import { DatePipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AdministradorPortal, AdministradoresService } from '../core/administradores.service';
import { AvisoService } from '../core/aviso.service';
import { mensagemDeErro } from '../core/erros';
import { SessaoService } from '../core/sessao.service';
import { VerSenha } from '../layout/ver-senha';

/** Administradores do portal: quem pode entrar, cadastro de um novo e desativar/reativar o acesso. */
@Component({
  selector: 'app-administradores',
  imports: [ReactiveFormsModule, DatePipe, VerSenha],
  template: `
    <div class="cabecalho-pagina">
      <div>
        <h1>Administradores</h1>
        <p class="texto-suave">Quem pode entrar no portal e gerenciar os clientes de todos os sistemas.</p>
      </div>
      @if (!formAberto()) {
        <button class="botao botao-auto" type="button" (click)="abrirForm()">Novo administrador</button>
      }
    </div>

    @if (formAberto()) {
      <section class="cartao-secao">
        <h2>Novo administrador</h2>
        <p class="texto-suave pequeno">
          Passe o e-mail e a senha para a pessoa. No primeiro acesso, ela pode trocar a senha em "Esqueci a senha"
          e ligar a verificação em duas etapas em "Minha conta".
        </p>

        @if (erroForm()) {
          <div class="alerta" role="alert">{{ erroForm() }}</div>
        }

        <form [formGroup]="form" (ngSubmit)="salvar()" novalidate>
          <div class="grade-2">
            <label class="campo">
              <span>Nome</span>
              <input type="text" formControlName="nome" autocomplete="off" />
              @if (form.controls.nome.touched && form.controls.nome.invalid) {
                <small class="erro-campo">Informe o nome.</small>
              }
            </label>
            <label class="campo">
              <span>E-mail</span>
              <input type="email" formControlName="email" autocomplete="off" />
              @if (form.controls.email.touched && form.controls.email.invalid) {
                <small class="erro-campo">Informe um e-mail válido.</small>
              }
            </label>
          </div>
          <div class="campo">
            <label for="senha-novo-admin"><span>Senha inicial</span></label>
            <div class="campo-senha">
              <input #senha id="senha-novo-admin" type="password" formControlName="password" autocomplete="new-password" />
              <app-ver-senha [campo]="senha" />
            </div>
            @if (form.controls.password.touched && form.controls.password.invalid) {
              <small class="erro-campo">Mínimo de 8 caracteres, com letras e números.</small>
            }
          </div>

          <div class="rodape-secao">
            <button class="botao botao-secundario botao-auto" type="button" (click)="fecharForm()">Cancelar</button>
            <button class="botao botao-auto" type="submit" [disabled]="salvando()">
              {{ salvando() ? 'Cadastrando…' : 'Cadastrar' }}
            </button>
          </div>
        </form>
      </section>
    }

    @if (erro()) {
      <div class="alerta" role="alert">{{ erro() }}</div>
    }

    @if (carregando()) {
      <div class="vazio">Carregando…</div>
    } @else {
      <div class="tabela-container">
        <table class="tabela">
          <thead>
            <tr><th>Nome</th><th>E-mail</th><th>Duas etapas</th><th>Situação</th><th>Desde</th><th></th></tr>
          </thead>
          <tbody>
            @for (a of administradores(); track a.id) {
              <tr>
                <td>
                  <strong>{{ a.nome }}</strong>
                  @if (a.id === sessao.admin()?.id) {
                    <span class="etiqueta">Você</span>
                  }
                </td>
                <td>{{ a.email }}</td>
                <td>
                  @if (a.duas_etapas) {
                    <span class="etiqueta etiqueta-ok">Ativada</span>
                  } @else {
                    <span class="etiqueta">Desativada</span>
                  }
                </td>
                <td>
                  @if (a.ativo) {
                    <span class="etiqueta etiqueta-ok">Ativo</span>
                  } @else {
                    <span class="etiqueta etiqueta-erro">Desativado</span>
                  }
                </td>
                <td>
                  @if (a.criado_em) {
                    {{ a.criado_em + 'T12:00:00' | date: 'dd/MM/yyyy' }}
                  } @else {
                    —
                  }
                </td>
                <td class="acoes">
                  @if (a.id !== sessao.admin()?.id) {
                    <button class="botao botao-secundario botao-pequeno" type="button" [disabled]="alterando() === a.id"
                      (click)="alternarAtivo(a)">
                      {{ a.ativo ? 'Desativar' : 'Reativar' }}
                    </button>
                  }
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    }
  `,
})
export class Administradores implements OnInit {
  protected readonly sessao = inject(SessaoService);
  private readonly servico = inject(AdministradoresService);
  private readonly aviso = inject(AvisoService);

  protected readonly administradores = signal<AdministradorPortal[]>([]);
  protected readonly carregando = signal(true);
  protected readonly erro = signal('');
  protected readonly formAberto = signal(false);
  protected readonly salvando = signal(false);
  protected readonly erroForm = signal('');
  protected readonly alterando = signal<number | null>(null);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    nome: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8), Validators.pattern(/^(?=.*[A-Za-z])(?=.*\d).+$/)]],
  });

  ngOnInit(): void {
    this.servico.lista().subscribe({
      next: (lista) => {
        this.administradores.set(lista);
        this.carregando.set(false);
      },
      error: (e) => {
        this.erro.set(mensagemDeErro(e));
        this.carregando.set(false);
      },
    });
  }

  abrirForm(): void {
    this.form.reset();
    this.erroForm.set('');
    this.formAberto.set(true);
  }

  fecharForm(): void {
    this.formAberto.set(false);
  }

  salvar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.salvando.set(true);
    this.erroForm.set('');

    this.servico.criar(this.form.getRawValue()).subscribe({
      next: (novo) => {
        this.administradores.update((l) => [...l, novo].sort((a, b) => a.nome.localeCompare(b.nome)));
        this.salvando.set(false);
        this.formAberto.set(false);
        this.aviso.sucesso(`${novo.nome} já pode entrar no portal.`);
      },
      error: (e) => {
        this.erroForm.set(mensagemDeErro(e));
        this.salvando.set(false);
      },
    });
  }

  alternarAtivo(a: AdministradorPortal): void {
    if (a.ativo && !confirm(`Desativar o acesso de ${a.nome}? A sessão é encerrada na hora e o login fica bloqueado.`)) return;
    this.alterando.set(a.id);

    this.servico.definirAtivo(a.id, !a.ativo).subscribe({
      next: (atualizado) => {
        this.administradores.update((l) => l.map((x) => (x.id === atualizado.id ? atualizado : x)));
        this.alterando.set(null);
        this.aviso.sucesso(atualizado.ativo ? `Acesso de ${a.nome} reativado.` : `Acesso de ${a.nome} desativado.`);
      },
      error: (e) => {
        this.alterando.set(null);
        this.aviso.erro(mensagemDeErro(e));
      },
    });
  }
}
