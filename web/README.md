# Front: Vigilância da Monilíase (Angular 22)

Telas abertas: **Entrar** (em `/` e `/entrar`), **Como funciona** e **Privacidade**. Só para quem entrou: **Início** (`/inicio`, painel com a próxima área, contagens e últimos registros), **Registrar** (foto, triagem, sinais, localização e relatório) e **Focos** (fila, mapa e acompanhamento; `?area=` abre numa área da fila). Com sessão aberta, `/` leva a `/inicio`.

## Rodar no computador

Precisa de Node 22.22.3 ou mais novo na linha 22, 24.15 ou mais novo na linha 24, ou 26 em diante (`node -v`) e Python 3.12+. Use dois terminais.

**1. API** (pasta `api/`)

```bash
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements.txt -r requirements-dev.txt
cp .env.dev.example .env           # Windows (cmd): copy .env.dev.example .env
python scripts/seed_demo.py        # opcional: grava 8 suspeitas SIMULADAS para o mapa e a fila
uvicorn app.main:app --reload --env-file .env
```

**2. Front** (pasta `web/`)

```bash
npm ci
npm start
```

Abra http://localhost:4200. A conta de demonstração local é `demo@example.com`, senha `campo-local` (vem do `.env`).

Para criar a conta de um técnico, na pasta `api/`: `python scripts/contas.py salvar EMAIL`. Ele pergunta a senha. Repetir o comando troca a senha. Há também `apagar EMAIL` e `listar`.

Para tirar os simulados: `python scripts/seed_demo.py --limpar`.

Testes: `npm test -- --watch=false` aqui e `pytest -q` em `api/`.

## Publicar

1. **API (Render):** defina `DATABASE_URL` (Postgres do Supabase), `ALLOWED_ORIGINS` (endereço da Vercel), `DEMO_EMAIL` e `DEMO_SENHA` (10 caracteres ou mais, diferente da local). As tabelas são criadas sozinhas. Sem `DATABASE_URL`, contas de técnico, sessões e registros somem quando o Render reinicia; só a conta de demonstração volta. Para trocar a senha dela, mude a variável; para apagar a conta, esvazie as duas.
   As contas dos técnicos são criadas do seu computador: defina `DATABASE_URL` no terminal e rode `scripts/contas.py`.
2. **Front (Vercel):** troque a URL em `src/environments/environment.ts` pela da API e escolha `web` como *Root Directory*. O `vercel.json` já traz o resto.

O navegador só libera o GPS em HTTPS ou em `localhost`.

## Decisões

- **A foto não é guardada.** Ela é reduzida no aparelho, o que também remove o GPS embutido.
- **A localização é arredondada para 2 casas (~1 km)** no aparelho e de novo na API. O ponto exato aparece só no relatório que o técnico copia.
- **Registrar e Focos exigem login**, porque uma suspeita não confirmada pode prejudicar o produtor. A API confere a sessão em todas as rotas de `/api/ocorrencias`. Triagem e orientação não guardam nada e continuam abertas na API.
- **Uma conta por técnico, sem cadastro aberto.** Dá para tirar o acesso de uma pessoa sem mexer nas outras. O registro não guarda quem o fez, e todas as contas têm as mesmas permissões, inclusive a de demonstração.
- **A senha fica só como hash** (scrypt com sal). A sessão vale 12 horas e termina ao sair, ao trocar a senha ou ao fechar a aba. São 5 tentativas por minuto para cada e-mail.
- **O técnico pode registrar mesmo quando a triagem não conclui**, porque a observação dele conta.
- **A fila de verificação é uma regra de pontos, não um modelo.** Fica em `api/app/prioridade.py`, com os pesos no topo do arquivo. Soma os sinais vistos, as suspeitas por perto e a leitura da foto, e mostra o motivo de cada posição. Pesos, raio (10 km) e janela (30 dias) são escolhas de projeto, sem validação em campo.
- **A foto pesa menos do que qualquer sinal visto**, porque o modelo acusou 58% dos frutos sadios nas fotos do Peru (`ml/RESULTADOS.md`).
- **Quem confirma o enquadramento é a pessoa.** O modelo não reconhece fruto aberto nem foto que não é de cacau. Nesses casos dá para registrar sem análise.
- As faixas fraco, moderado e forte (50% e 75%) são só de apresentação. Quem decide é a API.

## Visual

Direção "Fita de marcação". Todo o estilo está em `src/styles.css`, com cores e fontes em variáveis no topo. Nada clicável vai dentro da fita, porque o recorte corta o contorno de foco.

Tipografia: Atkinson Hyperlegible Next em textos, títulos e botões; Sofia Sans Extra Condensed só no número e no município das fitas. Nenhum texto abaixo de 17px. Verificado em 360 e 1280 px, com texto em 200%: capturas e relatório em `evidencias/ui/`.

## Pendente

- Confirmar a hospedagem informada na página Privacidade (`HOSPEDAGEM` em `src/app/core/textos.ts`) quando o deploy for feito.
- Confirmar os canais oficiais antes de publicar. Os contatos ficam em `web/src/app/core/textos.ts` e vieram das páginas da Adab e do MAPA, lidas em 26/12/2026. A página da Adab não informa data.
- Não há "esqueci a senha" no aplicativo: quem administra troca a senha pelo script.
- Prazo de guarda de registros e contas: 12 meses (definido pela autora em 26/12/2026), com exclusão manual. Não há exclusão automática.
