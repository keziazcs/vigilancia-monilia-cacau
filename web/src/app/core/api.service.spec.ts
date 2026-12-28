import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ApiService } from './api.service';
import { AreaFila, NovaOcorrencia, Ocorrencia } from './modelos';

const oc = (municipio: string): Ocorrencia => ({
  id: '1', criado_em: '2026-12-28T10:00:00+00:00', atualizado_em: '2026-12-28T10:00:00+00:00', municipio, lat: null, lon: null,
  resultado: 'incerto', confianca: 0.5, prob_monilia: null, sinais: [], versao_modelo: 't', modelo_dummy: false, status: 'nova',
  simulado: false,
});
const area = (municipio: string): AreaFila => ({
  chave: 'k', municipio, lat: null, lon: null, simulado: false, posicao: 1, pontos: 1, motivos: [],
  esperando_desde: '2026-12-28T10:00:00+00:00', registros: ['1'],
});

describe('ApiService: nome do município', () => {
  let api: ApiService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    api = TestBed.inject(ApiService);
    http = TestBed.inject(HttpTestingController);
  });

  it('envia o registro novo com inicial maiúscula', async () => {
    const nova: NovaOcorrencia = {
      municipio: ' santa cruz da vitória ', consentimento_localizacao: false, versao_consentimento: null, lat: null, lon: null,
      resultado: 'incerto', confianca: 0.5, prob_monilia: null, sinais: [], versao_modelo: 't', modelo_dummy: false,
    };
    const resposta = api.registrar(nova);
    const pedido = http.expectOne((r) => r.method === 'POST' && r.url.endsWith('/api/ocorrencias'));
    expect(pedido.request.body.municipio).toBe('Santa Cruz da Vitória');
    pedido.flush(oc('Santa Cruz da Vitória'));
    expect((await resposta).municipio).toBe('Santa Cruz da Vitória');
  });

  it('mostra com inicial maiúscula os registros e as áreas que chegam em minúsculas', async () => {
    const lista = api.listar();
    http.expectOne((r) => r.url.endsWith('/api/ocorrencias')).flush({ itens: [oc('itacaré')], total: 1 });
    expect((await lista)[0].municipio).toBe('Itacaré');

    const fila = api.fila();
    http
      .expectOne((r) => r.url.endsWith('/api/ocorrencias/fila'))
      .flush({ a_verificar: [area('itacaré')], em_andamento: [area('barra do rocha')], criterios: [], raio_km: 10, janela_dias: 30 });
    const f = await fila;
    expect(f.a_verificar[0].municipio).toBe('Itacaré');
    expect(f.em_andamento[0].municipio).toBe('Barra do Rocha');

    const mudou = api.mudarSituacao('1', 'em_verificacao');
    http.expectOne((r) => r.method === 'PATCH').flush(oc('itacaré'));
    expect((await mudou).municipio).toBe('Itacaré');
  });
});
