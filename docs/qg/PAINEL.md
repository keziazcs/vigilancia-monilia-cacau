# PAINEL — status do projeto

_Atualizado em: 26/12/2026, 23h10 (revisão de UI/UX do front)_

## Onde estamos
- Posicionamento aprovado (D2): vigilância precoce da monilíase, usuário principal técnico de campo, mapa simples obrigatório. Comparação com LLM fora do escopo (D6).
- Aprovadas pela Kézia em 26/12: D7 (limiar 0,26), D8 (teste externo com a base do Peru), D11 a D14 e a hospedagem da D4 (Vercel, Render, Supabase).
- Estrutura conforme `ARQUITETURA.md` (D9).

### Implementado e verificado localmente em 26/12, 22h30
- **Telas:** Entrar, Como funciona e Privacidade (abertas); Início, Registrar e Focos (com login). Ver D14.
- **Login** (D11): conta de demonstração `demo@example.com` entra (HTTP 200); senha errada recusada (401); `/api/ocorrencias` sem sessão recusada (401). No navegador (Edge headless), `/focos` sem sessão leva a `/entrar?volta=%2Ffocos` e, após o login pelo formulário, abre a tela Focos com o mapa. Registro em `evidencias/testes/verificacao_login_focos.txt` e captura em `evidencias/testes/tela_focos.png`.
- **Fila de prioridade** (D12): `/api/ocorrencias/fila` responde com os critérios e pontos; sem registros reais, a fila está vazia.
- **Documentos oficiais no RAG** (D13): 15 documentos carregados, 42 trechos indexados no início da API.
- **Modelo real em uso:** `/health` retorna `modelo_dummy: false`, versão `20261222-1447`.
- **Testes:** API com 117 aprovados e 1 pulado (paridade de pré-processamento, exige `torchvision`; fica para depois). Front com 11 de 11 aprovados em 3 arquivos. `ng build` sem erro. Saídas em `evidencias/testes/`.

### UI/UX revisada em 26/12, 23h (D14)
- Login em `/`, painel do técnico em `/inicio`, Privacidade em `/privacidade`, Como funciona com três passos e "Por que agir cedo" com fontes oficiais.
- Front: 20 de 20 testes em 5 arquivos; `ng build` sem erro. Em 360 e 1280 px, inclusive com texto em 200%: sem rolagem lateral, nenhum texto abaixo de 17px, nenhum contraste abaixo de AA na checagem automática. Capturas e relatório em `evidencias/ui/`.

### Pendente
- **Publicar API e front (M8).** `web/src/environments/environment.ts` ainda aponta para `https://SUA-API.onrender.com`. Em produção: `DATABASE_URL`, `ALLOWED_ORIGINS`, `DEMO_EMAIL` e `DEMO_SENHA` próprios.
- Confirmar os canais oficiais exibidos em `web/src/app/core/textos.ts` antes de publicar (ver `web/README.md`, seção Pendente).
- Rascunho do documento em `docs/pdf/`: mantido; a versão final ainda vai chegar.
- PDF ABNT com as evidências; vídeo de backup da demo; `docker build` não testado; teste de paridade (T3).

## Marcos
| Marco | Prazo | Status |
|---|---|---|
| Repositório criado e QG no ar | 21/12 22h | ⏳ repositório a cargo da Kézia |
| Dataset curado + treino disparado | 21/12 22h | ✅ treino concluído em 22/12 |
| **Gate do modelo** | 22/12 22h | ⚠️ modelo entregue; recall de monilíase no teste 93,1%, abaixo da meta de 95%; limiar aprovado (D7) |
| API pública | 23/12 12h | ❌ não publicada |
| App ponta a ponta publicado | 23/12 18h | ❌ funciona só localmente |
| Congelamento de código | 26/12 22h | ⚠️ código novo instalado às 22h30 |
| Envio no AVA | 27/12 14h (limite 18h) | — |

## 🔴 Urgente agora
1. Publicar API e front e trocar a URL em `web/src/environments/environment.ts`.
2. Levar as evidências de `evidencias/` e os números de `ml/RESULTADOS.md` para o PDF.
3. Vídeo de backup da demo (R5).
