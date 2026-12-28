# Resultados do modelo

Treino em 28/12/2026. Modelo entregue: semente 42, versão 20261228-1506, 16,1 MB em ONNX. A semente 42 era a padrão antes
de qualquer resultado; não foi escolhida por ser a melhor. Onde aparece "±", é média e desvio padrão de 3 sementes
(42, 1 e 2) sobre a mesma divisão dos dados. Substitui a versão 20261222-1447, comparada na próxima seção.

## Resumo

- **O alarme falso com foto inteira caiu de 40,9% para 29,5% dos frutos sadios da Colômbia**, sem perda de recall no teste (97,0%).
- **Ainda é um alarme falso alto:** perto de 3 em cada 10 frutos sadios são acusados, em fotos parecidas com as do treino.
- **Em lugar novo (Peru), ele acusa metade dos sadios:** 51,1%, contra 57,8% antes. O recall de monilíase é de 99,2%.
- **Em lugar novo, ele não separa podridão-parda de monilíase:** 93% dos frutos com podridão-parda do Peru saem como suspeita de monilíase. A podridão-parda ocorre na Bahia, então isso vai gerar alertas falsos.
- **Desempenho na Bahia: desconhecido.** Nenhuma imagem é de lá.

## O que mudou em relação à versão de 22/12

A versão anterior aprendeu só com recortes ao redor do fruto, mas o app recebe a foto inteira. A nova aprendeu com os mesmos recortes e
mais 1.210 fotos inteiras da parte de treino. O resto da receita é igual. A temperatura e o limiar passaram a ser definidos com as fotos
inteiras da validação.

Mesmas fotos de teste nas duas colunas:

| Medida | Versão de 22/12 (limiar 0,26) | Versão de 28/12 (limiar 0,35) |
|---|---|---|
| Foto inteira: sadios acusados (n = 88) | 40,9% (36) | **29,5% (26)** |
| Foto inteira: recall de monilíase (n = 169) | 96,4% (163) | 97,0% (164) |
| Foto inteira: recall do estágio inicial (n = 53) | 88,7% (47) | 90,6% (48) |
| Recortes: recall de monilíase | 93,1% | 93,5% |
| Recortes: F1 macro | 82,5% | 80,3% |
| Peru: sadios acusados (n = 989) | 57,8% | 51,1% |
| Peru: recall de monilíase (n = 133) | 98,5% | 99,2% |
| Peru: podridão-parda acusada de monilíase (n = 209) | 91,4% | 93,3% |

A queda no alarme falso é de 11,4 pontos (IC 95% de 3,9 a 19,2). Parte dela vem do limiar mais alto: com 0,26, a versão nova acusaria
35,2% dos sadios, e a diferença para a antiga não seria conclusiva; com 0,35, a antiga acusaria 34,1%.
O F1 macro nos recortes caiu 2,2 pontos: sem os limiares, a versão nova acerta mais frutos com monilíase (196 contra 188 de 216) e menos
sadios (198 contra 211 de 232).

## Dados

3.344 recortes de frutos em 1.013 grupos.

| Classe | Treino | Validação | Teste | Teste externo (Peru), parte final |
|---|---|---|---|---|
| Sadio | 1.161 | 232 | 232 | 989 |
| Monilíase | 1.073 | 215 | 216 | 133 |
| Podridão-parda | 154 | 31 | 30 | 209 |
| Outras doenças (fora das classes) | – | – | – | 152 broca, 78 vassoura-de-bruxa |

Fotos inteiras do CocoaMoniliaDataSet com um só fruto anotado, cada uma na mesma parte do seu recorte:

| Rótulo | Treino | Validação | Teste |
|---|---|---|---|
| Sadio | 400 | 87 | 88 |
| Monilíase (m1, m2, m3) | 810 | 159 | 169 |

Fotos do mesmo fruto ficam no mesmo grupo, e um grupo nunca se divide entre treino e teste. O agrupamento usa a mesma foto,
horário EXIF próximo com mesma câmera e rótulo (até 30 s; 6 s na UNAB) e quase-duplicatas visuais. É uma heurística: as bases não têm
identificador de fruto, e 267 recortes sem horário dependem só da semelhança visual. A janela de 30 s segue o critério de
[Flores et al.](https://github.com/AlexandraMFA/cacao-fpr-pod-level-edge), que mediram nessa mesma base o quanto a divisão aleatória infla o resultado.

Descartados: 39 frutos da classe "m4", que os autores não documentam, 2 repetidos, 1 pequeno demais e 1 com tamanho divergente da anotação.

## Foto inteira, como no app (Colômbia)

É a medida mais próxima do uso real. A UNAB fica fora porque suas fotos costumam ter vários frutos.

| Medida (limiar 0,35) | n | Modelo entregue | IC 95% | 3 sementes |
|---|---|---|---|---|
| Sadios acusados de monilíase | 88 | 29,5% | 18,6 a 46,2% | 26,9 ± 2,9% |
| Recall de monilíase | 169 | 97,0% | 93,3 a 99,4% | 96,6 ± 0,7% |
| Recall do estágio inicial (m1) | 53 | 90,6% | 79,5 a 98,3% | 89,9 ± 1,1% |
| Recall com mancha marrom (m2) | 51 | 100% | – | 99,3 ± 1,1% |
| Recall com esporos (m3) | 65 | 100% | – | 100% |

O IC é por reamostragem de grupos de fotos. Os 88 sadios vêm de poucos grupos, por isso o intervalo é largo.

## Teste interno, com recortes

Classe mais provável, sem os limiares:

| Classe | Precisão | Recall | F1 | n | F1 em 3 sementes |
|---|---|---|---|---|---|
| Sadio | 90,8% | 85,3% | 88,0% | 232 | 88,2 ± 0,8% |
| Monilíase | 84,5% | 90,7% | 87,5% | 216 | 87,4 ± 0,2% |
| Podridão-parda | 67,9% | 63,3% | 65,5% | 30 | 64,9 ± 1,1% |

Acurácia 86,4% (86,3 ± 0,3%). F1 macro 80,3% (80,2 ± 0,2%). Com só 30 exemplos, os números da podridão-parda são instáveis.

Com a regra de decisão do app (limiar de monilíase 0,35; confiança mínima 0,60):

| Medida | Modelo entregue | IC 95% | 3 sementes |
|---|---|---|---|
| Recall de monilíase | 93,5% | 87,8 a 97,4% | 92,7 ± 1,0% |
| Alarme falso (sadio ou podridão acusado de monilíase) | 17,6% | 11,8 a 25,4% | 16,3 ± 2,2% |
| Monilíase classificada como sadia | 5,1% (11 de 216) | – | 5,2 ± 0,3% |
| Resposta "incerto" | 3,8% | – | 4,2 ± 0,7% |

| Estágio | n | Recall | IC 95% | 3 sementes |
|---|---|---|---|---|
| m1, calombos (inicial) | 64 | 85,9% | 70,6 a 97,0% | 83,3 ± 3,3% |
| m2, mancha marrom | 60 | 98,3% | 93,9 a 100% | 98,3% |
| m3, esporos | 72 | 100% | – | 100% |
| UNAB, sem estágio informado | 20 | 80,0% | 60,8 a 94,1% | 80,0% |

O estágio que mais interessa à vigilância precoce é o mais difícil. A infecção ainda sem sintoma não aparece em foto.

**Calibração:** temperatura 1,023, quase neutra. O erro de calibração (ECE) foi de 0,032 para 0,027 na validação e de 0,039 para 0,040
no teste. O ajuste praticamente não muda o resultado.

## Teste externo (Peru)

A foto inteira passa pelo modelo, como no app. Só entram fotos de um fruto. A base foi dividida por data de captura: uma parte
ajudou a escolher a receita de treino em 22/12; a **parte final** (1.561 fotos) não participou das escolhas. A mudança de 28/12 foi
decidida só pela validação da Colômbia.

| Medida | Modelo entregue | IC 95% | 3 sementes |
|---|---|---|---|
| AUC, monilíase × sadio | 0,979 | – | 0,973 ± 0,006 |
| Recall de monilíase | 99,2% | 97,7 a 100% | 98,7 ± 0,4% |
| Sadios acusados de monilíase | 51,1% | 47,7 a 54,4% | 50,4 ± 1,2% |
| Podridão-parda acusada de monilíase | 93,3% | – | 88,0 ± 5,8% |
| F1 macro | 37,2% | – | 39,7 ± 2,3% |

Broca (*Carmenta*) e vassoura-de-bruxa saem como suspeita de monilíase em 85,5% e 97,4% dos casos. Na prática, em lugar novo o
modelo sinaliza "fruto alterado", e não "monilíase" especificamente. A base não informa o estágio, então o recall alto não prova bom
desempenho em casos iniciais. O IC trata as fotos como independentes e por isso é otimista.

## Limiar: sensibilidade × alarme falso

Modelo entregue, sempre com foto inteira:

| Limiar | Recall (Colômbia) | Recall m1 | Sadios acusados (Colômbia) | Recall (Peru) | Sadios acusados (Peru) |
|---|---|---|---|---|---|
| 0,26 | 97% | 91% | 35% | 100% | 61% |
| **0,35 (em uso)** | 97% | 91% | 30% | 99% | 51% |
| 0,50 | 96% | 91% | 22% | 98% | 37% |
| 0,74 (ajuste local) | 86% | 72% | 13% | 98% | 19% |

O limiar 0,35 foi fixado na validação, antes de abrir o teste: 155 de 159 doentes reconhecidos e 34,5% dos sadios acusados. Com 0,50,
a validação reconhece 152 de 159 e acusa 24,1%. Na vigilância precoce, deixar passar um caso custa mais que um alerta falso.

O ajuste local usou só frutos sadios da outra parte do Peru, mirando 10% de alarme falso, e chegou a 19% na parte final. Ele
reduz o problema, não elimina, e custa sensibilidade no estágio inicial. Como a monilíase está ausente da Bahia, fotos de frutos
sadios são o que se pode coletar lá; `calibrar_limiar.py` faz esse ajuste.

## Imagens fora do escopo

Em 222 recortes sem fruto (folha, tronco, chão), o modelo respondeu "incerto" em 19,8% e acusou monilíase em 36,0% (44,4 ± 8,8% em 3
sementes). Ele não reconhece que a foto não é de cacau. Hoje isso depende de o usuário enquadrar o fruto.

## Como a receita foi escolhida

| Versão | F1 macro (teste interno) | AUC no Peru (parte final) | Sadios acusados: foto inteira, Colômbia | Sadios acusados: Peru |
|---|---|---|---|---|
| 1: EfficientNet-B0, ajuste fino longo (3 + 12 épocas) | 71% | 0,744 | não medido | 78% |
| 2 (22/12): pesos Noisy Student, cabeça linear + 4 épocas suaves, só recortes | 82,5% | 0,969 | 40,9% | 57,8% |
| 3 (28/12, entregue): receita 2 com fotos inteiras no treino, limiar 0,35 | 80,3% | 0,979 | 29,5% | 51,1% |

Na validação de 28/12 também foram comparados a versão 2 com aproximações da foto, a média de três modelos e um treino com variação de
cor e de recorte mais forte. A média de três modelos treinados com a receita 3 não superou um só, e a variação mais forte foi pior.
O teste interno já tinha sido usado para medir a versão 2, e o alarme falso medido nele motivou esta versão. A escolha entre as
alternativas usou só a validação.

## Explicabilidade

`evidencias/modelo/gradcam_exemplos.png` traz 8 exemplos sorteados. Na maior parte dos acertos em frutos doentes o mapa cai sobre a
lesão. No alarme falso do exemplo ele cai no fundo, sinal de que o modelo ainda pode usar o ambiente como atalho.

## Defeitos corrigidos no primeiro script

1. O rótulo vinha da pasta da foto. Há fotos com frutos em estados diferentes, e 80 frutos doentes entrariam como sadios.
2. A classe "Fitoftora" da UNAB não era reconhecida, e a única fonte de podridão-parda seria descartada sem aviso.
3. O horário era lido do nome do arquivo, que em parte da base é o da exportação. 220 fotos de sadios virariam um só grupo.
4. O corte central removia as pontas do fruto, no treino e na API.
5. As caixas valem para a foto girada pelo EXIF, mas o recorte usava a foto sem girar.

## Referências do modelo

Pesos iniciais: [tf_efficientnet_b0.ns_jft_in1k](https://huggingface.co/timm/tf_efficientnet_b0.ns_jft_in1k), Apache-2.0
(Tan e Le, 2019; Xie et al., 2019).
