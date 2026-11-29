import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, catchError, map, of, shareReplay, tap } from 'rxjs';
import { environment } from '../../environments/environment';

export interface Administrador {
  id: number;
  nome: string;
  email: string;
  /** Verificação em duas etapas (app autenticador) ligada. */
  duas_etapas: boolean;
}

type RespostaLogin = { token: string; admin: Administrador } | { precisa_codigo: true; desafio: string };

/**
 * Produto (SaaS, um nicho) configurado no portal (api/config/produtos.php). A chave é também o caminho
 * das telas dele (ex.: /barbearia, /massagista).
 */
export interface Produto {
  chave: string;
  /** Nome no menu (ex.: Barbearias, Massagistas). */
  nome: string;
  /** Caminho da lista de clientes na API do produto e chave da lista no JSON (ex.: barbearias, espacos). */
  recurso: string;
  /** Chave do cliente no JSON da resposta do cadastro (ex.: barbearia, espaco). */
  item: string;
  /** Como o produto chama o cliente (ex.: barbearia/barbearias, espaço/espaços) e se a palavra é feminina. */
  singular: string;
  plural: string;
  feminino: boolean;
}

const CHAVE_TOKEN = 'portal.token';
const API = environment.apiUrl;

/** Login do administrador no portal e lista de produtos do menu. */
@Injectable({ providedIn: 'root' })
export class SessaoService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  private readonly _admin = signal<Administrador | null>(null);
  readonly admin = this._admin.asReadonly();
  readonly logado = computed(() => this._admin() !== null);

  private readonly _produtos = signal<Produto[]>([]);
  readonly produtos = this._produtos.asReadonly();
  private produtos$?: Observable<Produto[]>;

  get token(): string | null {
    try {
      return localStorage.getItem(CHAVE_TOKEN);
    } catch {
      return null;
    }
  }

  /**
   * Primeira etapa (e-mail e senha). Com a verificação em duas etapas ligada, devolve o desafio
   * para enviar junto com o código do app em entrarComCodigo(); senão, já entra.
   */
  login(email: string, password: string): Observable<{ admin: Administrador } | { desafio: string }> {
    return this.http.post<RespostaLogin>(`${API}/auth/login`, { email, password }).pipe(
      map((r) => ('desafio' in r ? { desafio: r.desafio } : { admin: this.guardar(r) })),
    );
  }

  /** Segunda etapa: código de 6 dígitos do app autenticador. */
  entrarComCodigo(desafio: string, codigo: string): Observable<Administrador> {
    return this.http
      .post<{ token: string; admin: Administrador }>(`${API}/auth/codigo`, { desafio, codigo })
      .pipe(map((r) => this.guardar(r)));
  }

  /** "Esqueci a senha": pede o link de redefinição por e-mail. */
  esqueciSenha(email: string): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${API}/auth/esqueci-senha`, { email });
  }

  /** Nova senha a partir do link do e-mail; o servidor encerra todas as sessões do administrador. */
  redefinirSenha(dados: { token: string; email: string; password: string; password_confirmation: string }): Observable<unknown> {
    return this.http.post(`${API}/auth/redefinir-senha`, dados);
  }

  /** Troca o nome e o e-mail de acesso; a senha atual confirma a mudança. */
  atualizarConta(dados: { nome: string; email: string; senha: string }): Observable<Administrador> {
    return this.http.put<{ admin: Administrador }>(`${API}/auth/conta`, dados).pipe(
      map((r) => r.admin),
      tap((admin) => this._admin.set(admin)),
    );
  }

  /** Gera a chave nova e o endereço que vai no QR code. */
  iniciarDuasEtapas(): Observable<{ chave: string; uri: string }> {
    return this.http.post<{ chave: string; uri: string }>(`${API}/auth/duas-etapas/iniciar`, {});
  }

  ativarDuasEtapas(codigo: string): Observable<unknown> {
    return this.http.post(`${API}/auth/duas-etapas/ativar`, { codigo }).pipe(tap(() => this.marcarDuasEtapas(true)));
  }

  desativarDuasEtapas(senha: string): Observable<unknown> {
    return this.http.post(`${API}/auth/duas-etapas/desativar`, { senha }).pipe(tap(() => this.marcarDuasEtapas(false)));
  }

  private marcarDuasEtapas(ligada: boolean): void {
    this._admin.update((a) => (a ? { ...a, duas_etapas: ligada } : a));
  }

  private guardar(r: { token: string; admin: Administrador }): Administrador {
    try {
      localStorage.setItem(CHAVE_TOKEN, r.token);
    } catch {
      // sem armazenamento: a sessão dura até recarregar a página
    }
    this._admin.set(r.admin);
    return r.admin;
  }

  carregarSessao(): Observable<boolean> {
    if (this._admin()) return of(true);
    if (!this.token) return of(false);

    return this.http.get<{ admin: Administrador }>(`${API}/auth/eu`).pipe(
      tap((r) => this._admin.set(r.admin)),
      map(() => true),
      catchError(() => {
        this.limpar();
        return of(false);
      }),
    );
  }

  /** Produtos do menu, buscados uma vez por sessão, em ordem alfabética (um nicho novo entra no lugar certo). */
  produtosCarregados(): Observable<Produto[]> {
    this.produtos$ ??= this.http.get<{ produtos: Produto[] }>(`${API}/produtos`).pipe(
      map((r) => [...r.produtos].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))),
      tap((p) => this._produtos.set(p)),
      catchError(() => {
        this.produtos$ = undefined;
        return of([]);
      }),
      shareReplay(1),
    );
    return this.produtos$;
  }

  logout(): void {
    const sair = () => {
      this.limpar();
      this.router.navigate(['/login']);
    };
    this.http.post(`${API}/auth/logout`, {}).subscribe({ next: sair, error: sair });
  }

  limpar(): void {
    try {
      localStorage.removeItem(CHAVE_TOKEN);
    } catch {
      // armazenamento indisponível: nada a remover
    }
    this._admin.set(null);
    this._produtos.set([]);
    this.produtos$ = undefined;
  }
}
