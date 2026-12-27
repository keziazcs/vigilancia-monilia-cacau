# 05 — Scrum: Backlog, Sprint Diário, DoR/DoD, Daily Review, Riscos e Entrega
**Projeto:** Triagem fitossanitária do cacau por foto (sul da Bahia) — Desafio 08 / Sprint 08 "Projeto Integrador: Desenvolvimento de Aplicação com IA" (SENAI CIMATEC — trilha Ford Enter IA)
**Time:** 1 pessoa (Kézia) — acumula PO, Scrum, Arquiteta, Dev, ML, QA e Pitch
**Sprint única:** seg 21/12/2026 16h40 → dom 27/12/2026 **18h00 (envio de segurança no AVA)**
**Papel deste documento:** Scrum Master / PO técnico — é a fonte da verdade do que entra, do que sai e de quando se corta.

---

## 0. Capacidade real e regra de ouro

| Dia | Capacidade foco | Observação |
|---|---|---|
| Seg 21/12 | **3 h** (19h–22h) | Setup + dados + treino disparado |
| Ter 22/12 | **6 h** | Modelo + API + front base. **Gate do modelo às 22h** |
| Qua 23/12 | **6 h** | **Deploy completo até 18h** (API + front públicos) |
| Qui 24/12 | **1,5 h** | Só documento/evidências leves. Nada de código arriscado |
| Sex 25/12 | **0 h** | Natal. Nada planejado |
| Sáb 26/12 | **6 h** | Polimento, testes, acessibilidade, slides. **Code freeze 22h** |
| Dom 27/12 | **5 h** (9h–14h + folga até 18h) | PDF final, vídeo/ensaio, envio |
| **Total** | **~27,5 h** | MUST planejado = **~19 h** → buffer ≈ **30%** (obrigatório para 1 pessoa) |

**Regra de ouro:** o núcleo **foto → classificação → orientação → deploy → documento → apresentação** precisa existir *ponta a ponta e publicado* em 23/12. Tudo depois disso é melhoria. Se um item não-MUST ameaçar o núcleo, ele sai sem discussão.

**Regra de corte automática:** se, no fim de qualquer dia, o burndown do MUST estiver > 3 h atrasado, cortar todos os COULD restantes e reavaliar SHOULDs no Daily Review.

---

## 1. Product Backlog priorizado (MoSCoW)

Legenda: **Est.** = horas · **Dep.** = dependência · **Evid.** = evidência que vai para o PDF.

### MUST (núcleo — sem isso não há entrega) — total ≈ 19 h

| ID | User story | Critérios de aceite (testáveis) | Est. | Dep. | Evid. |
|---|---|---|---|---|---|
| **M1** | Como **avaliadora**, quero ver o **problema de negócio, requisitos e proposta** para julgar adequação. | (a) Seção 1 do PDF contém problema com contexto do cacau na Bahia e ameaça da monilíase (com fontes citadas ABNT); (b) ≥ 8 RF e ≥ 6 RNF numerados; (c) persona (produtor/técnico de campo) e escopo "triagem, não laudo" explícitos; (d) fora-de-escopo listado. | 1,5 | — | Texto + tabela RF/RNF |
| **M2** | Como **dev**, quero um **dataset curado e dividido sem vazamento** para que a métrica seja confiável. | (a) Classes: `monilíase`, `podridão_parda`, `sadio` (+ `inconclusivo` por limiar, não por classe treinada); (b) split treino/val/teste 70/15/15 **estratificado**; (c) deduplicação por hash perceptual (pHash) antes do split, 0 duplicatas entre splits; (d) contagem por classe e origem/licença de cada dataset registradas em `data/README.md`; (e) licença permite uso acadêmico. | 1,5 | — | Tabela de distribuição + licença |
| **M3** | Como **produtor**, quero que a foto seja **classificada corretamente** para saber se há suspeita. | (a) Transfer learning (EfficientNet-B0 ou MobileNetV3) no Colab com seed fixa; (b) no **conjunto de teste**: **recall monilíase ≥ 0,85** e **F1-macro ≥ 0,80**; (c) matriz de confusão, relatório por classe e curva de treino salvos; (d) modelo exportado (`.onnx` ou `.keras`) < 50 MB; (e) notebook roda do zero com "Run all". | 3,0 (≈1 h ativa + treino em 2º plano) | M2 | Matriz de confusão, classification report, curvas |
| **M4** | Como **front**, quero uma **API `/predict`** que receba uma imagem e devolva classe, confiança e orientação. | (a) `POST /predict` (multipart) → JSON `{classe, confianca, top3, status: "suspeita"|"provavel"|"inconclusivo", orientacao, aviso}`; (b) confiança < 0,60 → `inconclusivo` + pedido de nova foto; (c) rejeita arquivo não-imagem e > 5 MB com 4xx e mensagem clara; (d) `GET /health` 200; (e) ≥ 5 testes pytest passando (imagem válida, inválida, grande, health, limiar); (f) Swagger em `/docs`. | 2,5 | M3 (pode usar modelo dummy até M3) | Print do Swagger + saída do pytest |
| **M5** | Como **produtor**, quero **orientação em linguagem simples baseada em fontes oficiais** após a classificação. | (a) RAG sobre corpus Ceplac/Adab/Embrapa (PDFs públicos, ≥ 5 documentos, lista com links no PDF); (b) resposta cita a fonte (nome do documento); (c) prompt com guardrails: não prescreve dosagem de defensivo, não emite laudo, sempre recomenda técnico/Adab quando houver suspeita; (d) **fallback**: se LLM/RAG falhar ou demorar > 10 s, retorna orientação **estática pré-escrita por classe** (o app nunca quebra); (e) chave de API só em variável de ambiente. | 3,0 | M4 | Exemplo de resposta com citação; print do prompt de sistema |
| **M6** | Como **produtor**, quero **enviar uma foto pelo celular e ver o resultado** numa tela simples. | (a) Angular: upload/câmera (`<input type=file accept=image/* capture>`), preview, botão "Analisar", estado de carregamento, card de resultado com classe, confiança em barra, orientação e aviso "triagem, não laudo"; (b) erro de rede mostra mensagem amigável; (c) responsivo em 360 px; (d) funciona em Chrome mobile. | 3,0 | M4 (mock até lá) | Prints desktop + mobile |
| **M7** | Como **produtor com suspeita de monilíase**, quero **instrução clara de notificação** à Adab. | (a) Se `classe=monilíase` e confiança ≥ 0,60 → banner de alerta destacado com passos: não mover frutos, isolar, **notificar a Adab** (canal oficial verificado e citado); (b) texto revisado contra fonte oficial; (c) não usa linguagem alarmista nem afirma diagnóstico. | 0,5 | M6 | Print do fluxo de alerta |
| **M8** | Como **avaliadora**, quero **acessar a app e a API publicadas** para validar o funcionamento. | (a) API em Hugging Face Spaces (Docker) ou Render com URL pública; (b) front no Vercel com URL pública; (c) CORS restrito ao domínio do front; (d) teste ponta a ponta de 3 fotos (1 por classe) pela URL pública OK; (e) cold start documentado (tempo medido); (f) **publicado até 23/12 18h**. | 2,0 | M4, M6 | Prints das URLs, log de deploy, tempo de resposta |
| **M9** | Como **avaliadora**, quero o **PDF ABNT** `keziacarneirosilva_desafiosprint08.pdf` completo. | (a) Estrutura: capa, folha de rosto, resumo, sumário, introdução/problema, planejamento (RF/RNF, backlog, cronograma), arquitetura (diagrama), tecnologias, desenvolvimento, IA (dados, modelo, métricas, RAG), implantação, testes e evidências, ética/LGPD/limitações, resultados, conclusão e evolução, referências ABNT; (b) links da app e do repo no corpo; (c) todas as figuras numeradas com fonte; (d) nome do arquivo exato. | 3,0 (incremental, ~30 min/dia) | todos | O próprio PDF |
| **M10** | Como **avaliadora**, quero uma **apresentação clara** com demo. | (a) ≤ 10 slides: problema → solução → demo → arquitetura → resultados/métricas → ética/limitações → evolução/negócio; (b) demo ao vivo **com vídeo de backup gravado** (≤ 2 min); (c) ensaio cronometrado ≤ tempo exigido, 2x. | 2,0 | M8 | Slides + vídeo |
| **M11** | Como **avaliadora**, quero um **repositório organizado e reprodutível**. | (a) GitHub público com `README` (problema, arquitetura, como rodar, links, métricas, aviso ético); (b) pastas `/api`, `/web`, `/notebooks`, `/docs`; (c) `.env.example` e **nenhum segredo commitado** (checar com `git log -p | grep -i key`); (d) licença; (e) `requirements.txt` com versões fixadas. | 1,0 | — | Print do repo |

**Soma MUST ≈ 23 h de esforço bruto**, mas M3 tem ~2 h de treino rodando em paralelo e M9 é diluído → **~19 h de foco**.

### SHOULD (fortalece nota, entra se o MUST estiver verde) — ≈ 5 h

| ID | User story | Critérios de aceite | Est. |
|---|---|---|---|
| **S1** | Como **técnico**, quero **registrar a ocorrência num mapa** (geolocalização opcional). | Botão "Registrar ocorrência" com consentimento explícito; salva `{classe, confiança, lat/lon arredondados a 2 casas (~1 km), data}` sem foto e sem dado pessoal; mapa Leaflet mostra pontos; armazenamento simples (SQLite/JSON no Space ou Supabase free). | 2,0 |
| **S2** | Como **avaliadora**, quero ver **explicabilidade (Grad-CAM)** para confiar na IA. | Heatmap sobreposto à imagem no notebook (≥ 3 exemplos por classe, incluindo 1 erro) — no PDF; opcional na API. | 1,0 |
| **S3** | Como **usuário com deficiência**, quero **acessibilidade** verificada. | Lighthouse Accessibility ≥ 90; `alt` em imagens; contraste AA; navegação por teclado; `aria-live` no resultado. | 1,0 |
| **S4** | Como **avaliadora**, quero **métricas de desempenho** da implantação. | Lighthouse Performance (mobile) registrado; latência p50/p95 de `/predict` medida com 20 requisições (script simples). | 0,5 |
| **S5** | Como **produtor sem internet boa**, quero **compressão da imagem no cliente**. | Redimensiona para ≤ 1024 px no browser antes do upload; payload < 500 KB. | 0,5 |

### COULD (só se sobrar — candidatos ao pitch como "roadmap") — ≈ 4 h

| ID | Item | Est. |
|---|---|---|
| C1 | Chat de perguntas livres sobre manejo (RAG) além da orientação pós-classificação | 1,5 |
| C2 | Detecção de "não é fruto de cacau" (classe OOD treinada ou CLIP zero-shot) | 1,5 |
| C3 | Página "Sobre / Ética / Como funciona" no app | 0,5 |
| C4 | PWA instalável / cache offline do front | 0,5 |

### WON'T (nesta sprint — vão para "Evolução" no PDF e no pitch)

- Vassoura-de-bruxa (sem dataset de fruto/ramo confiável no prazo) · App nativo · Login/contas · WhatsApp bot · Integração oficial com sistemas da Adab · Validação de campo com produtores · Modelo on-device offline · Monetização implementada.

---

## 2. Plano de sprint diário (21/12 → 27/12)

> Princípio: **treino roda no Colab enquanto o front é feito**; **documento escrito todo dia (30 min)**; **deploy fechado em 23/12**; **code freeze 26/12 22h**.

### Seg 21/12 — "Fundação" (3 h, 19h–22h)
| Hora | Atividade | Item | Saída |
|---|---|---|---|
| 19h00–19h20 | Criar repo GitHub (estrutura de pastas, README esqueleto, `.gitignore`, `.env.example`) | M11 | Repo público |
| 19h20–20h20 | Baixar datasets públicos, conferir licenças, organizar em 3 classes, pHash dedup, split estratificado, subir ZIP ao Drive | M2 | `data/README.md` com contagens |
| 20h20–20h50 | Notebook Colab: pipeline de transfer learning (EfficientNet-B0, augmentations, class weights) — **disparar treino na GPU** | M3 | Treino rodando |
| 20h50–21h30 | Enquanto treina: esqueleto FastAPI com `/health` e `/predict` **retornando mock** | M4 | API local |
| 21h30–21h50 | PDF: capa, folha de rosto, seção Problema (rascunho) + tabela RF/RNF | M1, M9 | Doc v0.1 |
| 21h50–22h00 | Conferir treino (salvar checkpoint no Drive) + **Daily Review #1** | — | Review registrado |

### Ter 22/12 — "Cérebro + Esqueleto" (6 h)
| Hora | Atividade | Item |
|---|---|---|
| 09h00–09h45 | Avaliar treino de ontem no **teste**: matriz de confusão, report; se recall < meta → ajuste (fine-tune das últimas camadas, LR menor, mais augment) e **re-disparar** | M3 |
| 09h45–11h45 | **Enquanto o 2º treino roda:** Angular — scaffold, tela de upload/câmera, preview, chamada à API mock, card de resultado, estados de loading/erro | M6 |
| 11h45–12h15 | PDF: Planejamento (backlog, cronograma, persona, escopo) | M9 |
| *almoço* | | |
| 14h00–15h00 | Exportar modelo, integrar inferência real na API, limiar de `inconclusivo`, validação de arquivo, pytest (5 testes) | M4 |
| 15h00–16h30 | RAG: coletar ≥ 5 PDFs Ceplac/Adab/Embrapa, chunking + embeddings (FAISS/Chroma local), prompt com guardrails, **fallback estático por classe** | M5 |
| 16h30–17h00 | Banner de alerta monilíase + texto de notificação Adab (verificado na fonte) | M7 |
| *Se ainda houver energia à noite (opcional, ≤ 1 h):* Dockerfile da API e teste de build local | M8 prep |
| **até 22h00** | **GATE DO MODELO** (ver §5) + **Daily Review #2** | — |

### Qua 23/12 — "No ar" (6 h) — **dia do risco zero**
| Hora | Atividade | Item |
|---|---|---|
| 09h00–10h30 | Deploy API no HF Spaces (Docker) — ou Render; variáveis de ambiente; CORS; testar `/docs` público | M8 |
| 10h30–11h30 | Deploy front no Vercel apontando para a API pública; teste ponta a ponta com 3 fotos | M8 |
| 11h30–12h00 | Medir cold start e latência; prints de evidência | M8, S4 |
| *almoço* | | |
| 14h00–15h30 | Corrigir bugs da integração real; responsividade 360 px; mensagens de erro | M6 |
| 15h30–16h30 | README completo + diagrama arquitetural (draw.io/Mermaid → PNG) | M11, M9 |
| 16h30–17h30 | PDF: Arquitetura, Tecnologias, Implantação (com prints) | M9 |
| **18h00** | **Checkpoint: app pública funcionando ponta a ponta** — se não, ver gatilho §5 | — |
| 18h00–18h30 | Se verde: S1 (mapa) começa ou S2 (Grad-CAM no notebook) | S1/S2 |
| fim do dia | **Daily Review #3** | — |

### Qui 24/12 — "Leve" (1,5 h, manhã)
| Hora | Atividade | Item |
|---|---|---|
| 09h00–09h45 | PDF: seção IA (dados, modelo, métricas, matriz de confusão, RAG, limitações) | M9 |
| 09h45–10h20 | PDF: Ética, LGPD e boas práticas (triagem ≠ laudo, privacidade de localização, vieses do dataset, uso de fontes oficiais) | M9 |
| 10h20–10h30 | **Daily Review #4** (curto) | — |
> **Proibido** mexer em deploy/código hoje.

### Sex 25/12 — Natal (0 h). Nada planejado. Se surgir bug crítico reportado, só anotar.

### Sáb 26/12 — "Polimento e congelamento" (6 h)
| Hora | Atividade | Item |
|---|---|---|
| 09h00–10h00 | Acessibilidade: Lighthouse (A11y ≥ 90), contraste, `alt`, teclado, `aria-live`; prints | S3 |
| 10h00–11h00 | S1 mapa de ocorrências **ou** S2 Grad-CAM (o que não foi feito) — timebox rígido | S1/S2 |
| 11h00–12h00 | Testes finais: pytest, roteiro de teste manual (10 casos, tabela no PDF), latência p50/p95 | M4, S4 |
| *almoço* | | |
| 14h00–16h00 | Slides (≤ 10) com narrativa problema → demo → resultados → evolução/negócio | M10 |
| 16h00–17h00 | Gravar vídeo de demo de backup (≤ 2 min, app pública) | M10 |
| 17h00–18h00 | PDF: Testes e evidências, Resultados | M9 |
| **22h00** | **CODE FREEZE** — tag `v1.0` no GitHub; só correção de bug bloqueante depois disso | — |
| fim do dia | **Daily Review #5** | — |

### Dom 27/12 — "Entrega" (5 h, prazo de segurança 18h)
| Hora | Atividade | Item |
|---|---|---|
| 09h00–09h20 | Smoke test na URL pública (acordar o Space; 3 fotos) | M8 |
| 09h20–11h00 | PDF: Conclusão, Evolução, Resumo, Referências ABNT, sumário automático, revisão de formatação ABNT | M9 |
| 11h00–11h45 | **Ensaio 1** cronometrado + ajustes nos slides | M10 |
| 11h45–12h30 | **Ensaio 2** + revisão do checklist final (§6) | M10 |
| 12h30–13h30 | Exportar PDF com nome exato; **enviar no AVA** (link app + link repo + PDF) | Entrega |
| 13h30–14h00 | Conferir envio (baixar o arquivo do AVA e abrir), print do comprovante | — |
| 14h00–18h00 | **Folga de segurança** (internet, AVA instável, imprevistos) | — |

---

## 3. Definition of Ready (DoR) — item só entra em execução se:

1. User story escrita no formato "Como… quero… para…".
2. Critérios de aceite **testáveis** (número, estado observável ou comando que passa/falha).
3. Estimativa ≤ 3 h (maior que isso → quebrar).
4. Dependências resolvidas **ou** mock definido (ex.: front contra API mock).
5. Fonte de dados/conteúdo identificada e com licença/uso permitido (datasets, PDFs Ceplac/Adab).
6. Evidência que vai gerar para o PDF definida antes de começar (qual print, métrica ou teste).
7. Cabe na capacidade restante do dia sem comprometer o MUST.

## 4. Definition of Done (DoD) — item só é "feito" se:

**Código**
- [ ] Funciona no ambiente **publicado** (não só local) — para itens de app/API.
- [ ] Commit no GitHub com mensagem descritiva; nenhum segredo no repositório.
- [ ] Testes relacionados passando (pytest para API; teste manual registrado para front).
- [ ] Tratamento de erro: entrada inválida não derruba a aplicação.

**IA**
- [ ] Métricas calculadas **no conjunto de teste** (nunca só validação), com seed registrada.
- [ ] Matriz de confusão + classification report salvos em `/docs/evidencias/`.
- [ ] Limitações e vieses conhecidos anotados (origem geográfica das fotos, iluminação, estágio da doença).
- [ ] Saída da IA sempre acompanhada do aviso "triagem, não laudo".

**Evidência (obrigatória para o PDF)**
- [ ] Print/figura salvo em `/docs/evidencias/AAAA-MM-DD_<item>_<descricao>.png`.
- [ ] Legenda numerada pronta ("Figura N – … Fonte: autoria própria, 2026").
- [ ] Parágrafo correspondente escrito no PDF no mesmo dia.

**Qualidade/ética**
- [ ] Acessibilidade básica respeitada (alt, contraste, teclado) em telas novas.
- [ ] Nenhum dado pessoal coletado sem consentimento; localização arredondada.
- [ ] Orientações agronômicas rastreáveis a fonte oficial.

---

## 5. Riscos de cronograma e gatilhos de Plano B

| # | Risco | Prob. | Impacto | Gatilho (quando decidir) | Plano B (o que fazer) |
|---|---|---|---|---|---|
| R1 | Modelo não atinge meta | Média | Alto | **22/12 22h:** recall monilíase < **0,85** ou F1-macro < **0,80** no teste | **B1:** se recall ≥ 0,75 → manter modelo, ajustar limiar para priorizar recall de monilíase (aceitar mais falsos positivos — justificável: custo de falso negativo é maior) e documentar. **B2:** se < 0,75 → **LLM multimodal** (visão) com prompt estruturado + saída JSON como classificador principal, CNN como "segunda opinião" e comparação das duas no PDF (vira experimento, não fracasso). |
| R2 | Dataset insuficiente/licença inadequada para uma classe | Média | Alto | **21/12 20h20:** < 150 imagens numa classe ou licença incompatível | Reduzir para classificação binária `suspeita de monilíase` vs `outros`, ou fundir datasets com licença ok; documentar. |
| R3 | Vazamento de dados (mesmo fruto em treino e teste) infla métrica | Média | Alto (banca técnica percebe) | Acurácia de teste > 0,98 "boa demais" | Reforçar dedup pHash com limiar mais agressivo; se houver IDs de origem, split por origem; reportar métrica honesta. |
| R4 | Deploy falha (limite de memória/tamanho do modelo, build Docker) | Média | Crítico | **23/12 12h:** API não responde publicamente | HF Spaces ⇄ Render (trocar); converter para ONNX + `onnxruntime` (imagem menor); em último caso API com TFLite/ONNX quantizado. |
| R5 | Cold start lento na demo | Alta | Médio | Primeira chamada > 30 s | "Acordar" o serviço 10 min antes; tela de loading honesta; vídeo de backup. |
| R6 | LLM/RAG falha, quota ou custo | Média | Médio | Qualquer erro/timeout > 10 s | Fallback estático por classe (já é MUST); modelo gratuito alternativo; RAG pode virar "orientação curada com citação". |
| R7 | Escopo cresce (mapa, chat, OOD) e come o núcleo | Alta | Alto | Fim de qualquer dia com MUST > 3 h atrasado | Corte automático de COULD; SHOULD só com aprovação no Daily Review. |
| R8 | Cansaço / feriado reduz capacidade | Alta | Médio | 24/12 ou 26/12 com < 50% da capacidade | Buffer de 30% + folga de 4 h no domingo; 24/12 só documento. |
| R9 | AVA instável no domingo | Baixa | Crítico | — | Enviar **até 14h**; se houver erro, print + e-mail ao docente com anexos. |
| R10 | Afirmação factual errada sobre monilíase/Adab (perde credibilidade com banca e investidor) | Média | Alto | Qualquer texto sem fonte | Toda afirmação de domínio com referência ABNT; canal de notificação Adab verificado no site oficial. |
| R11 | Banca questiona "triagem por foto é confiável?" | Alta | Médio | — | Slide de limitações + métricas honestas + human-in-the-loop (técnico/Adab confirma). |

**Checkpoints de decisão fixos:**
- **21/12 20h20** — dataset aprovado? (R2)
- **22/12 22h00** — gate do modelo (R1/R3)
- **23/12 12h00** — API pública? (R4)
- **23/12 18h00** — app ponta a ponta pública? Se **não**: 24/12 vira dia de deploy (1,5 h) e todos os SHOULD de 26/12 são cortados.
- **26/12 22h00** — code freeze.
- **27/12 14h00** — envio concluído.

---

## 6. Template do DAILY REVIEW automático

```markdown
# Daily Review #N — DD/12/2026 (hh:mm)
**Capacidade planejada / usada:** X h / Y h  ·  **Burndown MUST restante:** Z h (planejado: W h)  ·  **Status geral:** 🟢 / 🟡 / 🔴

## 1. Feito hoje (com evidência)
| Item | O que foi entregue | Evidência gerada (arquivo/link) | DoD ok? |
|---|---|---|---|
| M_ | | /docs/evidencias/... | ✅/❌ |

## 2. O que trava (impedimentos)
- [ ] Impedimento — causa — o que destrava — prazo

## 3. Pontuações urgentes (o que a banca/investidor criticaria HOJE se visse)
1. ...
2. ...
3. ...

## 4. Risco do dia
- **Risco principal:** R_ — descrição — probabilidade/impacto
- **Gatilho próximo:** (data/hora) — métrica atual vs. meta

## 5. Decisão necessária (Kézia decide)
- **Pergunta:** ...  **Opções:** A / B  **Recomendação do Scrum:** ...  **Prazo para decidir:** ...

## 6. Métricas do produto (quando houver)
- Recall monilíase (teste): __ · F1-macro: __ · Latência p50/p95: __/__ s · Lighthouse A11y/Perf: __/__ · Testes pytest: __/__ passando

## 7. Nota de prontidão por critério de avaliação (0–10)
| Critério | Nota | Justificativa em 1 linha | Ação para subir +2 amanhã |
|---|---|---|---|
| Adequação ao problema | | | |
| Correta aplicação de IA | | | |
| Qualidade técnica | | | |
| Documentação | | | |
| Implantação e funcionamento | | | |
| Ética e boas práticas | | | |
| Clareza da apresentação | | | |
| **Média** | | | |

## 8. Plano de amanhã (top 3, em ordem)
1. ...
2. ...
3. ...

## 9. Cortes/mudanças de escopo aprovadas hoje
- ...
```

**Regras de pontuação:** 0–3 = inexistente/quebrado · 4–6 = existe mas sem evidência ou com falhas visíveis · 7–8 = funciona e está evidenciado no PDF · 9–10 = funciona, evidenciado, e com diferencial (ex.: Grad-CAM, métricas de latência, acessibilidade medida). **Meta:** média ≥ 7 em 23/12, ≥ 8,5 em 26/12, nenhum critério < 7 no envio.

---

## 7. Checklist final de entrega (AVA) — 27/12

**Links e arquivos**
- [ ] Link da aplicação (Vercel) abre em aba anônima e no celular
- [ ] Link da API (`/docs` e `/health`) responde
- [ ] Link do repositório GitHub **público**, com README, tag `v1.0`, sem segredos
- [ ] PDF com nome exato: `keziacarneirosilva_desafiosprint08.pdf`

**PDF (ABNT) contém**
- [ ] Capa, folha de rosto, resumo + palavras-chave, sumário, lista de figuras
- [ ] Problema de negócio + contexto com fontes
- [ ] Requisitos funcionais e não funcionais
- [ ] Proposta e planejamento (backlog, cronograma)
- [ ] Diagrama arquitetural + tecnologias justificadas
- [ ] IA: dataset (origem/licença/distribuição), modelo, treino, **métricas de teste**, matriz de confusão, RAG e guardrails
- [ ] Implantação: ambientes, URLs, prints, desempenho (latência, Lighthouse) e acessibilidade
- [ ] Testes: pytest + roteiro de testes manuais com resultados
- [ ] Ética, LGPD, limitações ("triagem, não laudo"), vieses
- [ ] Resultados, conclusão, evolução/roadmap (incl. visão de startup)
- [ ] Referências ABNT; figuras numeradas com fonte
- [ ] Links da app e do repo no corpo do texto

**Envio**
- [ ] Enviado no AVA até 14h; arquivo baixado de volta e aberto sem erro; print do comprovante

## 8. Ensaio de apresentação

**Roteiro (alvo 8–10 min; ajustar ao tempo oficial):**
1. **Gancho (30 s):** a Bahia já perdeu a liderança do cacau para a vassoura-de-bruxa; a monilíase é a próxima ameaça — detectar cedo é a diferença. (Usar dados com fonte.)
2. **Problema e persona (1 min):** produtor/técnico, pouca assistência técnica, demora no diagnóstico.
3. **Solução (1 min):** triagem por foto + orientação com fonte oficial + fluxo de notificação. Triagem, não laudo.
4. **Demo ao vivo (2 min):** 1 foto sadia, 1 podridão parda, 1 monilíase (alerta). Backup: vídeo.
5. **Como funciona (1,5 min):** diagrama arquitetural; transfer learning; RAG com guardrails; deploy.
6. **Resultados (1 min):** recall de monilíase, F1, matriz de confusão, latência, acessibilidade.
7. **Ética e limitações (1 min):** vieses, privacidade, human-in-the-loop.
8. **Evolução e visão (1 min):** validação de campo com Ceplac/cooperativas, mapa epidemiológico, vassoura-de-bruxa, CIMATEC Startups.

**Ensaios:** 2 cronometrados em 27/12 (11h e 11h45) + 1 leitura dos slides em 26/12 à tarde.
**Perguntas prováveis (preparar resposta de 30 s cada):**
- "As fotos do dataset são da Bahia?" → limitação declarada + plano de coleta local.
- "E se o modelo errar uma monilíase?" → limiar priorizando recall, aviso, encaminhamento à Adab.
- "Por que não só um LLM multimodal?" → custo, reprodutibilidade, métrica mensurável; comparação (se B2 ocorreu).
- "Como isso vira negócio?" → B2G/cooperativas/certificadoras; dado epidemiológico agregado.
- "E a LGPD?" → sem foto armazenada, localização arredondada, consentimento.

**Checklist técnico da demo:** Space acordado 10 min antes · 3 fotos de teste no celular e no notebook · vídeo de backup aberto · internet alternativa (hotspot) · aba anônima.
