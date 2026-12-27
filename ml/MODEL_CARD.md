# Model card — Triagem do fruto do cacau (20261222-1447)

**Uso pretendido:** triagem por foto de UM fruto de cacau, centralizado, para priorizar inspeção técnica.
**Não é laudo.** Suspeita de monilíase deve ser comunicada à Adab; só análise oficial confirma.
**Fora de escopo:** folhas, ramos, vassoura-de-bruxa, outras doenças, fotos de vários frutos, fotos noturnas/flash.

## Dados
| fonte | classe | recortes |
|---|---|---|
| cocoamonilia | monilia | 1366 |
| cocoamonilia | sadio | 753 |
| yolov4_unab | monilia | 138 |
| yolov4_unab | podridao_parda | 215 |
| yolov4_unab | sadio | 872 |

- CocoaMoniliaDataSet — Alvarado et al., Data in Brief 64 (2026) 112447, doi:10.1016/j.dib.2025.112447; Zenodo 10.5281/zenodo.17716661; CC BY 4.0.
- Cocoa Diseases (YOLOv4), Serrano & Torres, UNAB 2020, Kaggle serranosebas/enfermedades-cacao-yolov4, ODbL.
- **Todas as imagens de treino são da Colômbia; nenhuma é da Bahia.** Desempenho em campo baiano é desconhecido.

Split por grupos (mesma foto, mesma câmera e rótulo com intervalo EXIF ≤ 30s (UNAB: ≤ 6s), quase-duplicatas dHash ≤ 6 bits):
treino 2388 / val 478 / teste 478; 1013 grupos.

## Modelo
tf_efficientnet_b0.ns_jft_in1k (timm, pré-treino ImageNet=True), entrada 224px, classificador linear + ajuste fino de 4 épocas (lr 0.0001), BatchNorm congelada, semente 42,
calibração por temperatura T=0.780 (ECE teste 0.039 → 0.043).

## Política de decisão (limiares escolhidos na validação)
1. p(monilia) ≥ **0.26** → suspeita de monilíase (alvo de recall na validação: 0.95)
2. senão, confiança máxima < **0.60** → incerto (pedir nova foto)
3. senão → classe mais provável

## Resultados no teste (separado; não usado para escolher nada)
| classe | precisão | recall | F1 | n |
|---|---|---|---|---|
| sadio | 0.887 | 0.909 | 0.898 | 232 |
| monilia | 0.883 | 0.870 | 0.876 | 216 |
| podridao_parda | 0.741 | 0.667 | 0.702 | 30 |

F1 macro (argmax): 0.825 · acurácia: 0.877

**Com a política:** recall monilia 0.931 · falso alarme de monilia 0.195 ·
abstenção 0.013 · acurácia nos aceitos 0.854 · monilia classificada como sadio 0.056

Recall por estágio: {"m1": {"n": 64, "recall_politica": 0.84375, "ic95": [0.6934890891840608, 0.9516129032258065]}, "m2": {"n": 60, "recall_politica": 0.9833333333333333, "ic95": [0.9387436224489797, 1.0]}, "m3": {"n": 72, "recall_politica": 1.0, "ic95": [1.0, 1.0]}, "monilia": {"n": 20, "recall_politica": 0.8, "ic95": [0.6110507246376812, 1.0]}}

**Teste externo (Peru, fora do treino; CC BY-NC-SA 4.0, só avaliação; a parte _final não participou das escolhas):** {"foto_inteira_final": {"n": 1561, "f1_macro_argmax": 0.41599079379287146, "ece": 0.24895793217451925, "auroc_monilia": 0.9415755582612625, "recall_monilia_politica": 0.9849624060150376, "recall_monilia_ic95": [0.9624060150375939, 1.0], "monilia_vira_sadio": 0.015037593984962405, "falso_alarme_monilia": 0.6368948247078464, "falso_alarme_em_sadios": 0.5783619817997978, "falso_alarme_em_sadios_ic95": [0.5470171890798786, 0.608720930232558], "auroc_monilia_vs_sadio": 0.9694230520689995, "taxa_abstencao": 0.0067618332081141996, "por_classe": {"monilia": {"n": 133, "sadio": 0.015, "monilia": 0.985, "podridao_parda": 0.0, "incerto": 0.0}, "outra: broca (Carmenta)": {"n": 152, "sadio": 0.1118, "monilia": 0.875, "podridao_parda": 0.0, "incerto": 0.0132}, "outra: vassoura-de-bruxa": {"n": 78, "sadio": 0.0256, "monilia": 0.9744, "podridao_parda": 0.0, "incerto": 0.0}, "podridao_parda": {"n": 209, "sadio": 0.0383, "monilia": 0.9139, "podridao_parda": 0.0383, "incerto": 0.0096}, "sadio": {"n": 989, "sadio": 0.4125, "monilia": 0.5784, "podridao_parda": 0.002, "incerto": 0.0071}}}, "recorte_do_fruto_final": {"n": 1561, "f1_macro_argmax": 0.42994123541970003, "ece": 0.25072884306613885, "auroc_monilia": 0.9506539721591123, "recall_monilia_politica": 0.9849624060150376, "recall_monilia_ic95": [0.9624060150375939, 1.0], "monilia_vira_sadio": 0.015037593984962405, "falso_alarme_monilia": 0.5909849749582637, "falso_alarme_em_sadios": 0.5399393326592518, "falso_alarme_em_sadios_ic95": [0.5085945399393327, 0.5712841253791708], "auroc_monilia_vs_sadio": 0.9732926857082038, "taxa_abstencao": 0.012021036814425245, "por_classe": {"monilia": {"n": 133, "sadio": 0.015, "monilia": 0.985, "podridao_parda": 0.0, "incerto": 0.0}, "outra: broca (Carmenta)": {"n": 152, "sadio": 0.1711, "monilia": 0.7895, "podridao_parda": 0.0066, "incerto": 0.0329}, "outra: vassoura-de-bruxa": {"n": 78, "sadio": 0.0256, "monilia": 0.9744, "podridao_parda": 0.0, "incerto": 0.0}, "podridao_parda": {"n": 209, "sadio": 0.0622, "monilia": 0.8325, "podridao_parda": 0.0766, "incerto": 0.0287}, "sadio": {"n": 989, "sadio": 0.4499, "monilia": 0.5399, "podridao_parda": 0.0, "incerto": 0.0101}}}, "foto_inteira_decisao": {"n": 1399, "f1_macro_argmax": 0.5538023174764103, "ece": 0.08948980444519163, "auroc_monilia": 0.9571390511887701, "recall_monilia_politica": 0.9840425531914894, "recall_monilia_ic95": [0.9627659574468085, 1.0], "monilia_vira_sadio": 0.005319148936170213, "falso_alarme_monilia": 0.385146804835924, "falso_alarme_em_sadios": 0.3390151515151515, "falso_alarme_em_sadios_ic95": [0.3096590909090909, 0.3683712121212121], "auroc_monilia_vs_sadio": 0.9754442698259187, "taxa_abstencao": 0.010401188707280832, "por_classe": {"monilia": {"n": 188, "sadio": 0.0053, "monilia": 0.984, "podridao_parda": 0.0, "incerto": 0.0106}, "outra: broca (Carmenta)": {"n": 35, "sadio": 0.0571, "monilia": 0.9429, "podridao_parda": 0.0, "incerto": 0.0}, "outra: vassoura-de-bruxa": {"n": 18, "sadio": 0.1111, "monilia": 0.8889, "podridao_parda": 0.0, "incerto": 0.0}, "podridao_parda": {"n": 102, "sadio": 0.0294, "monilia": 0.8627, "podridao_parda": 0.0882, "incerto": 0.0196}, "sadio": {"n": 1056, "sadio": 0.6458, "monilia": 0.339, "podridao_parda": 0.0057, "incerto": 0.0095}}}}

OOD: {"fundo_sem_fruto": {"n": 222, "abstencao": 0.11261261261261261, "falso_alarme_monilia": 0.3783783783783784, "auroc_msp": 0.7613366504579895}}

ONNX: 16.1 MB, paridade 1.4e-06, latência CPU ≈ 4 ms/imagem (máquina de treino).

## Limitações e riscos conhecidos
- Mudança de domínio: variedades, iluminação, câmeras e fundo da Bahia diferem dos dados de treino.
- Podridão-parda tem poucos exemplos e vem de uma única fonte → métricas dessa classe são instáveis.
- Em lugar novo a escala das probabilidades muda: o limiar da Colômbia acusa muitos sadios (ver teste externo e ml/calibrar_limiar.py).
- Estágio inicial (m1, calombos) é visualmente sutil; ver recall por estágio.
- Confusão monilia (mancha marrom, m2) × podridão-parda é esperada; por isso a política favorece "suspeita".
- Não detecta se a foto é de cacau: depende de abstenção por baixa confiança (ver OOD).
