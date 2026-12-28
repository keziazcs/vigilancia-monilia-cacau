import { Injectable, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';
import { NOME_APP } from './textos';

/** Título da aba: "Página · FitoRonda", ou só o nome. Assim as rotas não repetem o nome do app. */
@Injectable({ providedIn: 'root' })
export class TituloComNome extends TitleStrategy {
  private readonly titulo = inject(Title);

  override updateTitle(estado: RouterStateSnapshot): void {
    const pagina = this.buildTitle(estado);
    this.titulo.setTitle(pagina ? `${pagina} · ${NOME_APP}` : NOME_APP);
  }
}
