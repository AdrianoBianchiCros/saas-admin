import { inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Observable, combineLatest, map } from 'rxjs';
import { Produto, SessaoService } from '../../core/sessao.service';

/**
 * Textos que mudam conforme o produto chama o seu cliente: "a barbearia", "o espaço".
 * Uso no template: v.o (artigo), v.um, v.novo, v.Cliente (com maiúscula), v.f('suspens') → suspensa/suspenso.
 */
export class Vocabulario {
  constructor(readonly p: Produto) {}

  get cliente(): string {
    return this.p.singular;
  }

  get clientes(): string {
    return this.p.plural;
  }

  get Cliente(): string {
    return maiuscula(this.p.singular);
  }

  get Clientes(): string {
    return maiuscula(this.p.plural);
  }

  /** "a" ou "o" */
  get o(): string {
    return this.p.feminino ? 'a' : 'o';
  }

  /** "da" ou "do" */
  get do(): string {
    return this.p.feminino ? 'da' : 'do';
  }

  /** "uma" ou "um" */
  get um(): string {
    return this.p.feminino ? 'uma' : 'um';
  }

  /** "nova" ou "novo" */
  get novo(): string {
    return this.p.feminino ? 'nova' : 'novo';
  }

  /** "Nova" ou "Novo" */
  get Novo(): string {
    return maiuscula(this.novo);
  }

  /** "outra" ou "outro" */
  get outro(): string {
    return this.p.feminino ? 'outra' : 'outro';
  }

  /** "cada uma" ou "cada um" */
  get cadaUm(): string {
    return this.p.feminino ? 'cada uma' : 'cada um';
  }

  /** Termina a palavra no gênero do cliente: f('cadastrad') → cadastrada / cadastrado. */
  f(raiz: string): string {
    return raiz + (this.p.feminino ? 'a' : 'o');
  }
}

export function maiuscula(texto: string): string {
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

/**
 * Produto da URL atual (/:produto/...), já com a lista do menu carregada. Emite de novo quando o
 * administrador troca de produto no menu, porque o Angular reaproveita o mesmo componente.
 * null = produto desconhecido ou sem endereço configurado no portal.
 */
export function produtoDaRota(): Observable<Produto | null> {
  const rota = inject(ActivatedRoute);
  const sessao = inject(SessaoService);
  return combineLatest([rota.paramMap, sessao.produtosCarregados()]).pipe(
    map(([params, produtos]) => produtos.find((p) => p.chave === params.get('produto')) ?? null),
  );
}
