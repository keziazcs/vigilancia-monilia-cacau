# 02 — Produto & Negócio (Agente de Produto & Negócio)

**Projeto:** triagem fitossanitária do cacau por foto (sul da Bahia) — Desafio 08 SENAI CIMATEC + candidatura ao CIMATEC Startups
**Autora:** Kézia Carneiro Silva · **Versão:** 21/12/2026 · **Status:** recomendação, para revisão diária

> Regra deste documento: tudo que é **fato** tem fonte com URL. Tudo que é **hipótese** (preço, conversão, metas) está marcado como `[HIPÓTESE]` e precisa ser validado. Nada aqui é número inventado.

---

## 0. ALERTA PRINCIPAL — leia antes de tudo

**Já existe um concorrente direto, local e financiado.** Em set/2026 a UESC (Ilhéus) lançou o "App do Cacau" (também chamado "Cacau Inteligente"):
- funciona **pelo WhatsApp**, sem baixar app; recebe texto, áudio e imagem; a IA faz perguntas até chegar a uma identificação preliminar;
- lançado com **"mais de 90% de assertividade" para 8 doenças**, treinado também com ~11 pragas e uma deficiência de potássio;
- **mais de 1.000 usuários** no lançamento (Expocacau); **gratuito** para o produtor;
- **R$ 450 mil do Instituto Arapyaú**; modelo inicial com a Wageningen University (Holanda); colaboração da Universidad Nacional de San Martín (Peru); gestão pelo PCTSul.
- Fontes: [Movimento Econômico, 15/09/2026](https://movimentoeconomico.com.br/agronegocio/2026/09/15/universidade-baiana-cria-app-com-ia-para-detectar-doencas-e-pragas-do-cacau/) · [Boca](https://boca.com.br/tecnologia/aplicativo-inovador-ajuda-produtores-de-cacau-na-bahia)

**Consequência:** a ideia "foto do fruto → diagnóstico para o produtor" **não é mais diferencial**. Se a apresentação vender isso como novidade, a banca ou um investidor que conheça o setor derruba o pitch em uma pergunta ("qual a diferença para o app da UESC?"). Não verifiquei se o app da UESC cobre monilíase — as reportagens não mencionam (vassoura-de-bruxa é citada); a parceria com o Peru, onde a monilíase existe, torna isso possível. **Ação:** testar o bot da UESC antes da apresentação e registrar o que ele faz.

**Decisão recomendada (reposicionamento):** deixar de ser "mais um app de diagnóstico para o produtor" e virar **camada de vigilância e alerta precoce de monilíase** — o ponto em que a suspeita de campo vira um **sinal georreferenciado, triado e priorizado para quem age** (Adab/Ceplac, ATER, indústria). A foto do produtor/técnico é a **porta de entrada de dados**; o produto que tem valor é o **painel de vigilância** (mapa de suspeitas, fila de prioridade, rastreio das notificações e trilha de auditoria).
E tratar a UESC como **possível parceira** (dados locais, validação, canal), não como inimiga: o app dela mostra que o produtor baiano usa IA pelo WhatsApp. Isso **valida o canal**.

---

## 1. Proposta de valor e nome

### Proposta de valor (uma frase)
> **"Transformamos a foto de um fruto suspeito em alerta precoce de monilíase: triagem por IA no campo e um mapa priorizado para a defesa agropecuária agir em dias, não em meses."**

Versão para o produtor (linguagem simples): *"Tirou a foto, já sabe o que pode ser, o que fazer agora e quando avisar a Adab."*

**Por que "dias, não meses":** o serviço oficial da Ceplac prevê até **15 dias** para a análise do técnico e, se precisar de laboratório, até **60 dias** de análise mais **5 dias** para o laudo, num total de cerca de **80 dias** no pior caso ([gov.br – Solicitar análise e identificação de pragas do cacaueiro](https://www.gov.br/pt-br/servicos/solicitar-analise-e-identificacao-de-pragas-do-cacaueiro)). Para uma praga quarentenária, a janela que importa é a da **suspeita**, não a do laudo. Nós **não substituímos** o laudo: encurtamos o caminho até ele e ajudamos a decidir quais casos atender primeiro.

### Nome provisório — 3 opções
Verifiquei só com buscas na web. **Não é busca de marca no INPI.** Antes de registrar domínio ou marca, consultar o INPI (classes 9 e 42).

| Opção | Leitura | Conflito encontrado na busca |
|---|---|---|
| **Vigia Cacau** ✅ *recomendado* | Diz o que faz (vigilância); fácil em português; serve para B2G | Nenhum resultado para "Vigia Cacau"/"VigiaCacau" |
| **FitoVigia** | Mais técnico e expansível para outras culturas (cupuaçu, também atacado pela monilíase) | Nenhum resultado para "Fitovigia" |
| **Sentinela do Cacau** | Remete a "rede sentinela" (termo de vigilância epidemiológica) | ⚠️ Existe um app "Sentinella" na App Store ([link](https://apps.apple.com/py/app/sentinella/id6449719899)); setor não verificado, use com cautela |

**Descartados por conflito:** "Cabruca" (Consórcio Cabruca, 15 marcas de chocolate do sul da Bahia, plataforma Sibira — [Correio, out/2026](https://www.correio24horas.com.br/economia/consorcio-cabruca-lanca-plataforma-para-fortalecer-mercado-do-chocolate-de-origem-no-sul-da-bahia-1026)); "Theo" (assistente da Nestlé para cacauicultores, 2021 — [Folha Vitória](https://www.folhavitoria.com.br/folha-business/theo-nova-tecnologia-da-nestle-dara-suporte-a-produtores-de-cacau/)); "App do Cacau"/"Cacau Inteligente" (UESC).

---

## 2. Personas e jornadas

### P1 — Produtor familiar ("Seu Raimundo", 58 anos, 6 ha em cabruca, Baixo Sul)
- **Contexto (fatos):** na Bahia, em 2017, 32,1% dos produtores não sabiam ler nem escrever e só 29,5% tinham até 45 anos ([Jornal Grande Bahia, com dados do Censo Agro 2017](https://jornalgrandebahia.com.br/2026/07/dia-do-agricultor-bahia-lidera-pais-com-7628-mil-estabelecimentos-mas-campo-enfrenta-envelhecimento-e-baixa-escolaridade/)). No Brasil, só 20,2% dos estabelecimentos recebiam orientação técnica ([IBGE Atlas Rural](https://www.ibge.gov.br/apps/atlasrural/pdfs/05_00_Texto.pdf)).
- **Dor:** vê um fruto deformado ou manchado e não sabe se é podridão parda (comum) ou algo grave. Tem medo de que "avisar o governo" signifique erradicar a roça.
- **Jornada atual:** pergunta ao vizinho → espera o técnico (se houver) → às vezes não faz nada.
- **Jornada com Vigia Cacau:** foto pelo WhatsApp ou pelo técnico → resposta em áudio e texto simples ("parece podridão parda; faça X") → se houver suspeita de monilíase: "**não tire o fruto da roça**, separe, avise a Adab; isto é uma suspeita, não um laudo".
- **Não paga.** É usuário, não cliente. Ver a seção 4.
- **Risco de design:** baixa alfabetização → interface por **áudio e ícones**; o técnico também pode fotografar em nome do produtor.

### P2 — Técnico de campo (cooperativa, ATER pública/privada, programa de indústria)
- **Contexto:** o Cargill Cocoa Promise diz atender 12 mil produtores no Brasil (BA, PA, RO, ES), com assistência técnica e boas práticas, e expandir para 200 agricultores familiares em Ituberá (BA) com a Coopafbasul ([Forbes, ago/2025](https://forbes.com.br/forbesagro/2025/08/cargill-cocoa-promise-ja-beneficia-12-mil-produtores-de-cacau-no-brasil/)).
- **Dor:** visita muitas propriedades, registra no papel ou em planilha, não tem evidência fotográfica organizada nem um histórico georreferenciado.
- **Jornada com o produto:** visita → foto com GPS (offline, sincroniza depois) → triagem e checklist de manejo → registro automático na carteira de propriedades → relatório para a cooperativa ou empresa.
- **É o usuário mais valioso:** tem smartphone, treinamento e incentivo para registrar. **Começar por ele, não pelo produtor** (decisão recomendada).

### P3 — Defesa agropecuária (Adab / Ceplac / MAPA)
- **Contexto:** a monilíase está ausente na Bahia e é tratada como praga quarentenária; a Adab fez campanha no Extremo Sul em mai/2026, com caravana educativa em 6 municípios e parceiros como Bahiater, Senar, Ceplac e IF Baiano ([Seagri, mai/2026](https://www.ba.gov.br/seagri/noticias/2026-05/1000305/adab-lanca-campanha-de-prevencao-moniliase-no-extremo-sul-da-bahia)). Em dez/2026, o MAPA e a Adepará treinaram 30 agentes em Altamira (PA), com representantes da Bahia, porque o risco de chegada ao Pará é "alto" ([A Tarde, 15/12/2026](https://atarde.com.br/agro/cacau-brasileiro-e-ameacado-por-doenca-que-pode-destruir-100-da-safra-1412704)).
- **Dor:** a vigilância depende de visitas e de denúncias espontâneas. A página da campanha não mostra um canal específico de notificação para o produtor (só telefones gerais da Seagri).
- **Jornada com o produto:** recebe no painel as suspeitas com foto, GPS, confiança do modelo e data → prioriza a visita → registra o resultado (descartado ou amostra coletada) → o histórico alimenta o mapa de risco.
- **Postura:** aliada e possível **cliente B2G** no futuro. Nunca concorrente. O produto **não emite laudo** e **não decide erradicação**.

### P4 — Indústria processadora (moageiras e chocolate)
- **Contexto:** o Brasil processa mais cacau do que produz: moagem de 250–275 mil t contra produção de ~200 mil t em 2023/24, ou seja, é importador líquido de ~45 mil t ([Notícias Agrícolas / WCF, out/2024](https://www.noticiasagricolas.com.br/noticias/hortifruti/386764-meta-do-brasil-de-dobrar-producao-de-cacau-ate-2030-e-realista-diz-wcf.html)). A AIPC reúne Olam, Barry Callebaut e Cargill ([Notícias Agrícolas, 2022](https://www.noticiasagricolas.com.br/noticia/321377)).
- **Dor:** a monilíase no sul da Bahia seria risco direto de **oferta** e de reputação. Já mantêm programas de assistência técnica (sustentabilidade).
- **Jornada:** contrata o produto para os técnicos do seu programa → recebe painel agregado da base fornecedora (saúde fitossanitária, suspeitas, cobertura de visitas) → usa em relatórios de sustentabilidade e na gestão de risco.
- **É o cliente pagante mais plausível** (hipótese a validar; ver a seção 4).

---

## 3. Concorrentes e alternativas

| Alternativa | O que faz | Força | Fraqueza / lacuna | Fonte |
|---|---|---|---|---|
| **App do Cacau (UESC/PCTSul/Arapyaú)** | Chatbot multimodal, 8 doenças + pragas, gratuito | Local, financiado, WhatsApp, >1.000 usuários, credibilidade acadêmica | Foco no produtor. Não achei menção a monilíase, a painel de vigilância nem a integração com a Adab | [Movimento Econômico](https://movimentoeconomico.com.br/agronegocio/2026/09/15/universidade-baiana-cria-app-com-ia-para-detectar-doencas-e-pragas-do-cacau/) |
| **Sistema de Identificação de Pragas – Ceplac (2022)** | Produtor envia foto, vídeo ou áudio; técnico analisa; laboratório se necessário | Oficial, gera laudo | Humano e lento (até ~80 dias com laboratório); exige conta gov.br | [gov.br](https://www.gov.br/pt-br/servicos/solicitar-analise-e-identificacao-de-pragas-do-cacaueiro) · [Cultivar](https://revistacultivar.com.br/index.php/noticias/tecnologia-auxilia-produtores-na-identificacao-de-novas-doencas-e-pragas-no-cacaueiro) |
| **Theo (Nestlé, 2021)** | Chatbot de WhatsApp baseado no Boletim Técnico 221 da Ceplac | Marca forte | Sem diagnóstico por imagem (não mencionado) | [Folha Vitória](https://www.folhavitoria.com.br/folha-business/theo-nova-tecnologia-da-nestle-dara-suporte-a-produtores-de-cacau/) |
| **Plantix** | Diagnóstico por foto, 60 culturas, ~800 sintomas | 135 milhões de downloads, ~10 milhões de agricultores por ano | Genérico. Prioridade é a Índia. Não é feito para vigilância quarentenária no Brasil | [GSMA](https://www.gsma.com/solutions-and-impact/connectivity-for-good/mobile-for-development/blog/detecting-and-managing-crop-pests-and-diseases-with-ai-insights-from-plantix/) |
| **App de cacau (Filipinas, arXiv 2026)** | Offline, 96,93% de acurácia de validação; **84,2% de concordância em campo** com técnicos | Prova a viabilidade offline | Outro país e outras doenças. Mostra a **queda de laboratório para campo** | [arXiv 2602.00216](https://arxiv.org/abs/2602.00216) |
| **Extensão rural / ATER** | Visita técnica | Confiança | Cobertura baixa (20,2% dos estabelecimentos no Brasil) | [IBGE](https://www.ibge.gov.br/apps/atlasrural/pdfs/05_00_Texto.pdf) |
| **Pesquisa acadêmica brasileira** | CNN para doenças em frutos do cacaueiro (ERIN/SBC) | Base científica | Não é produto | [SOL/SBC](https://sol.sbc.org.br/index.php/erin/article/view/31633) |

### Diferenciais defensáveis (realistas)
1. **Foco em vigilância de praga quarentenária, não em diagnóstico genérico.** O produto é o fluxo suspeita → priorização → verificação → mapa, com trilha de auditoria. Ninguém mapeado faz isso para a monilíase na Bahia.
2. **Desenho de abstenção e segurança.** O modelo diz "não sei, mande para um técnico" quando a confiança é baixa, e trata falso negativo de monilíase como o erro mais caro (alto recall nessa classe). Isso é argumento técnico e ético para a banca.
3. **RAG com fonte citada** (manuais Ceplac/MAPA de monilíase, por exemplo o [Manual de Procedimentos – Monilíase](https://www.gov.br/agricultura/pt-br/assuntos/ceplac/publicacoes/moniliase/ManualProcedimentosMoniliaseVERSAO05agosto2021.pdf) e o [Plano de contingência do MAPA](https://www.gov.br/agricultura/pt-br/assuntos/sanidade-animal-e-vegetal/sanidade-vegetal/planos-de-contingencia-pragas-ausentes/copy_of_ManualPNPVMonilasev1.32023.docx.pdf)): cada orientação diz de onde veio.
4. **Dados locais georreferenciados** (fosso de longo prazo). O fosso **não** é o modelo, que qualquer um treina com dataset público. É a base de imagens de campo da Bahia, rotulada e verificada, mais o histórico de vigilância. **Hoje não existe.** É roadmap, não diferencial atual. Dizer isso com honestidade.

**O que NÃO é diferencial (não dizer no pitch):** "usar IA", "diagnóstico por foto", "ser gratuito", "funcionar no celular".

---

## 4. Modelo de negócio

### Quem paga e por quê
| Pagador | Por que pagaria | Instrumento | Maturidade |
|---|---|---|---|
| **Indústria processadora / chocolate** (programas de sustentabilidade) | Risco de oferta (país importador líquido); evidência para relatórios ESG; produtividade dos fornecedores | Licença SaaS por técnico ou por propriedade monitorada `[HIPÓTESE de preço]` | Melhor aposta B2B; precisa de LOI |
| **Cooperativas / programas de ATER** | Organizar visitas e evidências; serviço de valor para o cooperado | SaaS por técnico, provavelmente subsidiado por indústria ou edital | Média |
| **Governo (Adab, Seagri, MAPA)** | Vigilância ativa e mapa de suspeitas | **CPSI** (Contrato Público para Solução Inovadora, do Marco Legal das Startups — [TCU](https://portal.tcu.gov.br/transparencia-e-prestacao-de-contas/servico/contrato-publico-para-solucao-inovadora-cpsi)) ou convênio | Ciclo longo (12–24 meses) `[HIPÓTESE]` |
| **Fomento / impacto** (FAPESB, Finep, institutos como o Arapyaú) | Problema socioeconômico regional | Subvenção não reembolsável | **Fonte mais realista no ano 1** |
| **Produtor familiar** | — | **Gratuito sempre** | Não é pagador |

**Modelo recomendado:** **B2B2C** (indústria ou cooperativa paga, técnico e produtor usam de graça) + **B2G** no médio prazo + **fomento** como ponte. Não depender do produtor familiar para receita.

**Fomento — fatos e ressalvas:**
- **Centelha 3 Bahia (FAPESB/Finep):** até **R$ 86 mil** de subvenção por projeto (R$ 64 mil Finep + R$ 22 mil FAPESB) mais até **R$ 50 mil em bolsas CNPq**; até 47 projetos; pessoa física pode submeter e cria a empresa na Bahia se aprovada ([minuta do edital](https://programacentelha.com.br/wp-content/uploads/2025/11/MINUTA_EDITAL_CENTELHA_3_BAHIA-06.11.25.pdf)). ⚠️ **A fase 1 fechou em 09/01/2026. Este ciclo já passou.** Monitorar a próxima edição; não prometer Centelha como certo.
- **CIMATEC:** a Acelera CIMATEC (desde 2012) tem aceleradora e incubadora de base tecnológica com duas fases, infraestrutura, mentoria e consultoria ([SENAI CIMATEC – Empreendedorismo](https://www.senaicimatec.com.br/en/empreendedorismo/)). **Não encontrei edital, critérios nem prazos atuais do "CIMATEC Startups"** (a página aponta para cimatecstartups.com.br). **Ação:** confirmar com o CIMATEC antes de citar datas.
- **Inova Cacau 2030 (MAPA/Ceplac):** plano federal para dobrar a produção a ~400 mil t até 2030 ([MAPA](https://www.gov.br/agricultura/pt-br/assuntos/ceplac/publicacoes/inova-cacau-2030); [WCF](https://www.noticiasagricolas.com.br/noticias/hortifruti/386764-meta-do-brasil-de-dobrar-producao-de-cacau-ate-2030-e-realista-diz-wcf.html)). Serve para alinhar o discurso à política pública.

### Lean Canvas
| Bloco | Conteúdo |
|---|---|
| **Problema** | 1) A suspeita de monilíase demora a chegar a quem age (canal difuso; serviço oficial de até ~80 dias com laboratório). 2) O produtor não distingue doença comum de praga quarentenária. 3) Técnicos sem registro fotográfico georreferenciado. **Alternativas atuais:** Ceplac, ATER, App do Cacau (UESC), WhatsApp informal. |
| **Segmentos** | Usuário: técnicos de campo (early adopters) e produtores. Cliente: programas de sustentabilidade da indústria, cooperativas e defesa agropecuária. |
| **Proposta única de valor** | "Da foto ao alerta priorizado: vigilância precoce de monilíase no sul da Bahia." |
| **Solução** | Triagem por visão computacional com abstenção · orientação por RAG com fonte citada · fluxo de notificação · painel com mapa e fila de prioridade · registro offline-first. |
| **Canais** | Programas de ATER da indústria e cooperativas (ex.: Coopafbasul); eventos (Expocacau); parceria com UESC/PCTSul e IF Baiano; Adab via campanhas educativas. |
| **Receita** | Ano 1: fomento. Ano 2+: SaaS B2B por técnico ou propriedade `[HIPÓTESE]`; CPSI/convênio B2G `[HIPÓTESE]`. |
| **Custos** | Nuvem (inferência e LLM), rotulagem por especialista (gargalo citado pelo Plantix), campo (viagens, coleta de imagens), equipe. |
| **Métricas-chave** | Recall da classe monilíase; taxa de abstenção; tempo da suspeita até a verificação; nº de técnicos ativos por semana; imagens locais rotuladas; LOIs. |
| **Vantagem injusta** | *Ainda não existe.* Candidata: base de imagens locais verificadas + relação institucional com Adab/Ceplac/UESC. Dizer "em construção". |

### Tamanho de mercado (honesto)
- **Valor em risco (contexto, não é TAM):** produção de cacau da Bahia de **R$ 6,5 bilhões em 2024** (alta de 176,7%, IBGE/PAM via [Seagri](https://www.ba.gov.br/seagri/noticias/2025-10/1000139/fruticultura-e-cacau-impulsionam-producao-agricola-baiana-que-alcanca)); 139.011 t em 2023 ([Bahia Notícias / IBGE PAM](https://www.bahianoticias.com.br/municipios/noticia/41699-bahia-retoma-posto-de-maior-produtor-de-cacau-do-brasil-agricultura-familiar-impulsiona-numeros)). O MAPA registra perdas de 60% a 100% por monilíase em áreas afetadas de outros países ([A Tarde](https://atarde.com.br/agro/cacau-brasileiro-e-ameacado-por-doenca-que-pode-destruir-100-da-safra-1412704)). É o argumento de **impacto**, não o de receita.
- **TAM (receita endereçável), bottom-up:** = (nº de técnicos de campo e propriedades monitoradas nos programas de cacau do Brasil) × preço. **Não tenho o número total de técnicos nem de propriedades em programas.** Ponto de partida verificável: o Cargill Cocoa Promise atende 12 mil produtores no Brasil ([Forbes](https://forbes.com.br/forbesagro/2025/08/cargill-cocoa-promise-ja-beneficia-12-mil-produtores-de-cacau-no-brasil/)). Somar os programas das outras moageiras e das cooperativas exige pesquisa primária. **Não apresentar um TAM em reais sem esse levantamento.**
- **SAM:** programas de ATER de cacau na Bahia mais a defesa agropecuária da Bahia.
- **SOM (12–18 meses):** 1 a 2 pilotos (ex.: 1 cooperativa com cerca de 200 produtores, porte comparável ao Aliança Cacau em Ituberá) `[HIPÓTESE]`.
- **Expansão:** outros estados produtores (PA, ES, RO, AM, AC) e o cupuaçu (também atacado pela monilíase, segundo a [Seagri](https://www.ba.gov.br/seagri/noticias/2026-05/1000305/adab-lanca-campanha-de-prevencao-moniliase-no-extremo-sul-da-bahia)).
- ⚠️ **Dado a verificar:** "~69 mil estabelecimentos no sul da Bahia, ~74% agricultura familiar" está no briefing, mas **não encontrei a fonte**. A fonte achada fala em 80% de agricultura familiar nos estabelecimentos rurais da Bahia em geral ([Bahia Notícias](https://www.bahianoticias.com.br/municipios/noticia/41699-bahia-retoma-posto-de-maior-produtor-de-cacau-do-brasil-agricultura-familiar-impulsiona-numeros)). Achar a tabela do Censo Agro (SIDRA) ou retirar o número.

---

## 5. Métricas (impacto e tração)

### Demonstráveis em 27/12/2026 (honestas, sem campo)
| Métrica | Meta sugerida | Observação |
|---|---|---|
| **Recall da classe monilíase** (teste separado) | Reportar com IC; priorizar ≥ 0,90 `[meta]` | É a métrica que importa. Acurácia geral sozinha é métrica de vaidade |
| Macro-F1, matriz de confusão por classe | Reportar | Mostrar onde erra (podridão parda × monilíase) |
| **Taxa de abstenção** e calibração | Reportar | Prova que o sistema "sabe quando não sabe" |
| Teste com imagens fora da distribuição (fotos de celular, outros frutos) | Reportar a queda | Antecipa a pergunta "e no campo?" (o caso das Filipinas caiu para 84,2% de concordância) |
| RAG: % de respostas com fonte citada; % de respostas corretas num conjunto de 20–30 perguntas avaliadas | Reportar | Avaliação feita pela autora (formada em Biotecnologia), deixar isso explícito |
| Latência e custo por triagem | Reportar | Viabilidade de escala |
| Teste de usabilidade (3–5 pessoas, tarefa "fotografar e entender a resposta") | Reportar | Ideal: 1 técnico agrícola ou alguém do campo |

**Não dizer** "X produtores impactados" nem "evita R$ Y milhões" em 27/12. Não existe tração de campo ainda.

### 3 meses seguintes (jan–mar/2027)
- ≥ 3 conversas registradas com Adab, Ceplac (CEPEC/Ilhéus) e UESC/PCTSul; ≥ 1 carta de interesse (LOI) de cooperativa ou programa de ATER `[meta]`
- Piloto com 3–5 técnicos; nº de triagens por semana; % de triagens em que o técnico concorda com o modelo
- ≥ 300–500 imagens locais rotuladas de **vassoura-de-bruxa, podridão parda e sadio** `[meta]`. **Não há monilíase na Bahia para fotografar.** Monilíase só com dados públicos ou parceria com AC/AM/Peru.
- Tempo médio da suspeita até o contato técnico no piloto (métrica de impacto central)
- Inscrição no programa do CIMATEC e mapeamento do próximo edital (Centelha 4, FAPESB, Finep)

---

## 6. Narrativas de pitch

### Mensagens-âncora
- **Por que agora:** (1) a monilíase avança no Brasil (AC/AM, risco alto para o Pará; treinamento de emergência em dez/2026 com a Bahia presente); (2) o cacau baiano vale mais do que nunca (R$ 6,5 bi em 2024); (3) o plano federal Inova Cacau 2030 quer dobrar a produção; (4) o produtor baiano **já usa IA pelo WhatsApp** (mais de 1.000 usuários no app da UESC), então o canal está validado; (5) visão computacional e LLM ficaram baratos o bastante para uma pessoa construir.
- **Por que ela:** formada em Biotecnologia e técnica em Biotecnologia pelo **próprio SENAI CIMATEC** (entende fitopatologia e a linguagem do laboratório) + Engenharia de Software (constrói o produto) + histórico de vitórias em hackathon (1º Code for Compassion, 1º HSU UCSAL 2026, 4º Ocean Hackathon 2026) + facilitadora de Design Thinking (sabe ir a campo e entrevistar). Baiana resolvendo um problema baiano.
- **Memória histórica (gancho emocional, com dado):** a vassoura-de-bruxa, a partir de 1989, derrubou a produção baiana de ~400 mil t para ~96 mil t (dado do briefing; **achar a fonte** da Ceplac ou do IBGE antes de usar no slide). "A Bahia já pagou o preço de chegar tarde uma vez."

### (a) Banca SENAI — 5–7 min (foco nos critérios)
1. **Problema de negócio** (45 s): monilíase, praga ausente e de alto risco; o tempo até a verificação é o gargalo. → critério *adequação ao problema*
2. **Alternativas e posicionamento** (30 s): Ceplac (oficial, lento), App do Cacau da UESC (diagnóstico para o produtor). Nós somos a **camada de vigilância**. *Mostrar que conhece o concorrente gera credibilidade.*
3. **Arquitetura de IA** (90 s): visão (transfer learning) com abstenção + RAG com fontes + regras de escalonamento. Por que cada escolha. → *correta aplicação de IA*
4. **Demo ao vivo** (90 s): foto → triagem → orientação citada → suspeita → mapa. Ter **vídeo de backup**. → *implantação*
5. **Métricas honestas** (45 s): recall da monilíase, matriz de confusão, abstenção, limitações. → *qualidade técnica*
6. **Ética** (30 s): triagem não é laudo; risco de falso alarme e de falso negativo; LGPD (localização da propriedade é dado sensível para o produtor); viés de dataset estrangeiro. → *ética*
7. **Próximos passos** (20 s): validação de campo e incubação.

### (b) CIMATEC Startups — 5 min
Problema e impacto regional → por que agora → solução (vigilância, não só diagnóstico) → mercado (quem paga: indústria e ATER; governo depois) → concorrência (UESC como possível parceira) → tração (MVP no ar + métricas + conversas agendadas) → por que ela → **o que pede ao CIMATEC** (mentoria regulatória e agro, acesso à rede industrial, infraestrutura de dados, apoio para edital).

### (c) Investidor — 3 min
1. Gancho (15 s): "Uma doença que pode destruir de 60% a 100% de uma roça está a caminho de um mercado de R$ 6,5 bilhões. A Bahia já viveu isso com a vassoura-de-bruxa."
2. Problema (25 s): a suspeita leva semanas para virar ação.
3. Solução e demo (40 s).
4. Quem paga (30 s): indústria importadora líquida com risco de oferta; produtor grátis.
5. Por que agora e por que nós (30 s).
6. Tração e próximos marcos (25 s): MVP, LOIs, piloto.
7. Pedido (15 s): **nesta fase o pedido é parceria e piloto, não equity.** Pedir dinheiro de investidor sem validação queima credibilidade. Se perguntarem: buscar não reembolsável (fomento) e um piloto pago com uma indústria antes de captar.

---

## 7. Roadmap pós-entrega
| Quando | Marco | Critério de sucesso |
|---|---|---|
| Até 27/12 | MVP publicado; PDF; demo; testar o bot da UESC e documentar | Entrega aprovada |
| Jan/2027 | 10–15 entrevistas (técnicos, cooperativas, Adab, Ceplac); mapear programas de ATER das moageiras | Problema confirmado ou refutado; ajustar o ICP |
| Jan–fev | Contato com UESC/PCTSul (parceria de dados e validação), CEPEC/Ceplac (Ilhéus), IF Baiano | ≥ 1 parceria de pesquisa |
| Fev–mar | Coleta de imagens locais com termo de consentimento; rotulagem com especialista | Dataset local v0; métricas no campo |
| Mar | Piloto com 3–5 técnicos (1 cooperativa) | Uso semanal; concordância com técnicos; LOI |
| 1º sem/2027 | Inscrição no CIMATEC; próximo edital de fomento; formalização (Inova Simples/ME) só quando houver edital ou cliente | Recurso não reembolsável |
| 2º sem/2027 | Proposta de convênio ou CPSI com a defesa agropecuária; dados de monilíase via parceria AC/AM ou Peru | Contrato ou acordo de cooperação |
| TCC (UCSAL 2028) | Validação de campo como estudo | Publicação |

---

## 8. Red flags de negócio e respostas
| # | Pergunta difícil | Resposta recomendada |
|---|---|---|
| 1 | **"A UESC já fez isso, de graça e pelo WhatsApp."** | "Sim, e isso prova que o produtor usa IA pelo WhatsApp. Eles resolvem o diagnóstico para o produtor; nós resolvemos a **vigilância da monilíase para quem precisa agir**: mapa, priorização e rastreio. Queremos ser complementares e já planejamos conversar com eles." *Nunca fingir que não existe.* |
| 2 | **"Como você treina monilíase se ela não existe na Bahia?"** | "Com dados públicos de outros países e, depois, por parceria com AC/AM. Reconheço a mudança de domínio; por isso o sistema tem abstenção, prioriza recall e **sempre** escala para um humano. Localmente coletamos as doenças confundíveis (podridão parda e vassoura), que são justamente as que geram falso positivo." |
| 3 | **"Falso alarme vai gerar pânico; falso negativo é catastrófico."** | "Triagem, não laudo. A linguagem é de 'suspeita, confirme com a Adab'. Os limiares são escolhidos para minimizar falso negativo, e a abstenção absorve a incerteza. A verificação final é sempre oficial." |
| 4 | **"Quem paga? O pequeno produtor não tem dinheiro."** | "O produtor nunca paga. Pagam os programas de sustentabilidade da indústria (o Brasil importa ~45 mil t por ano e a monilíase é risco de oferta) e, depois, o poder público via CPSI. No ano 1 o caminho é fomento. **Preço e disposição a pagar ainda são hipóteses**, e o plano é validar com LOI em 90 dias." |
| 5 | **"Produtor idoso e pouco digital não vai usar."** | "Por isso o usuário principal é o **técnico**. Para o produtor: áudio, poucos toques, e o técnico pode fotografar por ele. Dado: 32,1% dos produtores baianos não sabiam ler (Censo 2017). Desenhamos para isso." |
| 6 | **"Não tem internet na roça."** | "Captura offline com sincronização posterior e modelo leve no aparelho como roadmap (o caso das Filipinas mostra que funciona offline). No MVP, a triagem é online; está declarado como limitação." |
| 7 | **"O produtor vai esconder a suspeita por medo de erradicação."** | Risco real de adoção, **sem resposta completa**. Mitigação: comunicação construída com a Adab e a Ceplac, notificação mediada pelo técnico e cooperativa, privacidade da localização (LGPD). Admitir que é ponto aberto a investigar em campo. |
| 8 | **"Por que a Adab ou a Ceplac não fazem isso elas mesmas?"** | "Podem, e queremos ser o fornecedor ou parceiro. O CPSI existe justamente para o governo testar soluções de startups. Mas não dependemos só do governo." |
| 9 | **"Qual o fosso? Qualquer um treina um CNN com dataset público."** | "Concordo: o modelo não é o fosso. O fosso é o dado local verificado + o histórico de vigilância + a relação institucional. Isso se constrói com piloto, e é o que pedimos ajuda para construir." |
| 10 | **"Projeto de uma pessoa só, feito em uma semana."** | "É um MVP acadêmico que valida a arquitetura. O próximo passo é formar time (agronomia/fitopatologia, mais um dev) via incubação." |
| 11 | **Dados do briefing sem fonte** | Corrigir antes de apresentar: (a) "AIPC distribuiu áudios no WhatsApp" — a fonte de 2021 diz que a AIPC **pretendia** distribuir ([Notícias Agrícolas](https://www.noticiasagricolas.com.br/noticia/294083)); (b) perdas por monilíase: usar "60–100% (MAPA)"; (c) "~69 mil estabelecimentos / 74% familiar" e "400 mil t → 96 mil t" precisam de fonte primária. |

---

## Fontes consultadas (resumo)
- UESC App do Cacau: https://movimentoeconomico.com.br/agronegocio/2026/09/15/universidade-baiana-cria-app-com-ia-para-detectar-doencas-e-pragas-do-cacau/ · https://boca.com.br/tecnologia/aplicativo-inovador-ajuda-produtores-de-cacau-na-bahia
- Serviço Ceplac: https://www.gov.br/pt-br/servicos/solicitar-analise-e-identificacao-de-pragas-do-cacaueiro · https://revistacultivar.com.br/index.php/noticias/tecnologia-auxilia-produtores-na-identificacao-de-novas-doencas-e-pragas-no-cacaueiro
- Monilíase: https://atarde.com.br/agro/cacau-brasileiro-e-ameacado-por-doenca-que-pode-destruir-100-da-safra-1412704 · https://www.ba.gov.br/seagri/noticias/2026-05/1000305/adab-lanca-campanha-de-prevencao-moniliase-no-extremo-sul-da-bahia
- Mercado: https://www.ba.gov.br/seagri/noticias/2025-10/1000139/fruticultura-e-cacau-impulsionam-producao-agricola-baiana-que-alcanca · https://www.bahianoticias.com.br/municipios/noticia/41699-bahia-retoma-posto-de-maior-produtor-de-cacau-do-brasil-agricultura-familiar-impulsiona-numeros · https://www.noticiasagricolas.com.br/noticias/hortifruti/386764-meta-do-brasil-de-dobrar-producao-de-cacau-ate-2030-e-realista-diz-wcf.html
- Indústria: https://forbes.com.br/forbesagro/2025/08/cargill-cocoa-promise-ja-beneficia-12-mil-produtores-de-cacau-no-brasil/ · https://www.noticiasagricolas.com.br/noticia/321377
- Perfil do produtor: https://jornalgrandebahia.com.br/2026/07/dia-do-agricultor-bahia-lidera-pais-com-7628-mil-estabelecimentos-mas-campo-enfrenta-envelhecimento-e-baixa-escolaridade/ · https://www.ibge.gov.br/apps/atlasrural/pdfs/05_00_Texto.pdf
- Concorrentes globais: https://www.gsma.com/solutions-and-impact/connectivity-for-good/mobile-for-development/blog/detecting-and-managing-crop-pests-and-diseases-with-ai-insights-from-plantix/ · https://arxiv.org/abs/2602.00216 · https://www.folhavitoria.com.br/folha-business/theo-nova-tecnologia-da-nestle-dara-suporte-a-produtores-de-cacau/
- Fomento e ecossistema: https://programacentelha.com.br/wp-content/uploads/2025/11/MINUTA_EDITAL_CENTELHA_3_BAHIA-06.11.25.pdf · https://www.senaicimatec.com.br/en/empreendedorismo/ · https://portal.tcu.gov.br/transparencia-e-prestacao-de-contas/servico/contrato-publico-para-solucao-inovadora-cpsi · https://www.gov.br/agricultura/pt-br/assuntos/ceplac/publicacoes/inova-cacau-2030
