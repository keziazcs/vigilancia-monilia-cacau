import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, firstValueFrom, timeout } from 'rxjs';
import { environment } from '../../environments/environment';
import { AcessoService } from './acesso.service';
import { nomeDeMunicipio } from './vigilancia';
import { AreaFila, Fila, NovaOcorrencia, Ocorrencia, Orientacao, Resultado, Saude, Sessao, Situacao, Triagem } from './modelos';

/** O plano grátis do Render leva cerca de 1 minuto para acordar. */
const ESPERA_MS = 90_000;

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly acesso = inject(AcessoService);
  private readonly base = environment.apiUrl.replace(/\/$/, '');

  saude(): Promise<Saude> {
    return this.pedir(this.http.get<Saude>(`${this.base}/health`));
  }

  entrar(email: string, senha: string): Promise<Sessao> {
    return this.pedir(this.http.post<Sessao>(`${this.base}/api/acesso/entrar`, { email, senha }));
  }

  async sair(): Promise<void> {
    await this.pedir(this.http.post(`${this.base}/api/acesso/sair`, null, this.comSessao()));
  }

  triar(foto: Blob, nome: string): Promise<Triagem> {
    const form = new FormData();
    form.append('imagem', foto, nome);
    return this.pedir(this.http.post<Triagem>(`${this.base}/api/triagem`, form));
  }

  orientar(pergunta: string, resultado_triagem: Resultado | null): Promise<Orientacao> {
    return this.pedir(this.http.post<Orientacao>(`${this.base}/api/orientacao`, { pergunta, resultado_triagem }));
  }

  async listar(): Promise<Ocorrencia[]> {
    const url = `${this.base}/api/ocorrencias`;
    return (await this.pedir(this.http.get<{ itens: Ocorrencia[] }>(url, this.comSessao()))).itens.map(comNome);
  }

  async fila(): Promise<Fila> {
    const f = await this.pedir(this.http.get<Fila>(`${this.base}/api/ocorrencias/fila`, this.comSessao()));
    return { ...f, a_verificar: f.a_verificar.map(comNome), em_andamento: f.em_andamento.map(comNome) };
  }

  async registrar(nova: NovaOcorrencia): Promise<Ocorrencia> {
    const corpo = { ...nova, municipio: nomeDeMunicipio(nova.municipio) };
    return comNome(await this.pedir(this.http.post<Ocorrencia>(`${this.base}/api/ocorrencias`, corpo, this.comSessao())));
  }

  async mudarSituacao(id: string, status: Situacao): Promise<Ocorrencia> {
    const url = `${this.base}/api/ocorrencias/${encodeURIComponent(id)}`;
    return comNome(await this.pedir(this.http.patch<Ocorrencia>(url, { status }, this.comSessao())));
  }

  async apagar(id: string): Promise<void> {
    await this.pedir(this.http.delete(`${this.base}/api/ocorrencias/${encodeURIComponent(id)}`, this.comSessao()));
  }

  private comSessao() {
    return { headers: { Authorization: `Bearer ${this.acesso.sessao()?.token ?? ''}` } };
  }

  private pedir<T>(obs: Observable<T>): Promise<T> {
    return firstValueFrom(obs.pipe(timeout(ESPERA_MS)));
  }
}

/** Registros antigos podem ter o município digitado em minúsculas: a tela e o relatório mostram com inicial maiúscula. */
function comNome<T extends Ocorrencia | AreaFila>(o: T): T {
  return { ...o, municipio: nomeDeMunicipio(o.municipio) };
}

/** Transforma qualquer falha em uma frase que diz o que aconteceu e o que fazer. */
export function mensagemDeErro(erro: unknown): string {
  if (erro instanceof HttpErrorResponse) {
    if (erro.status === 0) return 'Sem conexão com o servidor. Confira a internet e tente de novo.';
    const detalhe = erro.error?.detail;
    if (typeof detalhe === 'string') return detalhe;
    if (erro.status === 422) return 'Algum dado está inválido. Confira os campos e tente de novo.';
  }
  if (erro instanceof Error && erro.name === 'TimeoutError') return 'O servidor demorou demais para responder. Tente de novo.';
  return 'Algo deu errado no servidor. Tente de novo em instantes.';
}

export const ehAcessoNegado = (erro: unknown): boolean => erro instanceof HttpErrorResponse && erro.status === 401;
