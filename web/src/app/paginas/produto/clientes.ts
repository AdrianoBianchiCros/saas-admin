import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { SITUACOES_ACESSO } from '../../core/acesso';
import { AvisoService } from '../../core/aviso.service';
import { mensagemDeErro } from '../../core/erros';
import { ClienteAdmin, ClientesService } from './clientes.service';
import { produtoDaRota, Vocabulario } from './vocabulario';

/** Lista dos clientes de um produto (barbearias, espaços de massagem...) com a situação do prazo de acesso. */
@Component({
  selector: 'app-clientes',
  imports: [FormsModule, RouterLink, DatePipe, CurrencyPipe],
  template: `
    @if (naoEncontrado()) {
      <div class="vazio">Sistema não encontrado no portal. <a class="botao-link" routerLink="/">Voltar ao início</a></div>
    } @else if (v(); as v) {
      <div class="cabecalho-pagina">
        <div>
          <h1>{{ v.p.nome }}</h1>
          <p class="texto-suave">{{ v.Clientes }} clientes do sistema e o prazo de acesso de {{ v.cadaUm }}.</p>
        </div>
        <a class="botao botao-auto" [routerLink]="['/', v.p.chave, 'novo']">+ {{ v.Novo }} {{ v.cliente }}</a>
      </div>

      <div class="indicadores">
        <div class="indicador"><span>{{ v.Clientes }}</span><strong>{{ lista().length }}</strong></div>
        <div class="indicador"><span>Em dia</span><strong>{{ contar('em_dia', 'sem_prazo') }}</strong></div>
        <div class="indicador"><span>Vencendo ou em carência</span><strong>{{ contar('vencendo', 'carencia') }}</strong></div>
        <div class="indicador" [class.alerta-indicador]="contar('vencida', 'suspensa') > 0">
          <span>{{ v.f('Bloquead') }}s ou {{ v.f('suspens') }}s</span><strong>{{ contar('vencida', 'suspensa') }}</strong>
        </div>
      </div>

      <input
        class="campo-busca"
        type="search"
        [placeholder]="'Buscar por ' + v.cliente + ', dono ou e-mail'"
        [ngModel]="termo()"
        (ngModelChange)="termo.set($event)"
        [attr.aria-label]="'Buscar ' + v.cliente"
      />

      @if (carregando()) {
        <div class="vazio">Carregando…</div>
      } @else if (filtrados().length === 0) {
        <div class="vazio">
          {{ lista().length ? 'Nenhum resultado para a busca.' : 'Nenhum' + (v.p.feminino ? 'a' : '') + ' ' + v.cliente + ' ' + v.f('cadastrad') + ' ainda.' }}
        </div>
      } @else {
        <div class="tabela-container">
          <table class="tabela">
            <thead><tr><th>{{ v.Cliente }}</th><th>Dono</th><th>Situação</th><th>Vence em</th><th>Último plano</th><th></th></tr></thead>
            <tbody>
              @for (c of filtrados(); track c.id) {
                <tr>
                  <td><strong>{{ c.nome }}</strong><br /><small class="texto-suave">/{{ c.slug }}</small></td>
                  <td>{{ c.dono?.nome ?? '—' }}<br /><small class="texto-suave">{{ c.dono?.email }}</small></td>
                  <td>
                    <span class="etiqueta" [class]="situacoes[c.acesso.situacao].classe">{{ situacoes[c.acesso.situacao].rotulo }}</span>
                  @if (c.divulgacao) {<span class="etiqueta etiqueta-ok">Divulgação</span>}
                    @if (c.pagamento_informado) {<br /><small class="pix-informado">Pix informado: confirmar</small>}
                  </td>
                  <td>
                    @if (c.acesso.vence_em) {
                      {{ c.acesso.vence_em + 'T12:00:00' | date: 'dd/MM/yyyy' }}
                      <br /><small class="texto-suave">{{ textoDias(c) }}</small>
                    } @else {
                      —
                    }
                  </td>
                  <td>
                    @if (c.ultima_assinatura; as u) {
                      @if (u.periodo === 'divulgacao') {Divulgação · grátis} @else { {{ rotuloPeriodo(u.periodo) }} · {{ +u.valor | currency: 'BRL' }} }
                    } @else {
                      —
                    }
                  </td>
                  <td class="acoes"><a class="botao-link" [routerLink]="['/', v.p.chave, c.id]">Abrir</a></td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    } @else {
      <div class="vazio">Carregando…</div>
    }
  `,
  styles: `
    .pix-informado { color: var(--color-tangerine); font-weight: 600; }
  `,
})
export class Clientes implements OnInit {
  private readonly api = inject(ClientesService);
  private readonly aviso = inject(AvisoService);
  private readonly destroy = inject(DestroyRef);
  private readonly produto$ = produtoDaRota();
  protected readonly situacoes = SITUACOES_ACESSO;

  protected readonly v = signal<Vocabulario | null>(null);
  protected readonly naoEncontrado = signal(false);
  protected readonly lista = signal<ClienteAdmin[]>([]);
  protected readonly carregando = signal(true);
  protected readonly termo = signal('');
  private readonly periodos = signal<Record<string, string>>({});

  protected readonly filtrados = computed(() => {
    const termo = this.termo().trim().toLowerCase();
    if (!termo) return this.lista();
    return this.lista().filter((c) =>
      [c.nome, c.slug, c.dono?.nome, c.dono?.email].some((t) => t?.toLowerCase().includes(termo)),
    );
  });

  ngOnInit(): void {
    this.produto$.pipe(takeUntilDestroyed(this.destroy)).subscribe((p) => {
      this.naoEncontrado.set(!p);
      this.v.set(p ? new Vocabulario(p) : null);
      this.lista.set([]);
      this.termo.set('');
      if (!p) return;
      this.carregando.set(true);
      forkJoin([this.api.opcoes(p), this.api.lista(p)]).subscribe({
        next: ([o, l]) => {
          this.periodos.set(Object.fromEntries(o.periodos.map((x) => [x.valor, x.rotulo])));
          this.lista.set(l);
          this.carregando.set(false);
        },
        error: (e) => {
          this.carregando.set(false);
          this.aviso.erro(mensagemDeErro(e));
        },
      });
    });
  }

  contar(...situacoes: string[]): number {
    return this.lista().filter((c) => situacoes.includes(c.acesso.situacao)).length;
  }

  rotuloPeriodo(periodo: string): string {
    return this.periodos()[periodo] ?? periodo;
  }

  textoDias(c: ClienteAdmin): string {
    const dias = c.acesso.dias_restantes ?? 0;
    if (dias > 1) return `faltam ${dias} dias`;
    if (dias === 1) return 'vence amanhã';
    if (dias === 0) return 'vence hoje';
    return `venceu há ${-dias} dia(s)`;
  }
}
