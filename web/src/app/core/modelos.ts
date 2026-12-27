// Espelha api/app/schemas.py. Mudou lá, mude aqui.
export type Resultado = 'suspeita_monilia' | 'sadio' | 'podridao_parda' | 'incerto';
/** O registro também pode ser feito sem passar a foto pelo modelo. */
export type ResultadoRegistro = Resultado | 'nao_analisada';
export type Sinal = 'deformacao' | 'mancha_oleosa' | 'po_branco_creme';
export type Situacao = 'nova' | 'em_verificacao' | 'comunicada_adab' | 'confirmada_oficial' | 'descartada';

export interface Saude {
  status: string;
  modelo_carregado: boolean;
  modelo_dummy: boolean;
  versao_modelo: string;
  classes: string[];
  rag_pronto: boolean;
}

export interface Triagem {
  resultado: Resultado;
  rotulo: string;
  confianca: number;
  probabilidades: Record<string, number>;
  motivo: string;
  acao_recomendada: string;
  avisos: string[];
  aviso_legal: string;
  modelo: { nome: string; versao: string; dummy: boolean; limiar_monilia: number; limiar_confianca: number };
  tempo_ms: number;
}

export interface Fonte {
  indice: number;
  arquivo: string;
  titulo: string;
  url: string;
  trecho: string;
  score: number;
}

export interface Orientacao {
  resposta: string;
  fontes: Fonte[];
  /** extrativo, extrativo_fallback, llm:<provedor>, sem_base, sem_resultado ou fora_do_escopo. */
  modo: string;
}

export interface NovaOcorrencia {
  municipio: string;
  consentimento_localizacao: boolean;
  versao_consentimento: string | null;
  lat: number | null;
  lon: number | null;
  resultado: ResultadoRegistro;
  confianca: number;
  prob_monilia: number | null;
  sinais: Sinal[];
  versao_modelo: string;
  modelo_dummy: boolean;
}

export interface Ocorrencia {
  id: string;
  criado_em: string;
  atualizado_em: string;
  municipio: string;
  lat: number | null;
  lon: number | null;
  resultado: ResultadoRegistro;
  confianca: number;
  prob_monilia: number | null;
  sinais: Sinal[];
  versao_modelo: string;
  modelo_dummy: boolean;
  status: Situacao;
  simulado: boolean;
}

export interface Ponto {
  lat: number;
  lon: number;
}

export interface Criterio {
  texto: string;
  pontos: number;
}

export interface AreaFila {
  chave: string;
  municipio: string;
  lat: number | null;
  lon: number | null;
  simulado: boolean;
  posicao: number | null;
  pontos: number;
  motivos: Criterio[];
  esperando_desde: string;
  registros: string[];
}

export interface Fila {
  a_verificar: AreaFila[];
  em_andamento: AreaFila[];
  criterios: Criterio[];
  raio_km: number;
  janela_dias: number;
}

export interface Sessao {
  token: string;
  email: string;
  expira_em: string;
}
