# Arquitetura e regras de organização

Documento normativo do projeto. Vale para qualquer pessoa ou ferramenta que
trabalhe nesta pasta. Em caso de conflito com um pedido pontual, perguntar à
autora antes de contrariar o que está aqui.

## Posicionamento

Sistema de vigilância precoce da monilíase (Moniliophthora roreri) em cultivo de
cacau. Usuário principal: o técnico de campo. O produto não é um aplicativo de
diagnóstico por foto. O mapa de ocorrências, em versão simples, é requisito
obrigatório. A comparação do classificador com um modelo de linguagem está fora
do escopo desta entrega e consta como evolução futura.

## Estrutura alvo

```
projeto-cacau/
  api/          backend FastAPI
  web/          front Angular
  ml/           dados, treino e avaliação do modelo
  docs/
    estudos/    pesquisa de base
    qg/         painel, backlog, decisões, riscos
    pdf/        documento da entrega
  evidencias/   capturas de tela e relatórios
  _origem/      arquivos de origem e material de apoio, fora do versionamento
  README.md     instruções de execução
  ARQUITETURA.md
```

Arquivos de configuração de ferramentas de desenvolvimento ficam em `_origem/`
ou listados no `.gitignore`, fora do conjunto entregue.

## Regras

1. Nenhuma pasta ou arquivo solto na raiz além dos listados acima.
2. Nenhum arquivo duplicado em dois lugares. Havendo necessidade de referência,
   citar o caminho no texto.
3. O README da raiz explica, do zero, como subir o backend e o front, com os
   comandos exatos e as variáveis de ambiente necessárias.
4. Nenhum resultado de modelo estimado ou presumido. Enquanto o modelo treinado
   não entra, o backend opera com modelo de teste e isso fica explícito na
   interface e na documentação.
5. Nenhum comando de versionamento é executado automaticamente: sem commit, sem
   push, sem criação de repositório. A autora versiona por conta própria. A
   criação do arquivo .gitignore é permitida.
6. Mudança de arquitetura, de escopo ou de nomenclatura de pastas exige consulta
   prévia à autora.
7. Toda decisão de projeto é registrada em docs/qg/DECISOES.md, com data e
   justificativa.
8. Comentários, docstrings e textos de documentação em português, no registro
   técnico, sem redundância.
