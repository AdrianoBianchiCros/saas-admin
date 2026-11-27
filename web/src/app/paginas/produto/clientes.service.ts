import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ResumoAcesso } from '../../core/acesso';
import { Produto } from '../../core/sessao.service';

export interface Opcao {
  valor: string;
  rotulo: string;
}

export interface OpcoesAdmin {
  periodos: Opcao[];
  formas_pagamento: Opcao[];
  carencia_dias: number;
  aviso_dias: number;
}

export interface Assinatura {
  id: number;
  periodo: string;
  inicio: string;
  fim: string;
  forma_pagamento: string;
  valor: string;
  observacao: string | null;
  contrato_nome: string | null;
  tem_contrato: boolean;
  created_at: string;
  administrador: { id: number; nome: string } | null;
}

/** Cliente de um produto (barbearia, espaço de massagem...), no formato da API de administrador dele. */
export interface ClienteAdmin {
  id: number;
  nome: string;
  slug: string;
  telefone: string | null;
  documento: string | null;
  ativo: boolean;
  criada_em: string | null;
  acesso: ResumoAcesso;
  dono: { id: number; nome: string; email: string } | null;
  ultima_assinatura: Pick<Assinatura, 'periodo' | 'forma_pagamento' | 'valor' | 'inicio' | 'fim'> | null;
  pagina_url: string;
}

export interface DetalheCliente extends ClienteAdmin {
  assinaturas: Assinatura[];
  total_usuarios: number;
}

/** Login do dono gerado pelo administrador (a senha provisória aparece uma única vez). */
export interface DadosAcesso {
  email: string;
  senha_provisoria: string;
  painel_url: string;
}

/**
 * Clientes de qualquer produto: cadastro, contrato e prazo de acesso. O portal repassa as chamadas
 * para a área de administrador do sistema; o caminho (recurso) vem da configuração do produto.
 */
@Injectable({ providedIn: 'root' })
export class ClientesService {
  private readonly http = inject(HttpClient);

  private api(p: Produto): string {
    return `${environment.apiUrl}/produtos/${p.chave}`;
  }

  opcoes(p: Produto): Observable<OpcoesAdmin> {
    return this.http.get<OpcoesAdmin>(`${this.api(p)}/opcoes`);
  }

  lista(p: Produto): Observable<ClienteAdmin[]> {
    return this.http
      .get<Record<string, ClienteAdmin[]>>(`${this.api(p)}/${p.recurso}`)
      .pipe(map((r) => r[p.recurso] ?? []));
  }

  cliente(p: Produto, id: number): Observable<DetalheCliente> {
    return this.http.get<DetalheCliente>(`${this.api(p)}/${p.recurso}/${id}`);
  }

  /** Dados em FormData por causa do contrato anexado. */
  criar(p: Produto, dados: FormData): Observable<{ cliente: ClienteAdmin; acesso: DadosAcesso }> {
    return this.http
      .post<Record<string, unknown>>(`${this.api(p)}/${p.recurso}`, dados)
      .pipe(map((r) => ({ cliente: r[p.item] as ClienteAdmin, acesso: r['acesso'] as DadosAcesso })));
  }

  renovar(p: Produto, id: number, dados: FormData): Observable<DetalheCliente> {
    return this.http.post<DetalheCliente>(`${this.api(p)}/${p.recurso}/${id}/renovar`, dados);
  }

  suspender(p: Produto, id: number): Observable<DetalheCliente> {
    return this.http.post<DetalheCliente>(`${this.api(p)}/${p.recurso}/${id}/suspender`, {});
  }

  reativar(p: Produto, id: number): Observable<DetalheCliente> {
    return this.http.post<DetalheCliente>(`${this.api(p)}/${p.recurso}/${id}/reativar`, {});
  }

  novaSenha(p: Produto, id: number): Observable<{ acesso: DadosAcesso }> {
    return this.http.post<{ acesso: DadosAcesso }>(`${this.api(p)}/${p.recurso}/${id}/nova-senha`, {});
  }

  /** Baixa o contrato com o token (um link direto não levaria a autenticação). */
  contrato(p: Produto, assinaturaId: number): Observable<Blob> {
    return this.http.get(`${this.api(p)}/assinaturas/${assinaturaId}/contrato`, { responseType: 'blob' });
  }
}
