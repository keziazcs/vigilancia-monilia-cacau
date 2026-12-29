import { Component } from '@angular/core';
import { Duvida } from '../../componentes/duvida';

/** Perguntas fora de um registro: sem resultado de foto e com três perguntas prontas. */
@Component({
  selector: 'app-duvidas',
  imports: [Duvida],
  template: `
    <div class="pagina suspeita">
      <h1>Dúvidas</h1>
      <p>Pergunte sobre monilíase, podridão-parda e como avisar a Adab.</p>
      <app-duvida [principal]="true" [sugestoes]="true" />
    </div>
  `,
})
export class Duvidas {}
