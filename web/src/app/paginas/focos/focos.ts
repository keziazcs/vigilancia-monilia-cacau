import { DatePipe, NgTemplateOutlet } from '@angular/common';
import { Component, DestroyRef, Injector, afterNextRender, computed, inject, input, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AvisarAdab } from '../../componentes/avisar-adab';
import { Login } from '../../componentes/login';
import { Mapa } from '../../componentes/mapa';
import { AvisoVerificacao, Verificacao } from '../../componentes/verificar';
import { AcessoService } from '../../core/acesso.service';
import { ApiService, ehAcessoNegado, mensagemDeErro } from '../../core/api.service';
import { AreaVista, ETAPAS, etapaDaArea, linkDeRota, nomesPorLocal, simulacao, verFila } from '../../core/areas';
import { Fila, Ocorrencia, Situacao } from '../../core/modelos';
import { SITUACOES, TEXTO_RESULTADO, rotuloSinal, rotuloSituacao } from '../../core/textos';
import { agruparFocos, chaveDoLocal, haQuantosDias, montarRelatorio } from '../../core/vigilancia';

type FiltroSituacao = 'todas' | Situacao;

/** Perguntas antes de encerrar um registro. São só lembretes: a API não guarda comprovante. */
const PERGUNTA_ANTES: Partial<Record<Situacao, string>> = {
  confirmada_oficial: 'Você tem o laudo oficial?',
  descartada: 'O órgão oficial respondeu, ou a verificação afastou a suspeita?',
};

@Component({
  selector: 'app-focos',
  imports: [DatePipe, NgTemplateOutlet, RouterLink, Login, Mapa, AvisarAdab, AvisoVerificacao],
  templateUrl: './focos.html',
  providers: [Verificacao],
})
export class Focos {
  private readonly api = inject(ApiService);
  protected readonly acesso = inject(AcessoService);
  protected readonly verificacao = inject(Verificacao);
  protected readonly situacoes = SITUACOES;
  protected readonly etapas = ETAPAS;
  protected readonly haQuantosDias = haQuantosDias;
  protected readonly linkDeRota = linkDeRota;
  protected readonly etapaDaArea = etapaDaArea;
  private readonly injector = inject(Injector);
  private readonly mapa = viewChild(Mapa);
  /** Área pedida pelo Início (?area=<chave da fila>): abre os detalhes dela na primeira carga. */
  readonly area = input<string>();
  private areaAplicada = false;

  private readonly todas = signal<Ocorrencia[]>([]);
  protected readonly fila = signal<Fila | null>(null);
  protected readonly carregando = signal(false);
  protected readonly carregou = signal(false);
  protected readonly erro = signal('');
  protected readonly aviso = signal('');
  /** Só no celular: lista ou mapa. Na tela larga os dois ficam lado a lado. */
  protected readonly vista = signal<'lista' | 'mapa'>('lista');
  protected readonly largo = signal(false);
  protected readonly aberta = signal<string | null>(null);
  protected readonly selecionado = signal<string | null>(null);
  protected readonly filtro = signal<FiltroSituacao>('todas');
  protected readonly apagando = signal<string | null>(null);
  protected readonly pendente = signal<{ o: Ocorrencia; status: Situacao; pergunta: string; campo: HTMLSelectElement } | null>(null);

  private readonly areas = computed(() => verFila(this.fila(), this.todas()));
  protected readonly aVerificar = computed(() => this.areas().aVerificar);
  protected readonly emAndamento = computed(() => this.areas().emAndamento);
  protected readonly primeira = computed(() => this.aVerificar()[0] ?? null);
  protected readonly depois = computed(() => this.aVerificar().slice(1));
  private readonly abertas = computed(() => [...this.aVerificar(), ...this.emAndamento()]);
  protected readonly simulados = computed(() => simulacao(this.abertas()));
  protected readonly areaAberta = computed(() => this.abertas().find((a) => a.chave === this.aberta()) ?? null);
  /** Ponto do mapa sem área aberta (só confirmadas ou descartadas): mostra os registros dele. */
  protected readonly registrosDoPonto = computed(() => {
    const s = this.selecionado();
    return s && !this.areaAberta() ? this.todas().filter((o) => chaveDoLocal(o) === s) : [];
  });
  protected readonly temDetalhe = computed(() => !!this.areaAberta() || this.registrosDoPonto().length > 0);
  protected readonly focos = computed(() => agruparFocos(this.todas()));
  protected readonly nomes = computed(() => nomesPorLocal(this.abertas()));
  protected readonly posicoes = computed(() => {
    const porLocal = new Map<string, number>();
    for (const a of this.aVerificar()) {
      const local = chaveDoLocal(a);
      if (local && !porLocal.has(local)) porLocal.set(local, a.posicao!);
    }
    return porLocal;
  });
  protected readonly confirmadas = computed(() => this.todas().filter((o) => o.status === 'confirmada_oficial'));
  protected readonly porSituacao = computed(() => {
    const f = this.filtro();
    return this.todas().filter((o) => f === 'todas' || o.status === f);
  });
  protected readonly vazio = computed(() => this.carregou() && this.todas().length === 0);
  protected readonly semLocal = computed(() => this.todas().filter((o) => o.lat === null).length);
  protected readonly recarregar = () => this.carregar();

  constructor() {
    if (typeof matchMedia === 'function') {
      const largura = matchMedia('(min-width: 60rem)');
      this.largo.set(largura.matches);
      const mudou = (e: MediaQueryListEvent) => this.largo.set(e.matches);
      largura.addEventListener('change', mudou);
      inject(DestroyRef).onDestroy(() => largura.removeEventListener('change', mudou));
    }
    this.carregar();
  }

  /** O detalhe fica na coluna da lista; no celular, com o mapa à vista, aparece embaixo do mapa. */
  protected detalheNaLista(): boolean {
    return this.largo() || this.vista() === 'lista';
  }

  protected textoCurto(o: Ocorrencia): string {
    return TEXTO_RESULTADO[o.resultado].curto;
  }

  protected sinaisVistos(o: Ocorrencia): string {
    return o.sinais.map(rotuloSinal).join('; ').toLowerCase();
  }

  protected relatorioDa(a: AreaVista): string {
    return a.itens.map((o) => montarRelatorio(o, null)).join('\n\n');
  }

  protected temNova(a: AreaVista): boolean {
    return a.itens.some((o) => o.status === 'nova');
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
    const alvo = this.abertas().find((a) => a.chave === chave);
    if (!alvo) return this.aviso.set('Essa área não está mais na fila. Veja abaixo a fila atual.');
    this.abrir(alvo);
  }

  protected mostrar(vista: 'lista' | 'mapa'): void {
    this.vista.set(vista);
    // O Leaflet mede o mapa ao criar; escondido, ele mediu zero.
    if (vista === 'mapa') afterNextRender(() => this.mapa()?.ajustar(), { injector: this.injector });
  }

  protected abrir(a: AreaVista): void {
    this.aberta.set(a.chave);
    this.selecionado.set(chaveDoLocal(a));
    this.pendente.set(null);
    this.focar('detalhe-titulo');
  }

  protected escolherNoMapa(local: string | null): void {
    this.selecionado.set(local);
    const area = local ? this.abertas().find((a) => chaveDoLocal(a) === local) : null;
    this.aberta.set(area?.chave ?? null);
    this.pendente.set(null);
    if (local) this.focar('detalhe-titulo');
  }

  protected fechar(): void {
    const chave = this.aberta();
    this.aberta.set(null);
    this.selecionado.set(null);
    this.focar(chave && document.getElementById(`linha-${chave}`) ? `linha-${chave}` : 't-lista');
  }

  protected verificar(a: AreaVista): void {
    this.verificacao.verificar(a, this.recarregar);
  }

  protected filtrar(valor: string): void {
    this.filtro.set(valor as FiltroSituacao);
  }

  protected escolherSituacao(o: Ocorrencia, campo: HTMLSelectElement): void {
    const status = campo.value as Situacao;
    const pergunta = PERGUNTA_ANTES[status];
    if (pergunta) {
      this.pendente.set({ o, status, pergunta, campo });
      return;
    }
    this.pendente.set(null);
    this.mudar(o, status, campo);
  }

  protected confirmar(): void {
    const p = this.pendente();
    if (!p) return;
    this.pendente.set(null);
    this.mudar(p.o, p.status, p.campo);
  }

  protected voltarSituacao(): void {
    const p = this.pendente();
    if (!p) return;
    p.campo.value = p.o.status;
    p.campo.focus();
    this.pendente.set(null);
  }

  private async mudar(o: Ocorrencia, nova: Situacao, campo: HTMLSelectElement): Promise<void> {
    const deu = await this.tentar(async () => {
      await this.api.mudarSituacao(o.id, nova);
      this.aviso.set(`${o.municipio}: situação mudou para “${rotuloSituacao(nova)}”.`);
    });
    await this.recarregarCalado(); // mudar um registro mexe na posição das outras áreas
    if (!deu) campo.value = o.status;
    this.depoisDeMudar();
  }

  protected async apagar(o: Ocorrencia): Promise<void> {
    await this.tentar(async () => {
      await this.api.apagar(o.id);
      this.aviso.set(`Registro de ${o.municipio} apagado.`);
    });
    await this.recarregarCalado();
    this.apagando.set(null);
    this.depoisDeMudar();
  }

  private sair(): void {
    this.acesso.sair();
    this.todas.set([]);
    this.fila.set(null);
    this.carregou.set(false);
    this.aberta.set(null);
    this.selecionado.set(null);
  }

  private async buscar(): Promise<void> {
    const [todas, fila] = await Promise.all([this.api.listar(), this.api.fila()]);
    this.todas.set(todas);
    this.fila.set(fila);
  }

  /** Recarrega sem apagar a mensagem de erro de quem chamou. */
  private async recarregarCalado(): Promise<void> {
    try {
      await this.buscar();
    } catch (e) {
      if (ehAcessoNegado(e)) this.sair();
    }
  }

  private depoisDeMudar(): void {
    // A área pode ter saído da fila (todos os registros encerrados): volta para a lista.
    if (this.aberta() && !this.areaAberta()) {
      this.aberta.set(null);
      if (!this.registrosDoPonto().length) this.selecionado.set(null);
    }
    afterNextRender(
      () => {
        if (document.activeElement === document.body) document.getElementById(this.temDetalhe() ? 'detalhe-titulo' : 't-lista')?.focus();
      },
      { injector: this.injector },
    );
  }

  private focar(id: string): void {
    afterNextRender(
      () => {
        const el = document.getElementById(id);
        el?.scrollIntoView?.({ block: 'start' }); // ausente em alguns ambientes de teste
        el?.focus({ preventScroll: true });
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
