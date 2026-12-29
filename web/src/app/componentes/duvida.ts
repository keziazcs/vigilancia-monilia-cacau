import { NgTemplateOutlet } from '@angular/common';
import { Component, inject, input, signal } from '@angular/core';
import { ApiService, mensagemDeErro } from '../core/api.service';
import { Orientacao, Resultado } from '../core/modelos';

@Component({
  selector: 'app-duvida',
  imports: [NgTemplateOutlet],
  template: `
    @if (sugestoes()) {
      <ul class="sugestoes">
        @for (s of prontas; track s) {
          <li>
            <button type="button" [disabled]="perguntando()" (click)="q.value = s; perguntar(null, s)">{{ s }}</button>
          </li>
        }
      </ul>
    }
    <form (submit)="perguntar($event, q.value)">
      <label for="pergunta">Sua pergunta</label>
      <textarea #q id="pergunta" rows="2" maxlength="1000" aria-describedby="pergunta-ajuda"></textarea>
      <button type="submit" class="botao" [class.principal]="principal()" [disabled]="perguntando()">
        {{ perguntando() ? 'Buscando…' : 'Perguntar' }}
      </button>
    </form>
    <p id="pergunta-ajuda" class="nota-ia">
      Respostas escritas pelo Gemini, a IA do Google, com base em documentos oficiais. Pode errar: confira na fonte. Não
      escreva dados pessoais.
    </p>
    <p class="erro" role="alert">{{ erroPergunta() }}</p>
    <div aria-live="polite">
      @if (orientacao(); as o) {
        @if (o.modo.startsWith('extrativo')) {
          <p>Trechos dos documentos oficiais:</p>
        } @else {
          <p class="resposta">{{ o.resposta }}</p>
        }
        @if (o.fontes.length) {
          <ng-container [ngTemplateOutlet]="fonte" [ngTemplateOutletContext]="{ $implicit: o.fontes[0] }" />
        }
        @if (o.fontes.length > 1) {
          <details>
            <summary>Ver mais {{ o.fontes.length - 1 }} {{ o.fontes.length === 2 ? 'trecho' : 'trechos' }}</summary>
            @for (f of o.fontes.slice(1); track f.indice) {
              <ng-container [ngTemplateOutlet]="fonte" [ngTemplateOutletContext]="{ $implicit: f }" />
            }
          </details>
        }
      }
    </div>

    <ng-template #fonte let-f>
      <blockquote>
        <p class="resposta">{{ limpar(f.trecho) }}</p>
        <footer>
          Fonte [{{ f.indice }}]:
          @if (f.url) {
            <a [href]="f.url" target="_blank" rel="noopener">{{ f.titulo || f.arquivo }}</a>
          } @else {
            {{ f.titulo || f.arquivo }}
          }
        </footer>
      </blockquote>
    </ng-template>
  `,
})
export class Duvida {
  private readonly api = inject(ApiService);
  readonly resultado = input<Resultado | null>(null);
  readonly principal = input(false);
  readonly sugestoes = input(false);
  protected readonly prontas = [
    'Posso colher o fruto suspeito?',
    'Como diferenciar monilíase de podridão-parda?',
    'Como avisar a Adab?',
  ];
  protected readonly perguntando = signal(false);
  protected readonly orientacao = signal<Orientacao | null>(null);
  protected readonly erroPergunta = signal('');
  async perguntar(evento: Event | null, valor: string): Promise<void> {
    evento?.preventDefault();
    const pergunta = valor.trim();
    if (pergunta.length < 3) return this.erroPergunta.set('Escreva sua dúvida com pelo menos 3 letras.');
    this.perguntando.set(true);
    this.erroPergunta.set('');
    this.orientacao.set(null);
    try {
      this.orientacao.set(await this.api.orientar(pergunta, this.resultado()));
    } catch (e) {
      this.erroPergunta.set(mensagemDeErro(e));
    } finally {
      this.perguntando.set(false);
    }
  }
  protected limpar(trecho: string): string {
    return trecho.replace(/^#+\s*/gm, '').trim();
  }
}
