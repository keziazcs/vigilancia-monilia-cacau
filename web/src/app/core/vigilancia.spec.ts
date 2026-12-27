import { Ocorrencia, Triagem } from './modelos';
import { TEXTO_RESULTADO } from './textos';
import { agruparFocos, haQuantosDias, montarRelatorio, probabilidadeDoResultado } from './vigilancia';

const oc = (mudancas: Partial<Ocorrencia> = {}): Ocorrencia => ({
  id: 'occ_1', criado_em: '2026-12-22T12:00:00+00:00', atualizado_em: '2026-12-22T12:00:00+00:00', municipio: 'Ilhéus',
  lat: -14.79, lon: -39.05, resultado: 'suspeita_monilia', confianca: 0.6, prob_monilia: 0.35, sinais: ['mancha_oleosa'],
  versao_modelo: 't1', modelo_dummy: false, status: 'nova', simulado: false, ...mudancas,
});

describe('vigilância', () => {
  it('junta registros da mesma região e deixa de fora os sem localização', () => {
    const focos = agruparFocos([oc(), oc({ id: 'occ_2' }), oc({ id: 'occ_3', lat: -15.29 }), oc({ id: 'occ_4', lat: null, lon: null })]);
    expect(focos.map((f) => f.itens.length)).toEqual([2, 1]);
  });

  it('só marca o ponto como descartado quando todos foram descartados', () => {
    expect(agruparFocos([oc({ status: 'descartada' }), oc()])[0].tipo).toBe('ativo');
    expect(agruparFocos([oc({ status: 'descartada' })])[0].tipo).toBe('descartado');
    expect(agruparFocos([oc({ status: 'confirmada_oficial' }), oc()])[0].tipo).toBe('confirmado');
  });

  it('na suspeita usa a probabilidade da monilíase, não a da classe mais provável', () => {
    const t = { resultado: 'suspeita_monilia', confianca: 0.6, probabilidades: { monilia: 0.35, podridao_parda: 0.6, sadio: 0.05 } } as unknown as Triagem;
    expect(probabilidadeDoResultado(t)).toBe(0.35);
    expect(probabilidadeDoResultado({ ...t, resultado: 'incerto' })).toBeNull();
  });

  it('monta o relatório com o ponto exato e sem valor de laudo', () => {
    const r = montarRelatorio(oc(), { lat: -14.793541, lon: -39.046412 });
    expect(r).toContain('-14.79354, -39.04641');
    expect(r).toContain('sem valor de laudo');
  });

  it('não fala em triagem automática quando a foto não foi analisada', () => {
    const r = montarRelatorio(oc({ resultado: 'nao_analisada' }), null);
    expect(r).toContain('Foto não analisada pelo modelo');
    expect(r).not.toContain('Triagem automática');
    expect(r).not.toContain('Versão do modelo');
  });

  it('nunca afirma diagnóstico nos textos', () => {
    const tudo = JSON.stringify(TEXTO_RESULTADO).toLowerCase();
    for (const proibido of ['detectad', 'diagnosticad', 'fruto sadio', 'não é monilíase']) expect(tudo).not.toContain(proibido);
  });
});

describe('tempo de espera', () => {
  it('conta dias completos e não fica negativo', () => {
    const agora = new Date('2026-12-26T12:00:00Z');
    expect(haQuantosDias('2026-12-26T08:00:00+00:00', agora)).toBe('hoje');
    expect(haQuantosDias('2026-12-25T11:00:00+00:00', agora)).toBe('há 1 dia');
    expect(haQuantosDias('2026-12-20T11:00:00+00:00', agora)).toBe('há 6 dias');
    expect(haQuantosDias('2026-12-27T00:00:00+00:00', agora)).toBe('hoje');
  });
});
