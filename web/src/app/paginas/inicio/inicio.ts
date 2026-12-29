import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Mapa } from '../../componentes/mapa';
import { AvisoVerificacao, Verificacao } from '../../componentes/verificar';
import { AcessoService } from '../../core/acesso.service';
import { ApiService, ehAcessoNegado, mensagemDeErro } from '../../core/api.service';
import { linkDeRota, nomesPorLocal, simulacao, verFila } from '../../core/areas';
import { Fila, Ocorrencia } from '../../core/modelos';
import { ServidorService } from '../../core/servidor.service';
import { agruparFocos, chaveDoLocal, haQuantosDias } from '../../core/vigilancia';

/** Painel do técnico: responde "o que eu faço agora?" com a primeira área da fila. A lista inteira fica em Focos. */
@Component({
  selector: 'app-inicio',
  imports: [RouterLink, Mapa, AvisoVerificacao],
  providers: [Verificacao],
  template: `
    <div class="pagina painel">
      @if (carregando() && !fila()) {
        <h1 class="so-leitor">Início</h1>
        <p class="carregando" role="status">
          Carregando a fila…
          @if (servidor.estado() === 'acordando') {
            O servidor está acordando e pode levar cerca de 1 minuto.
          }
        </p>
      } @else if (erro()) {
        <h1 class="so-leitor">Início</h1>
        <div class="erro-bloco">
          <p class="erro" role="alert">{{ erro() }}</p>
          <button type="button" class="botao" (click)="carregar()">Tentar de novo</button>
        </div>
      } @else {
        <h1>{{ titulo() }}</h1>
        @if (emAndamento() || simulados() === 'todos') {
          <p class="situacao">
            @if (emAndamento()) {
              <span>{{ emAndamento() }} em verificação.</span>
            }
            @if (simulados() === 'todos') {
              <span class="ajuda">Exemplos simulados.</span>
            }
          </p>
        }
      }
      <app-aviso-verificacao [verificacao]="verificacao" [recarregar]="recarregar" />

      <p class="acao-fixa"><a class="botao principal" routerLink="/registrar"><svg class="icone" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h5l1.500-3h5L16 7h5v13H3z"/><circle cx="12" cy="13" r="3.750"/></svg>Registrar suspeita</a></p>

      @if (!erro() && primeira(); as a) {
        <section class="primeira-area" aria-labelledby="t-primeira">
          <h2 id="t-primeira">Verificar primeiro</h2>
          <h3 class="cidade cidade-grande">
            {{ a.nome }}
            @if (a.simulado && simulados() === 'alguns') {
              <span class="etiqueta">Simulado</span>
            }
          </h3>
          <p>{{ a.curto }}</p>
          <p class="ajuda">
            @let espera = haQuantosDias(a.esperando_desde);
            {{ espera === 'hoje' ? 'Registrada hoje.' : 'Espera ' + espera + '.' }}
            @if (a.lat === null) {
              Sem localização.
            }
          </p>
          <div class="acoes lado-a-lado-botoes">
            <button type="button" class="botao escuro" [disabled]="verificacao.ocupado()" (click)="verificar()">
              Vou verificar esta área
            </button>
            @if (rota(); as r) {
              <a class="botao" [href]="r" target="_blank" rel="noopener"><svg class="icone" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21c4-5 7-8 7-12a7 7 0 0 0-14 0c0 4 3 7 7 12z"/><circle cx="12" cy="9" r="2.500"/></svg>Abrir rota<span class="so-leitor"> (abre o Google Maps em outra aba)</span></a>
            }
            <a class="botao" routerLink="/focos" [queryParams]="{ area: a.chave }">Ver detalhes</a>
          </div>
          @if (rota()) {
            <p class="ajuda">A rota leva à região aproximada, cerca de 1 km.</p>
          }
          @if (a.lat !== null) {
            <app-mapa
              class="mapa-pequeno"
              rotulo="Mapa das áreas a verificar"
              [focos]="focos()"
              [posicoes]="posicoes()"
              [nomes]="nomes()"
              [aproximar]="pontoDaPrimeira()"
              [selecionado]="localDaPrimeira()"
              (selecionadoChange)="abrirNoMapa($event)"
            />
          }
        </section>
        @if (mais()) {
          <p><a class="link-forte" routerLink="/focos">{{ mais() === 1 ? 'Ver a outra área' : 'Ver as outras ' + mais() + ' áreas' }}</a></p>
        }
      }

      @if (fila() && !erro() && registros().length) {
        <p class="ajuda">A ordem vem de uma regra de pontos ainda sem validação em campo. Suspeita não é caso confirmado.</p>
      }
    </div>
  `,
})
export class Inicio {
  private readonly api = inject(ApiService);
  private readonly acesso = inject(AcessoService);
  private readonly router = inject(Router);
  protected readonly servidor = inject(ServidorService);
  protected readonly verificacao = inject(Verificacao);
  protected readonly haQuantosDias = haQuantosDias;

  protected readonly fila = signal<Fila | null>(null);
  protected readonly registros = signal<Ocorrencia[]>([]);
  protected readonly carregando = signal(true);
  protected readonly erro = signal('');

  private readonly areas = computed(() => verFila(this.fila(), this.registros()));
  protected readonly primeira = computed(() => this.areas().aVerificar[0] ?? null);
  /** Título com a situação: "4 áreas esperam verificação", tratando 1, 0 e nenhum registro. */
  protected readonly titulo = computed(() => {
    const n = this.areas().aVerificar.length;
    if (n === 0) return this.registros().length ? 'Nenhuma área espera verificação' : 'Nenhuma suspeita registrada';
    return n === 1 ? '1 área espera verificação' : `${n} áreas esperam verificação`;
  });
  protected readonly mais = computed(() => Math.max(0, this.areas().aVerificar.length - 1));
  protected readonly emAndamento = computed(() => this.areas().emAndamento.length);
  protected readonly simulados = computed(() => simulacao([...this.areas().aVerificar, ...this.areas().emAndamento]));
  protected readonly rota = computed(() => (this.primeira() ? linkDeRota(this.primeira()!) : null));
  protected readonly pontoDaPrimeira = computed(() => {
    const a = this.primeira();
    return a && a.lat !== null && a.lon !== null ? { lat: a.lat, lon: a.lon } : null;
  });
  protected readonly localDaPrimeira = computed(() => (this.primeira() ? chaveDoLocal(this.primeira()!) : null));
  protected readonly focos = computed(() => agruparFocos(this.registros().filter((o) => o.status !== 'descartada')));
  protected readonly nomes = computed(() => nomesPorLocal([...this.areas().aVerificar, ...this.areas().emAndamento]));
  protected readonly posicoes = computed(() => {
    const porLocal = new Map<string, number>();
    for (const a of this.areas().aVerificar) {
      const local = chaveDoLocal(a);
      if (local && !porLocal.has(local)) porLocal.set(local, a.posicao!);
    }
    return porLocal;
  });
  protected readonly recarregar = () => this.carregar();

  constructor() {
    this.carregar();
  }

  protected verificar(): void {
    const a = this.primeira();
    if (a) this.verificacao.verificar(a, this.recarregar);
  }

  /** Tocar num ponto do mapa pequeno abre a área em Focos. */
  protected abrirNoMapa(local: string | null): void {
    const areas = [...this.areas().aVerificar, ...this.areas().emAndamento];
    const area = local ? areas.find((a) => chaveDoLocal(a) === local) : null;
    if (area) this.router.navigate(['/focos'], { queryParams: { area: area.chave } });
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
