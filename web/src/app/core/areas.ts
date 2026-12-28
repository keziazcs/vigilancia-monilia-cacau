import { AreaFila, Criterio, Fila, Ocorrencia, Sinal, Situacao } from './modelos';
import { chaveDoLocal } from './vigilancia';

/** Área da fila com o nome que aparece na tela, o motivo curto e os registros dela. */
export interface AreaVista extends AreaFila {
  nome: string;
  curto: string;
  itens: Ocorrencia[];
}

/** Na ordem do peso que a API dá a cada sinal (api/app/prioridade.py: 4, 2, 2). */
const SINAIS_CURTOS: [Sinal, string, string][] = [
  ['po_branco_creme', 'Pó branco', 'Pó branco ou creme visto no fruto'],
  ['mancha_oleosa', 'Mancha oleosa', 'Mancha marrom de aspecto oleoso vista no fruto'],
  ['deformacao', 'Deformação', 'Fruto visto com deformação ou inchaços'],
];

/**
 * Motivo em poucas palavras para a lista: até dois sinais vistos, o de mais peso primeiro.
 * Sem sinal, diz de onde veio a posição, pelo motivo de mais pontos.
 */
export function motivoCurto(motivos: Criterio[], sinais: Sinal[] = []): string {
  const vistos = SINAIS_CURTOS.filter(([s, , texto]) => sinais.includes(s) || motivos.some((m) => m.texto === texto))
    .slice(0, 2)
    .map(([, curto]) => curto);
  if (vistos.length) return vistos.length === 1 ? vistos[0] : `${vistos[0]} e ${vistos[1].toLowerCase()}`;
  for (const m of [...motivos].sort((a, b) => b.pontos - a.pontos)) {
    if (m.texto.startsWith('Caso confirmado')) return 'Caso confirmado por perto';
    if (/outras? suspeitas?/.test(m.texto)) return 'Suspeita por perto';
    if (m.texto.startsWith('Foto com leitura')) return 'Só a leitura da foto';
  }
  return 'Nenhum sinal marcado';
}

const normalizar = (texto: string) =>
  texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim();

/**
 * Nome de cada área aberta. Município com mais de uma área ganha letra ("Itabuna, área A"),
 * na ordem do registro mais antigo. Acento e maiúscula não contam na comparação.
 */
export function nomearAreas(areas: AreaFila[], registros: Map<string, Ocorrencia> = new Map()): Map<string, string> {
  const maisAntigo = (a: AreaFila) =>
    a.registros.map((id) => registros.get(id)?.criado_em).filter((d) => d !== undefined).sort()[0] ?? a.esperando_desde;
  const porMunicipio = new Map<string, AreaFila[]>();
  for (const a of areas) {
    const chave = normalizar(a.municipio);
    porMunicipio.set(chave, [...(porMunicipio.get(chave) ?? []), a]);
  }
  const nomes = new Map<string, string>();
  for (const grupo of porMunicipio.values()) {
    if (grupo.length === 1) {
      nomes.set(grupo[0].chave, grupo[0].municipio);
      continue;
    }
    const ordem = grupo
      .map((a) => ({ a, desde: new Date(maisAntigo(a)).getTime() }))
      .sort((x, y) => x.desde - y.desde || x.a.chave.localeCompare(y.a.chave));
    ordem.forEach(({ a }, i) => nomes.set(a.chave, `${a.municipio}, área ${letra(i)}`));
  }
  return nomes;
}

/** A, B, …, Z, AA, AB… */
function letra(i: number): string {
  return (i >= 26 ? letra(Math.floor(i / 26) - 1) : '') + String.fromCharCode(65 + (i % 26));
}

/** Junta a fila com os registros: nome com letra, motivo curto e os registros de cada área. */
export function verFila(fila: Fila | null, todas: Ocorrencia[]): { aVerificar: AreaVista[]; emAndamento: AreaVista[] } {
  const porId = new Map(todas.map((o) => [o.id, o]));
  const abertas = [...(fila?.a_verificar ?? []), ...(fila?.em_andamento ?? [])];
  const nomes = nomearAreas(abertas, porId);
  const ver = (a: AreaFila): AreaVista => {
    const itens = a.registros.map((id) => porId.get(id)).filter((o) => o !== undefined);
    return { ...a, nome: nomes.get(a.chave) ?? a.municipio, curto: motivoCurto(a.motivos, itens.flatMap((o) => o.sinais)), itens };
  };
  return { aVerificar: (fila?.a_verificar ?? []).map(ver), emAndamento: (fila?.em_andamento ?? []).map(ver) };
}

/** Nome por ponto do mapa (chave de ~1 km). Num ponto com área real e simulada, vale a que vem primeiro. */
export function nomesPorLocal(areas: AreaVista[]): Map<string, string> {
  const nomes = new Map<string, string>();
  for (const a of areas) {
    const local = chaveDoLocal(a);
    if (local && !nomes.has(local)) nomes.set(local, a.nome);
  }
  return nomes;
}

/** "todos" quando toda área é simulada (uma frase basta); "alguns" pede etiqueta em cada simulada. */
export function simulacao(areas: AreaFila[]): 'nenhum' | 'alguns' | 'todos' {
  const n = areas.filter((a) => a.simulado).length;
  return n === 0 ? 'nenhum' : n === areas.length ? 'todos' : 'alguns';
}

/** Etapa atual da área no caminho de 4 passos: a menos adiantada entre os registros dela. */
export const ETAPAS = [
  'Registrada',
  'Comunicada à Adab',
  'Em verificação no campo',
  'Encerrada, por laudo oficial ou descarte',
] as const;

const ETAPA_DA_SITUACAO: Record<Situacao, number> = {
  nova: 0,
  comunicada_adab: 1,
  em_verificacao: 2,
  confirmada_oficial: 3,
  descartada: 3,
};

export function etapaDaArea(itens: Ocorrencia[]): number {
  return itens.length ? Math.min(...itens.map((o) => ETAPA_DA_SITUACAO[o.status])) : 0;
}

/** Link de rota no Google Maps. O ponto guardado já é arredondado (~1 km), então leva à região. */
export const linkDeRota = (a: { lat: number | null; lon: number | null }): string | null =>
  a.lat === null || a.lon === null ? null : `https://www.google.com/maps/dir/?api=1&destination=${a.lat},${a.lon}`;

/**
 * Muda vários registros, um por vez, pela rota PATCH que já existe. Para no primeiro erro e devolve
 * quais mudaram, para que "Desfazer" volte só esses.
 */
export async function mudarVarios(
  mudar: (id: string, status: Situacao) => Promise<unknown>,
  ids: string[],
  status: Situacao,
): Promise<{ feitos: string[]; erro: unknown }> {
  const feitos: string[] = [];
  try {
    for (const id of ids) {
      await mudar(id, status);
      feitos.push(id);
    }
    return { feitos, erro: null };
  } catch (erro) {
    return { feitos, erro };
  }
}
