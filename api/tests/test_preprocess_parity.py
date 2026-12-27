"""Garante que o pré-processamento da API é igual ao eval_tf do treino (evita 'training-serving skew').
Pulado se torchvision não estiver instalado (a imagem Docker de produção não tem torch)."""
import numpy as np
import pytest
from PIL import Image

T = pytest.importorskip("torchvision.transforms")

from app.inference import DEFAULT_META, preprocess


@pytest.mark.parametrize("size", [(640, 480), (480, 640), (3000, 3000), (300, 257)])
def test_preprocess_igual_ao_treino(size):
    rng = np.random.default_rng(0)
    img = Image.fromarray(rng.integers(0, 255, (size[1], size[0], 3), dtype=np.uint8))
    meta = DEFAULT_META
    eval_tf = T.Compose([
        T.Resize(meta["resize_shorter"], interpolation=T.InterpolationMode.BILINEAR),
        T.CenterCrop(meta["input_size"]),
        T.ToTensor(),
        T.Normalize(meta["mean"], meta["std"]),
    ])
    ref = eval_tf(img).numpy()[None]
    ours = preprocess(img, meta)
    assert ours.shape == ref.shape
    assert np.abs(ours - ref).max() < 1e-5  # mesma biblioteca (Pillow) e mesmas regras de arredondamento


@pytest.mark.parametrize("size", [(640, 480), (480, 640), (3000, 3000), (301, 900)])
def test_pad_square_igual_ao_treino(size):
    """Modo do modelo real: quadrado com o fruto inteiro (ml/train_colab.py::pad_square + Resize)."""
    rng = np.random.default_rng(0)
    img = Image.fromarray(rng.integers(0, 255, (size[1], size[0], 3), dtype=np.uint8))
    meta = {**DEFAULT_META, "preprocess": "pad_square"}
    side = max(size)
    quad = Image.new("RGB", (side, side), tuple(round(255 * m) for m in meta["mean"]))
    quad.paste(img, ((side - size[0]) // 2, (side - size[1]) // 2))
    ref = T.Compose([
        T.Resize((meta["input_size"], meta["input_size"]), interpolation=T.InterpolationMode.BILINEAR),
        T.ToTensor(),
        T.Normalize(meta["mean"], meta["std"]),
    ])(quad).numpy()[None]
    ours = preprocess(img, meta)
    assert ours.shape == ref.shape
    assert np.abs(ours - ref).max() < 1e-5
