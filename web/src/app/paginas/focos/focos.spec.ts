import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AcessoService } from '../../core/acesso.service';
import { AreaFila, Fila, Ocorrencia } from '../../core/modelos';
import { Focos } from './focos';

const area = (m: Partial<AreaFila> = {}): AreaFila => ({
  chave: 'k', municipio: 'Ilhéus', lat: null, lon: null, simulado: true, posicao: 1, pontos: 6, motivos: [],
  esperando_desde: '2026-12-20T12:00:00+00:00', registros: [], ...m,
});
const oc = (id: string, m: Partial<Ocorrencia> = {}): Ocorrencia => ({
  id, criado_em: '2026-12-20T10:00:00+00:00', atualizado_em: '2026-12-20T10:00:00+00:00', municipio: 'Ilhéus', lat: null,
  lon: null, resultado: 'incerto', confianca: 0.5, prob_monilia: null, sinais: [], versao_modelo: 't', modelo_dummy: false,
  status: 'nova', simulado: true, ...m,
});

const REGISTROS = [
  oc('1', { sinais: ['po_branco_creme', 'mancha_oleosa'] }),
  oc('2', { municipio: 'Uruçuca', sinais: ['mancha_oleosa'] }),
  oc('3', { municipio: 'Itabuna', criado_em: '2026-12-15T10:00:00+00:00', sinais: ['deformacao'] }),
  oc('4', { municipio: 'Itabuna', criado_em: '2026-12-18T10:00:00+00:00' }),
];
const FILA: Fila = {
  a_verificar: [
    area({ chave: 'a1', registros: ['1'] }),
    area({ chave: 'a2', municipio: 'Uruçuca', posicao: 2, registros: ['2'] }),
    area({ chave: 'a3', municipio: 'Itabuna', posicao: 3, registros: ['3'] }),
    area({ chave: 'a4', municipio: 'Itabuna', posicao: 4, registros: ['4'], motivos: [{ texto: '1 outra suspeita com sinais a até 10 km nos últimos 30 dias', pontos: 1 }] }),
  ],
  em_andamento: [],
  criterios: [],
  raio_km: 10,
  janela_dias: 30,
};

describe('Focos', () => {
  let http: HttpTestingController;
  let tela: ComponentFixture<Focos>;
  let el: HTMLElement;
  const texto = (x: Element) => x.textContent!.replace(/\s+/g, ' ').trim();

  beforeEach(async () => {
    sessionStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] });
    TestBed.inject(AcessoService).entrar({ token: 't', email: 'demo@example.com', expira_em: '2999-01-01T00:00:00+00:00' });
    http = TestBed.inject(HttpTestingController);
    tela = TestBed.createComponent(Focos);
    http.expectOne((r) => r.url.endsWith('/api/ocorrencias')).flush({ itens: REGISTROS, total: REGISTROS.length });
    http.expectOne((r) => r.url.endsWith('/api/ocorrencias/fila')).flush(FILA);
    await tela.whenStable();
    tela.detectChanges();
    el = tela.nativeElement as HTMLElement;
  });

  it('mostra a primeira área e a lista "Depois" com número, nome com letra e motivo curto', () => {
    const primeira = el.querySelector('.primeira-area')!;
    expect(texto(el.querySelector('h1')!)).toBe('Áreas a verificar');
    expect(el.querySelector('.comece')).toBeNull();
    expect(texto(primeira.querySelector('h2')!)).toBe('Verificar primeiro');
    expect(texto(primeira.querySelector('h3')!)).toBe('Ilhéus');
    expect(texto(primeira)).toContain('Pó branco e mancha oleosa');
    const linhas = [...el.querySelectorAll('.linhas .linha')].map((l) => [
      texto(l.querySelector('.linha-numero')!),
      texto(l.querySelector('.cidade')!),
      texto(l.querySelector('.linha-texto > span:nth-child(2)')!),
    ]);
    expect(linhas).toEqual([
      ['2º', 'Uruçuca', 'Mancha oleosa'],
      ['3º', 'Itabuna, área A', 'Deformação'],
      ['4º', 'Itabuna, área B', 'Suspeita por perto'],
    ]);
    expect(texto(el)).toContain('Exemplos simulados, não são casos reais.');
    expect(el.querySelector('.linhas .etiqueta')).toBeNull();
    expect(texto(el)).toContain('sem localização');
    expect(el.querySelector('.alternar button[aria-pressed="true"]')!.textContent).toContain('Lista');
  });

  it('a linha abre os detalhes com o caminho de 4 etapas e só a atual marcada', async () => {
    el.querySelector<HTMLButtonElement>('#linha-a3')!.click();
    tela.detectChanges();
    const detalhe = el.querySelector('.detalhe')!;
    expect(detalhe.querySelector('h2')!.textContent).toContain('Itabuna, área A');
    const etapas = [...detalhe.querySelectorAll('.rota li')];
    expect(etapas.length).toBe(4);
    const atual = etapas.filter((li) => li.getAttribute('aria-current') === 'step');
    expect(atual.length).toBe(1);
    expect(texto(atual[0].querySelector('span')!)).toBe('Registrada');
    expect(texto(atual[0])).toContain('(situação atual)');
    expect(texto(detalhe)).toContain('Se ainda não avisou a Adab, avise agora.');
  });

  it('antes de salvar "Confirmada" pergunta pelo laudo, e "Não, voltar" não chama a API', async () => {
    el.querySelector<HTMLButtonElement>('#linha-a3')!.click();
    tela.detectChanges();
    const campo = el.querySelector<HTMLSelectElement>('#s-3')!;
    campo.value = 'confirmada_oficial';
    campo.dispatchEvent(new Event('change'));
    tela.detectChanges();
    expect(texto(el.querySelector('.pergunta')!)).toContain('Você tem o laudo oficial?');
    [...el.querySelectorAll<HTMLButtonElement>('.pergunta button')].find((b) => b.textContent!.includes('Não'))!.click();
    tela.detectChanges();
    expect(campo.value).toBe('nova');
    http.expectNone((r) => r.method === 'PATCH');

    campo.value = 'descartada';
    campo.dispatchEvent(new Event('change'));
    tela.detectChanges();
    expect(texto(el.querySelector('.pergunta')!)).toContain('O órgão oficial respondeu, ou a verificação afastou a suspeita?');
    [...el.querySelectorAll<HTMLButtonElement>('.pergunta button')].find((b) => b.textContent!.includes('Sim'))!.click();
    const patch = http.expectOne((r) => r.method === 'PATCH');
    expect(patch.request.body).toEqual({ status: 'descartada' });
  });

  it('registro confirmado aparece em duas listas: "Não, voltar" desfaz o campo que foi mexido', async () => {
    el.querySelector<HTMLButtonElement>('.focos-lista > button.botao')!.click(); // Atualizar
    http.expectOne((r) => r.url.endsWith('/api/ocorrencias')).flush({ itens: [oc('9', { status: 'confirmada_oficial' })], total: 1 });
    http.expectOne((r) => r.url.endsWith('/api/ocorrencias/fila')).flush({ ...FILA, a_verificar: [] });
    await tela.whenStable();
    tela.detectChanges();
    const confirmadas = el.querySelector<HTMLSelectElement>('#s-9')!;
    const filtradas = el.querySelector<HTMLSelectElement>('#s-filtro-9')!;
    filtradas.value = 'descartada';
    filtradas.dispatchEvent(new Event('change'));
    tela.detectChanges();
    expect(el.querySelectorAll('.pergunta').length).toBe(1);
    [...el.querySelectorAll<HTMLButtonElement>('.pergunta button')].find((b) => b.textContent!.includes('Não'))!.click();
    expect(filtradas.value).toBe('confirmada_oficial');
    expect(confirmadas.value).toBe('confirmada_oficial');
    http.expectNone((r) => r.method === 'PATCH');
  });
});
