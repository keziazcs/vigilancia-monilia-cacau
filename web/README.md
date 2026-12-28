# Front: FitoRonda (Angular 22)

O nome do app fica só em `NOME_APP` (`src/app/core/textos.ts`): cabeçalho e título das abas, este por uma `TitleStrategy` (`src/app/core/titulo.ts`). O `index.html` é estático e repete o nome; um teste falha se for diferente.

Telas abertas: **Entrar** (em `/` e `/entrar`), **Solicitar acesso** (`/acesso`), **Como funciona** e **Privacidade**. Só para quem entrou: **Início** (`/inicio`: quantas áreas esperam verificação, quantas estão em verificação, o botão Registrar suspeita e a área a verificar primeiro, com mapa pequeno), **Registrar** (foto, triagem, sinais, localização e relatório) e **Focos** (fila, mapa e acompanhamento; `?area=` abre numa área da fila). Com sessão aberta, `/` leva a `/inicio`.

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
- **A foto pesa menos do que qualquer sinal visto**, porque o modelo acusou 51% dos frutos sadios nas fotos do Peru (`ml/RESULTADOS.md`).
- **Quem confirma o enquadramento é a pessoa.** O modelo não reconhece fruto aberto nem foto que não é de cacau. Nesses casos dá para registrar sem análise.
- **O alerta da foto é um aviso para conferir.** O título é "Alerta: confira o fruto de perto" e a explicação diz que cerca de 3 em cada 10 frutos sadios também recebem o aviso (29,5% com foto inteira, Colômbia, `ml/RESULTADOS.md`). A tela não mostra "sinal forte, moderado ou fraco"; a pontuação do modelo fica só em Detalhes técnicos, como pontuação, não como chance de doença.

## Visual

Todo o estilo está em `src/styles.css`, com cores e fontes em variáveis no topo. Verde-escuro sobre branco, cantos retos, sem sombra.

- **Laranja só em três lugares:** a ação principal (no máximo um botão laranja por tela), o item selecionado (o ponto escolhido no mapa) e a etapa concluída (barra de progresso de Registrar). Sem etiqueta em forma de fita ou pílula.
- **Tipografia:** Atkinson Hyperlegible Next em tudo. Nome de cidade em negrito escuro, nunca sobre laranja. Nenhum texto abaixo de 17px.
- **Mapa colorido** (OpenStreetMap). Ponto em aberto: quadrado verde-escuro com número e borda brancos. Escolhido: laranja com número escuro. Confirmada (círculo) e descartada (tracejado) se distinguem pela forma.
- **Cabeçalho, menu e rodapé:** cada destino aparece uma vez por tela. O cabeçalho mostra só o nome (sem sessão, leva ao login). Com sessão: Início, Registrar e Focos, mais "Sair"; no celular os três ficam na barra de baixo, que some durante os passos de Registrar. "Como funciona" e "Privacidade" ficam só no rodapé, em todas as páginas. O cabeçalho fica fixo ao rolar, em uma linha, com até 52px; se quebrar em mais de uma linha (texto muito ampliado) ou se a janela for baixa, volta a rolar com a página.
- **Focos e Início:** a primeira área fica sob "Verificar primeiro", em texto comum; em Focos, as outras vêm na lista "Depois" com posição, nome e motivo curto (`src/app/core/areas.ts`). Município com mais de uma área aberta vira "Itabuna, área A", "área B", pela data do registro mais antigo. "Vou verificar esta área" passa os registros novos para "em verificação" pela rota PATCH que já existe, com "Desfazer". No celular, Lista | Mapa; na tela larga, lado a lado.
- **Registrar em 4 passos** (`?passo=1` a `4`: foto, sinais, leitura, local). O Voltar do celular volta um passo sem perder a foto. A análise começa no passo dos sinais, mas o resultado só aparece depois, para a pessoa marcar o que viu sem ser influenciada.

Verificado em 360 e 1280 px, com texto em 200%: sem rolagem lateral, nenhum texto abaixo de 17px, contraste AA e alvos de 44px ou mais na checagem automática. Capturas e relatório em `evidencias/ui/verificacao.txt`.

## Pendente

- Confirmar a hospedagem informada na página Privacidade (`HOSPEDAGEM` em `src/app/core/textos.ts`) quando o deploy for feito.
- Confirmar os canais oficiais antes de publicar. Os contatos ficam em `web/src/app/core/textos.ts` e vieram das páginas da Adab e do MAPA, lidas em 26/12/2026. A página da Adab não informa data.
- Não há "esqueci a senha" no aplicativo: quem administra troca a senha pelo script.
- Prazo de guarda de registros e contas: 12 meses (definido pela autora em 26/12/2026), com exclusão manual. Não há exclusão automática.
