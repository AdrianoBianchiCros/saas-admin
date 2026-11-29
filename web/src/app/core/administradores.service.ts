import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../environments/environment';

export interface AdministradorPortal {
  id: number;
  nome: string;
  email: string;
  ativo: boolean;
  duas_etapas: boolean;
  /** AAAA-MM-DD */
  criado_em: string | null;
}

const API = environment.apiUrl;

/** Administradores do portal: lista, cadastro e desativar/reativar. */
@Injectable({ providedIn: 'root' })
export class AdministradoresService {
  private readonly http = inject(HttpClient);

  lista(): Observable<AdministradorPortal[]> {
    return this.http
      .get<{ administradores: AdministradorPortal[] }>(`${API}/administradores`)
      .pipe(map((r) => r.administradores));
  }

  criar(dados: { nome: string; email: string; password: string }): Observable<AdministradorPortal> {
    return this.http
      .post<{ administrador: AdministradorPortal }>(`${API}/administradores`, dados)
      .pipe(map((r) => r.administrador));
  }

  definirAtivo(id: number, ativo: boolean): Observable<AdministradorPortal> {
    return this.http
      .patch<{ administrador: AdministradorPortal }>(`${API}/administradores/${id}`, { ativo })
      .pipe(map((r) => r.administrador));
  }
}
