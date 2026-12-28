import { Component } from '@angular/core';
import { CONTATO, NOME_APP } from '../../core/textos';

/** Como pedir conta ou nova senha. Aberta sem login. O endereço aparece uma vez, no parágrafo. Não promete prazo: a liberação é manual. */
@Component({
  selector: 'app-acesso',
  template: `
    <article class="pagina texto">
      <h1>Solicitar acesso</h1>
      <p>As contas são liberadas pela equipe do projeto, uma por técnico.</p>
      <p>Não há cadastro aberto, porque o aplicativo mostra suspeitas ainda não confirmadas.</p>
      <p>Para pedir uma conta ou uma nova senha, escreva para <span class="endereco">{{ contato }}</span>, informando nome, instituição e município.</p>
      <p><a class="botao principal" [href]="mailto">Escrever e-mail</a></p>
    </article>
  `,
})
export class Acesso {
  protected readonly contato = CONTATO;
  protected readonly mailto = `mailto:${CONTATO}?subject=${encodeURIComponent(`Pedido de acesso ao ${NOME_APP}`)}`;
}
