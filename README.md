# Vigilância precoce da monilíase do cacau (Desafio 08 · SENAI CIMATEC)

> **Triagem, não laudo.** O sistema aponta *sinais compatíveis* com monilíase em fotos de frutos, registra a suspeita
> num mapa simples e orienta o técnico a acionar o canal oficial de defesa agropecuária. Não confirma a doença, não
> prescreve defensivo e não notifica a Adab sozinho.

O aplicativo se chama **FitoRonda** (nome em `web/src/app/core/textos.ts`, `NOME_APP`). Usuário principal: o técnico de campo. Posicionamento e regras de organização: [ARQUITETURA.md](ARQUITETURA.md).

## O que o sistema faz

| Tela | Acesso | Função |
|---|---|---|
| Entrar (`/`) | aberta | Primeira tela: nome e subtítulo, frase do app, login por e-mail e senha e link para pedir acesso; sem cadastro aberto |
| Solicitar acesso (`/acesso`) | aberta | Como pedir conta ou nova senha por e-mail, informando nome, instituição e município |
| Início (`/inicio`) | com login | Título com quantas áreas esperam verificação, quantas estão em verificação, o botão Registrar suspeita e "Verificar primeiro": motivo, espera, mapa pequeno, "Vou verificar esta área", "Abrir rota" e "Ver detalhes" |
| Registrar | com login | 4 passos (foto, sinais vistos, leitura do modelo, local arredondado em ~1 km) e, depois, posição na fila e relatório para enviar à Adab |
| Focos | com login | "Áreas a verificar": "Verificar primeiro" e "Depois", mapa (Leaflet/OpenStreetMap), detalhes de cada área com as 4 etapas, rota e situação de cada registro |
| Como funciona | aberta | Três passos de uso, "Por que agir cedo" com fontes oficiais, limites do modelo |
| Privacidade | aberta | Dados tratados, finalidade, prazo de guarda (12 meses, exclusão manual), quem acessa e como pedir mudanças |

- **Fila de prioridade:** regra de pontos em `api/app/prioridade.py`, não um modelo. Soma sinais vistos, suspeitas próximas
  (raio de 10 km, janela de 30 dias) e a leitura da foto, que pesa menos que qualquer sinal visto. Cada posição mostra o
  motivo. Pesos, raio e janela são escolhas de projeto sem validação em campo.
- **Orientação (RAG):** recupera trechos de 15 documentos oficiais (MAPA, Ceplac, Adab, Seagri, Embrapa, Senar) listados
  com URL e data de acesso em `api/knowledge/README.md`. A base não traz defensivo nem dose.
- **Login:** senha guardada só como hash (scrypt com sal), sessão de 12 horas, 5 tentativas por minuto por e-mail.
  As rotas de `/api/ocorrencias` exigem sessão; triagem e orientação não guardam dados e continuam abertas.

## Estrutura

```
api/          backend FastAPI: triagem (ONNX), orientação (RAG), login e registro de suspeitas com fila
  knowledge/  base do RAG: 15 documentos oficiais, com URL e data de acesso (lista em knowledge/README.md)
  models/     cacau_classifier.onnx + model_meta.json (modelo treinado, versão 20261228-1506)
web/          front Angular 22: Início, Entrar, Registrar, Focos (fila e mapa) e Como funciona
ml/           treino, avaliação, RESULTADOS.md e MODEL_CARD.md
docs/
  estudos/    pesquisa de base
  qg/         painel, backlog, decisões, riscos e revisões diárias
  pdf/        documento da entrega (rascunho ABNT)
evidencias/   figuras do modelo (modelo/) e saídas de testes e build (testes/)
_origem/      zips de origem, fora do versionamento
```

## Requisitos

| Ferramenta | Versão | Conferir |
|---|---|---|
| Python | 3.12 ou mais novo | `python --version` |
| Node.js | 22.22.3+ (linha 22), 24.15+ (linha 24) ou 26+ | `node -v` |

## Rodar do zero no Windows (PowerShell)

Use dois terminais, ambos abertos na raiz do projeto.

### Terminal 1: API (http://localhost:8000)

```powershell
cd api
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install --upgrade pip
.\.venv\Scripts\python.exe -m pip install -r requirements.txt -r requirements-dev.txt
Copy-Item .env.dev.example .env
.\.venv\Scripts\python.exe -m pytest -q
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --env-file .env
```

Opcional, para popular o mapa e a fila com 8 suspeitas **simuladas** (marcadas como simuladas na interface):

```powershell
.\.venv\Scripts\python.exe scripts\seed_demo.py           # grava
.\.venv\Scripts\python.exe scripts\seed_demo.py --limpar  # remove
```

Contas de técnico (a senha é pedida no terminal; repetir `salvar` troca a senha):

```powershell
.\.venv\Scripts\python.exe scripts\contas.py salvar EMAIL
.\.venv\Scripts\python.exe scripts\contas.py listar
.\.venv\Scripts\python.exe scripts\contas.py apagar EMAIL
```

Conferência: abra http://localhost:8000/health. Com o modelo treinado em `api/models/`, a resposta traz
`"modelo_dummy": false` e `"versao_modelo": "20261228-1506"`. Se aparecer `"modelo_dummy": true`, o `.onnx` não foi
encontrado e a API está com o modelo de teste, que responde sempre "incerto". Documentação interativa: http://localhost:8000/docs.

### Terminal 2: front (http://localhost:4200)

```powershell
cd web
npm ci
npm test -- --watch=false
npm start
```

Abra http://localhost:4200. A conta de demonstração local é `demo@example.com`, senha `campo-local`
(`DEMO_EMAIL` e `DEMO_SENHA` em `api/.env`).

## Variáveis de ambiente da API

O `api/.env` local vem de `api/.env.dev.example`. Para produção, parta de `api/.env.example` e configure as variáveis no
painel do serviço de hospedagem. O `.env` nunca é versionado.

| Variável | Local (`.env.dev.example`) | Produção | Função |
|---|---|---|---|
| `MISSING_MODEL_POLICY` | `dummy` | `error` | Sem o `.onnx`: `dummy` sobe com modelo de teste; `error` impede a subida |
| `ALLOWED_ORIGINS` | `http://localhost:4200` | URL do front publicado | CORS, separado por vírgula |
| `DEMO_EMAIL` | `demo@example.com` | e-mail da conta de demonstração | Vazio, junto com `DEMO_SENHA`, faz a conta não existir |
| `DEMO_SENHA` | `campo-local` | senha própria, 10 caracteres ou mais, diferente da local | Senha da conta de demonstração; nunca vai para o repositório |
| `DATABASE_URL` | vazio (SQLite em `api/data/`) | Postgres | Sem ela, em disco efêmero, contas de técnico, sessões e registros se perdem a cada reinício; só a conta de demonstração volta |
| `LLM_PROVIDER` | `none` | `gemini` | Quem redige a orientação: `none`, `gemini`, `openai` ou `bedrock`. `none` mostra os trechos da base em `api/knowledge/` |
| `GEMINI_API_KEY` | vazio | chave criada no Google AI Studio | Só com `LLM_PROVIDER=gemini`. Sem chave, sem cota ou com resposta reprovada na conferência, a API mostra os trechos oficiais |
| `GEMINI_MODEL` | `gemini-3.5-flash-lite` | idem | Modelo do Gemini |
| `MODEL_PATH`, `MODEL_META_PATH` | padrão `models/...` | idem | Caminho do modelo e dos metadados |
| `MAX_UPLOAD_MB`, `MIN_IMAGE_SIDE` | 8 e 128 | idem | Limites do upload |

Chaves de LLM (`GEMINI_API_KEY`, `OPENAI_API_KEY`, credenciais AWS) ficam só no backend. A URL da API usada pelo front está em
`web/src/environments/environment.ts` (produção) e `environment.development.ts` (local). Esses arquivos são públicos:
não ponha chave nem senha neles.

## Modelo

EfficientNet-B0 com três classes (sadio, monilíase, podridão-parda), treinado com recortes e fotos inteiras (versão 20261228-1506), limiar de monilíase 0,35 (D17) e "incerto" abaixo de
0,60 de confiança. Métricas, limitações e intervalos de confiança: [ml/RESULTADOS.md](ml/RESULTADOS.md) e
[ml/MODEL_CARD.md](ml/MODEL_CARD.md). Limitações principais: nenhuma imagem de treino é da Bahia; em lugar novo, o modelo
acusa muitos frutos sadios e confunde podridão-parda com monilíase; ele não reconhece fotos que não são de fruto de cacau.

O teste `api/tests/test_preprocess_parity.py` compara o pré-processamento da API com o do treino e é pulado quando o
`torchvision` não está instalado (`ml/requirements.txt`).

## Status

Ver [docs/qg/PAINEL.md](docs/qg/PAINEL.md). Entrega: 28/12/2026.

## Autora

Kézia Carneiro Silva
