import { Ocorrencia, Ponto } from './modelos';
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

const PALAVRAS_MINUSCULAS = new Set(['de', 'da', 'do', 'das', 'dos', 'e']);

/**
 * Nome de município com inicial maiúscula, mesmo digitado em minúsculas:
 * "santa cruz da vitória" vira "Santa Cruz da Vitória". De, da, do, das, dos e "e" ficam minúsculas
 * (menos no começo); partes com hífen também ganham maiúscula ("pau-brasil" vira "Pau-Brasil").
 */
export function nomeDeMunicipio(texto: string): string {
  const maiuscula = (p: string) => p.charAt(0).toLocaleUpperCase('pt-BR') + p.slice(1);
  return texto
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((palavra, i) => {
      const p = palavra.toLocaleLowerCase('pt-BR');
      return i > 0 && PALAVRAS_MINUSCULAS.has(p) ? p : p.split('-').map(maiuscula).join('-');
    })
    .join(' ');
}

/** "hoje", "há 1 dia", "há 5 dias". */
export function haQuantosDias(iso: string, agora = new Date()): string {
  const dias = Math.max(0, Math.floor((agora.getTime() - new Date(iso).getTime()) / 86_400_000));
  return dias === 0 ? 'hoje' : dias === 1 ? 'há 1 dia' : `há ${dias} dias`;
}

/** Texto para o técnico encaminhar. É montado no aparelho e pode ter o ponto exato, que nunca vai para a API. */
export function montarRelatorio(o: Ocorrencia, pontoExato: Ponto | null): string {
  const analisada = o.resultado !== 'nao_analisada';
  const quando = new Date(o.criado_em).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
  return [
    'RELATÓRIO DE SUSPEITA FITOSSANITÁRIA EM CACAU',
    `Registro: ${o.id}`,
    `Data: ${quando}`,
    `Município: ${nomeDeMunicipio(o.municipio)}`,
    `Local: ${pontoExato ? `${pontoExato.lat.toFixed(5)}, ${pontoExato.lon.toFixed(5)}` : 'não informado'}`,
    `Triagem por foto: ${TEXTO_RESULTADO[o.resultado].curto}${o.modelo_dummy ? ' (modelo de demonstração)' : ''}`,
    `Sinais observados no fruto: ${o.sinais.map(rotuloSinal).join('; ') || 'nenhum marcado'}`,
    ...(analisada ? [`Versão do modelo: ${o.versao_modelo}`] : []),
    '',
    `${analisada ? 'Triagem automática' : 'Registro de campo'}, sem valor de laudo. Só a análise oficial confirma a doença.`,
    'Nenhum fruto, casca ou muda deve sair da área até a verificação.',
    '',
    // Preenchido à mão por quem envia: estes dados não vão para a API.
    'Preencha antes de enviar:',
    'Propriedade: ____________________',
    'Localidade: ____________________',
    'Como chegar: ____________________',
    'Desde quando os sinais aparecem: ____________________',
    'Contato de quem registrou: ____________________',
  ].join('\n');
}
