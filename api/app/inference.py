"""Carregamento do classificador (ONNX ou dummy), pré-processamento e política de decisão.

A política de decisão é separada do modelo para poder ser testada isoladamente:
  1) p(monilia) >= limiar_monilia            -> "suspeita_monilia"   (prioriza recall: limiar baixo)
  2) senão, max(p) < limiar_confianca         -> "incerto"            (abstenção)
  3) senão                                    -> classe de maior probabilidade
Os limiares e a temperatura de calibração vêm do model_meta.json gerado no treino.
"""
from __future__ import annotations

import json
import logging
import time
from dataclasses import dataclass
from pathlib import Path
from typing import Protocol

import numpy as np
from PIL import Image

logger = logging.getLogger(__name__)

DEFAULT_META: dict = {
    "model_name": "dummy",
    "version": "0.0.0-dummy",
    "classes": ["sadio", "monilia", "podridao_parda"],
    "monilia_class": "monilia",
    "input_size": 224,
    "resize_shorter": 256,
    "mean": [0.485, 0.456, 0.406],
    "std": [0.229, 0.224, 0.225],
    "temperature": 1.0,
    "threshold_monilia": 0.30,
    "threshold_confidence": 0.60,
}

LABELS_PT = {
    "sadio": "Fruto aparentemente sadio",
    "monilia": "Suspeita de monilíase",
    "suspeita_monilia": "Suspeita de monilíase",
    "podridao_parda": "Sinais compatíveis com podridão-parda",
    "incerto": "Resultado incerto — não foi possível classificar com segurança",
}

ACOES = {
    "suspeita_monilia": (
        "Não retire nem transporte frutos, cascas ou mudas da área. Fotografe o fruto de vários ângulos, "
        "anote a localização e comunique a Adab (Agência Estadual de Defesa Agropecuária da Bahia) "
        "para inspeção oficial. Só a análise laboratorial oficial confirma a doença."
    ),
    "podridao_parda": (
        "Procure orientação técnica (Ceplac, Adab ou assistência técnica local) sobre o manejo da podridão-parda. "
        "Se houver dúvida entre podridão-parda e monilíase, trate como suspeita e comunique a Adab."
    ),
    "sadio": (
        "Nenhum sinal relevante detectado nesta foto. Continue o monitoramento regular; uma foto não "
        "garante que a planta ou o talhão estejam livres de doenças."
    ),
    "incerto": (
        "Tire outra foto com o fruto inteiro, centralizado, bem iluminado (sem flash, sem contraluz) e em foco. "
        "Se a dúvida persistir ou houver sintomas visíveis, procure a assistência técnica ou a Adab."
    ),
}

AVISO_LEGAL = (
    "Triagem automática por imagem, sem valor de laudo. Não substitui inspeção de técnico habilitado "
    "nem diagnóstico laboratorial oficial."
)


def softmax(logits: np.ndarray, temperature: float = 1.0) -> np.ndarray:
    z = np.asarray(logits, dtype=np.float64) / max(float(temperature), 1e-6)
    z = z - z.max(axis=-1, keepdims=True)
    e = np.exp(z)
    return e / e.sum(axis=-1, keepdims=True)


@dataclass
class Decision:
    resultado: str
    motivo: str
    confianca: float
    probabilidades: dict[str, float]


def decide(probs: np.ndarray, meta: dict) -> Decision:
    classes: list[str] = list(meta["classes"])
    mon = meta.get("monilia_class", "monilia")
    t_mon = float(meta["threshold_monilia"])
    t_conf = float(meta["threshold_confidence"])
    p = {c: float(probs[i]) for i, c in enumerate(classes)}
    top_idx = int(np.argmax(probs))
    top_cls, top_p = classes[top_idx], float(probs[top_idx])

    if mon in p and p[mon] >= t_mon:
        return Decision("suspeita_monilia", f"p(monilia)={p[mon]:.2f} >= limiar {t_mon:.2f}", top_p, p)
    if top_p < t_conf:
        return Decision("incerto", f"confiança máxima {top_p:.2f} < limiar {t_conf:.2f}", top_p, p)
    if top_cls == mon:  # só ocorre se limiar_monilia > limiar_confianca (configuração incomum)
        return Decision("suspeita_monilia", "classe mais provável é monilia", top_p, p)
    return Decision(top_cls, "classe mais provável acima do limiar de confiança", top_p, p)


def pad_square(img: Image.Image, mean: list[float]) -> Image.Image:
    """Completa a imagem até um quadrado, sem cortar o fruto. IGUAL a ml/train_colab.py::pad_square."""
    img = img.convert("RGB")
    side = max(img.size)
    out = Image.new("RGB", (side, side), tuple(round(255 * m) for m in mean))
    out.paste(img, ((side - img.width) // 2, (side - img.height) // 2))
    return out


def preprocess(img: Image.Image, meta: dict) -> np.ndarray:
    """Replica o eval_transform do treino. Saída NCHW float32.

    meta["preprocess"] == "pad_square": fruto inteiro num quadrado + Resize (modelo real).
    Sem o campo: Resize(lado menor) + CenterCrop (comportamento antigo, usado pelo modelo dummy).
    """
    size = int(meta["input_size"])
    if meta.get("preprocess") == "pad_square":
        img = pad_square(img, meta["mean"]).resize((size, size), Image.Resampling.BILINEAR)
        return _to_nchw(img, meta)
    shorter = int(meta.get("resize_shorter", round(size * 256 / 224)))
    img = img.convert("RGB")
    w, h = img.size
    # mesmas regras de arredondamento do torchvision: lado maior truncado com int(), offset do crop com round()
    if w <= h:
        new_w, new_h = shorter, int(shorter * h / w)
    else:
        new_w, new_h = int(shorter * w / h), shorter
    img = img.resize((new_w, new_h), Image.Resampling.BILINEAR)
    left, top = int(round((new_w - size) / 2.0)), int(round((new_h - size) / 2.0))
    img = img.crop((left, top, left + size, top + size))
    return _to_nchw(img, meta)


def _to_nchw(img: Image.Image, meta: dict) -> np.ndarray:
    arr = np.asarray(img, dtype=np.float32) / 255.0
    arr = (arr - np.asarray(meta["mean"], dtype=np.float32)) / np.asarray(meta["std"], dtype=np.float32)
    return arr.transpose(2, 0, 1)[None, ...].astype(np.float32)


class Classifier(Protocol):
    meta: dict
    is_dummy: bool

    def logits(self, x: np.ndarray) -> np.ndarray: ...


class DummyClassifier:
    """Modelo fictício: devolve logits iguais; run_triagem força "incerto" quando o modelo é dummy.

    Serve apenas para subir a API e testar o contrato sem o ONNX real. Nunca use em produção.
    """

    is_dummy = True

    def __init__(self, meta: dict | None = None):
        self.meta = dict(meta or DEFAULT_META)

    def logits(self, x: np.ndarray) -> np.ndarray:
        return np.zeros((x.shape[0], len(self.meta["classes"])), dtype=np.float32)


class OnnxClassifier:
    is_dummy = False

    def __init__(self, model_path: Path, meta: dict):
        import onnxruntime as ort

        opts = ort.SessionOptions()
        opts.intra_op_num_threads = 1  # instâncias gratuitas têm ~0,1–1 vCPU
        opts.inter_op_num_threads = 1
        self.session = ort.InferenceSession(str(model_path), sess_options=opts, providers=["CPUExecutionProvider"])
        self.input_name = self.session.get_inputs()[0].name
        self.meta = meta
        n_out = self.session.get_outputs()[0].shape[-1]
        if isinstance(n_out, int) and n_out != len(meta["classes"]):
            raise ValueError(f"ONNX tem {n_out} saídas, mas model_meta.json lista {len(meta['classes'])} classes")

    def logits(self, x: np.ndarray) -> np.ndarray:
        return self.session.run(None, {self.input_name: x})[0]


def load_meta(meta_path: Path) -> dict:
    meta = dict(DEFAULT_META)
    if meta_path.exists():
        meta.update(json.loads(meta_path.read_text(encoding="utf-8")))
    required = ["classes", "input_size", "mean", "std", "threshold_monilia", "threshold_confidence"]
    missing = [k for k in required if k not in meta]
    if missing:
        raise ValueError(f"model_meta.json sem campos obrigatórios: {missing}")
    return meta


def load_classifier(model_path: Path, meta_path: Path, missing_policy: str = "dummy") -> Classifier:
    if model_path.exists():
        meta = load_meta(meta_path)
        if not meta_path.exists():
            logger.warning("model_meta.json não encontrado; usando metadados padrão (verifique classes/limiares!)")
        logger.info("Carregando modelo ONNX %s (versão %s)", model_path, meta.get("version"))
        return OnnxClassifier(model_path, meta)
    if missing_policy == "error":
        raise FileNotFoundError(f"Modelo não encontrado em {model_path} e MISSING_MODEL_POLICY=error")
    logger.warning("Modelo ONNX não encontrado em %s — usando DummyClassifier (somente desenvolvimento)", model_path)
    return DummyClassifier()


def run_triagem(clf: Classifier, img: Image.Image, avisos_qualidade: list[str], qualidade_critica: bool) -> dict:
    t0 = time.perf_counter()
    x = preprocess(img, clf.meta)
    logits = clf.logits(x)[0]
    probs = softmax(logits, float(clf.meta.get("temperature", 1.0)))
    dec = decide(probs, clf.meta)

    resultado, motivo = dec.resultado, dec.motivo
    # Qualidade muito ruim: não arriscamos "sadio"/"podridão"; suspeita de monilíase continua sendo reportada (custo do FN).
    if qualidade_critica and resultado not in ("suspeita_monilia", "incerto"):
        resultado, motivo = "incerto", "qualidade da imagem insuficiente: " + "; ".join(avisos_qualidade)
    if clf.is_dummy:  # modelo fictício nunca emite classe: evita resultado "falso" em demo
        resultado, motivo = "incerto", "modelo de demonstração (dummy) — ONNX real não carregado"

    return {
        "resultado": resultado,
        "rotulo": LABELS_PT[resultado],
        "confianca": round(dec.confianca, 4),
        "probabilidades": {k: round(v, 4) for k, v in dec.probabilidades.items()},
        "motivo": motivo,
        "acao_recomendada": ACOES[resultado if resultado in ACOES else "incerto"],
        "avisos": avisos_qualidade,
        "aviso_legal": AVISO_LEGAL,
        "modelo": {
            "nome": clf.meta.get("model_name", "desconhecido"),
            "versao": clf.meta.get("version", "desconhecida"),
            "dummy": clf.is_dummy,
            "limiar_monilia": clf.meta["threshold_monilia"],
            "limiar_confianca": clf.meta["threshold_confidence"],
        },
        "tempo_ms": round((time.perf_counter() - t0) * 1000, 1),
    }
