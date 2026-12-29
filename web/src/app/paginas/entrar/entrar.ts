import { Component, inject, input } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Login } from '../../componentes/login';
import { destinoSeguro } from '../../core/acesso.service';
import { SUBTITULO_APP } from '../../core/textos';

/** Primeira tela de quem não entrou, em / e em /entrar. O nome já está no cabeçalho; aqui fica só o subtítulo. A frase e o formulário cabem sem rolar num celular de 360 px. */
@Component({
  selector: 'app-entrar',
  imports: [Login, RouterLink],
  template: `
    <picture class="moldura-capa">
      <source media="(max-width: 59.99rem)" srcset="capa-celular.jpg" />
      <img class="capa" src="capa.jpg" alt="" />
    </picture>
    <div class="pagina entrar">
      <p class="subtitulo-login">{{ subtitulo }}</p>
      <h1>Registre suspeitas de monilíase no cacau e saiba qual área verificar primeiro.</h1>
      <app-login [comAjuda]="true" (liberado)="seguir()" />
      <div class="acesso">
        <h2>Primeiro acesso?</h2>
        <p>O aplicativo é de uso das equipes de campo. A conta é liberada depois da conferência dos seus dados.</p>
        <a class="botao" routerLink="/acesso">Solicitar conta</a>
      </div>
    </div>
  `,
})
export class Entrar {
  private readonly router = inject(Router);
  protected readonly subtitulo = SUBTITULO_APP;
  /** Página que a pessoa tentou abrir (?volta=/registrar). */
  readonly volta = input<string>();

  protected seguir(): void {
    this.router.navigateByUrl(destinoSeguro(this.volta()), { replaceUrl: true });
  }
}
