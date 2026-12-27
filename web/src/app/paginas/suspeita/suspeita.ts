import { DecimalPipe, NgTemplateOutlet } from '@angular/common';
import { Component, ElementRef, Injector, OnDestroy, afterNextRender, computed, inject, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Login } from '../../componentes/login';
import { Mapa } from '../../componentes/mapa';
import { AcessoService } from '../../core/acesso.service';
import { ApiService, ehAcessoNegado, mensagemDeErro } from '../../core/api.service';
import { prepararFoto } from '../../core/imagem';
import { Ocorrencia, Orientacao, Ponto, Sinal, Triagem } from '../../core/modelos';
import { CANAIS, CANAIS_LIDOS_EM, CLASSES, PRAZO_GUARDA, SINAIS, TEXTO_RESULTADO, VERSAO_CONSENTIMENTO } from '../../core/textos';
import { forcaDoSinal, montarRelatorio, probabilidadeDoResultado } from '../../core/vigilancia';

const TAMANHO_MAXIMO = 8 * 1024 * 1024; // igual ao MAX_UPLOAD_MB da API

@Component({
  selector: 'app-suspeita',
  imports: [DecimalPipe, NgTemplateOutlet, RouterLink, Login, Mapa],
  templateUrl: './suspeita.html',
})
export class Suspeita implements OnDestroy {
  private readonly api = inject(ApiService);
  private readonly injector = inject(Injector);
  protected readonly acesso = inject(AcessoService);
  protected readonly sinaisPossiveis = SINAIS;
  protected readonly classes = CLASSES;
  protected readonly canais = CANAIS;
  protected readonly canaisLidosEm = CANAIS_LIDOS_EM;
  protected readonly prazoGuarda = PRAZO_GUARDA;

  private readonly foto = signal<Blob | null>(null);
  protected readonly previa = signal<string | null>(null);
  protected readonly preparando = signal(false);
  protected readonly analisando = signal(false);
  protected readonly erroFoto = signal('');
  protected readonly triagem = signal<Triagem | null>(null);
  /** O modelo não reconhece foto fora do padrão de treino, então quem confirma o enquadramento é a pessoa. */
  protected readonly enquadramento = signal<'fruto_inteiro' | 'outro' | null>(null);
  protected readonly semAnalise = signal(false);
  protected readonly comResultado = computed(() => this.triagem() !== null || this.semAnalise());

  protected readonly texto = computed(() => {
    const t = this.triagem();
    if (t) return TEXTO_RESULTADO[t.resultado];
    return this.semAnalise() ? TEXTO_RESULTADO.nao_analisada : null;
  });
  protected readonly forca = computed(() => {
    const t = this.triagem();
    const p = t && probabilidadeDoResultado(t);
    return p === null ? null : forcaDoSinal(p);
  });
  protected readonly probabilidades = computed(() =>
    Object.entries(this.triagem()?.probabilidades ?? {}).sort((a, b) => b[1] - a[1]),
  );

  protected readonly perguntando = signal(false);
  protected readonly orientacao = signal<Orientacao | null>(null);
  protected readonly erroPergunta = signal('');

  protected readonly sinais = signal<Sinal[]>([]);
  protected readonly municipio = signal('');
  protected readonly etapaLocal = signal<'pergunta' | 'escolha' | 'definido' | 'recusado'>('pergunta');
  protected readonly ponto = signal<Ponto | null>(null);
  protected readonly localizando = signal(false);
  protected readonly erroLocal = signal('');
  protected readonly registrando = signal(false);
  protected readonly erroRegistro = signal('');
  protected readonly registro = signal<Ocorrencia | null>(null);
  protected readonly relatorio = computed(() => {
    const r = this.registro();
    return r ? montarRelatorio(r, this.ponto()) : '';
  });
  protected readonly avisoCopia = signal('');
  protected readonly podeCompartilhar = typeof navigator.share === 'function';

  private readonly tituloResultado = viewChild<ElementRef<HTMLElement>>('tituloResultado');
  private readonly tituloRegistro = viewChild<ElementRef<HTMLElement>>('tituloRegistro');

  ngOnDestroy(): void {
    this.trocarPrevia(null);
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

  protected async analisar(): Promise<void> {
    const foto = this.foto();
    if (!foto || this.analisando()) return;
    if (!this.enquadramento()) return this.erroFoto.set('Antes de analisar, diga o que aparece na foto.');
    if (this.enquadramento() !== 'fruto_inteiro') return;
    this.analisando.set(true);
    this.erroFoto.set('');
    try {
      this.triagem.set(await this.api.triar(foto, 'fruto.jpg'));
      this.focar(() => this.tituloResultado());
    } catch (e) {
      this.erroFoto.set(mensagemDeErro(e));
    } finally {
      this.analisando.set(false);
    }
  }

  protected responderEnquadramento(valor: 'fruto_inteiro' | 'outro'): void {
    this.enquadramento.set(valor);
    this.erroFoto.set('');
  }

  protected seguirSemAnalise(): void {
    this.semAnalise.set(true);
    this.focar(() => this.tituloResultado());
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

  /** A base usa markdown; aqui só os títulos precisam sair. */
  protected limpar(trecho: string): string {
    return trecho.replace(/^#+\s*/gm, '').trim();
  }

  protected marcarSinal(id: Sinal, marcado: boolean): void {
    this.sinais.update((s) => (marcado ? [...s, id] : s.filter((x) => x !== id)));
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

  protected async registrar(evento: Event): Promise<void> {
    evento.preventDefault();
    const t = this.triagem();
    if (!this.comResultado() || !this.acesso.sessao() || this.registrando()) return;
    const municipio = this.municipio().trim();
    if (municipio.length < 2) return this.erroRegistro.set('Informe o município.');
    if (this.etapaLocal() === 'pergunta' || this.etapaLocal() === 'escolha') {
      return this.erroRegistro.set('Falta a localização: marque o local ou escolha registrar sem ela.');
    }
    const p = this.ponto();
    this.registrando.set(true);
    this.erroRegistro.set('');
    try {
      this.registro.set(
        await this.api.registrar({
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
        }),
      );
      this.focar(() => this.tituloRegistro());
    } catch (e) {
      if (ehAcessoNegado(e)) this.acesso.sair();
      this.erroRegistro.set(mensagemDeErro(e));
    } finally {
      this.registrando.set(false);
    }
  }

  protected async copiar(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.relatorio());
      this.avisoCopia.set('Relatório copiado.');
    } catch {
      this.avisoCopia.set('Não consegui copiar. Selecione o texto acima e copie.');
    }
  }

  protected compartilhar(): void {
    // Fechar a janela de compartilhamento sem enviar também rejeita: não é erro.
    navigator.share({ title: 'Relatório de suspeita', text: this.relatorio() }).catch(() => undefined);
  }

  protected recomecar(): void {
    this.foto.set(null);
    this.trocarPrevia(null);
    this.triagem.set(null);
    this.enquadramento.set(null);
    this.semAnalise.set(false);
    this.orientacao.set(null);
    this.registro.set(null);
    this.sinais.set([]);
    this.ponto.set(null);
    this.etapaLocal.set('pergunta');
    for (const s of [this.erroFoto, this.erroPergunta, this.erroLocal, this.erroRegistro, this.avisoCopia]) s.set('');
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
