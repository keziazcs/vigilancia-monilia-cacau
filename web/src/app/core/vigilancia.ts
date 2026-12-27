import { Ocorrencia, Ponto, Triagem } from './modelos';
import { TEXTO_RESULTADO, rotuloSinal } from './textos';

/** Registros que caem na mesma célula de ~1 km viram um só ponto no mapa. */
export interface Foco extends Ponto {
  chave: string;
  itens: Ocorrencia[];
  tipo: 'ativo' | 'confirmado' | 'descartado';
}

export const chaveDoLocal = (o: { lat: number | null; lon: number | null }): string | null =>
  o.lat === null || o.lon === null ? null : `${o.lat.toFixed(2)},${o.lon.toFixed(2)}`;

export function agruparFocos(ocorrencias: Ocorrencia[]): Foco[] {
  const grupos = new Map<string, Ocorrencia[]>();
  for (const o of ocorrencias) {
    const chave = chaveDoLocal(o);
    if (chave) grupos.set(chave, [...(grupos.get(chave) ?? []), o]);
  }
  return [...grupos].map(([chave, itens]) => ({
    chave,
    itens,
    lat: itens[0].lat!,
    lon: itens[0].lon!,
    tipo: itens.some((o) => o.status === 'confirmada_oficial')
      ? 'confirmado'
      : itens.every((o) => o.status === 'descartada')
        ? 'descartado'
        : 'ativo',
  }));
}

/** "hoje", "há 1 dia", "há 5 dias". */
export function haQuantosDias(iso: string, agora = new Date()): string {
  const dias = Math.max(0, Math.floor((agora.getTime() - new Date(iso).getTime()) / 86_400_000));
  return dias === 0 ? 'hoje' : dias === 1 ? 'há 1 dia' : `há ${dias} dias`;
}

/** Faixas só de apresentação: a decisão da triagem é da API. */
export function forcaDoSinal(p: number): 'fraco' | 'moderado' | 'forte' {
  return p < 0.5 ? 'fraco' : p < 0.75 ? 'moderado' : 'forte';
}

/**
 * Probabilidade da classe que o resultado mostra. Numa suspeita de monilíase o campo `confianca` da API é o da
 * classe mais provável, que pode ser outra (o limiar da monilíase é baixo de propósito), então não serve aqui.
 */
export function probabilidadeDoResultado(t: Triagem): number | null {
  if (t.resultado === 'incerto') return null;
  return t.probabilidades[t.resultado === 'suspeita_monilia' ? 'monilia' : t.resultado] ?? null;
}

/** Texto para o técnico encaminhar. É montado no aparelho e pode ter o ponto exato, que nunca vai para a API. */
export function montarRelatorio(o: Ocorrencia, pontoExato: Ponto | null): string {
  const analisada = o.resultado !== 'nao_analisada';
  const quando = new Date(o.criado_em).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
  return [
    'RELATÓRIO DE SUSPEITA FITOSSANITÁRIA EM CACAU',
    `Registro: ${o.id}`,
    `Data: ${quando}`,
    `Município: ${o.municipio}`,
    `Local: ${pontoExato ? `${pontoExato.lat.toFixed(5)}, ${pontoExato.lon.toFixed(5)}` : 'não informado'}`,
    `Triagem por foto: ${TEXTO_RESULTADO[o.resultado].curto}${o.modelo_dummy ? ' (modelo de demonstração)' : ''}`,
    `Sinais observados no fruto: ${o.sinais.map(rotuloSinal).join('; ') || 'nenhum marcado'}`,
    ...(analisada ? [`Versão do modelo: ${o.versao_modelo}`] : []),
    '',
    `${analisada ? 'Triagem automática' : 'Registro de campo'}, sem valor de laudo. Só a análise oficial confirma a doença.`,
    'Nenhum fruto, casca ou muda deve sair da área até a verificação.',
  ].join('\n');
}
