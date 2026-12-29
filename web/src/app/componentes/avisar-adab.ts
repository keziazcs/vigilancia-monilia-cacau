import { Component, input, signal } from '@angular/core';
import { CANAIS, CANAIS_LIDOS_EM } from '../core/textos';

/** Relatório pronto para enviar e os canais oficiais. O app não envia nada sozinho: quem envia é a pessoa. */
@Component({
  selector: 'app-avisar-adab',
  template: `
    <div class="acoes iguais">
      @if (podeCompartilhar) {
        <button type="button" class="botao" [class.principal]="principal()" (click)="compartilhar()">Compartilhar relatório</button>
        <button type="button" class="botao" (click)="copiar()">Copiar</button>
      } @else {
        <button type="button" class="botao" [class.principal]="principal()" (click)="copiar()">Copiar relatório</button>
      }
    </div>
    <p role="status">{{ avisoCopia() }}</p>
    <details [open]="aberto()"><summary>Ver o relatório</summary><pre class="relatorio" tabindex="0" aria-label="Relatório da suspeita">{{ relatorio() }}</pre></details>
    <h3>Canais oficiais</h3>
    <ul class="canais">
      @for (c of canais; track c.orgao) {
        <li>
          <strong>{{ c.orgao }}:</strong>&ngsp;<a [href]="'mailto:' + c.email">{{ c.email }}</a>
          @if (c.formulario) {
            ou <a [href]="c.formulario" target="_blank" rel="noopener">formulário on-line</a>
          }
          (<a [href]="c.pagina" target="_blank" rel="noopener">página oficial</a>)
        </li>
      }
    </ul>
    <p><strong>Envie só aos canais oficiais.</strong></p>
    <p class="ajuda">Contatos como estavam nas páginas oficiais em {{ canaisLidosEm }}. A Adab também atende nos escritórios.</p>
  `,
})
export class AvisarAdab {
  readonly relatorio = input.required<string>();
  /** Na tela pós-registro é a ação principal (laranja); nos detalhes de uma área, não. */
  readonly principal = input(false);
  protected readonly canais = CANAIS;
  protected readonly canaisLidosEm = CANAIS_LIDOS_EM;
  protected readonly podeCompartilhar = typeof navigator !== 'undefined' && typeof navigator.share === 'function';
  protected readonly avisoCopia = signal('');
  /** Abre sozinho quando a cópia falha, porque a mensagem pede para selecionar o texto. */
  protected readonly aberto = signal(false);

  protected async copiar(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.relatorio());
      this.avisoCopia.set('Relatório copiado.');
    } catch {
      this.aberto.set(true);
      this.avisoCopia.set('Não consegui copiar. Selecione o texto abaixo e copie.');
    }
  }

  protected compartilhar(): void {
    // Fechar a janela de compartilhamento sem enviar também rejeita: não é erro.
    navigator.share({ title: 'Relatório de suspeita', text: this.relatorio() }).catch(() => undefined);
  }
}
