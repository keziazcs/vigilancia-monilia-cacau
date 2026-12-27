import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AcessoService } from '../../core/acesso.service';
import { ApiService, ehAcessoNegado, mensagemDeErro } from '../../core/api.service';
import { Fila, Ocorrencia } from '../../core/modelos';
import { ServidorService } from '../../core/servidor.service';
import { rotuloSituacao } from '../../core/textos';
import { haQuantosDias } from '../../core/vigilancia';

/** Painel do técnico: responde "o que eu faço agora?" com a fila e os registros que a API já devolve. */
@Component({
  selector: 'app-inicio',
  imports: [DatePipe, RouterLink],
  template: `
    <div class="pagina painel">
      <section class="painel-principal" aria-labelledby="t-proxima">
        <h1 id="t-proxima">Próxima área a verificar</h1>

        @if (carregando()) {
          <p class="carregando" role="status">
            Carregando a fila…
            @if (servidor.estado() === 'acordando') {
              O servidor está acordando e pode levar cerca de 1 minuto.
            }
          </p>
        } @else if (erro()) {
          <div class="erro-bloco">
            <p class="erro" role="alert">{{ erro() }}</p>
            <button type="button" class="botao" (click)="carregar()">Tentar de novo</button>
          </div>
        } @else if (proxima(); as a) {
          <div class="proxima">
            <h2 class="fita fita-1">
              <span class="numero">{{ a.posicao }}</span><span class="so-leitor">º lugar:&ngsp;</span><span class="nome">{{ a.municipio }}</span>
            </h2>
            @if (a.simulado) {
              <p><span class="etiqueta">Simulado</span> Exemplo, não é caso real.</p>
            }
            <ul class="pontos" aria-label="Motivos desta posição">
              @for (m of a.motivos; track m.texto) {
                <li><strong>+{{ m.pontos }}</strong><span>{{ m.texto }}</span></li>
              } @empty {
                <li>Nenhum sinal marcado e nenhuma suspeita com sinais por perto.</li>
              }
            </ul>
            <p class="ajuda">
              {{ a.pontos }} {{ a.pontos === 1 ? 'ponto' : 'pontos' }}. Espera desde {{ a.esperando_desde | date: 'dd/MM' }}
              ({{ haQuantosDias(a.esperando_desde) }}).
            </p>
            @if (a.lat === null) {
              <p><strong>Sem localização.</strong> Confirme o local com quem registrou antes de sair.</p>
            }
            <div class="acoes">
              <a class="botao escuro" routerLink="/focos" [queryParams]="{ area: a.chave }">Ver detalhes</a>
            </div>
          </div>
        } @else if (registros().length) {
          <p>Nenhuma área esperando verificação agora. As suspeitas registradas já estão em andamento ou foram encerradas.</p>
        } @else {
          <p>
            Nenhuma suspeita registrada ainda. Ao registrar a primeira, ela aparece aqui com o motivo da posição na fila.
          </p>
        }

        <div class="acao-fixa">
          <a class="botao principal" routerLink="/registrar">Registrar suspeita</a>
        </div>

        @if (fila(); as f) {
          <p class="resumo">
            {{ f.a_verificar.length }} {{ f.a_verificar.length === 1 ? 'área' : 'áreas' }} a verificar ·
            {{ f.em_andamento.length }} em andamento
            @if (temSimulado()) {
              <span class="etiqueta">Inclui simulados</span>
            }
          </p>
          <p class="ajuda">A ordem vem de uma regra de pontos ainda sem validação em campo. Suspeita não é caso confirmado.</p>
        }
      </section>

      @if (ultimos().length) {
        <section class="painel-lado" aria-labelledby="t-ultimos">
          <h2 id="t-ultimos">Últimos registros</h2>
          <ul class="ultimos">
            @for (o of ultimos(); track o.id) {
              <li>
                <span class="municipio">
                  {{ o.municipio }}
                  @if (o.simulado) {
                    <span class="etiqueta">Simulado</span>
                  }
                </span>
                <span>{{ o.criado_em | date: 'dd/MM/yyyy' }}</span>
                <span>{{ situacao(o) }}</span>
              </li>
            }
          </ul>
          <a class="botao" routerLink="/focos">Ver todos em Focos</a>
        </section>
      }
    </div>
  `,
})
export class Inicio {
  private readonly api = inject(ApiService);
  private readonly acesso = inject(AcessoService);
  private readonly router = inject(Router);
  protected readonly servidor = inject(ServidorService);
  protected readonly haQuantosDias = haQuantosDias;

  protected readonly fila = signal<Fila | null>(null);
  protected readonly registros = signal<Ocorrencia[]>([]);
  protected readonly carregando = signal(true);
  protected readonly erro = signal('');

  protected readonly proxima = computed(() => this.fila()?.a_verificar[0] ?? null);
  protected readonly ultimos = computed(() =>
    [...this.registros()].sort((a, b) => b.criado_em.localeCompare(a.criado_em)).slice(0, 3),
  );
  protected readonly temSimulado = computed(() => {
    const f = this.fila();
    return !!f && [...f.a_verificar, ...f.em_andamento].some((a) => a.simulado);
  });

  constructor() {
    this.carregar();
  }

  protected situacao(o: Ocorrencia): string {
    return rotuloSituacao(o.status);
  }

  protected async carregar(): Promise<void> {
    this.carregando.set(true);
    this.erro.set('');
    try {
      const [registros, fila] = await Promise.all([this.api.listar(), this.api.fila()]);
      this.registros.set(registros);
      this.fila.set(fila);
    } catch (e) {
      if (ehAcessoNegado(e)) {
        this.acesso.sair();
        this.router.navigate(['/entrar'], { queryParams: { volta: '/inicio' } });
        return;
      }
      this.erro.set(mensagemDeErro(e));
    } finally {
      this.carregando.set(false);
    }
  }
}
