# 03 — Arquitetura do MVP "Triagem Fitossanitária do Cacau"
**Agente:** Arquiteto de Software e ML · **Data:** 21/12/2026 · **Entrega:** 27/12/2026 (24–25/12 sem trabalho → ~4 dias úteis, 1 pessoa)

> Nome de trabalho usado aqui: **CacauScan** (provisório — Kézia decide o nome final).
> Princípio-guia: **triagem, não laudo**. O erro mais caro é o falso negativo de monilíase; toda decisão de arquitetura protege esse ponto.

---

## 0. Decisões-chave (resumo executivo)

| # | Decisão | Por quê | Fallback |
|---|---|---|---|
| D1 | **Front Angular (standalone) publicado na Vercel** como site estático | Kézia domina Angular; Vercel detecta Angular e serve estático com CDN; Hobby tem 100 GB de transferência/mês | Cloudflare Pages ou Netlify (estático) |
| D2 | **API FastAPI (Python) no Render (free)** | Deploy por Git, sem cartão; Python é a linguagem do modelo e do RAG | Google Cloud Run (free tier generoso, exige cartão) · Plano C: inferência no navegador |
| D3 | **Modelo exportado para ONNX e servido com `onnxruntime` (CPU)** — **NÃO** colocar PyTorch na imagem de produção | Instância free do Render tem **512 MB de RAM**; importar `torch` sozinho já ameaça estourar a memória. ONNX Runtime + MobileNetV3/EfficientNet-B0 cabe folgado | `onnxruntime-web` no front (Plano C) |
| D4 | **Treino no Colab** (PyTorch + `timm` ou `torchvision`), transfer learning com **EfficientNet-B0 ou MobileNetV3-Large**, exportar `.onnx` (fp32; int8 opcional) | Rápido de treinar em GPU T4, modelo final 5–20 MB | Keras/TF → `tf2onnx` |
| D5 | **LLM: Google Gemini API (modelo Flash) via SDK `google-genai`**, ID do modelo em variável de ambiente | Free tier sem cartão, multimodal (serve de Plano B), embeddings no mesmo provedor | OpenAI / Groq (texto) · texto curado estático por classe |
| D6 | **RAG "leve": embeddings pré-computados (Gemini `gemini-embedding-001` ou `-2`) salvos em `.npy` + `chunks.json`; busca por similaridade de cosseno em NumPy** | Corpus pequeno (dezenas de PDFs Ceplac/Adab → centenas de chunks). Dispensa FAISS/Chroma, zero RAM extra, zero dependência pesada | `faiss-cpu` com índice em arquivo |
| D7 | **Ocorrências em Postgres do Supabase (free)**, acessado **só pelo backend** (`DATABASE_URL`) com RLS ligado e sem políticas públicas | Filesystem do Render free é **efêmero** (SQLite seria apagado a cada spin-down/redeploy) | Neon Postgres · Render Postgres (expira em 30 dias) |
| D8 | **Mapa: Leaflet + tiles OpenStreetMap** com atribuição visível | Gratuito, sem chave; uso interativo pequeno é permitido pela política de tiles | Tiles CARTO/Stadia (verificar termos) |
| D9 | **Orientação de monilíase NÃO notifica a Adab automaticamente**: o app gera um resumo e mostra os canais oficiais; a pessoa decide notificar | Ação externa/legal; evita falso alarme institucional | — |
| D10 | **Cache de orientação por classe + texto curado de reserva** | Se a cota do LLM acabar no meio da banca, o app continua respondendo | — |

---

## 1. Visão de componentes e diagramas

### 1.1 C4 — Nível 1 (Contexto)

```mermaid
flowchart TB
    prod["👩🏾‍🌾 Produtor(a) / agricultor(a) familiar<br/>(celular, campo, conexão fraca)"]
    tec["🧑🏽‍🔬 Técnico(a) de extensão / pesquisador(a)<br/>(Ceplac, Adab, cooperativas)"]
    sys["CacauScan<br/>Triagem por foto + orientação com IA<br/>+ mapa de suspeitas"]
    llm["Google Gemini API<br/>(LLM + embeddings)"]
    osm["OpenStreetMap<br/>(tiles do mapa)"]
    adab["Adab / Ceplac<br/>(canais oficiais — fora do sistema)"]

    prod -- "envia foto, lê/ouve orientação,<br/>consente localização" --> sys
    tec -- "consulta mapa de suspeitas" --> sys
    sys -- "prompt com contexto RAG<br/>(sem dados pessoais)" --> llm
    sys -- "carrega tiles" --> osm
    prod -. "notifica por conta própria<br/>(telefone/site oficial exibidos pelo app)" .-> adab
```

### 1.2 C4 — Nível 2 (Containers)

```mermaid
flowchart LR
    subgraph Navegador["Navegador do usuário (mobile-first)"]
        spa["SPA Angular<br/>• captura/upload + pré-redimensionamento (canvas)<br/>• resultado acessível<br/>• leitura em voz (Web Speech API, COULD)<br/>• mapa Leaflet"]
    end

    subgraph Vercel["Vercel (estático / CDN)"]
        static["Build Angular<br/>dist/&lt;app&gt;/browser"]
    end

    subgraph Render["Render — Web Service free (512 MB)"]
        api["API FastAPI (uvicorn)<br/>/classify · /guidance · /occurrences · /health"]
        onnx["onnxruntime<br/>modelo .onnx (5–20 MB)"]
        rag["Retriever NumPy<br/>embeddings.npy + chunks.json"]
        guard["Validação de upload<br/>rate limit (slowapi)<br/>remoção de EXIF"]
        api --- onnx
        api --- rag
        api --- guard
    end

    subgraph Supa["Supabase (Postgres free)"]
        db[("occurrences<br/>(coords arredondadas,<br/>sem imagem, sem nome)")]
    end

    gem["Gemini API<br/>generateContent / embedContent"]
    osm["tile.openstreetmap.org"]

    spa -->|HTTPS| static
    spa -->|"HTTPS JSON / multipart<br/>(CORS restrito ao domínio Vercel)"| api
    api -->|"API key (env var, só no servidor)"| gem
    api -->|"DATABASE_URL (TLS)"| db
    spa -->|tiles| osm

    subgraph Colab["Offline — Google Colab (não está em produção)"]
        train["Treino transfer learning<br/>PyTorch → export ONNX<br/>métricas + matriz de confusão"]
        ingest["Ingestão RAG<br/>PDFs Ceplac/Adab → chunks → embeddings"]
    end
    train -. "artefato versionado (.onnx + labels.json + model_card.md)" .-> onnx
    ingest -. "embeddings.npy + chunks.json" .-> rag
```

### 1.3 Sequência — fluxo principal (fruto sadio ou vassoura-de-bruxa/podridão-parda)

```mermaid
sequenceDiagram
    autonumber
    actor U as Produtor(a)
    participant F as SPA Angular
    participant A as API FastAPI
    participant M as onnxruntime
    participant R as Retriever (NumPy)
    participant L as Gemini

    U->>F: Tira/escolhe foto do fruto
    F->>F: Valida tipo/tamanho, redimensiona p/ ≤1024px (canvas), descarta EXIF
    F->>A: POST /api/v1/classify (multipart)
    A->>A: Rate limit · verifica MIME real (Pillow) · ≤5 MB · remove EXIF
    A->>M: tensor 224×224 normalizado
    M-->>A: logits → softmax
    A->>A: Regras de decisão (limiar conservador, "inconclusivo", "não parece cacau")
    A-->>F: {classe, confiança, top3, nivel_alerta, request_id}
    Note over A: imagem descartada da memória — não é gravada
    F-->>U: Resultado com texto + ícone + cor (não só cor)
    F->>A: POST /api/v1/guidance {classe, confianca, pergunta?}
    A->>A: Cache por classe? → retorna direto
    A->>R: busca top-k (k=4) por embedding da consulta
    R-->>A: trechos + fonte (Ceplac/Adab, página)
    A->>L: prompt de sistema + trechos + classe (sem dados pessoais)
    alt LLM ok
        L-->>A: orientação em linguagem simples
    else erro/cota/timeout (8 s)
        A->>A: usa texto curado de reserva da classe
    end
    A-->>F: {orientacao, fontes[], aviso_triagem}
    F-->>U: Mostra orientação + fontes + botão "ouvir" (COULD)
```

### 1.4 Sequência — suspeita de monilíase

```mermaid
sequenceDiagram
    autonumber
    actor U as Produtor(a)
    participant F as SPA Angular
    participant A as API FastAPI
    participant D as Supabase Postgres
    participant L as Gemini

    F->>A: POST /api/v1/classify
    A-->>F: nivel_alerta = "SUSPEITA_MONILIASE" (P(monilia) ≥ limiar_baixo)
    F-->>U: Tela de alerta (sem pânico): "Possível sinal de monilíase — precisa de confirmação"
    F->>U: Checklist de confirmação (3–4 perguntas visuais curtas:<br/>manchas oleosas? pó branco/creme sobre o fruto? deformação/gibosidade? fruto jovem?)
    U->>F: Respostas + (opcional) 2ª foto de outro ângulo
    opt 2ª foto
        F->>A: POST /api/v1/classify (agrega: máx P(monilia))
    end
    F->>A: POST /api/v1/guidance {classe:"monilia", checklist}
    A->>L: RAG com protocolo Adab/Ceplac (não mover frutos, não transportar material, isolar área, notificar)
    A-->>F: Orientação + canais oficiais da Adab + aviso "não é laudo"
    F->>U: "Quer registrar esta suspeita no mapa para técnicos? (opcional)"
    alt Consentimento dado
        F->>F: navigator.geolocation (só após clique) OU seleção do município
        F->>A: POST /api/v1/occurrences {lat,lon,municipio,classe,confianca,checklist,consent:true}
        A->>A: arredonda coords (2 casas ≈ 1 km) · sem imagem · sem nome
        A->>D: INSERT
        D-->>A: id
        A-->>F: {id, protocolo_local}
        F-->>U: Resumo para levar/mostrar à Adab (texto copiável)
    else Recusa
        F-->>U: Orientação continua igual; nada é gravado
    end
```

---

## 2. Stack recomendada (verificada em dez/2026)

### 2.1 Fatos verificados que moldaram a stack

- **Hugging Face Spaces deixou de ser opção gratuita para API Docker/Gradio**: a documentação atual diz que criar Docker Spaces requer plano pago (PRO), e Spaces estáticos seguem grátis; relatos da comunidade indicam que desde ~julho/2026 contas free não criam Gradio/Docker em CPU Basic. → **descartado** como host da API (só vale se Kézia já tiver um Space antigo ou PRO). Fontes: [HF Spaces overview](https://huggingface.co/docs/hub/en/spaces-overview), [fórum HF](https://discuss.huggingface.co/t/official-community-complaint-revert-free-cpu-basic-spaces-and-remove-anti-developer-sdk-restrictions/177703).
- **Render free**: web service dorme após **15 min sem tráfego**, leva **~1 min para acordar**, **750 h de instância/mês por workspace**, **filesystem efêmero** (perde arquivos em redeploy/restart/spin-down), Postgres free **expira em 30 dias**; instância free com **512 MB RAM** e menos de 1 CPU; a própria Render diz para não usar free em produção. Fontes: [Render — Deploy for Free](https://render.com/docs/free), [comparativo de free tiers (set/2026)](https://flaviocopes.com/hosting-free-tiers.md).
- **Vercel Hobby**: 100 GB de transferência/mês, **uso não comercial/pessoal** (ok para projeto acadêmico; para startup futura, migrar de plano ou para Cloudflare Pages). Fonte: [comparativo](https://flaviocopes.com/hosting-free-tiers.md). Angular ≥17 gera saída em `dist/<projeto>/browser` — configurar *Output Directory* explicitamente (há relatos de erro "No Output Directory named dist" — [comunidade Vercel](https://community.vercel.com/t/angular-19-deployment-no-output-directory-named-dist-found/10449)).
- **Google Cloud Run (fallback da API)**: Always Free de 2M req, 180.000 vCPU-s e 360.000 GB-s/mês, **exige cartão**. Fonte: [comparativo](https://flaviocopes.com/hosting-free-tiers.md).
- **Supabase free**: projeto é **pausado após baixa atividade em 7 dias** (algumas requisições/dia evitam). Fonte: [Supabase — Project Pausing](https://supabase.com/docs/guides/platform/free-project-pausing.md).
- **Gemini API**: limites do free tier variam por modelo e são vistos no AI Studio (`aistudio.google.com/rate-limit`) — **não confiar em números de blogs**. Nos **serviços não pagos, o Google pode usar o conteúdo enviado para melhorar produtos e revisores humanos podem lê-lo**; os termos pedem para **não enviar informação pessoal/sensível**; uso exige 18+ e não pode ser app voltado a menores. Fontes: [Rate limits](https://ai.google.dev/gemini-api/docs/rate-limits), [Termos](https://ai.google.dev/gemini-api/terms_preview). Embeddings: `gemini-embedding-2` (multimodal, estável) e `gemini-embedding-001` (texto), 128–3072 dimensões, recomendados 768/1536/3072; os espaços **não são compatíveis entre si** — escolher um e não trocar. Fonte: [Embeddings](https://ai.google.dev/gemini-api/docs/embeddings). IDs de modelos de geração mudam com frequência (a página de modelos listava famílias Gemini 3.x Flash/Flash-Lite em nov/2026) → **ID sempre em variável de ambiente** e conferido em [Models](https://ai.google.dev/gemini-api/docs/models) no dia do deploy.
- **Tiles OSM**: exigem atribuição visível, Referer correto, respeitar cache, proíbem pré-carga/download offline; sem SLA. Fonte: [OSMF Tile Usage Policy](https://operations.osmfoundation.org/policies/tiles/).

### 2.2 Tabela de stack

| Camada | Escolha | Justificativa | Fallback |
|---|---|---|---|
| Front | Angular (versão estável instalada no PC dela), standalone components, Angular Material **ou** CSS próprio | Domínio da Kézia; Material tem componentes acessíveis (foco, ARIA) | — |
| Captura | `<input type="file" accept="image/*" capture="environment">` + canvas para redimensionar | Funciona em qualquer celular sem permissão de câmera complexa | — |
| Mapa | `leaflet` (npm) envolvido num componente Angular próprio | Evita dependência de wrappers de terceiros | `@bluehalo/ngx-leaflet` (conferir compatibilidade com a versão do Angular) |
| Voz (COULD) | Web Speech API `speechSynthesis` (pt-BR) | Grátis, no navegador; disponibilidade da voz varia por aparelho → recurso progressivo | Sem áudio |
| API | Python 3.11/3.12 + FastAPI + uvicorn + `python-multipart` + Pillow + numpy + `onnxruntime` + `google-genai` + `psycopg[binary]` + `slowapi` + `pydantic-settings` | Leve (< ~250 MB RAM esperado); tudo pip padrão | Node/TS em Vercel Functions (Plano C) |
| Modelo | EfficientNet-B0 ou MobileNetV3-Large (ImageNet) fine-tuned → ONNX opset 17 | Bom acerto em poucos milhares de imagens; inferência CPU < 200 ms | Gemini multimodal (Plano B) |
| RAG | chunks 500–800 tokens, overlap 100, embeddings 768d, cosseno NumPy, top-k=4 | Corpus pequeno; transparente para a banca (cada resposta cita fonte) | `faiss-cpu` |
| LLM | Gemini Flash (ID via env), `temperature` 0.2, saída JSON estruturada, timeout 8 s | Free tier; mesma chave para embeddings e Plano B | OpenAI `gpt-*-mini` / Groq; texto curado |
| Banco | Supabase Postgres (só backend) | Persistente, grátis, SQL | Neon; Render Postgres (30 dias) |
| CI | GitHub Actions: lint + testes (pytest, `ng test`/`ng build`) | Evidência de qualidade no PDF | — |
| Keep-alive / monitor | GitHub Actions cron (a cada 10–14 min em horário de demonstração) chamando `/health` (que também faz `SELECT 1` no banco) | Evita cold start de 1 min na banca e pausa do Supabase. 1 serviço 24/7 ≈ 744 h < 750 h | UptimeRobot (verificar plano free) |

---

## 3. Contratos de API (v1)

Base: `https://<api>.onrender.com/api/v1` · JSON UTF-8 · erros no formato `{ "error": { "code": "...", "message": "...", "request_id": "..." } }`.

### 3.1 `GET /health`
```json
{ "status": "ok", "model_version": "cacau-effb0-2026-12-22", "db": "ok", "llm": "configured", "uptime_s": 523 }
```

### 3.2 `POST /classify` — `multipart/form-data`, campo `image` (JPEG/PNG/WebP, ≤ 5 MB)
Resposta 200:
```json
{
  "request_id": "c1f3e8a2-6d1b-4b0e-9a0e-2f1f5b7d9e11",
  "model_version": "cacau-effb0-2026-12-22",
  "predicted_class": "monilia",
  "confidence": 0.41,
  "top3": [
    { "class": "monilia", "prob": 0.41 },
    { "class": "fitoftora", "prob": 0.37 },
    { "class": "sadio", "prob": 0.22 }
  ],
  "alert_level": "SUSPEITA_MONILIASE",
  "next_step": "CONFIRMATION_CHECKLIST",
  "disclaimer": "Resultado de triagem automática. Não substitui diagnóstico de técnico(a) da Adab/Ceplac.",
  "latency_ms": 143
}
```
`alert_level` ∈ `OK` · `ATENCAO` (outra doença) · `INCONCLUSIVO` (confiança máx < 0,55 ou foto ruim) · `NAO_PARECE_CACAU` (COULD) · `SUSPEITA_MONILIASE` (P(monilia) ≥ **limiar_baixo**, definido no Colab para **recall ≥ 0,95** na validação — tem precedência sobre a classe vencedora).
Erros: `400 INVALID_IMAGE`, `413 FILE_TOO_LARGE`, `415 UNSUPPORTED_TYPE`, `429 RATE_LIMITED`, `503 MODEL_UNAVAILABLE`.

### 3.3 `POST /guidance`
Requisição:
```json
{
  "predicted_class": "monilia",
  "confidence": 0.41,
  "alert_level": "SUSPEITA_MONILIASE",
  "checklist": { "manchas_oleosas": true, "po_branco_creme": "nao_sei", "deformacao": true },
  "question": "Posso levar o fruto para mostrar na cooperativa?",
  "tone": "simples"
}
```
Resposta:
```json
{
  "guidance": "Não leve o fruto para outro lugar. Mover frutos pode espalhar a doença...",
  "do": ["Deixe o fruto na planta e marque o local", "Lave ferramentas e calçados"],
  "dont": ["Não transporte frutos, folhas ou mudas"],
  "official_contacts": [{ "name": "Adab", "how": "conforme canais oficiais vigentes (link configurado)" }],
  "sources": [{ "title": "Ceplac — <documento>", "page": 4, "chunk_id": "ceplac_monilia_004" }],
  "generated_by": "llm",
  "disclaimer": "Triagem, não laudo."
}
```
`generated_by` ∈ `llm` · `cache` · `fallback_curado`. `question` é opcional, máx. 300 caracteres, filtrada (sem dados pessoais solicitados; prompt de sistema restringe o tema a cacau/fitossanidade).

### 3.4 `POST /occurrences` (só com consentimento)
```json
{
  "consent": true,
  "consent_text_version": "v1-2026-12",
  "lat": -14.7935, "lon": -39.0464,
  "municipio": "Ilhéus",
  "predicted_class": "monilia",
  "confidence": 0.41,
  "checklist": { "manchas_oleosas": true, "deformacao": true },
  "model_version": "cacau-effb0-2026-12-22"
}
```
Resposta `201`: `{ "id": "occ_01JF...", "lat": -14.79, "lon": -39.05, "status": "NAO_CONFIRMADA" }` (coordenadas devolvidas já arredondadas). `consent` ≠ `true` → `422`.

### 3.5 `GET /occurrences?since=2026-12-01&class=monilia`
```json
{ "items": [ { "id": "occ_01JF...", "lat": -14.79, "lon": -39.05, "municipio": "Ilhéus",
  "class": "monilia", "status": "NAO_CONFIRMADA", "is_demo": true, "created_at": "2026-12-23T14:02:11Z" } ],
  "count": 1 }
```
SHOULD: protegido por `X-Access-Code` (código simples para técnicos, em env var) — evita expor publicamente um "mapa de monilíase na Bahia". Dados de demonstração **sempre** com `is_demo: true` e rótulo visível "SIMULADO".

### 3.6 Esquema SQL
```sql
create table occurrences (
  id text primary key,
  created_at timestamptz not null default now(),
  lat numeric(6,2) not null, lon numeric(6,2) not null,
  municipio text,
  predicted_class text not null check (predicted_class in ('monilia','fitoftora','vassoura','sadio','outro')),
  confidence real not null,
  checklist jsonb,
  model_version text not null,
  consent_text_version text not null,
  status text not null default 'NAO_CONFIRMADA',
  is_demo boolean not null default false
);
alter table occurrences enable row level security;  -- sem políticas: anon key não lê nada
```

---

## 4. Estrutura do repositório (monorepo)

```
cacauscan/
├── README.md
├── LICENSE                      # MIT para o código; datasets com licença própria (ver ml/DATASETS.md)
├── .gitignore
├── .github/workflows/
│   ├── ci.yml                   # pytest + ng build + ng lint
│   └── keepalive.yml            # cron → GET /health
├── frontend/                    # Angular
│   ├── src/app/
│   │   ├── core/                # api.service.ts, interceptors (erro, request_id)
│   │   ├── features/scan/       # captura, preview, resultado
│   │   ├── features/guidance/   # orientação, fontes, voz
│   │   ├── features/alert/      # fluxo monilíase + checklist + consentimento
│   │   ├── features/map/        # Leaflet
│   │   └── pages/about/         # "Como funciona", limitações, privacidade
│   ├── src/environments/        # apiBaseUrl (público, sem segredos)
│   └── angular.json
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI, CORS, rotas
│   │   ├── config.py            # pydantic-settings (lê env)
│   │   ├── routers/{classify,guidance,occurrences,health}.py
│   │   ├── services/{inference,rag,llm,decision,storage}.py
│   │   ├── security/{upload,ratelimit}.py
│   │   └── prompts/system_ptbr.md
│   ├── artifacts/               # model.onnx, labels.json, embeddings.npy, chunks.json, thresholds.json
│   ├── fallback/guidance_curada.json
│   ├── tests/                   # pytest: upload inválido, regras de limiar, contrato JSON
│   ├── requirements.txt
│   └── render.yaml              # (opcional) Blueprint
├── ml/
│   ├── notebooks/01_eda.ipynb, 02_treino.ipynb, 03_avaliacao_export_onnx.ipynb
│   ├── rag/ingest.py            # PDFs → chunks → embeddings
│   ├── DATASETS.md              # origem, licença, contagem por classe, splits
│   └── MODEL_CARD.md            # métricas, limiar, limitações, viés de domínio
└── docs/
    ├── arquitetura/*.mmd + PNG exportados
    ├── evidencias/              # prints Lighthouse/axe, latência, matriz de confusão
    └── relatorio-abnt/          # fonte do PDF
```

**Variáveis de ambiente (backend, Render → Environment):**
```
GEMINI_API_KEY=            # segredo
GEMINI_MODEL=              # ex.: modelo Flash estável do dia (conferir página Models)
GEMINI_EMBED_MODEL=gemini-embedding-001   # o MESMO usado na ingestão
DATABASE_URL=              # segredo (Supabase, com sslmode=require)
ALLOWED_ORIGINS=https://cacauscan.vercel.app
MONILIA_LOW_THRESHOLD=0.25 # valor real vem de thresholds.json gerado no Colab
MIN_CONFIDENCE=0.55
MAX_UPLOAD_MB=5
RATE_LIMIT_CLASSIFY=10/minute
RATE_LIMIT_GUIDANCE=5/minute
MAP_ACCESS_CODE=           # segredo (SHOULD)
LOG_LEVEL=INFO
```
Front: apenas `apiBaseUrl` (público). **Nenhuma chave no Angular.**

**.gitignore (essencial):**
```
# segredos
.env
.env.*
!.env.example
# python
__pycache__/
*.pyc
.venv/
.pytest_cache/
# node/angular
node_modules/
frontend/dist/
.angular/
# dados/modelos brutos (datasets NÃO vão para o git)
ml/data/
*.zip
checkpoints/
*.pt
*.pth
# manter artefatos finais pequenos versionados
!backend/artifacts/*.onnx
# SO/IDE
.DS_Store
.vscode/*
!.vscode/extensions.json
```
(Se o `.onnx` passar de ~50 MB, usar Git LFS ou baixar no build a partir de um Release do GitHub.)

**README (seções):** problema e contexto (sul da Bahia, monilíase ausente e quarentenária) · demo (links) · arquitetura (diagrama) · como rodar local (front/back) · como treinar (Colab) · métricas do modelo · ética e limitações ("triagem, não laudo"; viés de domínio) · privacidade/LGPD · licenças dos datasets · roadmap.

---

## 5. Segurança e LGPD

| Tema | Controle |
|---|---|
| Chaves | Só em env vars do Render; `.env.example` sem valores; `git-secrets`/varredura do GitHub ativada; chave Gemini com restrição de API no Google Cloud Console |
| CORS | `ALLOWED_ORIGINS` = domínio Vercel (+ localhost em dev) |
| Rate limiting | `slowapi` por IP: classify 10/min, guidance 5/min, occurrences 3/min; protege a cota do LLM |
| Upload | Limite 5 MB no servidor; abrir com Pillow e checar formato real (não confiar em extensão/Content-Type); `Image.MAX_IMAGE_PIXELS` definido (anti decompression bomb); converter para RGB; **remover EXIF** (GPS embutido na foto!) |
| Imagens | **Não armazenadas** no MVP (processadas em memória e descartadas). Se no futuro houver coleta para re-treino: consentimento específico e separado |
| Localização | Pedida **só após** clique explícito e consentimento com texto versionado; alternativa sem GPS (escolher município); arredondamento a 2 casas (~1 km) **antes** de gravar |
| Dados pessoais | Não coleta nome, CPF, telefone. `question` livre: prompt orienta não pedir dados pessoais; aviso na UI "não escreva dados pessoais" |
| LLM (free tier) | Conteúdo pode ser usado pelo Google e lido por revisores → enviar **apenas** classe, checklist e pergunta; **nunca** coordenadas. No Plano B (imagem ao Gemini), enviar imagem sem EXIF e avisar na UI |
| Prompt injection | Prompt de sistema fixo; trechos RAG delimitados; saída JSON validada por Pydantic; resposta fora do tema → fallback |
| Logs | JSON estruturado com `request_id`, rota, latência, classe, confiança; **sem** imagem, IP completo ou coordenadas; retenção = a do Render (curta) |
| Mapa | Rótulo "suspeita não confirmada"; dados demo marcados; acesso por código (SHOULD) — evita dano econômico/pânico por falso positivo público |
| Transparência | Página "Como funciona / Privacidade": finalidade, base legal (consentimento, art. 7º, I, LGPD), o que é guardado, como pedir exclusão (contato) |

---

## 6. Requisitos não funcionais mensuráveis

| RNF | Meta | Como medir (evidência para o PDF) |
|---|---|---|
| Recall de monilíase (teste) | **≥ 0,95** no limiar escolhido | Notebook 03: matriz de confusão, curva precisão×recall, `thresholds.json` |
| Desempenho global | macro-F1 ≥ 0,80 (teste estratificado, sem vazamento entre splits) | `classification_report` do scikit-learn |
| Tamanho do modelo | ≤ 25 MB (.onnx) | `ls -lh` |
| Latência `/classify` (API quente) | p50 ≤ 400 ms, p95 ≤ 1,5 s (servidor); ponta a ponta ≤ 3 s em 4G | script `locust`/`httpx` com 50 requisições → p50/p95; campo `latency_ms` |
| Latência `/guidance` | p95 ≤ 8 s (timeout → fallback) | mesmo script |
| Cold start | documentado (~1 min no Render free) e mitigado com keep-alive | print do log/tempo da 1ª chamada |
| Memória da API | pico < 400 MB (folga sobre 512 MB) | painel Metrics do Render |
| Acessibilidade | **WCAG 2.1 AA**: contraste ≥ 4,5:1, alvo de toque ≥ 44 px, navegação por teclado, foco visível, `alt`/`aria-live` no resultado, não depender só de cor, `lang="pt-BR"`, zoom 200% | Lighthouse Accessibility ≥ 95 + **axe DevTools** sem erros críticos + teste manual com leitor de tela (TalkBack/NVDA) — prints |
| Performance web | Lighthouse Performance ≥ 85 (mobile) | relatório Lighthouse |
| Disponibilidade | ≥ 99% na janela de avaliação (22–31/12) | histórico do workflow keep-alive / monitor |
| Segurança | 0 segredos no repo; cabeçalhos básicos | GitHub secret scanning; teste de upload malicioso no pytest |

---

## 7. Plano de deploy (passo a passo) e contingência

### 7.1 Cronograma sugerido (para o Scrum ajustar)
| Dia | Entregas |
|---|---|
| **Seg 21–Ter 22** | Repo + estrutura; Colab: unificar datasets, split, treino, avaliação, limiar, export ONNX; **deploy "hello" da API e do front no 1º dia** (descobre problemas de host cedo) |
| **Ter 22–Qua 23** | API completa (classify, guidance com RAG, occurrences); ingestão RAG; Supabase; testes pytest |
| **Qua 23 + Sex 26** | Front: scan → resultado → orientação → fluxo monilíase → mapa; acessibilidade; integração |
| **Sáb 26–Dom 27** | Medições (latência, Lighthouse, axe), evidências, diagramas PNG, PDF ABNT, vídeo de backup da demo, entrega |

### 7.2 Passos
1. **GitHub**: criar repo público `cacauscan`, branch `main` protegida, `.gitignore` e `.env.example` no 1º commit.
2. **Colab**: montar Drive → baixar datasets (registrar licença/DOI em `DATASETS.md`) → padronizar classes (`sadio`, `monilia`, `fitoftora`/podridão-parda, `vassoura` se houver dados suficientes, senão fora do MVP) → split estratificado **antes** de augmentation, deduplicando por hash perceptual → treino (congelar backbone 3–5 épocas, depois fine-tune) → avaliação → escolher `MONILIA_LOW_THRESHOLD` para recall ≥ 0,95 → `torch.onnx.export` → validar com `onnxruntime` no próprio Colab (mesmas saídas que o PyTorch).
3. **RAG**: baixar materiais oficiais Ceplac/Adab (registrar URL e data), `ingest.py` gera `chunks.json` + `embeddings.npy` com o MESMO `GEMINI_EMBED_MODEL` da produção.
4. **Supabase**: criar projeto (região mais próxima, ex. São Paulo), rodar SQL da §3.6, copiar connection string (pooler) → `DATABASE_URL`.
5. **Render**: New → Web Service → repo → *Root Directory* `backend` → Build `pip install -r requirements.txt` → Start `uvicorn app.main:app --host 0.0.0.0 --port $PORT` → Health check path `/api/v1/health` → env vars da §4 → deploy → testar `/health` e `/docs`.
6. **Vercel**: Import repo → *Root Directory* `frontend` → Framework Angular → Build `ng build` → **Output Directory `dist/<nome-do-projeto>/browser`** → `environment.prod.ts` com `apiBaseUrl` do Render → deploy. Adicionar `vercel.json` com rewrite SPA (`/(.*)` → `/index.html`) se usar rotas profundas.
7. Atualizar `ALLOWED_ORIGINS` no Render com o domínio final da Vercel.
8. **Keep-alive**: `keepalive.yml` com `schedule` cron chamando `/health` (que faz `SELECT 1`) — mantém API quente e Supabase ativo.
9. **Validação** (Ação 3): roteiro de testes funcionais (foto sadia, foto com monilíase, imagem não-cacau, arquivo .txt renomeado, 6 MB, sem consentimento) + medições §6 + prints.
10. Gravar **vídeo de 2–3 min da demo** (seguro contra falha ao vivo).

### 7.3 Contingência
| Gatilho | Plano |
|---|---|
| **Modelo ruim** (recall monilíase < 0,90 ou macro-F1 < 0,70 até ter. 22 à noite) | **Plano B — LLM multimodal**: `/classify` envia a imagem (sem EXIF) ao Gemini com prompt estruturado e saída JSON `{classe, confianca_qualitativa, sinais_visuais}`; manter o limiar conservador (qualquer menção a sinal de monilíase → `SUSPEITA_MONILIASE`). Documentar no PDF a comparação CNN × LLM no mesmo conjunto de teste (vira resultado de pesquisa, não fracasso). Aviso na UI de que a imagem vai a um serviço externo |
| Modelo razoável mas não ótimo | Híbrido: CNN primeiro; se `INCONCLUSIVO`, segunda opinião do Gemini |
| **Render falha / OOM / build quebra** | 1) reduzir deps; 2) Cloud Run (Dockerfile simples, exige cartão); 3) **Plano C**: inferência no navegador com `onnxruntime-web` (modelo servido como asset estático da Vercel; imagem nem sai do aparelho — ganho de privacidade) + rota serverless (Vercel Function em TypeScript) só para `/guidance` e `/occurrences` |
| **Cota do LLM esgotada** | Cache por classe + `fallback/guidance_curada.json` (texto revisado a partir dos documentos oficiais, com fontes) |
| **Supabase pausado/fora** | Mapa lê `seed_demo.json` estático (marcado SIMULADO); POST retorna 503 amigável |
| **Vercel fora** | Cloudflare Pages com o mesmo build |
| Demo ao vivo falha | Vídeo gravado + prints de evidência |

---

## 8. Riscos técnicos

| # | Risco | Prob. | Impacto | Mitigação |
|---|---|---|---|---|
| R1 | **Viés de domínio**: datasets são da Colômbia/Equador/etc.; monilíase não ocorre na Bahia, então não há fotos locais positivas | Alta | Alto | Declarar explicitamente no MODEL_CARD e no PDF; augmentation de iluminação/fundo; limiar conservador; roadmap com coleta local em parceria (Ceplac/UESC) |
| R2 | Vazamento entre treino/teste (mesmo fruto em fotos quase iguais; datasets sobrepostos) infla métricas | Média | Alto (banca pode questionar) | Deduplicação por hash perceptual; split antes de augmentation; teste cruzado: treina em um dataset, testa em outro (evidência forte) |
| R3 | Classes desbalanceadas / rótulos inconsistentes entre datasets (ex.: "fitoftora" vs "black pod") | Alta | Médio | Mapa de rótulos documentado; class weights; reportar por classe |
| R4 | Imagem que não é cacau recebe rótulo confiante | Alta | Médio | Limiar `INCONCLUSIVO`; COULD: classe "outro" com imagens negativas; Plano B como porteiro |
| R5 | OOM ou build lento no Render (512 MB) | Média | Alto | Sem `torch` em produção; ONNX; medir memória no 1º dia |
| R6 | Cold start de ~1 min na apresentação | Alta | Médio | Keep-alive + chamar `/health` 5 min antes |
| R7 | Mudança de ID/limites do modelo Gemini | Média | Médio | ID em env; fallback curado; trocar provedor em 1 arquivo (`services/llm.py`) |
| R8 | Alucinação do LLM em orientação fitossanitária | Média | Alto | RAG com fontes citadas, temperatura baixa, prompt restritivo, saída JSON validada, texto "procure a Adab" sempre presente |
| R9 | Falso positivo público de monilíase gera pânico/dano econômico | Baixa (MVP) | Alto | Mapa restrito, coords arredondadas, status "não confirmada", dados demo rotulados |
| R10 | Licença de dataset impede uso/redistribuição | Média | Médio | Não versionar datasets; citar DOI/licença; checar termos antes de publicar o modelo |
| R11 | Integração Angular↔API (CORS, multipart) consome tempo | Média | Médio | Deploy "hello" no dia 1; contrato fixado nesta doc; `/docs` do FastAPI para testar |
| R12 | Escopo excessivo para 4 dias | Alta | Alto | Respeitar MoSCoW abaixo; cortar COULD sem culpa |

---

## 9. Escopo MoSCoW

**MUST (sem isso não entrega)**
- Upload/foto → `/classify` com classe, confiança, `alert_level` e aviso de triagem
- Classificador ONNX treinado no Colab com métricas, matriz de confusão e limiar conservador documentados (ou Plano B documentado)
- `/guidance` com RAG sobre materiais oficiais citando fontes + fallback curado
- Fluxo de suspeita de monilíase: tela de alerta, checklist de confirmação, orientação de não transportar material e de procurar a Adab
- Chaves só no backend, validação de upload, rate limit, CORS
- Deploy front (Vercel) + API (Render) funcionando; README; diagramas; evidências de testes, desempenho e acessibilidade

**SHOULD**
- Registro de ocorrência com consentimento (Supabase) + mapa Leaflet (com dados demo rotulados)
- Código de acesso ao mapa; keep-alive; CI no GitHub Actions
- Página "Como funciona / Privacidade / Limitações"

**COULD**
- Leitura em voz (Web Speech API); 2ª foto agregada; classe "não é cacau"; pergunta livre ao assistente; teste cruzado entre datasets; modo híbrido CNN+LLM

**WON'T (agora — vira roadmap/pitch)**
- Login/perfis; app nativo/offline completo; notificação automática à Adab; armazenamento de imagens para re-treino; WhatsApp; integração com sistemas oficiais; folhas/árvore inteira

---

## 10. O que a Kézia precisa decidir
1. **Classes do MVP**: 3 (sadio/monilíase/podridão-parda) ou 4 (+vassoura-de-bruxa — depende de haver dados suficientes; vassoura é mais comum na Bahia e reforça a relevância local).
2. **Host da API**: Render free (sem cartão, cold start) **ou** Cloud Run (sem cold start relevante, exige cartão).
3. **Provedor de LLM**: Gemini free (aceitando que o conteúdo pode ser usado pelo Google — por isso não enviamos dados pessoais) ou provedor pago com cota acadêmica.
4. **Mapa público ou restrito** por código de acesso (recomendação: restrito).
5. **Nome do produto** e domínio.
6. Se o **Plano B (LLM multimodal)** entra como comparação experimental mesmo que o modelo fique bom (recomendado: sim, como seção de resultados — agrega visão de pesquisa para o CIMATEC).
7. Quais **documentos oficiais** (Ceplac/Adab/MAPA) entram no RAG e confirmar o canal oficial atual de notificação da Adab (não inventar telefone/link: copiar do site oficial no dia).
