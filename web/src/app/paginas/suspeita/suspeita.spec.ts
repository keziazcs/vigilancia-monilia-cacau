import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { AcessoService } from '../../core/acesso.service';
import { LayoutService } from '../../core/layout.service';
import { Ocorrencia, Triagem } from '../../core/modelos';
import { Suspeita } from './suspeita';

const triagem = (m: Partial<Triagem> = {}): Triagem => ({
  resultado: 'sadio', rotulo: 'sadio', confianca: 0.8, probabilidades: { sadio: 0.8, monilia: 0.1, fitoftora: 0.1 },
  motivo: '', acao_recomendada: 'Siga observando.', avisos: [], aviso_legal: '',
  modelo: { nome: 'm', versao: 'v1', dummy: false, limiar_monilia: 0.3, limiar_confianca: 0.5 }, tempo_ms: 10, ...m,
});
const registro = (m: Partial<Ocorrencia> = {}): Ocorrencia => ({
  id: 'novo', criado_em: '2026-12-28T10:00:00+00:00', atualizado_em: '2026-12-28T10:00:00+00:00', municipio: 'Ilhéus',
  lat: null, lon: null, resultado: 'sadio', confianca: 0.8, prob_monilia: 0.1, sinais: [], versao_modelo: 'v1',
  modelo_dummy: false, status: 'nova', simulado: false, ...m,
});

describe('Registrar em 4 passos', () => {
  let http: HttpTestingController;
  let tela: RouterTestingHarness;
  let pagina: Suspeita;
  const texto = () => tela.routeNativeElement!.textContent!.replace(/\s+/g, ' ');
  const botao = (nome: string) =>
    [...tela.routeNativeElement!.querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent!.includes(nome))!;

  async function ir(url: string) {
    pagina = await tela.navigateByUrl(url, Suspeita);
    tela.detectChanges();
  }

  /** Simula a foto já preparada: o canvas não existe no ambiente de teste. */
  function comFoto(enquadramento: 'fruto_inteiro' | 'outro' = 'fruto_inteiro') {
    const p = pagina as unknown as { foto: { set(b: Blob): void }; responderEnquadramento(v: string): void };
    p.foto.set(new Blob(['x'], { type: 'image/jpeg' }));
    p.responderEnquadramento(enquadramento);
  }

  beforeEach(async () => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'registrar', component: Suspeita }, { path: 'inicio', children: [] }], withComponentInputBinding()),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    TestBed.inject(AcessoService).entrar({ token: 't', email: 'demo@example.com', expira_em: '2999-01-01T00:00:00+00:00' });
    http = TestBed.inject(HttpTestingController);
    tela = await RouterTestingHarness.create();
  });

  it('sem foto, qualquer passo volta ao 1; a barra de baixo some durante os passos', async () => {
    await ir('/registrar?passo=3');
    await tela.fixture.whenStable();
    expect(texto()).toContain('Passo 1 de 4');
    expect(TestBed.inject(Router).url).toBe('/registrar?passo=1');
    expect(TestBed.inject(LayoutService).emPassos()).toBe(true);
  });

  it('a análise começa em "sinais" sem mostrar o resultado; "nenhum" desmarca os outros', async () => {
    await ir('/registrar?passo=1');
    comFoto();
    await ir('/registrar?passo=2');
    const pedido = http.expectOne((r) => r.url.endsWith('/api/triagem'));
    expect(texto()).toContain('Passo 2 de 4');
    expect(texto()).toContain('O que você viu no fruto?');
    expect(tela.routeNativeElement!.querySelectorAll('.sinal img').length).toBe(3);

    const caixas = () => [...tela.routeNativeElement!.querySelectorAll<HTMLInputElement>('.sinal input')];
    caixas()[2].click();
    tela.detectChanges();
    expect(caixas()[2].checked).toBe(true);
    caixas()[3].click();
    tela.detectChanges();
    expect(caixas().map((c) => c.checked)).toEqual([false, false, false, true]);

    pedido.flush(triagem({ resultado: 'suspeita_monilia', probabilidades: { monilia: 0.9, sadio: 0.1 } }));
    await tela.fixture.whenStable();
    tela.detectChanges();
    expect(texto()).not.toContain('Alerta: confira o fruto de perto');

    await ir('/registrar?passo=3');
    expect(texto()).toContain('Alerta: confira o fruto de perto');
    expect(texto()).toContain('3 em cada 10 frutos sadios receberam este alerta');
    expect(texto()).toContain('Você viu');
    expect(texto()).toContain('Nenhum desses sinais');
    expect(texto()).toContain('O app leu');
    expect(texto()).toContain('Possível monilíase');
    expect(texto().split('Só a análise oficial confirma').length - 1).toBe(1);
    for (const faixa of ['Sinal forte', 'Sinal moderado', 'Sinal fraco', 'sinal fraco']) expect(texto()).not.toContain(faixa);
    // Alerta sem sinal marcado: conferir o fruto, com volta ao passo 2.
    expect(texto()).toContain('Olhe o fruto de novo, sem tocar. Procure inchaços, mancha marrom ou pó branco.');
    expect(texto()).toContain('Viu algum sinal ou ficou em dúvida? Registre e comunique a Adab.');
    expect(texto()).toContain('Não viu nada? Pode terminar sem registrar.');
    expect(texto()).toContain('É a pontuação do modelo, não a chance de o fruto estar doente.');
    expect(botao('Terminar sem registrar').classList.contains('botao')).toBe(true);
    botao('Voltar e marcar um sinal').click();
    await tela.fixture.whenStable();
    tela.detectChanges();
    expect(texto()).toContain('Passo 2 de 4');
  });

  it('se a análise falha, oferece tentar de novo ou continuar sem análise', async () => {
    await ir('/registrar?passo=1');
    comFoto();
    await ir('/registrar?passo=2');
    http.expectOne((r) => r.url.endsWith('/api/triagem')).flush({ detail: 'Servidor fora.' }, { status: 503, statusText: 'x' });
    await tela.fixture.whenStable();
    await ir('/registrar?passo=3');
    expect(texto()).toContain('A análise da foto falhou');
    botao('Continuar sem análise').click();
    tela.detectChanges();
    expect(texto()).toContain('Foto não analisada');
  });

  it('sem sinal e sem alerta da foto, pergunta antes; depois mostra a posição na fila', async () => {
    await ir('/registrar?passo=1');
    comFoto();
    await ir('/registrar?passo=2');
    http.expectOne((r) => r.url.endsWith('/api/triagem')).flush(triagem());
    await tela.fixture.whenStable();
    await ir('/registrar?passo=4');
    const municipio = tela.routeNativeElement!.querySelector<HTMLInputElement>('#municipio')!;
    municipio.value = 'Ilhéus';
    municipio.dispatchEvent(new Event('input'));
    botao('Não, obrigado').click();
    tela.detectChanges();
    botao('Registrar suspeita').click();
    tela.detectChanges();
    expect(texto()).toContain('Nenhum sinal marcado e a foto não acusou. Registrar mesmo assim?');
    http.expectNone((r) => r.method === 'POST' && r.url.endsWith('/api/ocorrencias'));

    botao('Sim, registrar').click();
    http.expectOne((r) => r.method === 'POST' && r.url.endsWith('/api/ocorrencias')).flush(registro());
    await tela.fixture.whenStable();
    http.expectOne((r) => r.method === 'GET' && r.url.endsWith('/api/ocorrencias')).flush({ itens: [registro()], total: 1 });
    http.expectOne((r) => r.url.endsWith('/api/ocorrencias/fila')).flush({
      a_verificar: [
        { chave: 'x', municipio: 'Uruçuca', lat: null, lon: null, simulado: false, posicao: 1, pontos: 4, motivos: [], esperando_desde: '2026-12-20T00:00:00+00:00', registros: ['a'] },
        { chave: 'sem-local:novo', municipio: 'Ilhéus', lat: null, lon: null, simulado: false, posicao: 2, pontos: 0, motivos: [], esperando_desde: '2026-12-28T10:00:00+00:00', registros: ['novo'] },
      ],
      em_andamento: [], criterios: [], raio_km: 10, janela_dias: 30,
    });
    await new Promise((r) => setTimeout(r)); // a busca da posição termina fora do ciclo do Angular
    tela.detectChanges();
    expect(texto()).toContain('Suspeita registrada');
    expect(texto()).toContain('É a 2ª de 2 áreas a verificar.');
    expect(texto()).toContain('Falta avisar a Adab');
    expect(texto()).toContain('O aplicativo não envia nada sozinho.');
    expect(texto()).toContain('Envie só aos canais oficiais.');
    expect(texto()).toContain('A coleta de amostra é só de agente público.');
    expect(texto()).toContain('Propriedade: ____');
    expect(TestBed.inject(LayoutService).emPassos()).toBe(false);
  });

  it('"Cancelar" do topo pede confirmação na página', async () => {
    await ir('/registrar?passo=1');
    TestBed.inject(LayoutService).pedidoCancelar.set(true);
    tela.detectChanges();
    expect(texto()).toContain('Cancelar o registro?');
    botao('Continuar registrando').click();
    tela.detectChanges();
    expect(texto()).not.toContain('Cancelar o registro?');
  });

  it('trocar a foto durante a análise analisa a foto nova', async () => {
    await ir('/registrar?passo=1');
    comFoto();
    await ir('/registrar?passo=2');
    const antiga = http.expectOne((r) => r.url.endsWith('/api/triagem'));
    await ir('/registrar?passo=1');
    comFoto(); // outra foto, com a primeira ainda no servidor
    await ir('/registrar?passo=3');
    antiga.flush(triagem({ resultado: 'suspeita_monilia' }));
    await new Promise((r) => setTimeout(r));
    http.expectOne((r) => r.url.endsWith('/api/triagem')).flush(triagem());
    await new Promise((r) => setTimeout(r));
    tela.detectChanges();
    expect(texto()).toContain('Não encontrei nesta foto sinais');
    expect(botao('Continuar para o local')).toBeDefined();
  });

  it('depois de "Continuar sem análise", não analisa de novo por trás', async () => {
    await ir('/registrar?passo=1');
    comFoto();
    await ir('/registrar?passo=2');
    http.expectOne((r) => r.url.endsWith('/api/triagem')).flush({ detail: 'x' }, { status: 503, statusText: 'x' });
    await tela.fixture.whenStable();
    await ir('/registrar?passo=3');
    botao('Continuar sem análise').click();
    await ir('/registrar?passo=4');
    http.expectNone((r) => r.url.endsWith('/api/triagem'));
  });

  it('a pergunta "nenhum sinal marcado" some ao voltar e marcar um sinal', async () => {
    await ir('/registrar?passo=1');
    comFoto();
    await ir('/registrar?passo=2');
    http.expectOne((r) => r.url.endsWith('/api/triagem')).flush(triagem());
    await tela.fixture.whenStable();
    await ir('/registrar?passo=4');
    const municipio = tela.routeNativeElement!.querySelector<HTMLInputElement>('#municipio')!;
    municipio.value = 'Ilhéus';
    municipio.dispatchEvent(new Event('input'));
    botao('Não, obrigado').click();
    tela.detectChanges();
    botao('Registrar suspeita').click();
    tela.detectChanges();
    expect(texto()).toContain('Nenhum sinal marcado');
    await ir('/registrar?passo=2');
    tela.routeNativeElement!.querySelector<HTMLInputElement>('.sinal input')!.click();
    await ir('/registrar?passo=4');
    expect(texto()).not.toContain('Nenhum sinal marcado');
  });

  it('alerta com sinal marcado mantém a orientação de registrar e comunicar', async () => {
    await ir('/registrar?passo=1');
    comFoto();
    await ir('/registrar?passo=2');
    tela.routeNativeElement!.querySelector<HTMLInputElement>('.sinal input')!.click();
    http
      .expectOne((r) => r.url.endsWith('/api/triagem'))
      .flush(triagem({ resultado: 'suspeita_monilia', acao_recomendada: 'Registre e comunique a Adab.', probabilidades: { monilia: 0.9, sadio: 0.1 } }));
    await tela.fixture.whenStable();
    await ir('/registrar?passo=3');
    expect(texto()).toContain('Registre a suspeita e comunique a Adab.');
    expect(texto()).toContain('Não retire, não abra nem transporte');
    expect(texto()).not.toContain('Não viu nada?');
    expect(texto()).not.toContain('Voltar e marcar um sinal');
  });

  it.each([
    ['llm:gemini', 'Comunique a Adab [1].', true],
    ['extrativo_fallback', 'texto que não aparece', false],
  ])('dúvida em modo %s: mostra a resposta da IA só quando houve; o aviso está sempre junto do campo', async (modo, resposta, ia) => {
    await ir('/registrar?passo=1');
    comFoto();
    await ir('/registrar?passo=2');
    http.expectOne((r) => r.url.endsWith('/api/triagem')).flush(triagem());
    await tela.fixture.whenStable();
    await ir('/registrar?passo=3');
    tela.routeNativeElement!.querySelector<HTMLTextAreaElement>('#pergunta')!.value = 'Como avisar a Adab?';
    botao('Perguntar').click();
    const fontes = [{ indice: 1, arquivo: 'a.md', titulo: 'Cartilha', url: 'https://exemplo.gov.br', trecho: 'Avise a Adab.', score: 1 }];
    http.expectOne((r) => r.url.endsWith('/api/orientacao')).flush({ resposta, fontes, modo });
    await tela.fixture.whenStable();
    tela.detectChanges();
    expect(texto()).toContain('Avise a Adab.');
    expect(texto().includes(resposta)).toBe(ia);
    expect(texto()).toContain('Pode errar: confira na fonte.');
  });

  it('com sinal marcado e foto sem alerta, a orientação é a de suspeita, sem "sinal forte" na foto', async () => {
    await ir('/registrar?passo=1');
    comFoto();
    await ir('/registrar?passo=2');
    tela.routeNativeElement!.querySelector<HTMLInputElement>('.sinal input')!.click();
    http.expectOne((r) => r.url.endsWith('/api/triagem')).flush(triagem());
    await tela.fixture.whenStable();
    await ir('/registrar?passo=3');
    expect(texto()).toContain('isso vale mais do que a leitura da foto');
    expect(texto()).toContain('comunique a Adab');
    expect(texto()).not.toContain('Siga observando.');
    expect(texto()).toContain('Sem sinais aparentes na foto');
    expect(texto()).not.toContain('Sinal forte');
  });

  it.each(['Terminar sem registrar', 'Sim, cancelar'])('"%s" vai ao Início mesmo se a página ainda está baixando', async (nome) => {
    TestBed.inject(Router).resetConfig([
      { path: 'registrar', component: Suspeita },
      { path: 'inicio', canActivate: [() => new Promise<boolean>((ok) => setTimeout(() => ok(true), 100))], children: [] },
    ]);
    tela.fixture.autoDetectChanges();
    await ir('/registrar?passo=1');
    comFoto();
    await ir('/registrar?passo=2');
    http.expectOne((r) => r.url.endsWith('/api/triagem')).flush(triagem());
    await tela.fixture.whenStable();
    await ir('/registrar?passo=3');
    if (nome === 'Sim, cancelar') TestBed.inject(LayoutService).pedidoCancelar.set(true);
    tela.detectChanges();
    botao(nome).click();
    await new Promise((r) => setTimeout(r, 300));
    expect(TestBed.inject(Router).url).toBe('/inicio');
    expect(TestBed.inject(LayoutService).pedidoCancelar()).toBe(false);
  });

  it.each([
    ['suspeita_monilia', 'A IA pode errar: nos testes, 3 em cada 10', true],
    ['podridao_parda', 'a monilíase tem manchas parecidas', false],
    ['sadio', 'a doença pode passar semanas sem sinal visível', false],
    ['incerto', 'A sua observação conta', false],
  ] as const)('resultado %s: nota certa, e ícone de alerta só no alerta', async (resultado, nota, alerta) => {
    await ir('/registrar?passo=1');
    comFoto();
    await ir('/registrar?passo=2');
    http.expectOne((r) => r.url.endsWith('/api/triagem')).flush(triagem({ resultado }));
    await tela.fixture.whenStable();
    await ir('/registrar?passo=3');
    expect(tela.routeNativeElement!.querySelector('.nota-ia')!.textContent).toContain(nota);
    expect(tela.routeNativeElement!.querySelector('.faixa-resultado .icone') !== null).toBe(alerta);
  });

  it('sessão vencida no passo 4: o login não mostra "Esqueci a senha", que perderia a foto', async () => {
    await ir('/registrar?passo=1');
    comFoto('outro');
    TestBed.inject(AcessoService).sair();
    await ir('/registrar?passo=4');
    expect(tela.routeNativeElement!.querySelector('#senha')).not.toBeNull();
    expect(texto()).not.toContain('Esqueci a senha');
  });
});
