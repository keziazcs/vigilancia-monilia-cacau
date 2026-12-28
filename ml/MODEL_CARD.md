# Model card — Triagem do fruto do cacau (20261228-1506)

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
Fotos inteiras de um só fruto, nas mesmas partes: treino 1210 / val 246 / teste 257.

## Modelo
tf_efficientnet_b0.ns_jft_in1k (timm, pré-treino ImageNet=True), entrada 224px, classificador linear + ajuste fino de 4 épocas (lr 0.0001), BatchNorm congelada, semente 42,
calibração por temperatura T=1.023 (ECE teste 0.039 → 0.040).

## Política de decisão (limiares escolhidos na validação)
1. p(monilia) ≥ **0.35** → suspeita de monilíase (fixado a partir da validação com foto inteira)
2. senão, confiança máxima < **0.60** → incerto (pedir nova foto)
3. senão → classe mais provável

## Resultados no teste (separado; não usado para escolher nada)
| classe | precisão | recall | F1 | n |
|---|---|---|---|---|
| sadio | 0.908 | 0.853 | 0.880 | 232 |
| monilia | 0.845 | 0.907 | 0.875 | 216 |
| podridao_parda | 0.679 | 0.633 | 0.655 | 30 |

F1 macro (argmax): 0.803 · acurácia: 0.864

**Com a política:** recall monilia 0.935 · falso alarme de monilia 0.176 ·
abstenção 0.038 · acurácia nos aceitos 0.861 · monilia classificada como sadio 0.051

Recall por estágio: {"m1": {"n": 64, "recall_politica": 0.859375, "ic95": [0.7057352941176471, 0.9696969696969697]}, "m2": {"n": 60, "recall_politica": 0.9833333333333333, "ic95": [0.9387436224489797, 1.0]}, "m3": {"n": 72, "recall_politica": 1.0, "ic95": [1.0, 1.0]}, "monilia": {"n": 20, "recall_politica": 0.8, "ic95": [0.6084782608695652, 0.9411764705882353]}}

**Foto inteira, como no app:** {"sadio": {"n": 88, "acusados_de_monilia": 0.29545454545454547, "ic95": [0.1858338655232187, 0.46156716417910437]}, "monilia": {"n": 169, "acusados_de_monilia": 0.9704142011834319, "ic95": [0.9333333333333333, 0.994475138121547]}, "m1": {"n": 53, "acusados_de_monilia": 0.9056603773584906, "ic95": [0.7948113207547169, 0.9830579096045198]}, "m2": {"n": 51, "acusados_de_monilia": 1.0, "ic95": [1.0, 1.0]}, "m3": {"n": 65, "acusados_de_monilia": 1.0, "ic95": [1.0, 1.0]}}

**Teste externo (Peru, fora do treino; CC BY-NC-SA 4.0, só avaliação; a parte _final não participou das escolhas):** {"foto_inteira_final": {"n": 1561, "f1_macro_argmax": 0.3724021708810931, "ece": 0.2328210486942982, "auroc_monilia": 0.9472115179434396, "recall_monilia_politica": 0.9924812030075187, "recall_monilia_ic95": [0.9774436090225563, 1.0], "monilia_vira_sadio": 0.007518796992481203, "falso_alarme_monilia": 0.5843071786310517, "falso_alarme_em_sadios": 0.5106167846309403, "falso_alarme_em_sadios_ic95": [0.47724974721941354, 0.5439838220424671], "auroc_monilia_vs_sadio": 0.9789488889057831, "taxa_abstencao": 0.01728024042073629, "por_classe": {"monilia": {"n": 133, "sadio": 0.0075, "monilia": 0.9925, "podridao_parda": 0.0, "incerto": 0.0}, "outra: broca (Carmenta)": {"n": 152, "sadio": 0.1316, "monilia": 0.8553, "podridao_parda": 0.0, "incerto": 0.0132}, "outra: vassoura-de-bruxa": {"n": 78, "sadio": 0.0256, "monilia": 0.9744, "podridao_parda": 0.0, "incerto": 0.0}, "podridao_parda": {"n": 209, "sadio": 0.0383, "monilia": 0.933, "podridao_parda": 0.0191, "incerto": 0.0096}, "sadio": {"n": 989, "sadio": 0.4671, "monilia": 0.5106, "podridao_parda": 0.001, "incerto": 0.0212}}}, "recorte_do_fruto_final": {"n": 1561, "f1_macro_argmax": 0.37825540295066706, "ece": 0.24509928351412313, "auroc_monilia": 0.9468663311032172, "recall_monilia_politica": 0.9924812030075187, "recall_monilia_ic95": [0.9774436090225563, 1.0], "monilia_vira_sadio": 0.007518796992481203, "falso_alarme_monilia": 0.5843071786310517, "falso_alarme_em_sadios": 0.5146612740141557, "falso_alarme_em_sadios_ic95": [0.4833164812942366, 0.5460060667340748], "auroc_monilia_vs_sadio": 0.9754213643309487, "taxa_abstencao": 0.039819684447783624, "por_classe": {"monilia": {"n": 133, "sadio": 0.0075, "monilia": 0.9925, "podridao_parda": 0.0, "incerto": 0.0}, "outra: broca (Carmenta)": {"n": 152, "sadio": 0.1447, "monilia": 0.8224, "podridao_parda": 0.0, "incerto": 0.0329}, "outra: vassoura-de-bruxa": {"n": 78, "sadio": 0.0256, "monilia": 0.9615, "podridao_parda": 0.0128, "incerto": 0.0}, "podridao_parda": {"n": 209, "sadio": 0.0335, "monilia": 0.9139, "podridao_parda": 0.0191, "incerto": 0.0335}, "sadio": {"n": 989, "sadio": 0.4287, "monilia": 0.5147, "podridao_parda": 0.0101, "incerto": 0.0465}}}, "foto_inteira_decisao": {"n": 1399, "f1_macro_argmax": 0.49567035253070096, "ece": 0.08252705093390166, "auroc_monilia": 0.9606529967295042, "recall_monilia_politica": 0.9946808510638298, "recall_monilia_ic95": [0.9840425531914894, 1.0], "monilia_vira_sadio": 0.005319148936170213, "falso_alarme_monilia": 0.3903281519861831, "falso_alarme_em_sadios": 0.3371212121212121, "falso_alarme_em_sadios_ic95": [0.3087121212121212, 0.3664772727272727], "auroc_monilia_vs_sadio": 0.9809548275306254, "taxa_abstencao": 0.01263001485884101, "por_classe": {"monilia": {"n": 188, "sadio": 0.0053, "monilia": 0.9947, "podridao_parda": 0.0, "incerto": 0.0}, "outra: broca (Carmenta)": {"n": 35, "sadio": 0.0571, "monilia": 0.9429, "podridao_parda": 0.0, "incerto": 0.0}, "outra: vassoura-de-bruxa": {"n": 18, "sadio": 0.1111, "monilia": 0.8889, "podridao_parda": 0.0, "incerto": 0.0}, "podridao_parda": {"n": 102, "sadio": 0.0196, "monilia": 0.9412, "podridao_parda": 0.0294, "incerto": 0.0098}, "sadio": {"n": 1056, "sadio": 0.6468, "monilia": 0.3371, "podridao_parda": 0.0009, "incerto": 0.0152}}}}

OOD: {"fundo_sem_fruto": {"n": 222, "abstencao": 0.1981981981981982, "falso_alarme_monilia": 0.36036036036036034, "auroc_msp": 0.7886746579215198}}

ONNX: 16.1 MB, paridade 1.4e-06, latência CPU ≈ 25 ms/imagem (máquina de treino).

## Limitações e riscos conhecidos
- Mudança de domínio: variedades, iluminação, câmeras e fundo da Bahia diferem dos dados de treino.
- Podridão-parda tem poucos exemplos e vem de uma única fonte → métricas dessa classe são instáveis.
- Em lugar novo a escala das probabilidades muda: o limiar da Colômbia acusa muitos sadios (ver teste externo e ml/calibrar_limiar.py).
- Estágio inicial (m1, calombos) é visualmente sutil; ver recall por estágio.
- Confusão monilia (mancha marrom, m2) × podridão-parda é esperada; por isso a política favorece "suspeita".
- Não detecta se a foto é de cacau: depende de abstenção por baixa confiança (ver OOD).
