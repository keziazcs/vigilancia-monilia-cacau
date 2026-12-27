# 04 — Engenharia de ML e Desenvolvimento (Desafio 08 · triagem do cacau)

*Agente Eng. ML/Dev · 21/12/2026 · entrega 27/12/2026*

## 1. Datasets: verificação

Checado com WebFetch/WebSearch em 21/12. O sandbox **não consegue baixar** de zenodo.org nem de data.mendeley.com (o proxy bloqueia), então **a estrutura interna dos zips não foi aberta**. O código procura os arquivos de forma tolerante (`rglob`) e registra no log o que encontrou.

| Dataset | Acesso / download | Licença | Formato e classes | Observações |
|---|---|---|---|---|
| **CocoaMoniliaDataSet** (Alvarado et al., *Data in Brief* 64, 2026, 112447; doi 10.1016/j.dib.2025.112447) | Zenodo **10.5281/zenodo.17716661** (v2): `CocoaMoniliaDataSet.zip` com 6,2 GB, mais `train/val/test.txt`. Acesso aberto, sem login. URL direta: `https://zenodo.org/records/17716661/files/CocoaMoniliaDataSet.zip?download=1` | CC BY 4.0 | 1.953 JPG e 2.123 instâncias: h0=754, m1=442, m2=416, m3=511. Vem com COCO (`COCO_annotations/instances_{h0..m3}.json`), YOLO e máscaras. Fotos de 3000–4000 px | Colômbia (Santander/Antioquia), 7 celulares, set/2024–fev/2025. O README do GitHub (joanfco30) aponta para um registro **antigo** (17156052): use o 17716661. O artigo diz `cocoapod_images` e o README diz `cocoapods_images` (o código aceita os dois). Não há ID por fruto e o artigo não tem baseline. |
| **Mendeley ykbtpsyfv9** (doi 10.17632/ykbtpsyfv9.1) | Botão "Download All". A página não diz se exige login | CC BY 4.0 | 2.184 imagens: monilia 1.342, sadio 842 | A página não informa país, resolução nem estrutura de pastas. Pode ter sobreposição com o CocoaMonilia, e por isso o código faz dedup por dHash entre as fontes. Download manual, depois `--mendeley-zip`. |
| **Cocoa Diseases (YOLOv4)**, UNAB 2020 (Serrano & Torres) | Kaggle `serranosebas/enfermedades-cacao-yolov4` (exige conta/token Kaggle). Espelho na Dataset Ninja em formato Supervisely, que o código **não** lê | **ODbL 1.0** segundo a Dataset Ninja; o Kaggle não mostrou licença no fetch | 312 imagens e 1.591 bboxes: healthy / phytophthora / monilia | Colômbia (Santander). É a **única fonte de podridão-parda com licença clara**. A ODbL exige atribuição e é share-alike na base de dados; o jurídico precisa avaliar antes de uso comercial. |
| Black Pod Rot & Pod Borer (Kaggle `kenfackbruno`, 2021) | Kaggle | **Desconhecida** | 2.436 imagens com segmentação: cocoa / black_pod_rot / pod_borer | **Não usar no treino do produto** enquanto a licença for desconhecida. No máximo, avaliação exploratória. |
| "Cacao Disease" do Kaggle (~4.300 imagens: black pod/healthy/pod borer, citado no arXiv 2504.12992) | O paper não dá URL | Não verificada | — | O paper relata ~100% de acurácia com números contraditórios e sem descrever o split. É exemplo do **vazamento que precisamos evitar e citar**. |
| CocoaSwolSet (Mendeley hvwth9dsfd.2) | Mendeley | CC BY 4.0 | Swollen shoot, Costa do Marfim | Doença ausente no Brasil. Serve só como **OOD** ("outro cacau doente"). |

**Vassoura-de-bruxa no fruto:** não achei dataset aberto. Fica **fora do escopo do MVP** e deve ser declarado assim.

### Classes do MVP

| Classe da API | Origem |
|---|---|
| `sadio` | h0 (CocoaMonilia), healthy (Mendeley, YOLOv4) |
| `monilia` → sai como `suspeita_monilia` | m1+m2+m3 (o estágio fica salvo em `fine` para medir recall por estágio), monilia (Mendeley, YOLOv4) |
| `podridao_parda` | phytophthora (YOLOv4) |
| `incerto` | **não é classe treinada**: é abstenção por limiar de confiança e qualidade da foto |

**Se faltar classe** (por exemplo, o Kaggle YOLOv4 não ser baixado ou render menos de ~150 recortes de podridão):
- O script detecta e treina só com as classes presentes. É obrigatório ter monilia; sem ela, aborta.
- Com o modelo binário, o front **não pode dizer "sadio"**. Deve dizer "sem sinais de monilíase nesta foto". A podridão cai em "incerto" ou "suspeita", o que é aceitável porque o erro caro é o FN de monilíase.
- Na apresentação, a coleta de fotos de podridão-parda e de fruto sadio **na Bahia** (onde a podridão é comum e a monilíase não existe), em parceria com Ceplac/Adab, vira a **linha de pesquisa** para o CIMATEC.

## 2. Plano experimental (já implementado em `ml/train_colab.py`)

1. **Recorte por fruto**: bbox do COCO/YOLO com 15% de margem, redimensionado para 384 px. É assim que o app funciona ("fotografe UM fruto") e o treino no Colab fica muito mais rápido do que com fotos de 12 MP. O script compara o tamanho da imagem com o do COCO para decidir sobre o EXIF, conta bboxes fora da imagem e salva `amostras_treino.png` para conferência visual.
2. **Antivazamento** (o ponto que a banca vai cutucar):
   - recortes da mesma foto ficam no mesmo grupo;
   - fotos com nome-timestamp tiradas com menos de 120 s de diferença na mesma classe são tratadas como provável mesmo fruto (mesmo grupo);
   - quase-duplicatas por dHash (≤ 6 bits) entram no mesmo grupo, inclusive entre datasets;
   - split com `StratifiedGroupKFold` (70/15/15), estratificado por fonte+estágio, com `assert` de grupos disjuntos;
   - aviso se algum grupo passar de 5% dos dados (dHash agressivo demais);
   - `--holdout-source mendeley`: a fonte inteira vira teste, o que mede a generalização entre fontes (proxy honesto de mudança de domínio).
3. **Augmentation**: RandomResizedCrop(0,6–1), flip, rotação de ±25°, ColorJitter com **hue de apenas 0,02** (a cor é sinal diagnóstico) e blur com p=0,2 (simula celular).
4. **Modelo**: `timm` `efficientnet_b0` pré-treinado (alternativa: `mobilenetv3_large_100`). Duas fases: 3 épocas só na cabeça, depois até 15 épocas no modelo completo, com AdamW + OneCycle, AMP na T4 e early stopping (patience 5). A loss é CE ponderada por frequência, com ×1,5 na monilia e label smoothing 0,05. O checkpoint é escolhido por `0,5·F1macro + 0,5·recall_monilia` na validação.
5. **Calibração**: temperature scaling (LBFGS) na validação. Reporta ECE antes e depois e gera o diagrama de confiabilidade.
6. **Limiares** (só na validação):
   - `t_mon` = **maior** limiar com recall de monilia ≥ 0,95;
   - `t_conf` = menor limiar com acurácia ≥ 0,92 entre as respostas aceitas, com abstenção máxima de 30%.
7. **Teste** (intocado):
   - precision/recall/F1 por classe e F1 macro;
   - matriz de confusão argmax **e** matriz da política (com a coluna "incerto");
   - recall da política, falso alarme de monilia, taxa de abstenção, acurácia nos aceitos, % de monilia classificada como sadio;
   - **recall por estágio m1/m2/m3** e acurácia por fonte.
8. **OOD**: 300 imagens do Flowers102 (torchvision) mais `--extra-ood-dir` (sugestão: fotos de mamão, cupuaçu, folhas e frutos da Bahia). Mede abstenção, falso alarme de monilia e AUROC do MSP.
9. **Grad-CAM** em erros e acertos (`gradcam_exemplos.png`): mostra se o modelo olha para a lesão ou para o fundo.
10. **Exportação**: ONNX opset 17 com batch 1. Testa paridade com o PyTorch (`assert < 1e-3`), mede latência em CPU e gera `model_meta.json` (classes, pré-processamento, T, limiares), `metrics.json` e `MODEL_CARD.md`.

**Para a apresentação, ainda falta rodar**: 3 seeds (média ± desvio), MobileNetV3 × EfficientNet-B0, e com/sem Mendeley via `--holdout-source`. Basta repetir o comando trocando `--seed` e `--model-name`.

## 3. Código criado (`/home/claude/cacau/code/`)

```
ml/train_colab.py                 pipeline completo em células "# %%" (Colab ou python direto; --smoke p/ teste sem dados)
backend/app/main.py               FastAPI: GET /health, POST /api/triagem, POST /api/orientacao; CORS por env
backend/app/inference.py          ONNX Runtime (1 thread) | DummyClassifier; preprocess idêntico ao treino; política decide()
backend/app/imaging.py            validação: content-type, Pillow verify, formato real, anti decompression-bomb, EXIF, tamanho mínimo; checagem de foco/brilho
backend/app/rag.py                chunking de .md/.txt; BM25 puro (padrão) ou FAISS+embeddings OpenAI; LLM openai | bedrock (converse) | none (extrativo); fallback se o LLM falhar
backend/app/config.py, schemas.py config 100% por variáveis de ambiente; contratos Pydantic (OpenAPI em /docs p/ o Angular)
backend/knowledge/                RASCUNHO de base (marcado como tal) + README com fontes oficiais a coletar
backend/scripts/make_dummy_onnx.py ONNX minúsculo com a mesma interface (testes)
backend/tests/ (24 testes)         API, política, RAG, paridade de pré-processamento com torchvision
backend/requirements*.txt, Dockerfile (python:3.12-slim, UID 1000, $PORT), .env.example, .gitignore, .dockerignore
```

**Contrato de `/api/triagem`** (multipart, campo `imagem`, até 8 MB): retorna `resultado` (`suspeita_monilia | sadio | podridao_parda | incerto`), `rotulo`, `confianca`, `probabilidades`, `motivo`, `acao_recomendada`, `avisos`, `aviso_legal`, `modelo{nome, versao, dummy, limiares}` e `tempo_ms`.
- A imagem **não é armazenada** (LGPD).
- Com foto de qualidade crítica, o resultado nunca é "sadio".
- O modelo dummy sempre responde "incerto".

## 4. O que foi testado aqui (CPU, sem GPU)

- **pytest: 24/24 passando.** Cobre:
  - health com dummy;
  - triagem com dummy, ONNX gerado e monilia forçada pelo limiar;
  - erros 415 (tipo de arquivo e conteúdo falso), 413 (tamanho) e 400 (imagem pequena);
  - aviso de foco que força "incerto";
  - `MISSING_MODEL_POLICY=error`;
  - RAG extrativo, validação 422, BM25 e tokenização.
- **Bug real encontrado e corrigido**: o teste de paridade achou *training-serving skew* no arredondamento do resize/crop em relação ao torchvision. Agora a diferença é **0,0** em 4 formatos de imagem.
- **Smoke test do treino** (`--smoke`): gera um dataset sintético no layout COCO do CocoaMonilia e roda o pipeline inteiro (ingestão → grupos → split → treino → calibração → limiares → gráficos → OOD → Grad-CAM → ONNX → model card) em cerca de 10 s. Paridade do ONNX: 4,6e-8. Também rodou com `--holdout-source`. As métricas do smoke **não têm significado**.
- **Ponta a ponta**: o ONNX exportado pelo treino foi servido pelo uvicorn real. `/health`, `/api/triagem` (8,7 ms) e `/api/orientacao` responderam 200.
- **Não testado**:
  - `docker build`: não há daemon Docker no sandbox;
  - download real dos datasets e treino com pesos ImageNet (proxy bloqueia Zenodo/Mendeley/HF);
  - chamadas reais à OpenAI/Bedrock (sem chave). As APIs `chat.completions.create`, `embeddings.create` e `faiss.IndexFlatIP` foram conferidas por introspecção no SDK instalado (openai 3.74). A chamada `bedrock-runtime.converse` não foi executada.

## 5. Pendências (por prioridade)

1. **[Kézia, 22/12] Rodar no Colab com T4**:
   - `!pip -q install timm onnx onnxruntime onnxscript`
   - depois `!python train_colab.py --mount-drive --out /content/drive/MyDrive/cacau_triagem/artifacts --yolo-zip <zip Kaggle> --mendeley-zip <zip>`
   - ~6,2 GB de download; o treino deve levar cerca de 20–40 min (estimativa).
   - Depois: conferir `amostras_treino.png`, o log de "pastas NÃO mapeadas" e o tamanho do maior grupo.
2. Copiar `cacau_classifier.onnx` e `model_meta.json` para `backend/models/`. Em produção, usar `MISSING_MODEL_POLICY=error`.
3. **Substituir `knowledge/00_rascunho_moniliase.md` por textos oficiais** (Adab, MAPA, Ceplac), com a URL e a data na primeira linha. Hoje o texto é rascunho e não foi verificado contra fonte oficial.
4. Deploy no HF Spaces (Docker, porta 7860) ou no Render ($PORT). Configurar `ALLOWED_ORIGINS` com a URL do Vercel. No Render free a instância dorme: na demo, aquecer antes com `/health`.
5. Front Angular: converter HEIC/foto grande em JPEG ≤ 1600 px via canvas antes do upload (o Pillow não lê HEIC); exibir `aviso_legal` e `acao_recomendada`; tratar "incerto" como "tire outra foto".
6. Rodar as 3 seeds e as comparações da seção 2. Coletar de 20 a 50 fotos reais (frutos da feira/fazenda na Bahia) para `--extra-ood-dir` e como teste de domínio.
7. Opcional: `onnxruntime.quantization.quantize_dynamic` se a memória apertar (o EfficientNet-B0 em fp32 deve ficar em ~16 MB, o que provavelmente dispensa).

## 6. Riscos (e mitigação)

| Risco | Impacto | Mitigação |
|---|---|---|
| **Mudança de domínio**: 0 imagens da Bahia; variedades, câmeras e luz diferentes | O desempenho real é desconhecido; a crítica da banca é certa | Holdout por fonte, OOD, model card explícito. Discurso: "MVP + protocolo de validação em campo com Ceplac/Adab" |
| Monilíase ausente na Bahia → **impossível validar positivos localmente** | Não há como medir recall em campo | Validar especificidade (sadio/podridão) localmente; positivos só com dados de outras regiões |
| Pouca podridão-parda (uma fonte, ~centenas de recortes) | Métricas instáveis; confusão com m2 (mancha marrom) | A política favorece "suspeita"; ver matriz da política; se for preciso, usar o modelo binário (seção 1) |
| Vazamento (mesmo fruto em várias fotos; o dataset não tem ID de fruto) | Métricas infladas (como no arXiv 2504.12992) | Grupos por timestamp e dHash + holdout por fonte. É **heurística**: declarar como limitação |
| Licenças: ODbL (YOLOv4), desconhecida (Black Pod Kaggle) | Bloqueio para uso comercial/incubação | Usar só CC BY 4.0 e ODbL com atribuição; excluir as de licença desconhecida; registrar no model card |
| Orientação EXIF × bboxes do COCO | Recortes errados | Comparação de tamanho com o COCO, contagem de bboxes fora da imagem e grade visual |
| Texto do RAG não oficial / LLM alucinando | Orientação errada ao produtor | Prompt restrito ao contexto com citação; modo extrativo; base só com documentos oficiais e datados |
| `torch.onnx` legado deprecado (torch ≥ 2.9) | Falha na exportação | Fallback automático para `dynamo=True` (precisa de `onnxscript`) |
| Render free dorme / CPU fraca | Primeira requisição lenta na banca | Aquecer antes; ONNX com 1 thread; ou HF Spaces |
| Responsabilidade (falso "sadio") | Dano ao produtor ou sanitário | "Triagem, não laudo" em toda resposta; limiar conservador; "incerto" quando a foto é ruim |
