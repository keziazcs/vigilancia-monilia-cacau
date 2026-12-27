import { Injectable, inject, signal } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Sessao } from './modelos';

const CHAVE = 'sessao';

function lerSessao(): Sessao | null {
  try {
    return JSON.parse(sessionStorage.getItem(CHAVE) ?? 'null');
  } catch {
    return null;
  }
}

/** Guarda a sessão do técnico só enquanto a aba estiver aberta. Quem decide se ela vale é a API. */
@Injectable({ providedIn: 'root' })
export class AcessoService {
  readonly sessao = signal<Sessao | null>(lerSessao());

  entrar(sessao: Sessao): void {
    sessionStorage.setItem(CHAVE, JSON.stringify(sessao));
    this.sessao.set(sessao);
  }

  sair(): void {
    sessionStorage.removeItem(CHAVE);
    this.sessao.set(null);
  }
}

/** Sem sessão, leva ao login e guarda para onde a pessoa ia. */
export const soComSessao: CanActivateFn = (_rota, estado) =>
  inject(AcessoService).sessao() ? true : inject(Router).createUrlTree(['/entrar'], { queryParams: { volta: estado.url } });

export const soSemSessao: CanActivateFn = () => (inject(AcessoService).sessao() ? inject(Router).createUrlTree(['/inicio']) : true);

/** Páginas que podem receber quem acabou de entrar. O destino vem do endereço e pode ter sido montado por terceiros. */
const DESTINOS = new Set(['/inicio', '/registrar', '/focos']);

/** Devolve o destino se for uma página do próprio aplicativo (com a consulta, como /focos?area=...), senão /inicio. */
export function destinoSeguro(volta: string | undefined | null): string {
  if (!volta || !volta.startsWith('/') || volta.startsWith('//') || volta.includes('\\')) return '/inicio';
  const caminho = volta.split(/[?#]/)[0];
  return DESTINOS.has(caminho) ? volta : '/inicio';
}
