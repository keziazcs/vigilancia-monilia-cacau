# Riscos (TOP 10 da banca + técnicos)

Gravidade: 🔴 crítico · 🟠 alto · 🟡 médio. Atualizado em 26/12/2026, 22h30.

| # | Risco | Grav. | Ação | Prazo | Status |
|---|---|---|---|---|---|
| R1 | Ignorar concorrentes e alegar ineditismo | 🔴 | Reposicionar (D2) + tabela "o que existe / o que falta" + citar UESC e CocoaDoctor | 22/12 | 🟡 D2 aprovada; falta a tabela no PDF |
| R2 | "É só um wrapper / por que não ChatGPT?" sem evidência | 🟠 | Comparação com LLM saiu do escopo (D6). Resposta na banca: modelo próprio treinado, métricas em `ml/RESULTADOS.md`; comparação declarada como evolução | 26/12 | mitigado por escopo |
| R3 | Validação fraca e viés de domínio (fotos estrangeiras) | 🔴 | Split por grupos + teste externo (Peru) feitos. Nenhuma foto da Bahia; no Peru, 57,8% dos sadios acusados e 91,4% da podridão-parda vira suspeita de monilíase | 23/12 | aberto — declarar como limitação |
| R4 | Sem política para erro (falso negativo/positivo) | 🟠 | Limiar 0,35 priorizando recall (D17, aprovada em 28/12; substitui a D7); na fila, a foto pesa menos que qualquer sinal visto (D12); app nunca diz "não é monilíase"; falta tabela erro × consequência × mitigação | 24/12 | 🟡 |
| R5 | Demo quebrar na apresentação | 🟠 | Deploy estável, aquecer servidor, QR code, vídeo de backup de 2 min | 26/12 | aberto — app e API publicados (conferido em 30/12); falta o vídeo de backup |
| R6 | Escopo grande entregue pela metade | 🟠 | MVP congelado: triagem + suspeita + mapa | 22/12 | 🟡 funciona localmente |
| R7 | Furos éticos e legais (LGPD, prescrição, mapa expondo produtor) | 🟠 | Foto não guardada; coordenada arredondada (~1 km); Registrar e Focos com login por técnico e senha em hash (D11); `ml/MODEL_CARD.md` existe; faltam termo LGPD revisado e data card | 24/12 | 🟡 |
| R8 | Números sem fonte | 🟠 | Fonte em todo número ou remoção | 22/12 | aberto |
| R9 | "Quem paga?" e "por que você?" sem resposta | 🟡 | Slide de hipóteses de pagante com experimento de validação; registrar 3–5 conversas | 25/12 | aberto |
| R10 | Prometer integração com Adab/Ceplac que não existe | 🟡 | Linguagem "orienta a acionar o canal oficial"; sem logos; canais da Adab e do MAPA lidos nas páginas oficiais em 26/12 (`api/knowledge/06` e `07`), a confirmar antes de publicar | 22/12 | 🟡 |
| R11 | Foto que não é fruto de cacau sai como suspeita de monilíase | 🟠 | Documentado em `ml/RESULTADOS.md` (37,8% de 222 recortes sem fruto). Confirmado em 26/12: imagem de ruído aleatório voltou `suspeita_monilia` (p = 0,78). O pacote de 26/12 deixa a pessoa confirmar o enquadramento e registrar sem análise; o modelo continua sem classe "não é cacau" (C2). Declarar no PDF | 27/12 | 🟡 mitigado na interface |
| T1 | Render free dorme após 15 min (cold start ~1 min) | 🟡 | Cron chamando /health; aquecer antes da apresentação | 23/12 | aberto |
| T2 | Modelo não bater a meta no gate de 22/12 | 🟠 | Meta de recall 95% não atingida (93,1%); limiar 0,26 aprovado (D7). Declarar como limitação no PDF | 22/12 22h | aceito com limitação |
| T3 | Teste de paridade do pré-processamento pulado na API (sem `torchvision`) | 🟡 | Rodar com `ml/requirements.txt` instalado antes da entrega | 27/12 | aberto |
| T4 | Contas, sessões e registros somem no Render sem `DATABASE_URL` | 🟠 | Configurar Postgres antes da apresentação; só a conta de demonstração volta sozinha | 27/12 | aberto |
