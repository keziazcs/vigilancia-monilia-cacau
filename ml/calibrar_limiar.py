"""Ajusta o limiar de monilíase a um lugar novo usando SOMENTE fotos de frutos sadios desse lugar.

Por que existe: o modelo ordena bem os frutos em lugares novos, mas a escala das probabilidades muda (outra câmera, outra
variedade, outra luz) e o limiar escolhido na Colômbia passa a acusar sadios demais. Na Bahia a monilíase está ausente,
então fotos de frutos sadios conferidos por técnico são justamente o que dá para coletar.

Uso (na raiz do projeto):
    python ml/calibrar_limiar.py --fotos pasta_de_sadios --alarme-falso 0.10            # só mostra o resultado
    python ml/calibrar_limiar.py --fotos pasta_de_sadios --alarme-falso 0.10 --gravar   # atualiza model_meta.json

ATENÇÃO: subir o limiar reduz o recall, sobretudo do estágio inicial (m1). O script não mede essa perda, porque só vê
sadios. Consulte ml/RESULTADOS.md antes de gravar.
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

import numpy as np

RAIZ = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(RAIZ / "api"))

from app.imaging import load_image  # noqa: E402
from app.inference import OnnxClassifier, load_meta, preprocess, softmax  # noqa: E402

MIN_FOTOS = 50


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--fotos", type=Path, required=True)
    ap.add_argument("--alarme-falso", type=float, default=0.10, help="fração de sadios que se aceita acusar")
    ap.add_argument("--modelo", type=Path, default=RAIZ / "api" / "models")
    ap.add_argument("--gravar", action="store_true")
    a = ap.parse_args()

    meta_path = a.modelo / "model_meta.json"
    meta = load_meta(meta_path)
    clf = OnnxClassifier(a.modelo / "cacau_classifier.onnx", meta)
    i_mon = meta["classes"].index(meta["monilia_class"])
    fotos = sorted(p for p in a.fotos.rglob("*") if p.suffix.lower() in {".jpg", ".jpeg", ".png", ".webp"})
    if len(fotos) < MIN_FOTOS:
        sys.exit(f"Só {len(fotos)} fotos. Use pelo menos {MIN_FOTOS} (de preferência 100 ou mais, de frutos e dias diferentes).")
    p = np.array([softmax(clf.logits(preprocess(load_image(f.read_bytes(), None, 40_000_000, 128), meta))[0],
                          meta["temperature"])[i_mon] for f in fotos])
    novo = float(np.quantile(p, 1 - a.alarme_falso))
    atual = float(meta["threshold_monilia"])
    print(f"{len(p)} fotos de sadios")
    print(f"limiar atual {atual:.2f}: acusa {np.mean(p >= atual):.0%} dos sadios")
    print(f"limiar local {novo:.2f}: acusa {np.mean(p >= novo):.0%} dos sadios")
    if a.gravar:
        meta["threshold_monilia_original"] = meta.get("threshold_monilia_original", atual)
        meta["threshold_monilia"] = round(novo, 3)
        meta_path.write_text(json.dumps(meta, indent=2, ensure_ascii=False), encoding="utf-8")
        print("model_meta.json atualizado; reinicie a API.")


if __name__ == "__main__":
    main()
