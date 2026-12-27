# 01 — Base de Pesquisa Científica
**Projeto:** Triagem fitossanitária do cacau por foto (sul da Bahia) — Desafio 08 / SENAI CIMATEC
**Agente:** Pesquisa científica (fitopatologia + IA aplicada) · **Data da pesquisa:** 21/12/2026
**Convenção:** ✅ verificado na fonte (URL lida nesta data) · ⚠️ verificado com ressalva · ❌ NÃO VERIFICADO (não usar em slide/documento sem fonte)

---

## 0. Achados que mudam decisões (leia primeiro)

1. **Já existe um app de IA para doenças do cacau na Bahia — e é da UESC (Ilhéus).** O "App do Cacau" / "Cacau Inteligente" foi lançado na 2ª Expocacau (2026), funciona **via WhatsApp** (texto, áudio, imagem), tem modelo de imagem desenvolvido com a **Wageningen University (Holanda)**, financiamento de R$ 450 mil do Instituto Arapyaú, **>1.000 usuários, gratuito**, e alega >90% de acurácia para 8 doenças ✅ ([Movimento Econômico, 15/09/2026](https://movimentoeconomico.com.br/geral/redacao/2026/09/15/universidade-baiana-cria-app-com-ia-para-detectar-doencas-e-pragas-do-cacau/); [Boca](https://boca.com.br/tecnologia/aplicativo-inovador-ajuda-produtores-de-cacau-na-bahia)). O modelo por trás parece ser o **CocoaDoctor** (Pratihast/Wageningen + Deborah Faria/UESC, Tropentag 2026): EfficientNet-B4, 6 classes **incluindo monilíase, podridão parda e vassoura-de-bruxa**, PWA offline ✅ ([Tropentag 2026](https://www.tropentag.de/2026/abstracts/links/Pratihast_8cg0AFWW.pdf)).
   → **Não é possível dizer "primeira IA de triagem de doenças do cacau na Bahia".** A banca/investidor do CIMATEC pode conhecer isso. O posicionamento precisa mudar (ver §3.4).
2. **Lacuna real que sobra:** não um "classificador de doenças" genérico, mas um **fluxo de vigilância para praga quarentenária ausente (monilíase)**: triagem com incerteza explícita e abstenção → orientação fundamentada em documento oficial (RAG com citação) → **registro georreferenciado de suspeita + encaminhamento ao órgão de defesa** (Adab/MAPA). Nenhuma das fontes sobre o App do Cacau menciona monilíase, notificação à defesa ou mapa de ocorrências (verificado nas duas matérias; ausência em matéria ≠ ausência no produto — confirmar).
3. **O gargalo oficial é quantificável:** no serviço gov.br da Ceplac, a avaliação do técnico leva **até 15 dias corridos** e a análise laboratorial **até 60 dias corridos** (+ até 5 dias para o laudo) ✅ ([gov.br](https://www.gov.br/pt-br/servicos/solicitar-analise-e-identificacao-de-pragas-do-cacaueiro)). Esse é o número do problema — melhor do que "tempo não estimado".
4. **Limite biológico da foto:** a monilíase tem fase latente de **40–60 dias** (literatura citada por Leandro-Muñoz et al., 2017) a **60–90 dias** (Embrapa, 2023) sem sintoma externo; e os sintomas iniciais **se confundem com vassoura-de-bruxa** — a diferenciação oficial usa **câmara úmida por 48 h** ou laboratório. → O app só pode dizer "**sinais compatíveis com**", nunca "tem monilíase". Isso precisa estar na UX, no documento e no pitch.
5. **Não existe dataset público de imagens de cacau do Brasil/Bahia** (nenhum encontrado). Todos os de monilíase são da **Colômbia** (e um de origem não declarada). **Vassoura-de-bruxa quase não tem dados públicos** (só ~dezenas de imagens no PhytNet/Equador). → Classe "vassoura-de-bruxa" no MVP é **alto risco**; recomenda-se escopo do classificador = {sadio, monilíase, podridão parda} + **rejeição/"incerto/não é fruto de cacau"**, com vassoura-de-bruxa tratada pelo RAG e por triagem humana.
6. **Narrativa histórica precisa de cuidado:** a própria Ceplac (Nota Técnica 2009) registra a queda de ~397 mil t (1986/87) para <96 mil t (1999/2000), **mas contesta que a vassoura-de-bruxa sozinha explique a queda** (preços baixos, seca e crédito pesaram) ✅. Evitar frase monocausal no pitch.
7. **Bahia não é mais a maior produtora (dado mais recente):** a SEI (release de 2026, dados PAM 2025) coloca a Bahia em **2º lugar, com 44,8%** da produção nacional ✅. O dado "139 mil t em 2023, líder" é correto para 2023, mas está desatualizado.
8. O número "**~69 mil estabelecimentos, ~74% agricultura familiar**" **não foi encontrado em nenhuma fonte** ❌. Substituir por dado verificado ou remover.

---

## 1. Contexto do problema (dados verificados)

### 1.1 Produção
| Dado | Valor | Fonte | Status |
|---|---|---|---|
| Produção Bahia 2023 (amêndoa) | 139.011 t (+0,6% vs 2022); valor R$ 2,4 bi | PAM/IBGE via [Canal Rural, 25/09/2024](https://www.canalrural.com.br/nacional/bahia/bahia-retoma-lideranca-nacional-da-producao-de-cacau/); [Bahia Notícias, 03/10/2024](https://www.bahianoticias.com.br/municipios/noticia/41699-bahia-retoma-posto-de-maior-produtor-de-cacau-do-brasil-agricultura-familiar-impulsiona-numeros) | ✅ (fonte secundária citando PAM) |
| Produção Pará 2023 | 138.471 t (−5,2%) | idem Canal Rural | ✅ |
| Produção Brasil 2024 | 297.509 t (+0,5%); 617.168 ha; 482 kg/ha; valor ≈ R$ 15,3 bi (+229,4%) | [IBGE, PAM 2024 – Informativo](https://biblioteca.ibge.gov.br/visualizacao/periodicos/66/pam_2024_v51_br_informativo.pdf) | ✅ (fonte primária) |
| Valor do cacau na Bahia 2024 | R$ 6,5 bi (+176,7%) | [Seagri-BA, out/2025](https://www.ba.gov.br/seagri/noticias/2025-10/1000139/fruticultura-e-cacau-impulsionam-producao-agricola-baiana-que-alcanca) | ✅ (tonelagem 2024 da Bahia NÃO encontrada ❌ — consultar SIDRA tabela 5457 manualmente; o domínio do IBGE/SIDRA estava bloqueado neste ambiente) |
| Bahia 2025 | Valor R$ 5,80 bi (10,3% do VBP agrícola baiano); **2º lugar nacional, 44,8%** da produção; maiores municípios: Ilhéus, Ibirapitanga, Wenceslau Guimarães, Gandu, Teolândia, Uruçuca, Itacaré | [SEI-BA, Desempenho da Agricultura Baiana em 2025](https://www.ba.gov.br/sei/sites/site-sei/files/2026-10/Desemp_Agricul_Bahia_2025.pdf) | ✅ |
| Maior município produtor do país | Medicilândia (PA) | IBGE PAM 2024 | ✅ |

**Leitura crítica:** o valor da produção explodiu em 2024 (preço internacional), não o volume (+0,5%). Para o pitch: "cada fruto perdido vale muito mais hoje" é um argumento forte e verificável.

### 1.2 Estrutura produtiva
- "80% dos estabelecimentos rurais [da Bahia] pertencem à agricultura familiar" — declaração do diretor da CAR, não dado específico do cacau ⚠️ ([Bahia Notícias](https://www.bahianoticias.com.br/municipios/noticia/41699-bahia-retoma-posto-de-maior-produtor-de-cacau-do-brasil-agricultura-familiar-impulsiona-numeros)).
- "~69 mil estabelecimentos produtores de cacau no sul da Bahia, ~74% agricultura familiar" ❌ **NÃO VERIFICADO** — não localizado. Fonte provável a consultar: Censo Agropecuário 2017, tabela de estabelecimentos por produto da lavoura permanente (SIDRA 6955/6956) — fazer manualmente.

### 1.3 Monilíase (Moniliophthora roreri) — situação sanitária
| Fato | Fonte | Status |
|---|---|---|
| Não registrada na Bahia; perdas "de até 100%" quando não controlada; Adab lançou em **04/05/2026** a Caravana de Educação Sanitária (Projeto Fitossanitário de Prevenção à Monilíase) em Teixeira de Freitas, seguindo para Alcobaça, Itamaraju, Itanhém, Jucuruçu, Mucuri e Prado | [Seagri-BA, 04/05/2026](https://www.ba.gov.br/seagri/noticias/2026-05/1000305/adab-lanca-campanha-de-prevencao-moniliase-no-extremo-sul-da-bahia) | ✅ |
| Brasil: 1º foco em jul/2021, área urbana de **Cruzeiro do Sul (AC)**; 2º em nov/2022, **Tabatinga (AM)**; 3º em jul/2024, **Urucurituba (AM)**; AC e AM sob controle visando erradicação | [Notícias Agrícolas, 16/07/2024](https://www.noticiasagricolas.com.br/noticias/hortifruti/381050-mapa-confirma-novo-foco-de-moniliase-do-cacaueiro-no-amazonas-e-adota-medidas-para-conter-a-praga.amp.html) | ✅ (secundária, citando MAPA) |
| Emergência fitossanitária (risco iminente de introdução) prorrogada por 1 ano para **AC, AM, PA e RO**, vigência a partir de 05/08/2025 (Portaria MAPA nº 818, 21/07/2025) | [MAPA/DOU](https://www.gov.br/agricultura/pt-br/assuntos/sanidade-animal-e-vegetal/sanidade-vegetal/planos-de-contingencia-pragas-ausentes/PORTARIAMAPAN818DE21DEJULHODE2025PORTARIAMAPAN818DE21DEJULHODE2025DOUImprensaNacional.pdf) | ✅ — **nova prorrogação em ago/2026 e focos após 2024: não verificados** ❌ |
| Perdas em países afetados: Equador até 90% dos frutos em algumas áreas; Costa Rica 60–90%; Peru 40–50% da produção nacional; Colômbia 30–40%; até 100% em algumas regiões | Gramacho et al., cap. 17 de *Priorização de pragas quarentenárias ausentes no Brasil* ([MAPA](https://www.gov.br/agricultura/pt-br/assuntos/sanidade-animal-e-vegetal/sanidade-vegetal/planos-de-contingencia-pragas-ausentes/MoniliophthoraroreriLivroPragasPriorizadas_1ed2018259273.pdf)) | ✅ — usar "30% a 100% conforme país/região", **não** "50–100%" |
| Dispersão principalmente pelo vento; a longa distância, **por transporte humano de frutos**; esporos aderem a roupas e calçados | idem | ✅ |
| MAPA criou canal para notificação de suspeitas de novas pragas (descrição, local, data, **imagens quando houver**, contato), aberto a produtores e cidadãos (fev/2026) | [Agrolink, 20/02/2026](https://www.agrolink.com.br/noticias/mapa-cria-canal-exclusivo-para-notificacao-de-suspeitas-de-novas-pragas_511169.html) | ⚠️ URL/nome oficial do canal não encontrados |
| No PNPV/Monilíase, a suspeita vai à unidade local de sanidade vegetal; **confirmação exige laboratório**; inspetores devem fotografar sintomas, com fotos georreferenciadas e rastreáveis | [Manual PNPV Monilíase v1.3](https://www.gov.br/agricultura/pt-br/assuntos/sanidade-animal-e-vegetal/sanidade-vegetal/planos-de-contingencia-pragas-ausentes/copy_of_ManualPNPVMonilasev1.32023.docx.pdf); [Manual de Procedimentos v1.0, 2021](https://www.gov.br/agricultura/pt-br/assuntos/ceplac/publicacoes/moniliase/ManualProcedimentosMoniliaseVERSAO05agosto2021.pdf) | ✅ — **reforça o desenho**: foto georreferenciada + rastreabilidade é exatamente o que o manual valoriza |

**Canal específico da Adab para notificar monilíase:** ❌ não encontrado (a página da campanha só traz contatos gerais da Seagri). **Ação:** antes da apresentação, ligar/e-mail para a Adab e obter o canal oficial; até lá, o app deve orientar "procure o escritório local da Adab ou o canal de notificação do MAPA" sem inventar número.

### 1.4 Vassoura-de-bruxa e podridão parda — peso histórico/atual
- Vassoura-de-bruxa "registrada inicialmente em 1989 no Sul da Bahia"; maior produção nacional em 1990 (356.246 t); microrregião Ilhéus-Itabuna: média 186 mil t/ano (1990–99) → 85 mil t/ano (2000–09) ✅ ([Landau et al., Embrapa](https://www.alice.cnptia.embrapa.br/alice/bitstream/doc/1122655/1/Cap17-EvolucaoProducaoCacau.pdf)).
- Ceplac (2009): 397.362 t em 1986/87; "360 mil toneladas/ano na década de 80"; Bahia 356 mil t (1990/91) → 99 mil t (1999/2000); "<96 mil t na safra 1999/2000"; **contesta a causa única** ✅ ([Ceplac, Nota Técnica 2009](https://www.senado.leg.br/comissoes/CRA/AP/AP20100622_Nota%20Tecnica-2009.pdf)). Correção ao briefing: "~400 mil → ~96 mil t" é aceitável **com** a ressalva de multicausalidade; "~400 mil" deve virar "~397 mil t (1986/87)".
- Podridão parda: na Bahia, associada a ***Phytophthora palmivora*** e ***P. theobromicola*** (isolados antes identificados como *P. citrophthora* foram reclassificados); responde por ~50% das perdas por pragas e doenças no cacau (contexto global citado pelos autores) ✅ ([Decloquement et al., 2021](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC8015942/)). Agrolink cita perdas de 25–30% da produção anual na Bahia ⚠️ (fonte não científica, sem referência primária).

---

## 2. Biologia das doenças → implicações para rótulos e UX

### 2.1 Monilíase (*Moniliophthora roreri*) — ataca **somente frutos**
| Estágio | Sinal visível em foto? | Descrição | Fonte |
|---|---|---|---|
| Infecção/latência (40–90 dias) | **NÃO** | Fruto parece sadio por fora, já colonizado internamente. Frutos até ~90 dias são os mais suscetíveis | Embrapa CT 166 (60–90 d); Leandro-Muñoz et al. 2017 (40–60 d, citando literatura) |
| Gibas/"caroços" (frutos jovens, <~2–3 meses) | Parcial (relevo, depende do ângulo/luz) | Pequenos inchaços/deformações na casca verde; frutos jovens podem se distorcer 30–45 dias após infecção | Embrapa CT 166; Gramacho et al. |
| Amadurecimento precoce / "ilhas verdes" / pontos amarelos (verde) ou alaranjados (vermelho) | Sim, mas **baixo contraste e ambíguo** (confunde com maturação normal) | — | Leandro-Muñoz et al. 2017; Embrapa |
| Manchas oleosas/aquosas | Difícil em foto | Pontos de aspecto oleoso | Embrapa; Leandro-Muñoz |
| **Mancha "chocolate"** (marrom-escura, borda irregular, às vezes halo amarelo) | **SIM** | ~75 dias após infecção (citado) | Leandro-Muñoz; Gramacho; Manual PNPV |
| **Pseudoestroma branco + esporulação creme/cinza/marrom (pó)** | **SIM — sinal mais diagnóstico** | Estroma branco 5–7 dias (Gramacho) ou 2–3 semanas (Embrapa) após a mancha; esporos 7–10 dias depois | Embrapa; Gramacho; Manual PNPV |
| Necrose interna, sementes aderidas/fundidas | Só se o fruto for **aberto** | — | Embrapa; Gramacho |
| Fruto mumificado na planta | Sim (mas inespecífico) | Pode esporular por até 9 meses | Leandro-Muñoz; Embrapa |

Mapeamento direto com o **CocoaMoniliaDataSet**: h0 (sadio), m1 (gibas, ciclo 1), m2 (mancha marrom/oleosa, ciclos 2–3), m3 (esporulação, ciclo 4) ✅. **m1 é a classe mais valiosa (precoce) e a mais difícil**; m3 é a mais fácil e a menos útil para prevenção (já há esporos dispersando).

### 2.2 Vassoura-de-bruxa (*Moniliophthora perniciosa*)
- Fruto: amarelecimento precoce, casca escurecida com **lesões deprimidas**, fruto endurecido internamente; frutos deformados tipo **"morango" e "cenoura"** (de almofadas florais infectadas); cogumelos em frutos doentes em alta umidade ✅ ([Souza et al., Incaper/Ceplac, 2007](https://biblioteca.incaper.es.gov.br/digital/bitstream/item/48/1/Vassoura-de-bruxadoCacaueiro.pdf)).
- Ramos: superbrotamento ("vassouras") — **sintoma de ramo, não de fruto**; uma foto só do fruto perde o sinal mais característico.

### 2.3 Podridão parda (*Phytophthora* spp.)
- Lesões iniciais pequenas (1–2 mm), arredondadas, castanho-escuras, que crescem e ficam elípticas, castanhas, firmes; pode infectar fruto em qualquer idade ⚠️ ([Agrolink](https://www.agrolink.com.br/problemas/podridao-parda_1637.html) — buscar descrição em boletim Ceplac para a versão final).

### 2.4 Confusões que o modelo e a UX precisam assumir
| Par | Por que confunde | Como resolver (oficial) | Implicação |
|---|---|---|---|
| Monilíase × vassoura-de-bruxa | Sintomas iniciais semelhantes (Embrapa; Manual PNPV; Gramacho) | Monilíase **não** gera frutos "morango/cenoura"; **massa de esporos** abundante só na monilíase; **câmara úmida 48 h** | App deve pedir foto adicional/checagem de pó branco-creme e sugerir o teste da câmara úmida (é o protocolo do Manual) |
| Monilíase (mancha chocolate) × podridão parda | Ambas são manchas marrons no fruto | Esporulação branca-creme densa vs. lesão castanha firme (verificar descrição Ceplac) | Classe Phytophthora é o principal falso positivo esperado → reportar matriz de confusão |
| Monilíase precoce × amadurecimento normal | Amarelecimento/ilhas verdes | Laboratório | Não prometer detecção pré-sintomática |
| Fruto × não-fruto/fundo | Usuário real envia folha, tronco, foto borrada | — | Classe de rejeição/OOD (CocoaDoctor reduziu falsos positivos ao adicionar imagens "não-cacau" ✅) |

**Decisão de rótulo recomendada (MVP):** saída = {sadio, sinais compatíveis com monilíase (com subestágio inicial/avançado se o dado permitir), sinais compatíveis com podridão parda, **incerto/foto inadequada**}. Vassoura-de-bruxa: **não** como classe treinada (falta dado), mas tratada no RAG + perguntas ("há frutos deformados tipo morango/cenoura? vassouras nos ramos?").

---

## 3. Estado da arte

### 3.1 Trabalhos acadêmicos de visão computacional em frutos de cacau
| Trabalho | País/dados | Classes | Modelo | Métrica reportada | Limitações (críticas) |
|---|---|---|---|---|---|
| **Pratihast, Franke, Cappello & Faria — CocoaDoctor** (Tropentag 2026) | Kaggle "cocoa localisation" + 1.000–1.500 imagens de fundo; ~5.956 imagens | sadio, monilíase, Phytophthora, vassoura-de-bruxa, "corncob", não-cacau | EfficientNet-B4 → ONNX → PWA offline | Acurácia 93,95%; F1 ponderado 0,94; **F1 das doenças 0,74–0,89** | Resumo de congresso; teste entre regiões é trabalho futuro; classes de doença sub-representadas |
| Souza Jr. et al. (SBC/ERIN, ~2024) | Kaggle Filipinas + Colômbia (Serrano 2020) + fazendas do **Pará** | sadio, vassoura-de-bruxa, podridão parda | CNN própria (~504 mil params), Flask + React Native (CIDD) | Acurácia 93%; erro ~12% em vassoura-de-bruxa | Inconsistências no tamanho do teste; 150×150 px |
| Sykes, Denby & Franks (2024), *Applications in Plant Sciences* | Equador (INIAP), 240 RGB + 240 IR | podridão parda, monilíase, sadio, vassoura-de-bruxa | PhytNet vs ResNet18/EfficientNet | **F1 val. 0,61–0,71** (10-fold) | Dataset minúsculo; sol forte confunde modelos em monilíase — **evidência honesta de que o problema é difícil** |
| Equador (arXiv 2401.01247) | Mocache + Kaggle YOLOv4, ~500 imagens | black pod, monília, sadio | EfficientDet-Lite4 (TF-Lite) | Precisão média **35%** | Um local, 3 dias; resultados fracos chamados de "satisfatórios" |
| Pagaduan et al. (arXiv 2602.00216, 2026) | Filipinas | doenças locais + nível de black pod | DL, app offline | 96,93% val.; **concordância de campo 84,2%** com técnicos | Dataset não descrito no resumo — mas é o único com **validação de campo** → bom modelo de protocolo |
| Anduyan et al. (arXiv 2504.12992, 2025) | 6.000 imagens balanceadas/aumentadas, fonte não declarada | black pod, pod borer, sadio | Ensembles de CNN | **100%** acurácia (bagging) | Acurácia perfeita + fonte não declarada → sinal de vazamento/overfitting; usar como **contraexemplo** |
| Sudjud et al. (2025), *MMEP* | Indonésia + Kaggle, 4.291 imgs | sadio × podre | YOLO-v9 | mAP 0,99 | Sem teste de campo; binário |

**Padrão do estado da arte:** acurácias de 93–100% em teste do *mesmo* dataset; quando há teste mais honesto (validação cruzada pequena, campo, ou por classe), cai para **F1 0,61–0,89** ou **84% de concordância**. Quase ninguém reporta: calibração de confiança, abstenção, avaliação cross-dataset/cross-país. **Isso é a oportunidade científica.**

### 3.2 Apps e serviços existentes
| Solução | O que faz | Cobre monilíase? | Status |
|---|---|---|---|
| **App do Cacau / Cacau Inteligente (UESC + Wageningen + Arapyaú/PCTSul)** | Chatbot WhatsApp; texto/áudio/imagem; diagnóstico preliminar de ~8 doenças, ~11 pragas e deficiência de K; indica quando procurar profissional | Não citado nas matérias; o CocoaDoctor (modelo relacionado) tem classe monilíase | ✅ ativo, >1.000 usuários, gratuito (set/2026) |
| Ceplac — "Solicitar análise e identificação de pragas do cacaueiro" (gov.br, lançado ago/2022) | Envio de fotos/vídeos/áudio; **análise humana**; até 15 d (técnico) + até 60 d (lab) + 5 d (laudo); exige conta gov.br | Sim (via técnico/lab) | ✅ ([gov.br](https://www.gov.br/pt-br/servicos/solicitar-analise-e-identificacao-de-pragas-do-cacaueiro); [Cultivar, ago/2022](https://www.revistacultivar.com.br/noticias/tecnologia-auxilia-produtores-na-identificacao-de-novas-doencas-e-pragas-no-cacaueiro)) |
| Theo (Nestlé) | Chatbot WhatsApp com base no Boletim Técnico 221 da Ceplac; perguntas de manejo | Não (sem imagem) | ⚠️ notícia de dez/2021; status atual não verificado |
| Plantix | App de diagnóstico por foto (50 culturas, 500 ameaças); biblioteca tem páginas de "Black Pods Disease" e "Frosty Pod Rot" (cacau) | Biblioteca sim; **diagnóstico de cacau no app e suporte ao Brasil/português: não verificado** ❌ | [FAO Observatory](https://agritechobservatory.review.fao.org/en/plantix-crop-doctor); [Plantix](https://plantix.net/en/library/plant-diseases/100402/frosty-pod-rot/) |
| Alerta de doença do cacau (IICA Atlas / Dimitra) | Previsão mensal de risco de **black pod** por coordenadas (ML + dados geolocalizados), sem foto | Não | ⚠️ ([IICA](https://aguayagricultura.iica.int/en/tecnologias-1/alerta-de-enfermedad-del-cacao)) |

### 3.3 Lacuna real (reformulada com honestidade)
O que **já existe**: classificar doenças de cacau por foto (academia e UESC); análise humana oficial (Ceplac, lenta).
O que **não foi encontrado** em nenhuma fonte:
1. Ferramenta focada em **vigilância de praga quarentenária ausente** na Bahia, cujo desfecho não é "diagnóstico" e sim **suspeita rastreável** (foto georreferenciada + timestamp + confiança + estágio) pronta para encaminhar ao órgão de defesa — alinhada ao que o Manual PNPV exige dos registros fotográficos.
2. Classificador que **declara incerteza e se abstém** (risk-coverage, calibração) — nenhum trabalho de cacau revisado reporta isso.
3. **Avaliação de transferência de domínio** (treina em Colômbia, testa em outro dataset/país) — ninguém reporta; é exatamente o risco de usar isso na Bahia.
4. Orientação por **LLM + RAG restrito a documentos oficiais com citação da fonte** (MAPA/Ceplac/Embrapa/Adab), em vez de chatbot genérico.

### 3.4 Posicionamento recomendado
"**Sentinela da monilíase**: uma camada de vigilância participativa para uma praga que ainda não chegou à Bahia — triagem com incerteza explícita, orientação baseada em documentos oficiais e registro rastreável de suspeitas para a defesa agropecuária." Citar o App do Cacau/CocoaDoctor e o serviço da Ceplac como **trabalhos relacionados e potenciais parceiros/integradores** (a UESC/PCTSul em Ilhéus é parceira natural para incubação e validação), não como concorrentes ignorados. Esconder a existência deles é o maior risco de reputação diante da banca.

---

## 4. Datasets

| Dataset | Tamanho | Classes | Anotação | Origem/captura | Licença | Link | Status |
|---|---|---|---|---|---|---|---|
| **CocoaMoniliaDataSet** (Alvarado et al., *Data in Brief* v.64, 112447, 2026) | 1.953 JPG RGB; 2.123 instâncias; ~6,2 GB | h0, m1, m2, m3 | Polígonos (CVAT) → COCO, YOLO, máscaras; splits train/val/test fornecidos | Colômbia (Santander e Antioquia), set/2024–fev/2025, smartphones (Galaxy A24, iPhone 14, Moto g54), manhã/tarde, sem chuva, sem flash | CC BY 4.0 | [Artigo](https://pmc.ncbi.nlm.nih.gov/articles/PMC12834835/) · [Zenodo 10.5281/zenodo.17716661](https://zenodo.org/records/17716661) · [GitHub](https://github.com/joanfco30/CocoaMoniliaDataSet) | ✅ **Principal para o MVP** |
| **Image Dataset of Healthy and Monilia-Infected Cocoa Pods** (Sánchez-Flores; Rengifo-Lozano, Mendeley v1, 08/10/2026) | 2.184 (1.342 monília; 842 sadio) | sadio, monília (binário) | Classificação (pastas) | **Local e condições não declarados** ❌ | CC BY 4.0 | [doi:10.17632/ykbtpsyfv9.1](https://data.mendeley.com/datasets/ykbtpsyfv9) | ✅ existe — **usar como teste externo (cross-dataset)**, não misturar no treino |
| **Cocoa Diseases (YOLOv4): Monilia & Phytophthora** (Serrano Arenas & Torres Villamizar, UNAB, 2020) | 312 imagens; 1.591 objetos | healthy, monilia, phytophthora | Bounding boxes | Colômbia | ODbL v1.0 (segundo DatasetNinja; licença não exibida no Kaggle ⚠️) | [Kaggle](https://www.kaggle.com/datasets/serranosebas/enfermedades-cacao-yolov4) · [DatasetNinja](https://datasetninja.com/cocoa-diseases) · [repositório UNAB](http://hdl.handle.net/20.500.12749/13367) | ✅ — única fonte pública verificada de **Phytophthora** com monília; recortar caixas para classificação |
| Cacao Disease (Roboflow, "ian-e4ucm") | 594 | black pod (leve/moderado/severo), pod borer (3 níveis) | Classificação | Não declarado (provável Filipinas ❌) | CC BY 4.0 | [Roboflow](https://universe.roboflow.com/ian-e4ucm/cacao-disease-biwla) | ⚠️ complemento para podridão parda/severidade |
| PhytNet data (Sykes et al., 2024) | ~240 RGB | black pod, monilíase, sadio, **vassoura-de-bruxa** | Classificação | Equador | não verificado ❌ | via artigo | ⚠️ única fonte encontrada com vassoura-de-bruxa — pequena demais |
| Kaggle "cocoa localisation" (usado pelo CocoaDoctor) | não verificado | inclui vassoura-de-bruxa segundo o resumo | — | — | — | **não localizado** ❌ | investigar |
| CocoaSwolSet; KaraAgroAI; CocoaMFDB | — | CSSVD/antracnose/maturação (África) | — | Costa do Marfim/Gana | CC BY 4.0 (Swol, MFDB) | [Swol](https://data.mendeley.com/datasets/hvwth9dsfd) · [KaraAgroAI](https://doi.org/10.7910/DVN/BBGQSP) · [MFDB](https://data.mendeley.com/datasets/9msjjh3np6/2) | Fora de escopo (doenças ausentes no Brasil); MFDB serve só como fonte de frutos **sadios/variedade** para robustez |

### 4.1 Recomendação para o MVP (prazo 27/12)
- **Treino:** CocoaMoniliaDataSet (recorte dos polígonos → crops de fruto) + crops de Phytophthora/sadio do Serrano 2020 + imagens "não-fruto" (fundos de folhas/troncos — p.ex. recortar regiões sem fruto das próprias fotos) para a classe de rejeição.
- **Teste interno:** split oficial de teste do CocoaMoniliaDataSet (respeitar o split do autor para evitar vazamento de fotos do mesmo fruto).
- **Teste externo:** Mendeley ykbtpsyfv9 (binário sadio × monília) → mede generalização entre datasets. **Esse é o número honesto para a banca.**
- Métricas: recall de monilíase (prioridade, custo de falso negativo em vigilância), precisão, macro-F1, matriz de confusão (monília × Phytophthora), ECE/calibração, curva risco-cobertura com abstenção, Grad-CAM qualitativo.

### 4.2 Riscos dos dados
1. **Viés geográfico/varietal:** 100% dos dados de monilíase vêm da Colômbia (ou origem desconhecida). Clones/variedades da Bahia (ex.: clones tolerantes à vassoura) podem ter cor/forma de fruto diferentes → *domain shift* não medido.
2. **Condições de captura:** CocoaMonilia excluiu chuva e flash; uso real no sul da Bahia (mata cabruca, sombra densa, umidade, chuva) é diferente. Sykes et al. mostram que **luz solar forte confunde modelos**.
3. **Vazamento:** múltiplas fotos do mesmo fruto em train/test infla métricas (suspeita do caso "100%"). Usar splits por fruto/sessão.
4. **Duplicação entre datasets:** possível sobreposição entre Mendeley e outros conjuntos colombianos ❌ não verificado → checar hashes perceptuais (pHash) antes de usar como teste externo.
5. **Ausência de vassoura-de-bruxa e de dados brasileiros** → o classificador não cobre a doença mais importante hoje na Bahia; deixar explícito.
6. **Desbalanceamento** (m1 provavelmente rara) → reportar por classe, não só acurácia.

---

## 5. Pergunta e hipóteses de pesquisa

**Pergunta de pesquisa:**
*Em que medida um classificador de imagens de frutos de cacau, treinado por transferência de aprendizado exclusivamente com dados públicos de outros países, combinado com estimativa calibrada de incerteza e mecanismo de abstenção, consegue triar sinais visuais compatíveis com monilíase (Moniliophthora roreri) com sensibilidade adequada à vigilância fitossanitária, e quanto esse desempenho se degrada sob mudança de domínio?*

**Hipóteses:**
- **H1 (desempenho intradomínio):** um modelo leve pré-treinado (ex.: EfficientNet-B0/MobileNetV3) atinge recall ≥ 0,90 para "sinais de monilíase" (estágios m2+m3) no conjunto de teste do CocoaMoniliaDataSet. *(meta a definir após baseline — não é número da literatura)*
- **H2 (mudança de domínio):** o desempenho cai de forma mensurável ao testar em dataset externo (Mendeley ykbtpsyfv9); a magnitude da queda é o principal achado e justifica coleta local na Bahia.
- **H3 (abstenção):** com limiar de confiança calibrado (temperature scaling), a precisão nas predições aceitas aumenta, ao custo de cobertura; a curva risco-cobertura permite escolher um ponto de operação adequado à vigilância (preferir encaminhar ao humano a errar).
- **H4 (estágio precoce):** o recall para m1 (gibas) é significativamente menor que para m3 (esporulação) — limite biológico/visual da abordagem.
- **H5 (RAG):** respostas geradas com RAG restrito a documentos oficiais têm maior fidelidade (afirmações suportadas pela fonte citada) do que o LLM sem RAG, num conjunto de ~20–30 perguntas de referência elaboradas a partir dos manuais.

**Como o MVP gera evidência:** notebook reprodutível (Colab) com splits fixos e seed; tabela de métricas intra × cross-dataset; matriz de confusão; diagrama de confiabilidade (ECE antes/depois da calibração); curva risco-cobertura; Grad-CAM de acertos e erros; avaliação RAG (fidelidade/citação correta) com planilha de perguntas. **Não** gera evidência de desempenho na Bahia — isso é a próxima fase (coleta local com parceiros: UESC/Ceplac/Adab), e deve ser dito como trabalho futuro e pedido de incubação.

---

## 6. Referências (ABNT NBR 6023)

ALVARADO, J.; RESTREPO-ARIAS, J. F.; VELÁSQUEZ, D.; BRANCH-BEDOYA, J. W.; MAIZA, M. CocoaMoniliaDataSet: a cocoa pod dataset to detect and classify *Monilia roreri* in real conditions. **Data in Brief**, v. 64, art. 112447, 2026. DOI: 10.1016/j.dib.2025.112447. Disponível em: https://pmc.ncbi.nlm.nih.gov/articles/PMC12834835/. Acesso em: 21 dez. 2026.

ALVARADO MOLINA, J. F. *et al.* **CocoaMoniliaDataSet**. Versão 2. [S. l.]: Zenodo, 25 nov. 2025. DOI: 10.5281/zenodo.17716661. Disponível em: https://zenodo.org/records/17716661. Acesso em: 21 dez. 2026.

ANDUYAN, D.; CABILLO, N.; GULTIANO, N.; PACOT, M. P. Enhancing cocoa pod disease classification via transfer learning and ensemble methods: toward robust predictive modeling. **arXiv**, 2504.12992, 2025. Disponível em: https://arxiv.org/abs/2504.12992. Acesso em: 21 dez. 2026.

BAHIA. Secretaria da Agricultura, Pecuária, Irrigação, Pesca e Aquicultura. **Adab lança campanha de prevenção à monilíase no Extremo Sul da Bahia**. Salvador: Seagri, 4 maio 2026. Disponível em: https://www.ba.gov.br/seagri/noticias/2026-05/1000305/adab-lanca-campanha-de-prevencao-moniliase-no-extremo-sul-da-bahia. Acesso em: 21 dez. 2026.

BAHIA. Secretaria da Agricultura, Pecuária, Irrigação, Pesca e Aquicultura. **Fruticultura e cacau impulsionam produção agrícola baiana**. Salvador: Seagri, out. 2025. Disponível em: https://www.ba.gov.br/seagri/noticias/2025-10/1000139/fruticultura-e-cacau-impulsionam-producao-agricola-baiana-que-alcanca. Acesso em: 21 dez. 2026.

BRASIL. Ministério da Agricultura, Pecuária e Abastecimento. **Manual de procedimentos**: Plano Nacional de Prevenção e Vigilância de *Moniliophthora roreri* (PNPV/Monilíase). Versão 1.0. Brasília: MAPA/SDA/DSV, 5 ago. 2021. Disponível em: https://www.gov.br/agricultura/pt-br/assuntos/ceplac/publicacoes/moniliase/ManualProcedimentosMoniliaseVERSAO05agosto2021.pdf. Acesso em: 21 dez. 2026.

BRASIL. Ministério da Agricultura, Pecuária e Abastecimento. **Manual do PNPV Monilíase**. Versão 1.3. Brasília: MAPA, [2023]. Disponível em: https://www.gov.br/agricultura/pt-br/assuntos/sanidade-animal-e-vegetal/sanidade-vegetal/planos-de-contingencia-pragas-ausentes/copy_of_ManualPNPVMonilasev1.32023.docx.pdf. Acesso em: 21 dez. 2026.

BRASIL. Ministério da Agricultura e Pecuária. Portaria MAPA nº 818, de 21 de julho de 2025. Prorroga o prazo de vigência da emergência fitossanitária relativa ao risco iminente de introdução da praga quarentenária *Moniliophthora roreri*. **Diário Oficial da União**: seção 1, Brasília, DF, ed. 137, p. 2, 23 jul. 2025. Disponível em: https://www.gov.br/agricultura/pt-br/assuntos/sanidade-animal-e-vegetal/sanidade-vegetal/planos-de-contingencia-pragas-ausentes/PORTARIAMAPAN818DE21DEJULHODE2025PORTARIAMAPAN818DE21DEJULHODE2025DOUImprensaNacional.pdf. Acesso em: 21 dez. 2026.

BRASIL. Comissão Executiva do Plano da Lavoura Cacaueira. **Solicitar análise e identificação de pragas do cacaueiro**. Brasília: gov.br, [2022]. Disponível em: https://www.gov.br/pt-br/servicos/solicitar-analise-e-identificacao-de-pragas-do-cacaueiro. Acesso em: 21 dez. 2026.

COMISSÃO EXECUTIVA DO PLANO DA LAVOURA CACAUEIRA (CEPLAC). **Nota técnica**: Programa de Recuperação da Lavoura Cacaueira – 3ª e 4ª etapas. Brasília: MAPA/Ceplac, abr. 2009. Disponível em: https://www.senado.leg.br/comissoes/CRA/AP/AP20100622_Nota%20Tecnica-2009.pdf. Acesso em: 21 dez. 2026.

DECLOQUEMENT, J. *et al.* *Phytophthora theobromicola* sp. nov.: a new species causing black pod disease on cacao in Brazil. **Frontiers in Microbiology**, v. 12, art. 537399, 2021. DOI: 10.3389/fmicb.2021.537399. Disponível em: https://www.ncbi.nlm.nih.gov/pmc/articles/PMC8015942/. Acesso em: 21 dez. 2026.

GRAMACHO, K. P.; ALBUQUERQUE, P.; NOVAIS, C. B.; LOPES, U. V.; SOBRINHO, C. C. M. *Moniliophthora roreri* (Cif & Par.) (Agaricales: Marasmiaceae). *In*: **Priorização de pragas quarentenárias ausentes no Brasil**. [S. l.: s. n.], [2018]. cap. 17, p. 258-271. Disponível em: https://www.gov.br/agricultura/pt-br/assuntos/sanidade-animal-e-vegetal/sanidade-vegetal/planos-de-contingencia-pragas-ausentes/MoniliophthoraroreriLivroPragasPriorizadas_1ed2018259273.pdf. Acesso em: 21 dez. 2026. *(editores/editora a completar a partir da obra completa)*

INSTITUTO BRASILEIRO DE GEOGRAFIA E ESTATÍSTICA (IBGE). **Produção agrícola municipal 2024**: informativo. Rio de Janeiro: IBGE, 2025. v. 51. Disponível em: https://biblioteca.ibge.gov.br/visualizacao/periodicos/66/pam_2024_v51_br_informativo.pdf. Acesso em: 21 dez. 2026.

LANDAU, E. C.; SILVA, G. A. da; MOURA, L. Evolução da produção de cacau (*Theobroma cacao*, Malvaceae). *In*: **Dinâmica da produção agropecuária e da paisagem natural no Brasil nas últimas décadas**. Brasília: Embrapa, [2020]. cap. 17, p. 529-556. Disponível em: https://www.alice.cnptia.embrapa.br/alice/bitstream/doc/1122655/1/Cap17-EvolucaoProducaoCacau.pdf. Acesso em: 21 dez. 2026. *(ano a confirmar)*

LEANDRO-MUÑOZ, M. E. *et al.* Effects of microclimatic variables on the symptoms and signs onset of *Moniliophthora roreri*, causal agent of Moniliophthora pod rot in cacao. **PLoS ONE**, v. 12, n. 10, e0184638, 2017. DOI: 10.1371/journal.pone.0184638. Disponível em: https://www.ncbi.nlm.nih.gov/pmc/articles/PMC5626025/. Acesso em: 21 dez. 2026.

LEITE, R. S. V. *et al.* **Monilíase do cacaueiro e cupuaçuzeiro**. Manaus: Embrapa Amazônia Ocidental, out. 2023. (Comunicado Técnico, 166). Disponível em: https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1157539/1/ComTec166.pdf. Acesso em: 21 dez. 2026.

MAPA CONFIRMA novo foco de monilíase do cacaueiro no Amazonas e adota medidas para conter a praga. **Notícias Agrícolas**, 16 jul. 2024. Disponível em: https://www.noticiasagricolas.com.br/noticias/hortifruti/381050-mapa-confirma-novo-foco-de-moniliase-do-cacaueiro-no-amazonas-e-adota-medidas-para-conter-a-praga.amp.html. Acesso em: 21 dez. 2026.

MAPA CRIA canal exclusivo para notificação de suspeitas de novas pragas. **Agrolink**, 20 fev. 2026. Disponível em: https://www.agrolink.com.br/noticias/mapa-cria-canal-exclusivo-para-notificacao-de-suspeitas-de-novas-pragas_511169.html. Acesso em: 21 dez. 2026.

PAGADUAN, Z.; OCCIDENTAL, J.; DURO, N.; BADILLES, D.; PALCONIT, E. Development of a cacao disease identification and management app using deep learning. **arXiv**, 2602.00216, 2026. Disponível em: https://arxiv.org/abs/2602.00216. Acesso em: 21 dez. 2026.

PRATIHAST, A.; FRANKE, J.; CAPPELLO, C.; FARIA, D. Cocoadoctor: deep learning-based cocoa disease detection system. *In*: TROPENTAG 2026, 16-18 set. 2026. **Abstracts** [...]. [S. l.]: Tropentag, 2026. Disponível em: https://www.tropentag.de/2026/abstracts/links/Pratihast_8cg0AFWW.pdf. Acesso em: 21 dez. 2026.

SÁNCHEZ-FLORES, J.; RENGIFO-LOZANO, D. **Image dataset of healthy and Monilia-infected cocoa pods for disease classification**. Versão 1. [S. l.]: Mendeley Data, 8 out. 2026. DOI: 10.17632/ykbtpsyfv9.1. Disponível em: https://data.mendeley.com/datasets/ykbtpsyfv9. Acesso em: 21 dez. 2026.

SERRANO ARENAS, J. S.; TORRES VILLAMIZAR, C. A. **Cocoa diseases (YOLOv4)**: Monilia & Phytophthora. Bucaramanga: Universidad Autónoma de Bucaramanga, 2020. Dataset. Disponível em: https://www.kaggle.com/datasets/serranosebas/enfermedades-cacao-yolov4. Acesso em: 21 dez. 2026.

SOUZA, C. A. S. *et al.* **A vassoura-de-bruxa no estado do Espírito Santo**. Vitória: Incaper, set. 2007. (Documentos, 153). Disponível em: https://biblioteca.incaper.es.gov.br/digital/bitstream/item/48/1/Vassoura-de-bruxadoCacaueiro.pdf. Acesso em: 21 dez. 2026.

SOUZA JR., G. N. *et al.* Deep learning aplicado na classificação de doenças em frutos do cacaueiro. *In*: ESCOLA REGIONAL DE INFORMÁTICA DO NORTE (ERIN). **Anais** [...]. Porto Alegre: SBC, [2024]. Disponível em: https://sol.sbc.org.br/index.php/erin/article/download/31633/31436. Acesso em: 21 dez. 2026. *(edição/ano a confirmar)*

SUDJUD, S.; JAMIL, M.; MELATI, R. Development of cocoa pod rot disease identification model using You Only Look Once (YOLO-v9). **Mathematical Modelling of Engineering Problems**, v. 12, n. 4, p. 1268-1274, 2025. Disponível em: https://www.iieta.org/download/file/fid/166301. Acesso em: 21 dez. 2026.

SUPERINTENDÊNCIA DE ESTUDOS ECONÔMICOS E SOCIAIS DA BAHIA (SEI). **Desempenho da agricultura baiana em 2025**. Salvador: SEI, 2026. (Release técnico). Disponível em: https://www.ba.gov.br/sei/sites/site-sei/files/2026-10/Desemp_Agricul_Bahia_2025.pdf. Acesso em: 21 dez. 2026.

SYKES, J. R.; DENBY, K. J.; FRANKS, D. W. Tailoring convolutional neural networks for custom botanical data. **Applications in Plant Sciences**, v. 13, n. 1, e11620, 2024. DOI: 10.1002/aps3.11620. Disponível em: https://pmc.ncbi.nlm.nih.gov/articles/PMC11788900. Acesso em: 21 dez. 2026.

TECNOLOGIA auxilia produtores na identificação de novas doenças e pragas no cacaueiro. **Revista Cultivar**, ago. 2022. Disponível em: https://www.revistacultivar.com.br/noticias/tecnologia-auxilia-produtores-na-identificacao-de-novas-doencas-e-pragas-no-cacaueiro. Acesso em: 21 dez. 2026.

UNIVERSIDADE baiana cria app com IA para detectar doenças e pragas do cacau. **Movimento Econômico**, Salvador, 15 set. 2026. Disponível em: https://movimentoeconomico.com.br/geral/redacao/2026/09/15/universidade-baiana-cria-app-com-ia-para-detectar-doencas-e-pragas-do-cacau/. Acesso em: 21 dez. 2026.

*Fontes jornalísticas complementares:* Canal Rural (25/09/2024) e Bahia Notícias (03/10/2024) para PAM 2023; Boca (App do Cacau); Agrolink (podridão parda); FAO Agritech Observatory (Plantix); IICA Atlas (alerta de black pod) — URLs nas seções acima.

---

## 7. Lacunas e riscos científicos (honestos)

1. **Sobreposição com o App do Cacau (UESC/Wageningen)** — risco nº 1 de banca/investidor. Mitigação: citar, diferenciar (vigilância de quarentenária + incerteza + rastreabilidade + RAG oficial) e propor parceria.
2. **Sem validação na Bahia:** todo resultado é sobre dados colombianos. A afirmação máxima defensável: "evidência de viabilidade técnica e de quanto o modelo degrada fora do domínio de origem".
3. **Monilíase ausente na Bahia → impossível coletar positivos locais** (e isso é bom). Validação local só de negativos (sadio, vassoura, podridão parda) — o que mede **falsos positivos** em campo, métrica crítica para não gerar alarme falso à Adab.
4. **Falsos positivos têm custo institucional:** alarmes falsos podem sobrecarregar a defesa e desgastar a confiança; falsos negativos dão falsa segurança. O app nunca deve dizer "sadio, pode ficar tranquilo" — e sim "não foram detectados sinais nesta foto".
5. **Limite visual:** latência de 40–90 dias e confusão com vassoura-de-bruxa; diferenciação oficial exige câmara úmida/laboratório.
6. **Vassoura-de-bruxa sem dados** → classificador não cobre a principal doença atual da Bahia.
7. **Implicações regulatórias:** suspeita de praga quarentenária tem rito oficial (MAPA/OEDSV). O app não pode "notificar" em nome do produtor sem integração/acordo; no MVP, gera um **relatório de suspeita** para o usuário encaminhar. Também: um mapa público de suspeitas pode causar pânico/estigma de propriedades → mapa visível apenas a técnicos, coordenadas generalizadas, consentimento (LGPD).
8. **Métricas infladas na literatura:** comparar-se com "100%" ou "99%" é armadilha; comparar com F1 0,61–0,89 (Sykes; CocoaDoctor) e concordância 84% (Pagaduan).
9. **RAG:** risco de alucinação sobre fungicidas/dosagens; restringir a manejo e notificação, sempre citando o documento; não recomendar defensivos (receituário agronômico é ato de profissional habilitado).
10. **Dados não verificados que circulam no projeto:** 69 mil estabelecimentos/74% AF; tonelagem Bahia 2024; canal oficial da Adab; prorrogação da emergência em 2026; cobertura do Plantix para cacau no Brasil — **não usar sem fonte**.
