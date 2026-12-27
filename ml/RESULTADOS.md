# Resultados do modelo

Treino em 22/12/2026. Modelo entregue: semente 42, versão 20261222-1447, 16,1 MB em ONNX. A semente 42 era a padrão antes
de qualquer resultado; não foi escolhida por ser a melhor. Onde aparece "±", é média e desvio padrão de 3 sementes
(42, 1 e 2) sobre a mesma divisão dos dados.

## Resumo

- **No mesmo tipo de foto do treino (Colômbia), o modelo funciona bem:** F1 macro 81,8 ± 2,7% e recall de monilíase 93,2 ± 0,3%.
- **A meta de recall de 95% não foi atingida no teste** (93,1%, IC 95% de 87,6 a 97,2%). O limiar foi escolhido para 95% na validação.
- **Em lugar novo (Peru), ele quase não perde monilíase, mas acusa sadios demais:** recall 98,2 ± 0,4%, com 54,6 ± 3,6% dos sadios acusados.
- **Em lugar novo, ele não separa podridão-parda de monilíase:** 91% dos frutos com podridão-parda do Peru saem como suspeita de monilíase. A podridão-parda ocorre na Bahia, então isso vai gerar alertas falsos.
- **Desempenho na Bahia: desconhecido.** Nenhuma imagem é de lá.

## Dados

3.344 recortes de frutos em 1.013 grupos.

| Classe | Treino | Validação | Teste | Teste externo (Peru), parte final |
|---|---|---|---|---|
| Sadio | 1.161 | 232 | 232 | 989 |
| Monilíase | 1.073 | 215 | 216 | 133 |
| Podridão-parda | 154 | 31 | 30 | 209 |
| Outras doenças (fora das classes) | – | – | – | 152 broca, 78 vassoura-de-bruxa |

Fotos do mesmo fruto ficam no mesmo grupo, e um grupo nunca se divide entre treino e teste. O agrupamento usa a mesma foto,
horário EXIF próximo com mesma câmera e rótulo (até 30 s; 6 s na UNAB) e quase-duplicatas visuais. É uma heurística: as bases não têm
identificador de fruto, e 267 recortes sem horário dependem só da semelhança visual. A janela de 30 s segue o critério de
[Flores et al.](https://github.com/AlexandraMFA/cacao-fpr-pod-level-edge), que mediram nessa mesma base o quanto a divisão aleatória infla o resultado.

Descartados: 39 frutos da classe "m4", que os autores não documentam, 2 repetidos, 1 pequeno demais e 1 com tamanho divergente da anotação.

## Teste interno

Classe mais provável, sem os limiares:

| Classe | Precisão | Recall | F1 | n | F1 em 3 sementes |
|---|---|---|---|---|---|
| Sadio | 88,7% | 90,9% | 89,8% | 232 | 88,1 ± 1,5% |
| Monilíase | 88,3% | 87,0% | 87,6% | 216 | 86,5 ± 1,2% |
| Podridão-parda | 74,1% | 66,7% | 70,2% | 30 | 70,7 ± 6,8% |

Acurácia 87,7% (86,4 ± 1,4%). F1 macro 82,5% (81,8 ± 2,7%). Com só 30 exemplos, os números da podridão-parda são instáveis.

Com a regra de decisão do app (limiar de monilíase 0,26; confiança mínima 0,60):

| Medida | Modelo entregue | IC 95% | 3 sementes |
|---|---|---|---|
| Recall de monilíase | 93,1% | 87,6 a 97,2% | 93,2 ± 0,3% |
| Alarme falso (sadio ou podridão acusado de monilíase) | 19,5% | 13,9 a 26,6% | 19,6 ± 0,2% |
| Monilíase classificada como sadia | 5,6% (12 de 216) | – | 6,0 ± 0,5% |
| Resposta "incerto" | 1,3% | – | 1,3% |

| Estágio | n | Recall | IC 95% | 3 sementes |
|---|---|---|---|---|
| m1, calombos (inicial) | 64 | 84,4% | 69,3 a 95,2% | 84,4 ± 3,1% |
| m2, mancha marrom | 60 | 98,3% | 93,9 a 100% | 98,3 ± 1,7% |
| m3, esporos | 72 | 100% | – | 100% |
| UNAB, sem estágio informado | 20 | 80,0% | 61,1 a 100% | – |

O estágio que mais interessa à vigilância precoce é o mais difícil. A infecção ainda sem sintoma não aparece em foto.
O IC é por reamostragem de grupos de fotos.

**Calibração:** temperatura 0,780. O erro de calibração (ECE) caiu de 0,056 para 0,036 na validação, mas subiu de 0,039 para 0,043 no teste. Ou seja, o ajuste não trouxe ganho fora da validação.

## Teste externo (Peru)

A foto inteira passa pelo modelo, como no app. Só entram fotos de um fruto. A base foi dividida por data de captura: uma parte
ajudou a escolher a receita de treino; a **parte final** (1.561 fotos) não participou das escolhas.

| Medida | Modelo entregue | IC 95% | 3 sementes |
|---|---|---|---|
| AUC, monilíase × sadio | 0,969 | – | 0,972 ± 0,003 |
| Recall de monilíase | 98,5% | 96,2 a 100% | 98,2 ± 0,4% |
| Sadios acusados de monilíase | 57,8% | 54,7 a 60,9% | 54,6 ± 3,6% |
| Podridão-parda acusada de monilíase | 91,4% | – | 91,5 ± 0,3% |
| F1 macro | 41,6% | – | 43,7 ± 2,2% |

Broca (*Carmenta*) e vassoura-de-bruxa saem como suspeita de monilíase em 87,5% e 97,4% dos casos. Na prática, em lugar novo o
modelo sinaliza "fruto alterado", e não "monilíase" especificamente. A base não informa o estágio, então o recall alto não prova bom
desempenho em casos iniciais. O IC trata as fotos como independentes e por isso é otimista.

### Limiar: sensibilidade × alarme falso

Modelo entregue:

| Limiar | Recall (Colômbia) | Recall m1 | Sadios acusados (Colômbia) | Recall (Peru) | Sadios acusados (Peru) |
|---|---|---|---|---|---|
| **0,26 (em uso)** | 93% | 84% | 17% | 98% | 58% |
| 0,50 | 87% | 75% | 8% | 98% | 38% |
| 0,72 (ajuste local) | 78% | 52% | 6% | 97% | 22% |

O ajuste local usou só frutos sadios da outra parte do Peru, mirando 10% de alarme falso, e chegou a 22% na parte final. Ele
reduz o problema, não elimina, e custa sensibilidade no estágio inicial. Como a monilíase está ausente da Bahia, fotos de frutos
sadios são o que se pode coletar lá; `calibrar_limiar.py` faz esse ajuste.

## Imagens fora do escopo

Em 222 recortes sem fruto (folha, tronco, chão), o modelo respondeu "incerto" em 11,3% e acusou monilíase em 37,8%. Ele não
reconhece que a foto não é de cacau. Hoje isso depende de o usuário enquadrar o fruto.

## Como a receita foi escolhida

| Versão | F1 macro (teste interno) | AUC no Peru (parte final) | Sadios acusados no Peru (parte final) |
|---|---|---|---|
| 1: EfficientNet-B0, ajuste fino longo (3 + 12 épocas) | 71% | 0,744 | 78% |
| 2 (entregue): pesos Noisy Student, cabeça linear + 4 épocas suaves | 82,5% | 0,969 | 58% |

A versão 2 foi escolhida pela validação e pela parte de decisão do Peru. O resultado da versão 1 no teste interno e na base
inteira do Peru já era conhecido e motivou a busca por outra receita. Também foram comparadas seis redes congeladas e a
entrada de 288 px, interrompida após uma época por não mostrar ganho e custar o dobro.

## Explicabilidade

`evidencias/modelo/gradcam_exemplos.png` traz 8 exemplos sorteados. Em parte deles o mapa cai sobre a lesão. No acerto de estágio
inicial ele cai no fundo, sinal de que o modelo ainda pode usar o ambiente como atalho.

## Defeitos corrigidos no script anterior

1. O rótulo vinha da pasta da foto. Há fotos com frutos em estados diferentes, e 80 frutos doentes entrariam como sadios.
2. A classe "Fitoftora" da UNAB não era reconhecida, e a única fonte de podridão-parda seria descartada sem aviso.
3. O horário era lido do nome do arquivo, que em parte da base é o da exportação. 220 fotos de sadios virariam um só grupo.
4. O corte central removia as pontas do fruto, no treino e na API.
5. As caixas valem para a foto girada pelo EXIF, mas o recorte usava a foto sem girar.

## Referências do modelo

Pesos iniciais: [tf_efficientnet_b0.ns_jft_in1k](https://huggingface.co/timm/tf_efficientnet_b0.ns_jft_in1k), Apache-2.0
(Tan e Le, 2019; Xie et al., 2019).
