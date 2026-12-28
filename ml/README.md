# Modelo de triagem: dados, treino e avaliação

| Arquivo | Função |
|---|---|
| `train_colab.py` | Prepara os dados, treina, calibra, escolhe limiares, avalia e exporta o ONNX |
| `calibrar_limiar.py` | Ajusta o limiar de monilíase a um lugar novo com fotos de frutos sadios |
| `RESULTADOS.md` | Números, limitações e decisões de avaliação |
| `MODEL_CARD.md` | Ficha do modelo entregue |
| `resultados/` | Métricas brutas das 3 sementes e divisão treino/validação/teste |

As figuras estão em `evidencias/modelo/`. O modelo usado pela API está em `api/models/`.

## Bases de imagens

| Base | Papel | Licença | Origem |
|---|---|---|---|
| [CocoaMoniliaDataSet](https://zenodo.org/records/17716661) | treino, validação e teste | CC BY 4.0 | Colômbia |
| [Cocoa Diseases (YOLOv4), UNAB](https://www.kaggle.com/datasets/serranosebas/enfermedades-cacao-yolov4) | treino, validação e teste; única fonte de podridão-parda | ODbL | Colômbia |
| [Cocoa Diseases Localization](https://www.kaggle.com/datasets/bryandarquea/cocoa-diseases) | somente teste externo | CC BY-NC-SA 4.0 | Peru |

A base do Peru não entra no treino por dois motivos: serve de prova em lugar novo e a licença proíbe uso comercial.
A base Mendeley ykbtpsyfv9, prevista antes para esse papel, exige verificação antirrobô no download e não foi usada.
As imagens não são redistribuídas neste projeto.

## Como repetir o treino

Baixe os três zips nas páginas acima e, na raiz do projeto:

```
pip install -r ml/requirements.txt
python ml/train_colab.py --cocoa-zip CocoaMoniliaDataSet.zip --yolo-zip unab.zip --external-zip peru.zip \
    --data-root dados --out saida_semente_42 --seed 42 --monilia-threshold 0.35
```

Para outra semente com a mesma divisão, acrescente `--reuse-crops --seed 1` e mude `--out`. Cada semente levou cerca de
15 a 20 minutos de treino em CPU de 4 núcleos, sem GPU, mais a avaliação. Depois, copie `cacau_classifier.onnx` e `model_meta.json` para `api/models/`.

`api/app/inference.py` e o modelo andam juntos: o modelo exige o enquadramento `pad_square`, que a versão antiga não tem.

O treino usa os recortes dos frutos e também as fotos inteiras com um só fruto. O limiar 0,35 foi fixado a partir da validação com
foto inteira; sem `--monilia-threshold`, o script aplica a regra de 95% de recall. O modelo entregue foi treinado com cópias de
256 px das imagens e passou por este script com `--checkpoint`, que refaz calibração, avaliação e exportação. Repetir o treino gera
um modelo parecido, não idêntico.
