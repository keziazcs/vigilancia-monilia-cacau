import { Component, inject, input } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Login } from '../../componentes/login';
import { destinoSeguro } from '../../core/acesso.service';
import { CONTATO, RESPONSAVEL } from '../../core/textos';

/** Primeira tela de quem não entrou, em / e em /entrar. A frase e o formulário cabem sem rolar num celular de 360 px. */
@Component({
  selector: 'app-entrar',
  imports: [Login, RouterLink],
  template: `
    <div class="pagina entrar">
      <h1>Registre suspeitas de monilíase no cacau e saiba qual área verificar primeiro.</h1>
      <app-login (liberado)="seguir()" />
      <section class="acesso" aria-labelledby="t-acesso">
        <h2 id="t-acesso" class="so-leitor">Como conseguir acesso</h2>
        <p>
          Não há cadastro aberto, porque o aplicativo mostra suspeitas ainda não confirmadas. {{ responsavel }}, responsável
          pelo projeto, libera o acesso de cada técnico. Para pedir uma conta ou trocar a senha, escreva para
          <a [href]="'mailto:' + contato">{{ contato }}</a>.
        </p>
        <ul class="links">
          <li><a routerLink="/sobre">Como funciona</a></li>
          <li><a routerLink="/privacidade">Privacidade</a></li>
        </ul>
      </section>
    </div>
  `,
})
export class Entrar {
  private readonly router = inject(Router);
  protected readonly responsavel = RESPONSAVEL;
  protected readonly contato = CONTATO;
  /** Página que a pessoa tentou abrir (?volta=/registrar). */
  readonly volta = input<string>();

  protected seguir(): void {
    this.router.navigateByUrl(destinoSeguro(this.volta()), { replaceUrl: true });
  }
}
