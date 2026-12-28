import { Component, DestroyRef, ElementRef, afterNextRender, effect, inject, input, model, signal, viewChild } from '@angular/core';
import type * as Leaflet from 'leaflet';
import { Ponto } from '../core/modelos';
import { Foco } from '../core/vigilancia';

/** Sul da Bahia. */
const CENTRO: Leaflet.LatLngTuple = [-14.9, -39.3];

@Component({
  selector: 'app-mapa',
  template: `
    <div #tela class="mapa-tela" role="region" [attr.aria-label]="rotulo()"></div>
    @if (mira()) {
      <span class="mira" aria-hidden="true"></span>
    }
    @if (semFundo()) {
      <p class="mapa-aviso">O fundo do mapa não carregou. Os pontos continuam na posição certa.</p>
    }
  `,
  host: { class: 'mapa' },
})
export class Mapa {
  readonly rotulo = input.required<string>();
  readonly focos = input<Foco[]>([]);
  /** Posição na fila por local. Com ela, o número do ponto é a posição; sem ela, é a quantidade de registros. */
  readonly posicoes = input<Map<string, number> | null>(null);
  /** Nome da área por ponto ("Itabuna, área A"), o mesmo da lista. Sem ele, vale o município. */
  readonly nomes = input<Map<string, string> | null>(null);
  /** Com a mira ligada, o mapa serve para escolher um ponto: quem usa lê `centro()`. */
  readonly mira = input(false);
  readonly inicio = input<Ponto | null>(null);
  /** Abre perto deste ponto (zoom 11) em vez de enquadrar todos: no Início, a 1ª área fica no centro. */
  readonly aproximar = input<Ponto | null>(null);
  readonly selecionado = model<string | null>(null);

  protected readonly semFundo = signal(false);
  private readonly tela = viewChild.required<ElementRef<HTMLElement>>('tela');
  private readonly mapa = signal<Leaflet.Map | null>(null);
  private L!: typeof Leaflet;
  private camada!: Leaflet.LayerGroup;
  private enquadrado = false;

  constructor() {
    let destruido = false;
    inject(DestroyRef).onDestroy(() => {
      destruido = true;
      this.mapa()?.remove();
    });
    afterNextRender(async () => {
      const modulo = await import('leaflet');
      if (destruido) return;
      this.L = (modulo as unknown as { default?: typeof Leaflet }).default ?? modulo;
      this.criar();
    });
    effect(() => {
      if (this.mapa()) this.desenhar(this.focos(), this.selecionado(), this.posicoes(), this.nomes());
    });
  }

  centro(): Ponto | null {
    const c = this.mapa()?.getCenter();
    return c ? { lat: c.lat, lon: c.lng } : null;
  }

  /** Recalcula o tamanho depois que o mapa volta a aparecer (por exemplo, na troca Lista | Mapa do celular). */
  ajustar(): void {
    const mapa = this.mapa();
    if (!mapa) return;
    mapa.invalidateSize();
    // Escondido, o mapa não tinha tamanho para enquadrar os pontos: enquadra agora.
    if (!this.enquadrado) this.desenhar(this.focos(), this.selecionado(), this.posicoes(), this.nomes());
  }

  private criar(): void {
    const inicio = this.inicio();
    const perto = this.aproximar();
    if (perto) this.enquadrado = true;
    const mapa = this.L.map(this.tela().nativeElement, { zoomControl: false }).setView(
      perto ? [perto.lat, perto.lon] : inicio ? [inicio.lat, inicio.lon] : CENTRO,
      perto ? 11 : inicio ? 15 : 8,
    );
    mapa.attributionControl.setPrefix(false); // tira o "Leaflet"; o crédito do OpenStreetMap continua
    this.L.control.zoom({ zoomInTitle: 'Aproximar', zoomOutTitle: 'Afastar' }).addTo(mapa);
    this.L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">Colaboradores do OpenStreetMap</a>',
    })
      .on('tileerror', () => this.semFundo.set(true))
      .on('tileload', () => this.semFundo.set(false))
      .addTo(mapa);
    this.camada = this.L.layerGroup().addTo(mapa);
    this.mapa.set(mapa);
  }

  private desenhar(
    focos: Foco[],
    selecionado: string | null,
    posicoes: Map<string, number> | null,
    nomes: Map<string, string> | null,
  ): void {
    // Redesenhar troca os elementos: guarda qual marcador tinha o foco do teclado para devolver.
    const comFoco = (document.activeElement as HTMLElement | null)?.dataset?.['foco'];
    this.camada.clearLayers();
    for (const f of focos) {
      const n = f.itens.length;
      const posicao = posicoes?.get(f.chave);
      const nome = `${nomes?.get(f.chave) ?? f.itens[0].municipio}: ${n} ${n === 1 ? 'registro' : 'registros'}${posicao ? `, posição ${posicao} na fila` : ''}`;
      const marca = posicoes ? (posicao ?? '') : n;
      const alternar = () => this.selecionado.set(f.chave === this.selecionado() ? null : f.chave);
      const marcador = this.L.marker([f.lat, f.lon], {
        title: nome,
        alt: nome,
        // Pontos próximos se cobrem: na frente fica o marcado e, depois, a melhor posição na fila.
        zIndexOffset: f.chave === selecionado ? 1_000_000 : posicao ? 500_000 - posicao * 1000 : 0,
        icon: this.L.divIcon({
          className: `foco foco-${f.tipo}${f.chave === selecionado ? ' foco-selecionado' : ''}`,
          html: `<span>${marca}</span>`,
          iconSize: [44, 44],
        }),
      })
        .on('click', alternar)
        .addTo(this.camada);
      const el = marcador.getElement();
      if (el) {
        el.dataset['foco'] = f.chave;
        // O Leaflet dá foco ao marcador, mas não transforma Enter e espaço em clique.
        el.addEventListener('keydown', (e) => {
          if (e.key !== 'Enter' && e.key !== ' ') return;
          e.preventDefault();
          alternar();
        });
        el.setAttribute('aria-label', nome);
        el.setAttribute('aria-pressed', String(f.chave === selecionado));
        if (comFoco === f.chave) el.focus();
      }
    }
    if (!this.enquadrado && focos.length && this.tela().nativeElement.clientWidth > 0) {
      this.enquadrado = true;
      this.mapa()!.fitBounds(this.L.latLngBounds(focos.map((f) => [f.lat, f.lon])), { padding: [48, 48], maxZoom: 11, animate: false });
    }
  }
}
