import { ResultadoRegistro, Sinal, Situacao } from './modelos';

/** Nome do aplicativo: cabeçalho e título das abas. O index.html repete o nome, e um teste confere que é o mesmo. */
export const NOME_APP = 'FitoRonda';
/** Aparece só no login, junto do nome. */
export const SUBTITULO_APP = 'Vigilância da monilíase do cacau';

/** Mude a versão sempre que mudar o texto de consentimento em suspeita.html: ela é gravada com o registro. */
export const VERSAO_CONSENTIMENTO = 'v2-2026-12';

/** Responsável pelo tratamento dos dados e por liberar contas (definido pela autora em 26/12/2026). */
export const RESPONSAVEL = 'Kézia Carneiro Silva';
export const CONTATO = 'keziasilvaest@gmail.com';
/** Prazo de guarda de registros e contas. A exclusão ao fim do prazo é manual. */
export const PRAZO_GUARDA = '12 meses';
/** Hospedagem prevista em docs/qg/DECISOES.md (D4) e em web/README.md, seção Publicar. Confira antes de publicar. */
export const HOSPEDAGEM = {
  front: 'Vercel',
  api: 'Render',
  banco: 'Supabase (Postgres)',
};

// Regra do projeto: "sinais compatíveis", nunca "detectada"; "sadio" nunca aparece como garantia.
// `leitura` é o que aparece em "O app leu" no passo 3; sem ela, vale `curto`.
export const TEXTO_RESULTADO: Record<ResultadoRegistro, { titulo: string; explicacao: string; curto: string; leitura?: string }> = {
  suspeita_monilia: {
    // É um aviso para conferir, não uma chance alta: 40,9% dos sadios com foto inteira (ml/RESULTADOS.md).
    titulo: 'Alerta: confira o fruto de perto',
    explicacao:
      'A foto parece ter sinais de monilíase, mas isso não confirma a doença. O alerta erra bastante: nos testes, cerca de 3 em cada 10 frutos sadios também receberam este aviso.',
    curto: 'Sinais compatíveis com monilíase',
    leitura: 'Possível monilíase',
  },
  podridao_parda: {
    titulo: 'A foto tem sinais parecidos com podridão-parda',
    explicacao: 'Isso é uma indicação, não um diagnóstico. A monilíase pode ter manchas parecidas.',
    curto: 'Sinais compatíveis com podridão-parda',
  },
  incerto: {
    titulo: 'Não foi possível avaliar esta foto com segurança',
    explicacao: 'Se você viu sinais no fruto, registre a suspeita mesmo assim. A sua observação conta.',
    curto: 'Triagem sem conclusão',
  },
  sadio: {
    titulo: 'Não encontrei nesta foto sinais das doenças que conheço',
    explicacao:
      'Isso não garante que a planta está sadia. A monilíase pode passar semanas sem sinal visível. Se você viu algo estranho, registre.',
    curto: 'Sem sinais aparentes na foto',
  },
  nao_analisada: {
    titulo: 'Foto não analisada',
    explicacao:
      'O modelo só aprendeu com frutos inteiros vistos por fora, então a leitura desta foto não seria confiável. Registre o que você viu no fruto.',
    curto: 'Foto não analisada pelo modelo',
  },
};

export const SINAIS: { id: Sinal; rotulo: string }[] = [
  { id: 'deformacao', rotulo: 'Fruto deformado ou com inchaços' },
  { id: 'mancha_oleosa', rotulo: 'Mancha marrom de aspecto oleoso' },
  { id: 'po_branco_creme', rotulo: 'Pó branco ou creme sobre a mancha' },
];

export const SITUACOES: { id: Situacao; rotulo: string }[] = [
  { id: 'nova', rotulo: 'Nova, sem verificação' },
  { id: 'em_verificacao', rotulo: 'Em verificação no campo' },
  { id: 'comunicada_adab', rotulo: 'Comunicada à Adab pelo técnico' },
  { id: 'confirmada_oficial', rotulo: 'Confirmada por laudo oficial' },
  { id: 'descartada', rotulo: 'Descartada' },
];

/**
 * Copiado das páginas oficiais em CANAIS[].pagina (ver api/knowledge/06 e 07). Confira antes de publicar:
 * a página da Adab não informa data de atualização.
 */
export const CANAIS_LIDOS_EM = '26/12/2026';
export const CANAIS = [
  {
    orgao: 'Adab',
    email: 'epidemiologia.adab@adab.ba.gov.br',
    formulario: 'http://simagem.adab.ba.gov.br/DDSV/notificacao_ddsv/Formulario_notificacao_praga.php',
    pagina: 'http://www.adab.ba.gov.br/contato/notificacao-de-doencas-e-pragas/',
  },
  {
    orgao: 'Ministério da Agricultura',
    email: 'alertapragas@agro.gov.br',
    formulario: null,
    pagina:
      'https://www.gov.br/agricultura/pt-br/assuntos/defesa-agropecuaria/vegetal/notificacao-e-comunicacao-de-novas-pragas',
  },
];

export const CLASSES: Record<string, string> = {
  monilia: 'Monilíase',
  podridao_parda: 'Podridão-parda',
  sadio: 'Sem sinais aparentes',
};

export const rotuloSinal = (s: Sinal): string => SINAIS.find((x) => x.id === s)?.rotulo ?? s;
export const rotuloSituacao = (s: Situacao): string => SITUACOES.find((x) => x.id === s)?.rotulo ?? s;
