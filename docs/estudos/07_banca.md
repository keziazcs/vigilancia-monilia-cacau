# 07 — Banca Adversarial (Red Team)

**Projeto:** Triagem fitossanitária do cacau por foto + vigilância de monilíase (sul da Bahia)
**Desafio 08 – Projeto Integrador (SENAI CIMATEC / Ford Enter IA)** — entrega 27/12/2026
**Data desta revisão:** 21/12/2026
**Papel:** atacar o projeto antes da banca, do CIMATEC Startups e de investidores.

> Regra deste documento: só afirmo o que encontrei em fonte (URL ao lado). O que não verifiquei está marcado como **[NÃO VERIFICADO]**.

---

## 0. Achado crítico (ler antes de tudo)

**O produto "app de foto para diagnosticar doenças do cacau na Bahia" já existe — e foi feito na própria região cacaueira.** Se a apresentação disser "não existe solução" ou "somos os primeiros", qualquer avaliador do sul da Bahia derruba o projeto em uma pergunta.

| Iniciativa | O que é | Situação | Fonte |
|---|---|---|---|
| **App do Cacau / "Cacau Inteligente" (UESC, Ilhéus)** | Funciona pelo WhatsApp (texto, áudio, imagem), faz perguntas até chegar a uma identificação preliminar; usa modelo generalista de IA + chatbot porque faltavam imagens para treinar modelo próprio (~6 mil de ~30 mil necessárias) | Já em uso, gratuito, >1.000 usuários, R$ 450 mil do Instituto Arapyaú, lançado na Expocacau; diz ">90%" de acerto em 8 doenças (métrica não explicada); parceria com Wageningen | https://movimentoeconomico.com.br/agronegocio/2026/09/15/universidade-baiana-cria-app-com-ia-para-detectar-doencas-e-pragas-do-cacau/ |
| **CocoaDoctor (Wageningen University & Research + UESC)** | PWA mobile/web, modelo em ONNX **offline**, classes: **monilíase**, podridão parda (Phytophthora), **vassoura-de-bruxa**, corncob, saudável e não-cacau | EfficientNet-B4, 93,95% de acurácia de teste; F1 das classes de doença entre 0,74 e 0,89; ~5.956 imagens (Kaggle Cocoa Localisation + não-cacau); apresentado no Tropentag (set/2026) | https://www.tropentag.de/2026/abstracts/links/Pratihast_8cg0AFWW.pdf |
| **Sistema de Identificação de Pragas do Cacaueiro (Ceplac, 2022)** | Formulário web (gov.br) com fotos/vídeos/áudios analisados por técnico; pode pedir amostra para laboratório em Ilhéus | Prazos oficiais: avaliação até 15 dias, análise de amostra até 60 dias, laudo até 5 dias; exige conta gov.br | https://www.gov.br/pt-br/servicos/solicitar-analise-e-identificacao-de-pragas-do-cacaueiro ; https://revistacultivar.com.br/index.php/noticias/tecnologia-auxilia-produtores-na-identificacao-de-novas-doencas-e-pragas-no-cacaueiro |
| **Theo (Nestlé)** | Assistente virtual no WhatsApp para produtores de cacau (cultivo, preço, clima) — sem menção a diagnóstico por foto | 1.862 usuários (2023) → 7.172 (abr/2025) | https://www.canalrural.com.br/agricultura/cresce-em-300-o-uso-de-assistente-virtual-que-da-dicas-de-preco-e-cultivo-de-cacau/ |
| App de cacau (Filipinas, arXiv 2026) | Modelo on-device offline; 96,93% validação; 84,2% de concordância com técnicos em campo | Artigo acadêmico | https://arxiv.org/abs/2602.00216 |
| Cocoa Companion (2022) | App com SSD MobileNet V2 para swollen shoot e black pod | Artigo, sem teste de campo | https://pure.psu.edu/en/publications/cocoa-companion-deep-learning-based-smartphone-application-for-co/ |
| UFRA/UFPA (ERIN 2024) | Deep learning para doenças em frutos de cacau, 93% de precisão | Artigo | https://sol.sbc.org.br/index.php/erin/article/view/31633 |
| Plantix | App global de diagnóstico de pragas/doenças por foto (lista de culturas a confirmar para cacau) **[NÃO VERIFICADO se cobre cacau]** | Comercial | https://agritechobservatory.review.fao.org/en/plantix-crop-doctor |

**Consequência:** a originalidade **não pode** estar em "classificar foto de cacau". Ela tem de estar em algo que nenhum desses faz bem. O que a pesquisa mostrou que está **descoberto**:

1. **Vigilância participativa de praga quarentenária ausente (monilíase)**: nenhuma das iniciativas acima é apresentada como sistema de *alerta precoce* com fluxo de suspeita → orientação ao canal oficial → registro georreferenciado agregado. A campanha da Adab de maio/2026 no Extremo Sul não cita nenhum canal digital de notificação (https://www.ba.gov.br/seagri/noticias/2026-05/1000305/adab-lanca-campanha-de-prevencao-moniliase-no-extremo-sul-da-bahia).
2. **Incerteza honesta**: o App do Cacau divulga ">90%" sem metodologia; o CocoaDoctor tem F1 de doença 0,74–0,89. Um sistema que **mede e mostra** a própria incerteza, detecta foto fora de distribuição e nunca diz "não é monilíase" é um diferencial técnico e ético defensável.
3. **Painel para quem paga** (cooperativa, indústria, órgão de defesa): os concorrentes são voltados ao produtor; nenhum mostra painel agregado de ocorrências.

**Reposicionamento recomendado (frase do pitch):** *"Não é mais um app de diagnóstico por foto — já existem bons, inclusive da UESC. É uma camada de vigilância precoce para a monilíase, a doença que ainda não chegou e que pode levar 60–100% da produção onde chega: triagem com incerteza calibrada, fluxo de suspeita para o canal oficial e mapa agregado para cooperativas e defesa agropecuária."* (perdas: MAPA via https://atarde.com.br/agro/cacau-brasileiro-e-ameacado-por-doenca-que-pode-destruir-100-da-safra-1412704)

E citar **explicitamente** App do Cacau, CocoaDoctor e o sistema da Ceplac em "Trabalhos relacionados", como possíveis parceiros (o CocoaDoctor tem pesquisadora da UESC; a vigilância pode consumir modelos de terceiros).

---

## 1. Fatos do projeto que precisam de correção ou fonte

| Afirmação na proposta | Situação | Ação |
|---|---|---|
| "~69 mil estabelecimentos, ~74% agricultura familiar" | **[NÃO VERIFICADO]** — não encontrei a fonte nesta rodada. Uma fala do presidente da CAR cita 80% dos estabelecimentos *rurais* da Bahia (não só cacau) como agricultura familiar (https://www.bahianoticias.com.br/municipios/noticia/41699-bahia-retoma-posto-de-maior-produtor-de-cacau-do-brasil-agricultura-familiar-impulsiona-numeros) | Tirar a tabela do IBGE SIDRA (Censo Agro 2017, cacau, Bahia, por agricultura familiar) e citar número de tabela; senão remover o número |
| "Perdas de 50–100%" | A fonte encontrada diz **60–100%** em determinadas áreas, segundo o MAPA (atarde, 15/12/2026) | Usar 60–100% com a fonte |
| "Monilíase ausente na Bahia; focos no Acre/AM" | Confirmado: presente no Acre e Amazonas; Pará sem registro e alto risco; Bahia ausente, ameaça quarentenária (atarde, 15/12/2026); Adab confirma "ainda não registrada na Bahia" (maio/2026) | OK — citar as duas fontes |
| Dataset "CocoaMoniliaDataSet" | Colômbia (Santander e Antioquia), 1.953 imagens, 4 classes (saudável + 3 estágios), CC BY 4.0, Data in Brief jan/2026, coletado sem chuva (https://pmc.ncbi.nlm.nih.gov/articles/PMC12834835/) | Citar; declarar a limitação "sem chuva / 2 fazendas / Colômbia" |
| "Complementa o sistema da Ceplac (análise humana lenta)" | Confirmado em parte: prazos oficiais de até 15 + 60 + 5 dias e exigência de gov.br | Mostrar os prazos na tela do problema — é o melhor dado do pitch |
| Vassoura-de-bruxa derrubou a produção nos anos 1990 | Fato amplamente conhecido, mas **sem fonte coletada nesta rodada** | Citar Ceplac/Embrapa ou artigo |

---

## 2. Avaliador A — Docente do SENAI CIMATEC (rubrica do Desafio 08)

### Perguntas duras
1. **"Por que não usar o ChatGPT com uma foto?"**
2. **"Isso não é só um wrapper de LLM?"** Onde está o modelo que *você* treinou?
3. **"Seu modelo funciona com cacau baiano?"** Os dados são colombianos/de Kaggle.
4. **"Como você valida sem a doença existir aqui?"**
5. Qual a métrica principal e por quê? Acurácia em dataset desbalanceado não serve.
6. Como você separou treino/validação/teste? Fotos do mesmo fruto ou da mesma fazenda podem vazar entre os conjuntos.
7. O que acontece quando o usuário manda foto de uma folha, de um cupuaçu, de um cachorro?
8. Mostre a matriz de confusão. Qual o recall da classe monilíase?
9. O RAG cita a fonte? O que ele responde quando a pergunta está fora dos documentos?
10. Está implantado? Abre agora, no meu celular?
11. Que dados pessoais você coleta? E a localização da fazenda?
12. Por que vocês recomendam produto químico? Isso pode? (ver item ética)
13. Quanto custa por consulta (API de LLM + hospedagem)?
14. Onde está a documentação técnica (arquitetura, model card, como reproduzir)?
15. O que você fez nas sprints anteriores que aparece aqui?

### Onde daria nota baixa
- **Adequação ao problema:** se não mencionar os concorrentes (App do Cacau, CocoaDoctor, Ceplac) — parece desconhecimento do problema.
- **Correta aplicação de IA:** só acurácia global; sem teste fora do domínio; sem comparação com baseline; LLM fazendo o diagnóstico.
- **Qualidade técnica:** vazamento entre treino e teste; notebook solto sem pipeline; chaves de API no código.
- **Documentação:** sem model card, sem diagrama, sem limitações.
- **Implantação:** demo local, link quebrado, cold start de 60 s no Render/HF na hora da banca.
- **Ética:** app que diz "seu fruto está saudável" (falso negativo de monilíase); mapa com ponto exato da fazenda; recomendação de agrotóxico.
- **Apresentação:** mais de 2 minutos sobre biologia antes de mostrar o produto.

### Melhor resposta / preempção
- **ChatGPT com foto / wrapper:** fazer **um experimento de comparação** no mesmo conjunto de teste: (a) seu classificador fine-tuned; (b) LLM multimodal zero-shot com prompt fixo. Reportar recall por classe e custo/latência. A literatura sustenta a hipótese: num estudo com PlantVillage, o GPT-4o **zero-shot foi significativamente pior**, e só com fine-tuning chegou perto/acima de uma ResNet-50 (https://arxiv.org/abs/2504.20419). Frase: *"O LLM não diagnostica; ele explica. O diagnóstico vem de um modelo treinado e medido, e eu mostro por que: no meu teste, o zero-shot teve X% de recall na monilíase contra Y% do meu modelo."* (preencher com os números reais — não inventar).
- **Arquitetura que mata o "wrapper":** visão (modelo próprio) → camada de decisão com limiar e "não sei" → LLM só redige a orientação com RAG e cita a página da fonte. O LLM **não pode** alterar a classe.
- **Cacau baiano / validação sem a doença:** ser honesta e metodológica:
  1. *Validação cruzada entre fontes* (treina numa fonte, testa em outra — ex.: CocoaMoniliaDataSet × Kaggle) como estimativa de queda por mudança de domínio;
  2. *Conjunto de teste baiano* para o que existe aqui (vassoura-de-bruxa, podridão parda, saudável), mesmo pequeno (30–100 fotos de fontes públicas ou tiradas por conhecidos, com licença registrada);
  3. *Detecção de fora de distribuição* (classe "não-cacau/não sei", como o CocoaDoctor fez com ganho em falsos positivos);
  4. Dizer claramente: *"Validação em campo da monilíase só é possível onde ela existe (Acre/AM) ou com parceiro (Ceplac/UESC). Está no roadmap, não no MVP."*
- **Métrica:** recall da monilíase como métrica primária (custo do falso negativo), precisão como secundária; limiar escolhido na curva PR e justificado.
- **Split:** dividir por fazenda/origem quando a informação existir; deduplicar imagens quase iguais (hash perceptual).
- **Implantação:** link público + QR code no slide + **vídeo de backup gravado** + aquecer o servidor 10 min antes.

---

## 3. Avaliador B — CIMATEC Startups (incubação de base tecnológica)

> **[NÃO VERIFICADO]** Não encontrei nesta rodada o edital/critérios públicos do "CIMATEC Startups". As perguntas abaixo seguem critérios usuais de incubadoras de base tecnológica (inovação, equipe, mercado, maturidade tecnológica, plano). Confirmar o edital antes de inscrever.

### Perguntas duras
1. A UESC já tem um app gratuito com mais de mil usuários e financiamento do Arapyaú. **Por que o mundo precisa do seu?**
2. **Por que você?** Você é uma pessoa só, de Salvador. Quem na equipe é agrônomo/fitopatologista? Quem conhece o produtor de Ilhéus/Itabuna?
3. Qual o TRL hoje? (MVP com dados estrangeiros, sem teste em campo = TRL baixo)
4. Você conversou com quantos produtores, cooperativas, técnicos da Ceplac/Adab/Bahiater?
5. **Quem paga?** Se é grátis para o produtor e o governo já financia a UESC, qual o seu cliente?
6. A Adab aceita receber notificação vinda de um app? Você tem acordo?
7. Qual a propriedade intelectual? Modelo treinado em dataset público CC BY é replicável por qualquer um.
8. Qual o plano de 12 meses e quanto custa?
9. Seu produto depende de a monilíase chegar. E se ela não chegar?
10. Conectividade no campo: a cabruca tem sinal? Funciona offline?
11. Como você chega ao produtor (canal de distribuição)? App para baixar compete com WhatsApp.
12. Quais parcerias institucionais você já tem ou pode ter (CIMATEC, UESC, Ceplac, cooperativas)?

### Onde daria nota baixa
- Fundadora única sem especialista de domínio e sem validação de cliente.
- Concorrente regional gratuito e financiado não mencionado.
- Modelo de negócio "governo/edital" sem nome de comprador.
- Dependência de um evento incerto (chegada da monilíase).

### Melhor resposta / preempção
- **Por que eu:** formação em Biotecnologia + técnica em Biotecnologia pelo próprio SENAI CIMATEC + Engenharia de Software + histórico em hackathons. Frase: *"Sou a ponte entre a fitossanidade e o software."* Mas **mostrar plano para a lacuna**: nomear (com autorização) um orientador/mentor de domínio, ou dizer "estou buscando" — nunca fingir que tem.
- **Diferenciação vs. UESC:** posicionar como **complementar** (vigilância + painel B2B + incerteza calibrada), com proposta de cooperação: *"O App do Cacau e o CocoaDoctor resolvem diagnóstico do dia a dia; minha camada resolve vigilância de praga quarentenária e pode consumir o modelo deles."* Isso transforma ameaça em parceiro potencial (a UESC está na região, a monilíase é prioridade de defesa).
- **E se a monilíase não chegar:** o mesmo pipeline de vigilância vale para vassoura-de-bruxa e podridão parda (endêmicas) e para outras pragas quarentenárias; o produto é "vigilância fitossanitária participativa", monilíase é o caso de entrada de maior urgência. Pará tem alto risco e é o maior produtor do país (atarde, 15/12/2026) — expansão natural.
- **Adab:** usar o verbo certo: *"orienta o produtor a acionar o canal oficial da Adab e gera um relatório pronto"*, não "notifica a Adab". Integração formal = roadmap, dependente de acordo.
- **TRL e validação:** declarar TRL honesto (protótipo validado em laboratório com dados públicos) e apresentar **plano de validação** com marcos (teste com 3 cooperativas, piloto com técnico de campo).
- **Validação de cliente mínima até 27/12:** 3–5 conversas (WhatsApp/telefone) com técnico agrícola, cooperativa ou produtor, registradas com citação autorizada. Mesmo poucas, valem mais que zero.

---

## 4. Avaliador C — Investidor-anjo / VC de agtech

### Perguntas duras
1. **Quem paga, quanto, e quantos existem?** Me dê TAM/SAM/SOM com fonte.
2. Seu cliente é o governo? Ciclo de venda de licitação é de 12–24 meses. Como sobrevive até lá?
3. Concorrente com R$ 450 mil de fundação e grátis. Por que eu financiaria um segundo?
4. **Qual a defensabilidade?** Dataset público, modelo replicável, LLM de terceiros.
5. Unit economics: custo por consulta, custo de aquisição do produtor, receita por cooperativa.
6. **O que acontece se errar?** Quem responde se o app disser que não é nada e a fazenda perder a safra? E se gerar pânico com falso alarme?
7. Retenção: o produtor usa quantas vezes por ano?
8. Qual é o "momento de compra"? (ex.: a chegada da doença) — é um negócio que só explode na crise?
9. Saída: quem compraria isso? (indústria processadora, empresa de insumos, plataforma agro)
10. Fundadora em tempo integral? Você tem outros compromissos (faculdade, estágio)?
11. Por que começar pelo cacau, mercado nichado, e não por soja/café?
12. Tem dados proprietários? Como vai conseguir?
13. Há demanda regulatória que force a indústria a pagar (rastreabilidade/sustentabilidade do cacau)?

### Onde daria nota baixa
- Mercado pequeno e dependente de dinheiro público/filantrópico.
- Ausência de moat; concorrência gratuita.
- Riscos de responsabilidade civil e reputacional sem mitigação.
- Fundadora solo com dedicação parcial.

### Melhor resposta / preempção
- **Quem paga (hipóteses, sem inventar números):** (1) cooperativas e associações — painel de ocorrências e alertas para seus associados; (2) indústrias processadoras/compradoras — risco de suprimento e programas de sustentabilidade (a Nestlé já mantém assistente próprio para produtores: https://www.canalrural.com.br/agricultura/cresce-em-300-o-uso-de-assistente-virtual-que-da-dicas-de-preco-e-cultivo-de-cacau/ — sinal de que a indústria investe em canal digital com o produtor); (3) fundações e editais de inovação (o Arapyaú financiou o App do Cacau — sinal de que esse funding existe); (4) órgãos de defesa, a longo prazo. Apresentar como **hipóteses a validar**, com o experimento que valida cada uma.
- **Moat:** não é o modelo — é (a) a **base georreferenciada de ocorrências** que cresce com o uso, (b) a **relação institucional** com defesa/cooperativas, (c) a **calibração** com dados locais. Dizer isso com franqueza.
- **Errar:** triagem, não laudo; limiar calibrado para alto recall da monilíase; nunca emitir "saudável/não é monilíase"; qualquer sinal de suspeita → orientar canal oficial; registro de decisão (log) para auditoria; termo de uso explícito.
- **Retenção:** honestamente baixa para diagnóstico pontual; por isso o valor recorrente está no lado B2B (painel).
- **Por que cacau:** dor regional extrema, ameaça iminente (monilíase a caminho do Pará e treinamento federal em dez/2026 com participação da Bahia — atarde, 15/12/2026), e encaixe com a origem da fundadora e com o CIMATEC na Bahia. Expansão: cupuaçu (também hospedeiro da monilíase, mesma fonte) e outras culturas.
- **Regulação/rastreabilidade (EUDR etc.):** **[NÃO VERIFICADO nesta rodada]** — possível argumento de pagante industrial; só usar se pesquisado e citado.

---

## 5. As 7 perguntas obrigatórias — respostas curtas prontas

| Pergunta | Resposta preparada (30 s) | O que precisa existir para sustentar |
|---|---|---|
| Por que não usar o ChatGPT com foto? | "Testei. No meu conjunto de teste, o modelo multimodal zero-shot teve recall X na monilíase; o meu teve Y. A literatura mostra o mesmo padrão. E o ChatGPT não diz quando não sabe, não registra a ocorrência, nem leva ao canal oficial." | Experimento real com números + citação arXiv 2504.20419 |
| Seu modelo funciona com cacau baiano? | "Ainda não sei com certeza — e meço isso: testei em fonte diferente da de treino e em fotos baianas das doenças que existem aqui. A queda foi Z. Por isso o app tem limiar conservador e 'não sei'." | Teste cruzado entre datasets + mini-conjunto baiano |
| Quem paga? | "O produtor nunca. Hipóteses: cooperativas (painel), indústria (risco de suprimento), editais/fundações. Validei com N conversas; o próximo passo é piloto com uma cooperativa." | Conversas registradas; slide de hipóteses |
| Por que você? | "Biotecnóloga formada no próprio CIMATEC e engenheira de software: entendo o fungo e entrego o sistema. Falta especialista de campo — estou trazendo [nome/ou 'buscando']." | Orientador/mentor de domínio (se houver) |
| O que acontece se errar? | "O app nunca diz 'é saudável'. Falso negativo é o pior erro, então o limiar prioriza recall; qualquer suspeita vira orientação ao canal oficial. Falso positivo custa uma checagem — e o relatório gerado ajuda o técnico a decidir rápido." | Tela de resultado com incerteza; doc de análise de risco |
| Isso não é só um wrapper? | "O diagnóstico vem de um modelo que eu treinei e avaliei. O LLM só redige a orientação a partir de documentos da Ceplac/Adab, com citação, e não pode mudar a classe." | Diagrama de arquitetura; código do treino; model card |
| Como valida sem a doença aqui? | "Com dados de onde ela existe (Colômbia), testes entre fontes para medir mudança de domínio, e um plano de validação em campo com parceiro onde ela já ocorre (Acre/AM). No MVP, declaro isso como limitação." | Seção de limitações + roadmap de validação |

---

## 6. Ética, legal e boas práticas — furos específicos

1. **Recomendação de agrotóxico:** a venda de agrotóxicos no Brasil exige receituário agronômico (Lei nº 7.802/1989) **[confirmar artigo antes de citar]**. O RAG **não deve** indicar produto/dose; deve indicar manejo cultural publicado (ex.: remoção de frutos doentes, conforme material Ceplac) e "procure um técnico". Colocar isso no prompt de sistema e testar.
2. **Localização como dado sensível:** um ponto de suspeita de praga quarentenária pode desvalorizar a terra e expor o produtor. Mapa público **agregado** (grade/município), ponto exato só com consentimento e só para o canal oficial. LGPD: base legal, finalidade, retenção, termo de consentimento simples.
3. **Pânico/desinformação:** falso alarme público de monilíase pode causar dano regional. Nenhuma suspeita vira "caso" no mapa público sem confirmação oficial; mostrar como "suspeitas reportadas (não confirmadas)" apenas no painel restrito.
4. **Viés de dados:** dataset colombiano sem chuva e com 2 fazendas (PMC12834835) — declarar no model card.
5. **Transparência:** mostrar confiança e "por que" (Grad-CAM ou similar) no resultado.
6. **Licenças:** registrar licença de cada dataset e documento do RAG (CC BY exige atribuição).
7. **Segurança:** chaves de API em variáveis de ambiente; limite de taxa; não guardar fotos sem consentimento.

---

## 7. Riscos de escopo (1 pessoa, ~4 dias úteis)

O escopo descrito (classificador + LLM/RAG + fluxo de suspeita + mapa + front Angular + deploy + documentação ABNT + apresentação) é grande demais para executar bem em 4 dias. A banca pune mais "tudo pela metade" do que "pouco, bem feito".

**MVP mínimo defensável:**
1. Classificador (transfer learning) com avaliação séria (recall por classe, matriz de confusão, teste entre fontes, classe "não sei");
2. Experimento comparativo vs. LLM zero-shot;
3. Tela única: foto → resultado com incerteza → orientação com citação (RAG pequeno, 5–15 documentos oficiais);
4. Fluxo de suspeita de monilíase → tela com orientação ao canal oficial + relatório (PDF/texto) + registro em mapa agregado (pode ser mapa simples com dados simulados **rotulados como simulados**);
5. Deploy público + vídeo de backup;
6. Documento: problema, trabalhos relacionados (com os concorrentes!), arquitetura, dados, métricas, ética, limitações, modelo de negócio como hipóteses, roadmap.

**Cortar/adiar:** login, app nativo, integração real com Adab, painel B2B completo (mostrar mockup), offline (citar como roadmap — o CocoaDoctor mostra que ONNX offline é viável).

---

## 8. TOP 10 riscos de pontuação negativa (ordenados por gravidade)

| # | Risco | Gravidade | Ação concreta | Prazo |
|---|---|---|---|---|
| 1 | **Ignorar concorrentes diretos** (App do Cacau/UESC, CocoaDoctor WUR+UESC, sistema Ceplac) e alegar ineditismo — avaliador da região derruba o projeto | Crítica | Reescrever proposta de valor como **camada de vigilância de monilíase + incerteza calibrada + painel agregado**; seção "Trabalhos relacionados" com tabela comparativa e URLs; slide "o que já existe e o que falta" | 22/12 |
| 2 | **"É só um wrapper / por que não ChatGPT?"** sem evidência | Crítica | Rodar experimento: classificador próprio vs. LLM multimodal zero-shot no mesmo teste (recall por classe, custo, latência); LLM só redige com RAG e não altera a classe | 23/12 |
| 3 | **Validação fraca / mudança de domínio** (dados colombianos, só acurácia, vazamento) | Crítica | Split por origem + deduplicação; teste cruzado entre datasets; mini-conjunto baiano das doenças endêmicas; matriz de confusão; recall da monilíase como métrica primária; classe "não-cacau/não sei" | 23/12 |
| 4 | **Falso negativo/positivo sem política** ("o que acontece se errar?") | Alta | Limiar escolhido na curva PR priorizando recall; nunca exibir "saudável/não é monilíase"; texto "triagem, não laudo"; análise de risco (tabela erro × consequência × mitigação) no documento | 24/12 |
| 5 | **Demo quebrada na apresentação** (deploy instável, cold start, internet) | Alta | Deploy público estável + QR code; vídeo de 2 min de backup; checklist de pré-apresentação (aquecer servidor, conta de API com saldo, fotos de teste no celular) | 26/12 |
| 6 | **Escopo grande demais e entregue pela metade** | Alta | Congelar MVP mínimo da seção 7 hoje; tudo além vira roadmap/mockup explicitamente rotulado | 21–22/12 |
| 7 | **Furos éticos/legais**: recomendação de agrotóxico, localização exata da fazenda, mapa público de "casos" não confirmados | Alta | Prompt de sistema sem produto/dose + testes; mapa agregado e "suspeitas não confirmadas" só em área restrita; termo LGPD curto; model card e data card com licenças | 24/12 |
| 8 | **Dados sem fonte ou errados** (69 mil / 74%; "50–100%") | Média-alta | Buscar tabela IBGE SIDRA (Censo Agro 2017) ou remover; trocar para "60–100% (MAPA)" com URL; toda cifra do slide com fonte no rodapé | 22/12 |
| 9 | **"Quem paga?" e "por que você?" sem resposta** (CIMATEC Startups/investidor) | Média | Slide de hipóteses de pagante com experimento de validação cada; 3–5 conversas registradas com técnico/cooperativa/produtor; nomear mentor de domínio (se houver autorização) ou declarar a busca | 25/12 |
| 10 | **Prometer integração com a Adab/Ceplac que não existe** | Média | Usar "orienta o produtor a acionar o canal oficial e gera relatório pronto"; integração formal = roadmap condicionado a acordo; não usar logos de órgãos sem autorização | 22/12 |

**Itens adicionais (fora do top 10, mas cobrar):** documentação ABNT com diagrama de arquitetura e README reproduzível (25/12); ensaio cronometrado da apresentação ≤ tempo, com problema em ≤ 90 s (26/12); confirmar edital/critérios do CIMATEC Startups antes de inscrever (após 27/12).

---

## Fontes consultadas
- App do Cacau (UESC): https://movimentoeconomico.com.br/agronegocio/2026/09/15/universidade-baiana-cria-app-com-ia-para-detectar-doencas-e-pragas-do-cacau/
- CocoaDoctor (WUR + UESC), Tropentag 2026: https://www.tropentag.de/2026/abstracts/links/Pratihast_8cg0AFWW.pdf
- Serviço Ceplac (gov.br): https://www.gov.br/pt-br/servicos/solicitar-analise-e-identificacao-de-pragas-do-cacaueiro
- Lançamento do sistema Ceplac (2022): https://revistacultivar.com.br/index.php/noticias/tecnologia-auxilia-produtores-na-identificacao-de-novas-doencas-e-pragas-no-cacaueiro
- Theo (Nestlé): https://www.canalrural.com.br/agricultura/cresce-em-300-o-uso-de-assistente-virtual-que-da-dicas-de-preco-e-cultivo-de-cacau/
- App de cacau (Filipinas): https://arxiv.org/abs/2602.00216
- Cocoa Companion: https://pure.psu.edu/en/publications/cocoa-companion-deep-learning-based-smartphone-application-for-co/
- UFRA/ERIN 2024: https://sol.sbc.org.br/index.php/erin/article/view/31633
- CocoaMoniliaDataSet: https://pmc.ncbi.nlm.nih.gov/articles/PMC12834835/
- GPT-4o vs ResNet-50 (doenças de plantas): https://arxiv.org/abs/2504.20419
- Monilíase no Brasil (A Tarde, 15/12/2026): https://atarde.com.br/agro/cacau-brasileiro-e-ameacado-por-doenca-que-pode-destruir-100-da-safra-1412704
- Campanha Adab Extremo Sul (mai/2026): https://www.ba.gov.br/seagri/noticias/2026-05/1000305/adab-lanca-campanha-de-prevencao-moniliase-no-extremo-sul-da-bahia
- Produção Bahia / agricultura familiar (Bahia Notícias, 2024): https://www.bahianoticias.com.br/municipios/noticia/41699-bahia-retoma-posto-de-maior-produtor-de-cacau-do-brasil-agricultura-familiar-impulsiona-numeros
- Plantix (FAO Agritech Observatory): https://agritechobservatory.review.fao.org/en/plantix-crop-doctor
