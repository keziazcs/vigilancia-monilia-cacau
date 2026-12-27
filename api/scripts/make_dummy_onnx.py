"""Gera um ONNX minúsculo (média global por canal -> camada linear) com a mesma interface do modelo real.

Uso: python scripts/make_dummy_onnx.py --out models/dummy.onnx
Serve para testar o caminho ONNX da API (carregamento, entrada NCHW 224x224, saída = logits por classe)
sem precisar do modelo treinado. As predições NÃO têm significado agronômico.
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path

import numpy as np
import onnx
from onnx import TensorProto, helper, numpy_helper

CLASSES = ["sadio", "monilia", "podridao_parda"]


def build(out: Path, input_size: int = 224, weights: np.ndarray | None = None) -> Path:
    n = len(CLASSES)
    w = weights if weights is not None else np.random.default_rng(0).normal(size=(3, n)).astype(np.float32)
    b = np.zeros(n, dtype=np.float32)
    nodes = [
        helper.make_node("GlobalAveragePool", ["input"], ["gap"]),
        helper.make_node("Flatten", ["gap"], ["flat"], axis=1),
        helper.make_node("Gemm", ["flat", "W", "B"], ["logits"]),
    ]
    graph = helper.make_graph(
        nodes,
        "dummy_cacau",
        [helper.make_tensor_value_info("input", TensorProto.FLOAT, [1, 3, input_size, input_size])],
        [helper.make_tensor_value_info("logits", TensorProto.FLOAT, [1, n])],
        initializer=[numpy_helper.from_array(w.astype(np.float32), "W"), numpy_helper.from_array(b, "B")],
    )
    model = helper.make_model(graph, opset_imports=[helper.make_opsetid("", 17)], producer_name="cacau-dummy")
    model.ir_version = 9  # compatível com onnxruntime >= 1.16
    onnx.checker.check_model(model)
    out.parent.mkdir(parents=True, exist_ok=True)
    onnx.save(model, str(out))
    return out


def write_meta(path: Path, **overrides) -> Path:
    meta = {
        "model_name": "dummy-gap-linear",
        "version": "0.0.1-dummy-onnx",
        "classes": CLASSES,
        "monilia_class": "monilia",
        "input_size": 224,
        "resize_shorter": 256,
        "mean": [0.485, 0.456, 0.406],
        "std": [0.229, 0.224, 0.225],
        "temperature": 1.0,
        "threshold_monilia": 0.30,
        "threshold_confidence": 0.60,
    }
    meta.update(overrides)
    path.write_text(json.dumps(meta, indent=2, ensure_ascii=False), encoding="utf-8")
    return path


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", type=Path, default=Path("models/dummy.onnx"))
    args = ap.parse_args()
    build(args.out)
    write_meta(args.out.with_name("dummy_meta.json"))
    print(f"OK: {args.out} e {args.out.with_name('dummy_meta.json')}")
