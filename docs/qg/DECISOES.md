# Registro de decisões

Formato: ID · data · decisão · motivo · status (✅ aprovada pela Kézia · 🟡 proposta · ⛔ rejeitada).

| ID | Data | Decisão | Motivo | Status |
|---|---|---|---|---|
| D1 | 21/12 | Problema: doenças do cacau no sul da Bahia, ameaça da monilíase | Destaque, visão de pesquisa, encaixe com a formação em biotecnologia e com a trilha | ✅ |
| D2 | 21/12 | Reposicionar como **vigilância precoce da monilíase**: triagem com incerteza + fluxo de suspeita + painel/mapa para técnicos e defesa. Usuário principal: técnico de campo | App do Cacau (UESC) e CocoaDoctor já fazem diagnóstico por foto; o serviço da Ceplac pode levar até ~80 dias com laboratório | ✅ aprovada em 21/12 |
| D3 | 21/12 | QG do projeto dentro do repositório, trabalhado pelo VS Code; revisão diária às 7h e às 22h | Pedido da Kézia | ✅ |
| D4 | 21/12 | Stack proposta: Angular (Vercel) · FastAPI + ONNX Runtime (Render free) · treino no Colab · LLM com RAG leve · Supabase para ocorrências · Leaflet/OSM | Cabe em free tier e no prazo; ver `docs/estudos/03_arquitetura.md` | ✅ hospedagem (Vercel, Render, Supabase) aprovada pela Kézia em 26/12; demais itens da stack seguem 🟡 |
| D5 | 21/12 | É triagem, não laudo. App não notifica a Adab sozinho; orienta acionar o canal oficial | Ética, segurança jurídica e taxa-base (monilíase ausente na Bahia) | ✅ (regra do projeto) |
| D6 | 22/12 | A comparação do classificador com um LLM multimodal sai do escopo e vira evolução futura | Abre espaço para o mapa, que passou a obrigatório com a D2 | ✅ |
| D7 | 22/12 | Limiar de monilíase em **0,26**, a opção mais sensível | Em vigilância precoce, deixar passar um caso custa mais que um alerta falso. Com 0,26: recall 93% (estágio inicial 84%), sadios acusados 17% na Colômbia e 58% no Peru. Com 0,50: recall 87% (inicial 75%), sadios acusados 8% e 38%. Detalhes em `ml/RESULTADOS.md` | ✅ aprovada pela Kézia em 26/12 |
| D8 | 22/12 | Teste externo com a base do Peru (Kaggle bryandarquea/cocoa-diseases) no lugar da Mendeley ykbtpsyfv9 | O download da Mendeley exige verificação antirrobô; a do Peru tem monilíase, podridão-parda e sadio. Licença CC BY-NC-SA: só avaliação | ✅ aprovada pela Kézia em 26/12 |
| D9 | 26/12 | Estrutura do projeto segue `ARQUITETURA.md`: `api/`, `web/`, `ml/`, `docs/{estudos,qg,pdf}`, `evidencias/`, `_origem/` | Separar backend, front, modelo, documentação e evidências; zips de origem guardados em `_origem/`, sem apagar nada | ✅ instrução da Kézia |
| D10 | 26/12 | `.gitignore` exclui `_origem/`, `.claude/`, `CLAUDE.md`, `.github/modernize/`, `.env`, `.venv/` e `node_modules/`; `api/models/*.onnx` é versionado | Configuração de ferramentas fica fora do conjunto entregue (ARQUITETURA.md); o modelo precisa estar no repositório para a API subir com ele | ✅ instrução da Kézia |
| D11 | 26/12 | Login por e-mail e senha, uma conta por técnico, sem cadastro aberto, no lugar do código único (`MAP_ACCESS_CODE` sai; entram `DEMO_EMAIL` e `DEMO_SENHA`). Registrar e Focos exigem sessão; triagem e orientação continuam abertas | Permite tirar o acesso de uma pessoa sem afetar as outras; suspeita não confirmada pode prejudicar o produtor. Detalhes em `web/README.md`, seção Decisões | ✅ confirmada pela Kézia em 26/12 |
| D12 | 26/12 | Fila de verificação por regra de pontos (`api/app/prioridade.py`), não por modelo; raio de 10 km e janela de 30 dias; a foto pesa menos que qualquer sinal visto | Regra explicável, com o motivo de cada posição; o modelo acusou 58% dos sadios no Peru (`ml/RESULTADOS.md`). Pesos sem validação em campo | ✅ confirmada pela Kézia em 26/12 |
| D13 | 26/12 | Base do RAG com 15 documentos oficiais (MAPA, Ceplac, Adab, Seagri, Embrapa, Senar), cada um com URL e data de acesso; sem defensivo nem dose | Substitui o rascunho; fontes e exclusões em `api/knowledge/README.md` | ✅ confirmada pela Kézia em 26/12 |
| D14 | 26/12 | Revisão de UI/UX: login em `/`, painel do técnico em `/inicio`, página Privacidade, três passos e "Por que agir cedo" em Como funciona; Atkinson Hyperlegible Next no texto e Sofia Sans Extra Condensed só nas fitas; texto mínimo de 17px. Contato de privacidade e acesso: e-mail da autora; prazo de guarda de registros e contas: 12 meses, com exclusão manual | Uso no celular sob sol e leitura por uma banca que nunca viu o app (`prompt-uiux.md`). A hospedagem citada em Privacidade segue a D4, aprovada quanto à hospedagem em 26/12 | ✅ instrução da Kézia; confirmada em 26/12 |

## A conciliar (inconsistências entre relatórios)
- **Hospedagem da API:** o scrum cita Hugging Face Spaces; o arquiteto verificou que Docker Spaces exigem plano PRO. → Usar **Render** e corrigir o backlog (M8).
- **Limiar e metas do modelo:** scrum propõe recall da monilíase ≥ 0,85 e limiar de confiança 0,60; arquiteto e QA propõem recall ≥ 0,95 com limiar escolhido pela curva PR. → Aplicado em 22/12: limiar escolhido para recall de 0,95 na validação (0,26) e "incerto" abaixo de 0,60. No teste o recall ficou em 0,93, abaixo da meta (ver D7).
- **Provedor de LLM:** arquiteto sugere Gemini Flash (free tier usa os dados enviados); desafio cita Bedrock/OpenAI/Azure "ou equivalente". → Decidir com base em custo e privacidade; nunca enviar coordenadas ou dados pessoais.
- **Números corrigidos pela pesquisa (usar estes):**
  - Perdas pela monilíase: "30–100% conforme o país" (Colômbia 30–40%, Peru 40–50%, Costa Rica 60–90%, Equador até 90%). Sai o "50–100%".
  - Produção: a Bahia está em **2º lugar, com 44,8%** (SEI/PAM 2025). Os 139 mil t de 2023 estão certos, mas desatualizados.
  - Histórico: queda de 397 mil t (1986/87) para menos de 96 mil t (1999/2000). A própria Ceplac aponta causas múltiplas (preço, seca, crédito), então não tratar a vassoura-de-bruxa como causa única.
  - Gargalo oficial da Ceplac: até 15 + 60 + 5 dias.
  - **Sem fonte, não usar:** "69 mil estabelecimentos / 74% familiar" (buscar no SIDRA, Censo Agro 2017) e o canal oficial da Adab.
- **Rótulos do modelo:** sadio · monilíase · podridão parda · incerto/não é fruto. Vassoura-de-bruxa fica fora do classificador. O app nunca diz "sadio" como garantia, porque a monilíase passa de 40 a 90 dias sem sintoma visível.
- **Dados:** treinar com CocoaMoniliaDataSet (CC BY 4.0) + Serrano 2020 (Phytophthora, ODbL). Teste externo: base do Peru (ver D8).
- **Consequência da D2:** o mapa/painel (S1) subiu de SHOULD para MUST; saiu do escopo a comparação com LLM (S6, ver D6).
