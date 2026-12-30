# Backlog

Fonte completa (user stories, critérios de aceite e plano hora a hora): `docs/estudos/05_scrum.md`.
Correções já conhecidas estão em `DECISOES.md` → "A conciliar".
Estado conferido em 26/12/2026, 22h30. ✅ = implementado e verificado localmente; 🟡 = parcial.

## MUST (núcleo)
- [ ] M1 Problema, requisitos (≥ 8 RF, ≥ 6 RNF), persona e escopo no PDF — rascunho em `docs/pdf/`
- [x] M2 Dataset curado, deduplicado, split sem vazamento, licenças registradas — `ml/README.md`, `ml/RESULTADOS.md`
- [x] M3 Modelo treinado (transfer learning) com métricas por classe e exportado em ONNX — `api/models/`; meta de recall ≥ 0,95 não atingida no teste (93,1%), ver D7. Trocado em 28/12 pela versão 20261228-1506, limiar 0,35 (D17): com foto inteira, recall 97,0% e 29,5% dos sadios acusados; com recortes, recall 93,5%
- [x] M4 API `/api/triagem` com limiar, validação de upload e testes — 117 testes da API aprovados
- [x] M5 Orientação com RAG citando fontes — 15 documentos oficiais com URL e data de acesso (D13)
- [x] M6 Front Angular: Entrar, Início (painel), Registrar, Focos, Como funciona e Privacidade — 20 testes e build ok (D14)
- [x] M6.1 Novo visual (D15): barra de baixo, Focos e Início com "Comece por aqui", Registrar em 4 passos — 49 testes em 8 arquivos e build ok em 28/12, depois das correções
- [x] M6.2 Ajuste de interface (D16): nome FitoRonda, cabeçalho fixo, página Solicitar acesso, Início com título de situação, alerta da foto como aviso para conferir — 54 testes em 10 arquivos e build ok em 28/12
- [x] M7 Fluxo de suspeita de monilíase com orientação de acionar a Adab — canais em `web/src/app/core/textos.ts`, a confirmar antes de publicar
- [x] S1 → MUST (D2): registro de ocorrência, mapa simples e fila de verificação por pontos (D12), com login por técnico (D11)
- [x] M8 App e API publicadas — app em https://fitoronda.vercel.app e API em `https://vigilancia-moniliase-api.onrender.com`, com o modelo `20261228-1506` (conferido em 30/12)
- [ ] M9 PDF ABNT completo
- [ ] M10 Apresentação com demo e vídeo de backup
- [ ] 🟡 M11 Repositório organizado, reprodutível e sem segredos — estrutura (D9) e `.gitignore` (D10) prontos; repositório a cargo da Kézia

## SHOULD
- [ ] 🟡 S2 Explicabilidade (Grad-CAM) — figura em `evidencias/modelo/gradcam_exemplos.png`; falta levar ao PDF
- [ ] 🟡 S3 Acessibilidade — checagem automática própria em 360/1280 px e texto 200% (rolagem, 17px, contraste AA, Tab) em `evidencias/ui/verificacao.txt`; Lighthouse e axe não rodados
- [ ] 🟡 S4 Métricas de desempenho — só uma medida local de 56 ms por triagem; sem p50/p95
- [x] S5 Compressão da imagem no cliente — a foto é reduzida no aparelho (`web/README.md`)

## COULD
- [ ] C1 Chat livre sobre manejo · C2 Classe "não é cacau" (ver R11) · [x] C3 Páginas "Como funciona" e "Privacidade" · C4 PWA

## WON'T (vira "evolução" no PDF e no pitch)
Comparação classificador × LLM multimodal (ex-S6, D6) · vassoura-de-bruxa · app nativo · bot de WhatsApp · integração oficial com a Adab · validação de campo · modelo offline · monetização.
