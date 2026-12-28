import { DecimalPipe, NgTemplateOutlet } from '@angular/common';
import {
  Component,
  ElementRef,
  Injector,
  OnDestroy,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AvisarAdab } from '../../componentes/avisar-adab';
import { Login } from '../../componentes/login';
import { Mapa } from '../../componentes/mapa';
import { AcessoService } from '../../core/acesso.service';
import { ApiService, ehAcessoNegado, mensagemDeErro } from '../../core/api.service';
import { verFila } from '../../core/areas';
import { prepararFoto } from '../../core/imagem';
import { LayoutService } from '../../core/layout.service';
import { Ocorrencia, Orientacao, Ponto, Sinal, Triagem } from '../../core/modelos';
import { CLASSES, PRAZO_GUARDA, SINAIS, TEXTO_RESULTADO, VERSAO_CONSENTIMENTO, rotuloSinal } from '../../core/textos';
import { montarRelatorio } from '../../core/vigilancia';

const TAMANHO_MAXIMO = 8 * 1024 * 1024; // igual ao MAX_UPLOAD_MB da API

export const NOMES_DOS_PASSOS = ['foto', 'sinais', 'leitura', 'local'] as const;

@Component({
  selector: 'app-suspeita',
  imports: [DecimalPipe, NgTemplateOutlet, RouterLink, Login, Mapa, AvisarAdab],
  templateUrl: './suspeita.html',
})
export class Suspeita implements OnDestroy {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  private readonly injector = inject(Injector);
  protected readonly acesso = inject(AcessoService);
  protected readonly layout = inject(LayoutService);
  protected readonly sinaisPossiveis = SINAIS;
  protected readonly classes = CLASSES;
  protected readonly prazoGuarda = PRAZO_GUARDA;
  protected readonly nomesDosPassos = NOMES_DOS_PASSOS;

  /** ?passo=N: o Voltar do celular volta um passo sem perder a foto nem as respostas. */
  readonly passo = input<string>();

  private readonly foto = signal<Blob | null>(null);
  protected readonly previa = signal<string | null>(null);
  protected readonly preparando = signal(false);
  protected readonly analisando = signal(false);
  protected readonly erroFoto = signal('');
  protected readonly erroAnalise = signal('');
  protected readonly triagem = signal<Triagem | null>(null);
  /** O modelo não reconhece foto fora do padrão de treino, então quem confirma o enquadramento é a pessoa. */
  protected readonly enquadramento = signal<'fruto_inteiro' | 'outro' | null>(null);
  protected readonly semAnalise = signal(false);
  protected readonly comResultado = computed(() => this.triagem() !== null || this.semAnalise());

  /** Passo mostrado: o pedido na URL, limitado ao que já dá para mostrar. */
  protected readonly passoAtual = computed(() => {
    const pedido = Math.min(4, Math.max(1, Math.trunc(Number(this.passo())) || 1));
    const maximo = !this.foto() || !this.enquadramento() ? 1 : this.comResultado() ? 4 : 3;
    return Math.min(pedido, maximo);
  });

  protected readonly texto = computed(() => {
    const t = this.triagem();
    if (t) return TEXTO_RESULTADO[t.resultado];
    return this.semAnalise() ? TEXTO_RESULTADO.nao_analisada : null;
  });
  protected readonly probabilidades = computed(() =>
    Object.entries(this.triagem()?.probabilidades ?? {}).sort((a, b) => b[1] - a[1]),
  );

  protected readonly perguntando = signal(false);
  protected readonly orientacao = signal<Orientacao | null>(null);
  protected readonly erroPergunta = signal('');

  protected readonly sinais = signal<Sinal[]>([]);
  protected readonly nenhumSinal = signal(false);
  protected readonly vistos = computed(() =>
    this.sinais().length
      ? this.sinais().map(rotuloSinal).join('; ')
      : this.nenhumSinal()
        ? 'Nenhum desses sinais'
        : 'Nada marcado',
  );
  protected readonly fotoAcusou = computed(() => this.triagem()?.resultado === 'suspeita_monilia');
  /** O que a pessoa viu vale mais do que a foto: com sinal marcado, a orientação é sempre a de suspeita. */
  protected readonly sinalSemAlertaDaFoto = computed(() => this.sinais().length > 0 && !this.fotoAcusou());
  protected readonly municipio = signal('');
  protected readonly etapaLocal = signal<'pergunta' | 'escolha' | 'definido' | 'recusado'>('pergunta');
  protected readonly ponto = signal<Ponto | null>(null);
  protected readonly localizando = signal(false);
  protected readonly erroLocal = signal('');
  protected readonly confirmandoSemSinal = signal(false);
  protected readonly registrando = signal(false);
  protected readonly erroRegistro = signal('');
  protected readonly registro = signal<Ocorrencia | null>(null);
  /** Lugar do registro na fila, buscado de novo depois de registrar. Sem ele, a frase sai. */
  protected readonly lugar = signal<{ nome: string; posicao: number; total: number; chave: string } | null>(null);
  protected readonly relatorio = computed(() => {
    const r = this.registro();
    return r ? montarRelatorio(r, this.ponto()) : '';
  });

  private readonly tituloPasso = viewChild<ElementRef<HTMLElement>>('tituloPasso');
  private readonly tituloRegistro = viewChild<ElementRef<HTMLElement>>('tituloRegistro');
  private primeiraVez = true;

  constructor() {
    effect(() => {
      const emPassos = !this.registro();
      untracked(() => this.layout.emPassos.set(emPassos));
    });
    effect(() => {
      const passo = this.passoAtual();
      const pedido = this.passo();
      untracked(() => this.entrarNoPasso(passo, pedido));
    });
  }

  ngOnDestroy(): void {
    this.trocarPrevia(null);
    this.layout.emPassos.set(false);
    this.layout.pedidoCancelar.set(false);
  }

  private entrarNoPasso(passo: number, pedido: string | undefined): void {
    // Pelo Voltar do celular também: a pergunta pode não valer mais se os sinais mudaram.
    this.confirmandoSemSinal.set(false);
    // Pedido além do que dá para mostrar (por exemplo, sem foto): a URL volta para o passo real.
    if (pedido !== undefined && pedido !== String(passo)) {
      this.router.navigate([], { queryParams: { passo }, replaceUrl: true });
    }
    // A análise começa ao entrar em "sinais", mas o resultado só aparece em "leitura".
    if (passo >= 2) this.analisar();
    if (this.primeiraVez) {
      this.primeiraVez = false;
      return; // ao abrir a página, o foco fica onde o navegador pôs
    }
    this.focar(() => this.tituloPasso());
  }

  protected irPara(passo: number): void {
    this.router.navigate([], { queryParams: { passo } });
  }

  protected async escolherFoto(evento: Event): Promise<void> {
    const campo = evento.target as HTMLInputElement;
    const arquivo = campo.files?.[0];
    campo.value = ''; // permite escolher o mesmo arquivo de novo
    if (!arquivo) return;
    this.recomecar();
    this.preparando.set(true);
    try {
      const foto = await prepararFoto(arquivo);
      if (foto.size > TAMANHO_MAXIMO) {
        this.erroFoto.set('A foto tem mais de 8 MB. Escolha uma menor.');
        return;
      }
      this.foto.set(foto);
      this.trocarPrevia(URL.createObjectURL(foto));
    } catch {
      this.erroFoto.set('Não consegui abrir este arquivo. Use uma foto em JPEG, PNG ou WEBP.');
    } finally {
      this.preparando.set(false);
    }
  }

  protected responderEnquadramento(valor: 'fruto_inteiro' | 'outro'): void {
    this.enquadramento.set(valor);
    this.erroFoto.set('');
    // Mudou de ideia sobre a foto: o que valia para a resposta anterior sai.
    this.triagem.set(null);
    this.erroAnalise.set('');
    this.semAnalise.set(valor === 'outro');
  }

  protected continuarDaFoto(): void {
    if (!this.foto()) return this.erroFoto.set('Tire ou escolha uma foto do fruto.');
    if (!this.enquadramento()) return this.erroFoto.set('Antes de continuar, diga o que aparece na foto.');
    this.irPara(2);
  }

  protected async analisar(): Promise<void> {
    const foto = this.foto();
    if (!foto || this.analisando() || this.comResultado() || this.erroAnalise() || this.enquadramento() !== 'fruto_inteiro') return;
    const aindaVale = () => this.foto() === foto && this.enquadramento() === 'fruto_inteiro';
    this.analisando.set(true);
    try {
      const t = await this.api.triar(foto, 'fruto.jpg');
      if (aindaVale()) this.triagem.set(t);
    } catch (e) {
      if (aindaVale()) this.erroAnalise.set(mensagemDeErro(e));
    } finally {
      this.analisando.set(false);
      // Trocou a foto no meio da análise: o resultado antigo foi descartado e a foto nova ainda espera a vez.
      if (this.foto() !== foto && this.passoAtual() >= 2) this.analisar();
    }
  }

  protected tentarAnalisarDeNovo(): void {
    this.erroAnalise.set('');
    this.analisar();
  }

  protected seguirSemAnalise(): void {
    this.erroAnalise.set('');
    this.semAnalise.set(true);
  }

  protected async perguntar(evento: Event, valor: string): Promise<void> {
    evento.preventDefault();
    const pergunta = valor.trim();
    if (pergunta.length < 3) return this.erroPergunta.set('Escreva sua dúvida com pelo menos 3 letras.');
    this.perguntando.set(true);
    this.erroPergunta.set('');
    this.orientacao.set(null);
    try {
      this.orientacao.set(await this.api.orientar(pergunta, this.triagem()?.resultado ?? null));
    } catch (e) {
      this.erroPergunta.set(mensagemDeErro(e));
    } finally {
      this.perguntando.set(false);
    }
  }

  /** O aviso já vem em negrito antes do texto: tira a repetição do começo da explicação. */
  protected semAvisoRepetido(explicacao: string): string {
    return explicacao.replace(/^Isso não confirma a doença\.\s*/, '');
  }

  /** A base usa markdown; aqui só os títulos precisam sair. */
  protected limpar(trecho: string): string {
    return trecho.replace(/^#+\s*/gm, '').trim();
  }

  protected marcarSinal(id: Sinal, marcado: boolean): void {
    this.sinais.update((s) => (marcado ? [...s.filter((x) => x !== id), id] : s.filter((x) => x !== id)));
    if (marcado) this.nenhumSinal.set(false);
  }

  /** "Não vi nenhum desses sinais" desmarca os outros. */
  protected marcarNenhum(marcado: boolean): void {
    this.nenhumSinal.set(marcado);
    if (marcado) this.sinais.set([]);
  }

  protected usarGps(): void {
    this.erroLocal.set('');
    if (!navigator.geolocation) return this.erroLocal.set('Este aparelho não informa a localização. Marque no mapa.');
    this.localizando.set(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        this.localizando.set(false);
        this.definirPonto({ lat: coords.latitude, lon: coords.longitude });
      },
      (e) => {
        this.localizando.set(false);
        this.erroLocal.set(
          e.code === e.PERMISSION_DENIED
            ? 'O navegador não tem permissão para ver a localização. Libere nas configurações ou marque no mapa.'
            : 'Não consegui pegar a localização agora. Tente de novo ou marque no mapa.',
        );
      },
      { enableHighAccuracy: true, timeout: 20_000 },
    );
  }

  protected definirPonto(p: Ponto | null): void {
    if (!p) return;
    this.erroLocal.set('');
    this.ponto.set(p);
    this.etapaLocal.set('definido');
  }

  protected recusarLocal(): void {
    this.ponto.set(null);
    this.erroLocal.set('');
    this.etapaLocal.set('recusado');
  }

  protected async registrar(evento: Event | null, mesmoAssim = false): Promise<void> {
    evento?.preventDefault();
    const t = this.triagem();
    if (!this.comResultado() || !this.acesso.sessao() || this.registrando()) return;
    const municipio = this.municipio().trim();
    if (municipio.length < 2) return this.erroRegistro.set('Informe o município.');
    if (this.etapaLocal() === 'pergunta' || this.etapaLocal() === 'escolha') {
      return this.erroRegistro.set('Falta a localização: marque o local ou escolha registrar sem ela.');
    }
    // Pergunta, sem impedir: registrar sem sinal e sem alerta da foto ainda pode ser útil.
    if (!mesmoAssim && !this.sinais().length && !this.fotoAcusou()) {
      this.erroRegistro.set('');
      return this.confirmandoSemSinal.set(true);
    }
    this.confirmandoSemSinal.set(false);
    const p = this.ponto();
    this.registrando.set(true);
    this.erroRegistro.set('');
    try {
      const r = await this.api.registrar({
        municipio,
        consentimento_localizacao: p !== null,
        versao_consentimento: p ? VERSAO_CONSENTIMENTO : null,
        // Arredonda já no aparelho: o ponto exato não sai daqui (a API arredonda de novo).
        lat: p && Number(p.lat.toFixed(2)),
        lon: p && Number(p.lon.toFixed(2)),
        resultado: t?.resultado ?? 'nao_analisada',
        confianca: t?.confianca ?? 0,
        prob_monilia: t?.probabilidades['monilia'] ?? null,
        sinais: this.sinais(),
        versao_modelo: t?.modelo.versao ?? 'sem análise',
        modelo_dummy: t?.modelo.dummy ?? false,
      });
      this.registro.set(r);
      this.focar(() => this.tituloRegistro());
      this.buscarLugar(r.id);
    } catch (e) {
      if (ehAcessoNegado(e)) this.acesso.sair();
      this.erroRegistro.set(mensagemDeErro(e));
    } finally {
      this.registrando.set(false);
    }
  }

  private async buscarLugar(id: string): Promise<void> {
    try {
      const [todas, fila] = await Promise.all([this.api.listar(), this.api.fila()]);
      const { aVerificar } = verFila(fila, todas);
      const area = aVerificar.find((a) => a.registros.includes(id));
      if (area?.posicao) this.lugar.set({ nome: area.nome, posicao: area.posicao, total: aVerificar.length, chave: area.chave });
    } catch {
      // Sem a fila, a frase da posição sai e o resto da tela continua.
    }
  }

  /** Não limpa nada aqui: apagar a foto mudaria o passo e cancelaria esta navegação. Sair da página já descarta tudo. */
  protected sairSemRegistrar(): void {
    this.router.navigateByUrl('/inicio');
  }

  protected outroFruto(): void {
    this.recomecar();
    this.primeiraVez = false;
    this.router.navigate([], { queryParams: { passo: 1 } });
  }

  protected recomecar(): void {
    this.foto.set(null);
    this.trocarPrevia(null);
    this.triagem.set(null);
    this.enquadramento.set(null);
    this.semAnalise.set(false);
    this.orientacao.set(null);
    this.registro.set(null);
    this.lugar.set(null);
    this.sinais.set([]);
    this.nenhumSinal.set(false);
    this.ponto.set(null);
    this.etapaLocal.set('pergunta');
    this.confirmandoSemSinal.set(false);
    for (const s of [this.erroFoto, this.erroAnalise, this.erroPergunta, this.erroLocal, this.erroRegistro]) s.set('');
    // O município fica: quem registra vários frutos costuma estar no mesmo lugar.
  }

  private trocarPrevia(url: string | null): void {
    const anterior = this.previa();
    if (anterior) URL.revokeObjectURL(anterior);
    this.previa.set(url);
  }

  private focar(alvo: () => ElementRef<HTMLElement> | undefined): void {
    afterNextRender(() => alvo()?.nativeElement.focus(), { injector: this.injector });
  }
}
