import { etapaDaArea, linkDeRota, motivoCurto, mudarVarios, nomearAreas, simulacao, verFila } from './areas';
import { AreaFila, Ocorrencia } from './modelos';

const area = (m: Partial<AreaFila> = {}): AreaFila => ({
  chave: 'k', municipio: 'Ilhéus', lat: -14.79, lon: -39.05, simulado: false, posicao: 1, pontos: 1, motivos: [],
  esperando_desde: '2026-12-20T12:00:00+00:00', registros: [], ...m,
});
const oc = (id: string, m: Partial<Ocorrencia> = {}): Ocorrencia => ({
  id, criado_em: '2026-12-20T10:00:00+00:00', atualizado_em: '2026-12-20T10:00:00+00:00', municipio: 'Ilhéus', lat: null,
  lon: null, resultado: 'incerto', confianca: 0.5, prob_monilia: null, sinais: [], versao_modelo: 't', modelo_dummy: false,
  status: 'nova', simulado: false, ...m,
});

describe('motivoCurto', () => {
  it('mostra até dois sinais, o de mais peso primeiro', () => {
    expect(motivoCurto([], ['deformacao', 'mancha_oleosa', 'po_branco_creme'])).toBe('Pó branco e mancha oleosa');
    expect(motivoCurto([], ['deformacao'])).toBe('Deformação');
    expect(motivoCurto([{ texto: 'Mancha marrom de aspecto oleoso vista no fruto', pontos: 2 }])).toBe('Mancha oleosa');
  });

  it('sem sinal, diz de onde veio a posição', () => {
    expect(motivoCurto([{ texto: 'Caso confirmado por laudo oficial a até 10 km', pontos: 3 }])).toBe('Caso confirmado por perto');
    expect(motivoCurto([{ texto: '1 outra suspeita com sinais a até 10 km nos últimos 30 dias', pontos: 1 }])).toBe('Suspeita por perto');
    expect(motivoCurto([{ texto: '2 outras suspeitas com sinais no mesmo município', pontos: 2 }])).toBe('Suspeita por perto');
    expect(motivoCurto([{ texto: 'Foto com leitura compatível com monilíase', pontos: 1 }])).toBe('Só a leitura da foto');
    expect(
      motivoCurto([
        { texto: 'Foto com leitura compatível com monilíase', pontos: 1 },
        { texto: 'Caso confirmado por laudo oficial no mesmo município', pontos: 3 },
      ]),
    ).toBe('Caso confirmado por perto');
  });

  it('sem motivo nenhum', () => {
    expect(motivoCurto([])).toBe('Nenhum sinal marcado');
  });
});

describe('nomearAreas', () => {
  it('dá letra pela data do registro mais antigo, sem ligar para acento e maiúscula', () => {
    const registros = new Map([
      ['r1', oc('r1', { criado_em: '2026-12-22T10:00:00+00:00' })],
      ['r2', oc('r2', { criado_em: '2026-12-18T10:00:00+00:00' })],
    ]);
    const nomes = nomearAreas(
      [
        area({ chave: 'a', municipio: 'Itabuna', registros: ['r1'] }),
        area({ chave: 'b', municipio: 'ITABUNA ', registros: ['r2'] }),
        area({ chave: 'c', municipio: 'Ilhéus' }),
        area({ chave: 'd', municipio: 'São José da Vitória', esperando_desde: '2026-12-25T00:00:00+00:00' }),
        area({ chave: 'e', municipio: 'Sao Jose da Vitoria', esperando_desde: '2026-12-24T00:00:00+00:00' }),
      ],
      registros,
    );
    expect(nomes.get('b')).toBe('ITABUNA , área A');
    expect(nomes.get('a')).toBe('Itabuna, área B');
    expect(nomes.get('c')).toBe('Ilhéus');
    expect(nomes.get('e')).toBe('Sao Jose da Vitoria, área A');
    expect(nomes.get('d')).toBe('São José da Vitória, área B');
  });

  it('vale para áreas a verificar e em andamento juntas, com o mesmo nome em todo lugar', () => {
    const fila = {
      a_verificar: [area({ chave: 'x', municipio: 'Itabuna', esperando_desde: '2026-12-21T00:00:00+00:00' })],
      em_andamento: [area({ chave: 'y', municipio: 'Itabuna', posicao: null, esperando_desde: '2026-12-19T00:00:00+00:00' })],
      criterios: [], raio_km: 10, janela_dias: 30,
    };
    const { aVerificar, emAndamento } = verFila(fila, []);
    expect(aVerificar[0].nome).toBe('Itabuna, área B');
    expect(emAndamento[0].nome).toBe('Itabuna, área A');
  });
});

describe('demais regras das áreas', () => {
  it('simulação: nenhum, alguns ou todos', () => {
    expect(simulacao([area()])).toBe('nenhum');
    expect(simulacao([area(), area({ simulado: true })])).toBe('alguns');
    expect(simulacao([area({ simulado: true })])).toBe('todos');
  });

  it('etapa atual é a menos adiantada e rota só com localização', () => {
    expect(etapaDaArea([oc('1', { status: 'em_verificacao' }), oc('2', { status: 'comunicada_adab' })])).toBe(1);
    expect(etapaDaArea([oc('1', { status: 'em_verificacao' })])).toBe(2);
    expect(linkDeRota({ lat: -14.79, lon: -39.05 })).toBe('https://www.google.com/maps/dir/?api=1&destination=-14.79,-39.05');
    expect(linkDeRota({ lat: null, lon: null })).toBeNull();
  });

  it('mudarVarios para no primeiro erro e conta só o que mudou', async () => {
    const vistos: string[] = [];
    const r = await mudarVarios(async (id) => {
      if (id === 'b') throw new Error('falhou');
      vistos.push(id);
    }, ['a', 'b', 'c'], 'em_verificacao');
    expect(r.feitos).toEqual(['a']);
    expect(r.erro).toBeInstanceOf(Error);
    expect(vistos).toEqual(['a']);
  });
});
