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
    <div class="pagina entrar">
      <p class="subtitulo-login">{{ subtitulo }}</p>
      <h1>Registre suspeitas de monilíase no cacau e saiba qual área verificar primeiro.</h1>
      <app-login (liberado)="seguir()" />
      <div class="acesso">
        <p>Acesso só para técnicos autorizados.</p>
        <p><a routerLink="/acesso">Solicitar acesso ou nova senha</a></p>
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
