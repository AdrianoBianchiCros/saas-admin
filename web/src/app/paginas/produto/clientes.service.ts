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
  /** Dias grátis no início de todo contrato novo. */
  teste_gratis_dias?: number;
}

export interface Assinatura {
  id: number;
  periodo: string;
  inicio: string;
  fim: string;
  forma_pagamento: string;
  valor: string;
  taxa_instalacao?: string | null;
  /** Dias grátis do início do contrato (nada foi pago nesta linha). */
  gratis?: boolean;
  observacao: string | null;
  contrato_nome: string | null;
  tem_contrato: boolean;
  created_at: string;
  administrador: { id: number; nome: string } | null;
}

/** Dados da empresa vindos da Receita Federal (consulta do CNPJ), editáveis no cadastro. */
export interface DadosEmpresa {
  razao_social: string | null;
  email: string | null;
  situacao_cadastral: string | null;
  data_abertura: string | null;
  natureza_juridica: string | null;
  cnae_principal: string | null;
  porte: string | null;
  optante_simples: boolean | null;
  optante_mei: boolean | null;
  cep: string | null;
  logradouro: string | null;
  numero: string | null;
  complemento: string | null;
  bairro: string | null;
  cidade: string | null;
  uf: string | null;
}

/** Resposta de GET /admin/cnpj/{cnpj}: campos do cadastro + sugestão do nome do dono. */
export interface ConsultaCnpj extends DadosEmpresa {
  documento: string;
  nome: string | null;
  telefone: string | null;
  dono_nome: string | null;
  /** Nome do cliente que já usa este CNPJ, se houver. */
  ja_cadastrada: string | null;
}

/** Fatura em aberto que o dono paga por Pix pelo painel. */
export interface Fatura {
  id: number;
  periodo: string;
  periodo_rotulo: string;
  valor: string;
  taxa_instalacao: string | null;
  total: string;
  vencimento: string;
  inicio: string;
  fim: string;
  txid: string;
  status: 'aberta' | 'informada' | 'paga' | 'cancelada';
  informada_em: string | null;
}

/** Cliente de um produto (barbearia, espaço de massagem...), no formato da API de administrador dele. */
export interface ClienteAdmin {
  id: number;
  nome: string;
  slug: string;
  telefone: string | null;
  documento: string | null;
  empresa?: DadosEmpresa;
  ativo: boolean;
  criada_em: string | null;
  acesso: ResumoAcesso;
  dono: { id: number; nome: string; email: string } | null;
  ultima_assinatura: Pick<Assinatura, 'periodo' | 'forma_pagamento' | 'valor' | 'inicio' | 'fim'> | null;
  pagina_url: string;
  /** Parceria de divulgação: uso gratuito e sem vencimento. */
  divulgacao?: boolean;
  /** O dono avisou pelo painel que pagou a fatura por Pix (só na lista). */
  pagamento_informado?: boolean;
}

export interface DetalheCliente extends ClienteAdmin {
  assinaturas: Assinatura[];
  total_usuarios: number;
  /** Fatura em aberto que o dono paga pelo painel (null sem prazo, no teste ou na cortesia). */
  proxima_fatura?: Fatura | null;
}

/** Login do dono gerado pelo administrador (a senha provisória aparece uma única vez). */
export interface DadosAcesso {
  email: string;
  senha_provisoria: string;
  painel_url: string;
  /** A senha também foi por e-mail ao dono, com o link para criar a nova. */
  email_enviado?: boolean;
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

  /** Dados da Receita Federal pelo CNPJ (o sistema consulta a API pública do OpenCNPJ). */
  consultarCnpj(p: Produto, cnpj: string): Observable<ConsultaCnpj> {
    return this.http.get<ConsultaCnpj>(`${this.api(p)}/cnpj/${cnpj.replace(/\D/g, '')}`);
  }

  /** Contrato de prestação de serviço em PDF com os dados do formulário de cadastro (nada é gravado). */
  previaContrato(p: Produto, dados: FormData): Observable<Blob> {
    return this.http.post(`${this.api(p)}/contrato/previa`, dados, { responseType: 'blob' });
  }

  /** Contrato em PDF de um cliente já cadastrado, com os dados atuais e a última contratação. */
  contratoGerado(p: Produto, id: number): Observable<Blob> {
    return this.http.get(`${this.api(p)}/${p.recurso}/${id}/contrato-gerado`, { responseType: 'blob' });
  }

  /** Pix conferido no banco: renova o acesso com o período e o valor da fatura. */
  confirmarFatura(p: Produto, faturaId: number): Observable<DetalheCliente> {
    return this.http.post<DetalheCliente>(`${this.api(p)}/faturas/${faturaId}/confirmar`, {});
  }

  /** Reenvia ao dono o e-mail de cobrança (enviado pelo portal, com o valor da fatura em aberto). */
  reenviarCobranca(p: Produto, id: number): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${environment.apiUrl}/cobrancas/${p.chave}/${id}`, {});
  }

  /** Tira o cliente do ar (página, painéis e links); os dados ficam guardados. */
  excluir(p: Produto, id: number): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`${this.api(p)}/${p.recurso}/${id}`);
  }

  /** Baixa o contrato com o token (um link direto não levaria a autenticação). */
  contrato(p: Produto, assinaturaId: number): Observable<Blob> {
    return this.http.get(`${this.api(p)}/assinaturas/${assinaturaId}/contrato`, { responseType: 'blob' });
  }
}
