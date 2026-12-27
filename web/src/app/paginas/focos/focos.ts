import { DatePipe, NgTemplateOutlet } from '@angular/common';
import { Component, ElementRef, Injector, afterNextRender, computed, inject, input, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Login } from '../../componentes/login';
import { Mapa } from '../../componentes/mapa';
import { AcessoService } from '../../core/acesso.service';
import { ApiService, ehAcessoNegado, mensagemDeErro } from '../../core/api.service';
import { AreaFila, Fila, Ocorrencia, Situacao } from '../../core/modelos';
import { SITUACOES, TEXTO_RESULTADO, rotuloSinal, rotuloSituacao } from '../../core/textos';
import { agruparFocos, chaveDoLocal, haQuantosDias } from '../../core/vigilancia';

type Filtro = 'fila' | 'todas' | Situacao;
type AreaComRegistros = AreaFila & { itens: Ocorrencia[] };

@Component({
  selector: 'app-focos',
  imports: [DatePipe, NgTemplateOutlet, RouterLink, Login, Mapa],
  templateUrl: './focos.html',
})
export class Focos {
  private readonly api = inject(ApiService);
  protected readonly acesso = inject(AcessoService);
  protected readonly situacoes = SITUACOES;
  protected readonly haQuantosDias = haQuantosDias;
  private readonly injector = inject(Injector);
  private readonly tituloLista = viewChild<ElementRef<HTMLElement>>('tituloLista');
  /** Área pedida pelo Início (?area=<chave da fila>): marca o ponto e leva o foco até ela na primeira carga. */
  readonly area = input<string>();
  private areaAplicada = false;

  private readonly todas = signal<Ocorrencia[]>([]);
  protected readonly fila = signal<Fila | null>(null);
  protected readonly carregando = signal(false);
  protected readonly carregou = signal(false);
  protected readonly erro = signal('');
  protected readonly aviso = signal('');
  protected readonly filtro = signal<Filtro>('fila');
  protected readonly selecionado = signal<string | null>(null);
  protected readonly apagando = signal<string | null>(null);

  private readonly filtradas = computed(() => {
    const f = this.filtro();
    return this.todas().filter((o) => f === 'todas' || (f === 'fila' ? o.status !== 'descartada' : o.status === f));
  });
  protected readonly focos = computed(() => agruparFocos(this.filtradas()));
  protected readonly lista = computed(() => {
    const s = this.selecionado();
    return s ? this.filtradas().filter((o) => chaveDoLocal(o) === s) : this.filtradas();
  });
  protected readonly aVerificar = computed(() => this.comRegistros(this.fila()?.a_verificar));
  protected readonly emAndamento = computed(() => this.comRegistros(this.fila()?.em_andamento));
  protected readonly confirmadas = computed(() => this.lista().filter((o) => o.status === 'confirmada_oficial'));
  protected readonly posicoes = computed(() => {
    if (this.filtro() !== 'fila') return null;
    const porLocal = new Map<string, number>();
    for (const a of this.fila()?.a_verificar ?? []) {
      const local = chaveDoLocal(a);
      // Um local pode ter uma área real e uma simulada: vale a que vem primeiro, e a lista já está em ordem.
      if (local && !porLocal.has(local)) porLocal.set(local, a.posicao!);
    }
    return porLocal;
  });
  protected readonly vazio = computed(() => this.carregou() && this.todas().length === 0);
  protected readonly temSimulado = computed(() => this.filtradas().some((o) => o.simulado));
  protected readonly semLocal = computed(() => this.filtradas().filter((o) => o.lat === null).length);

  protected textoCurto(o: Ocorrencia): string {
    return TEXTO_RESULTADO[o.resultado].curto;
  }

  protected sinaisVistos(o: Ocorrencia): string {
    return o.sinais.map(rotuloSinal).join('; ').toLowerCase();
  }

  constructor() {
    this.carregar();
  }

  protected async carregar(): Promise<void> {
    await this.tentar(async () => {
      this.carregando.set(true);
      await this.buscar();
      this.carregou.set(true);
    });
    this.carregando.set(false);
    this.irParaArea();
  }

  private irParaArea(): void {
    const chave = this.area();
    if (!chave || this.areaAplicada || !this.carregou()) return;
    this.areaAplicada = true;
    const f = this.fila();
    const alvo = [...(f?.a_verificar ?? []), ...(f?.em_andamento ?? [])].find((a) => a.chave === chave);
    if (!alvo) return this.aviso.set('Essa área não está mais na fila. Veja abaixo a fila atual.');
    const local = chaveDoLocal(alvo);
    if (local) this.selecionado.set(local);
    afterNextRender(
      () => {
        const el = document.getElementById(`area-${chave}`);
        el?.scrollIntoView({ block: 'start' });
        el?.focus({ preventScroll: true });
      },
      { injector: this.injector },
    );
  }

  protected filtrar(valor: string): void {
    this.filtro.set(valor as Filtro);
    this.selecionado.set(null);
  }

  protected async mudar(o: Ocorrencia, campo: HTMLSelectElement): Promise<void> {
    const nova = campo.value as Situacao;
    const deu = await this.tentar(async () => {
      await this.api.mudarSituacao(o.id, nova);
      await this.buscar(); // mudar uma suspeita mexe na posição das outras
      this.aviso.set(`${o.municipio}: situação mudou para “${rotuloSituacao(nova)}”.`);
      this.depoisDeMudar();
    });
    if (!deu) campo.value = o.status;
  }

  protected async apagar(o: Ocorrencia): Promise<void> {
    await this.tentar(async () => {
      await this.api.apagar(o.id);
      await this.buscar();
      this.aviso.set(`Registro de ${o.municipio} apagado.`);
      this.depoisDeMudar();
    });
    this.apagando.set(null);
  }

  /** No celular a lista fica acima do mapa: tocar num ponto filtra algo que está fora da tela. */
  protected irParaLista(): void {
    this.tituloLista()?.nativeElement.focus();
  }

  private sair(): void {
    this.acesso.sair();
    this.todas.set([]);
    this.fila.set(null);
    this.carregou.set(false);
    this.selecionado.set(null);
  }

  private async buscar(): Promise<void> {
    const [todas, fila] = await Promise.all([this.api.listar(), this.api.fila()]);
    this.todas.set(todas);
    this.fila.set(fila);
  }

  private comRegistros(areas: AreaFila[] = []): AreaComRegistros[] {
    const visiveis = new Map(this.lista().map((o) => [o.id, o]));
    return areas
      .map((a) => ({ ...a, itens: a.registros.map((id) => visiveis.get(id)).filter((o) => o !== undefined) }))
      .filter((a) => a.itens.length);
  }

  private depoisDeMudar(): void {
    if (this.selecionado() && this.lista().length === 0) this.selecionado.set(null);
    // O cartão pode ter mudado de grupo: sem isso, quem usa teclado voltaria ao topo da página.
    afterNextRender(
      () => {
        if (document.activeElement === document.body) this.tituloLista()?.nativeElement.focus();
      },
      { injector: this.injector },
    );
  }

  private async tentar(acao: () => Promise<void>): Promise<boolean> {
    this.erro.set('');
    this.aviso.set('');
    try {
      await acao();
      return true;
    } catch (e) {
      if (ehAcessoNegado(e)) this.sair();
      this.erro.set(mensagemDeErro(e));
      return false;
    }
  }
}
