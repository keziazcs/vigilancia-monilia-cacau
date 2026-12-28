import { Injectable, signal } from '@angular/core';

/** Estado do esqueleto da tela que as páginas podem mudar. */
@Injectable({ providedIn: 'root' })
export class LayoutService {
  /** Verdadeiro durante os passos de Registrar: a barra de baixo sai para não disputar com os botões do passo. */
  readonly emPassos = signal(false);
  /** O "Cancelar" do topo só pede: quem confirma, na própria página, é Registrar. */
  readonly pedidoCancelar = signal(false);
}
