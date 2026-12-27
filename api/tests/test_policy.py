import numpy as np
from PIL import Image

from app.inference import DEFAULT_META, decide, preprocess, softmax


def meta(**kw):
    m = dict(DEFAULT_META)
    m.update(kw)
    return m


def test_softmax_temperatura():
    p1 = softmax(np.array([2.0, 0.0, 0.0]))
    p2 = softmax(np.array([2.0, 0.0, 0.0]), temperature=2.0)
    assert np.isclose(p1.sum(), 1) and np.isclose(p2.sum(), 1)
    assert p2[0] < p1[0]  # temperatura > 1 suaviza


def test_monilia_tem_prioridade_mesmo_nao_sendo_top():
    d = decide(np.array([0.60, 0.35, 0.05]), meta(threshold_monilia=0.30))
    assert d.resultado == "suspeita_monilia"


def test_abstencao():
    d = decide(np.array([0.50, 0.10, 0.40]), meta(threshold_monilia=0.30, threshold_confidence=0.60))
    assert d.resultado == "incerto"


def test_classe_confiante():
    assert decide(np.array([0.90, 0.05, 0.05]), meta()).resultado == "sadio"
    assert decide(np.array([0.10, 0.05, 0.85]), meta()).resultado == "podridao_parda"


def test_preprocess_formato_e_normalizacao():
    img = Image.new("RGB", (640, 480), (124, 116, 104))  # ~ média ImageNet
    x = preprocess(img, DEFAULT_META)
    assert x.shape == (1, 3, 224, 224) and x.dtype == np.float32
    assert np.abs(x).max() < 0.05
