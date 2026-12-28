import { Component, Injectable, inject, input, signal } from '@angular/core';
import { ApiService, mensagemDeErro } from '../core/api.service';
import { AreaVista, mudarVarios } from '../core/areas';

/**
 * "Vou verificar esta área": passa os registros "nova" da área para "em_verificacao" pela rota PATCH que já existe.
 * Fica na página (não na área) porque a área muda de grupo depois e o aviso com "Desfazer" precisa continuar.
 */
@Injectable()
export class Verificacao {
  private readonly api = inject(ApiService);
  readonly aviso = signal<{ nome: string; ids: string[] } | null>(null);
  readonly erro = signal('');
  readonly ocupado = signal(false);

  async verificar(area: AreaVista, recarregar: () => Promise<void>): Promise<void> {
    const novas = area.itens.filter((o) => o.status === 'nova').map((o) => o.id);
    await this.executar(novas, 'em_verificacao', recarregar, (feitos) =>
      this.aviso.set(feitos.length ? { nome: area.nome, ids: feitos } : null),
    );
  }

  async desfazer(recarregar: () => Promise<void>): Promise<void> {
    const ids = this.aviso()?.ids ?? [];
    await this.executar(ids, 'nova', recarregar, (feitos) => {
      const faltam = ids.filter((id) => !feitos.includes(id));
      const aviso = this.aviso();
      this.aviso.set(faltam.length && aviso ? { ...aviso, ids: faltam } : null);
    });
  }

  private async executar(
    ids: string[],
    status: 'nova' | 'em_verificacao',
    recarregar: () => Promise<void>,
    depois: (feitos: string[]) => void,
  ): Promise<void> {
    this.ocupado.set(true);
    this.erro.set('');
    const { feitos, erro } = await mudarVarios((id, s) => this.api.mudarSituacao(id, s), ids, status);
    depois(feitos);
    if (erro) this.erro.set(mensagemDeErro(erro));
    await recarregar(); // com erro no meio, a fila mostra o que de fato mudou
    this.ocupado.set(false);
  }
}

@Component({
  selector: 'app-aviso-verificacao',
  template: `
    <div role="status">
      @if (verificacao().aviso(); as a) {
        <div class="aviso-verificacao">
          <p>
            <strong>{{ a.nome }} está em verificação.</strong>
            <button type="button" class="link" [disabled]="verificacao().ocupado()" (click)="verificacao().desfazer(recarregar())">
              Desfazer
            </button>
          </p>
          <p>Deixe a planta suspeita por último e o carro longe. Limpe botas e equipamentos antes de sair.</p>
        </div>
      }
    </div>
    @if (verificacao().erro()) {
      <p class="erro" role="alert">{{ verificacao().erro() }}</p>
    }
  `,
})
export class AvisoVerificacao {
  readonly verificacao = input.required<Verificacao>();
  readonly recarregar = input.required<() => Promise<void>>();
}
