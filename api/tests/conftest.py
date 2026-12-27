import io
import sys
from pathlib import Path

import numpy as np
import pytest
from PIL import Image

BACKEND = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND))
sys.path.insert(0, str(BACKEND / "scripts"))


def make_image_bytes(fmt: str = "JPEG", size=(400, 300), seed: int = 0, textured: bool = True) -> bytes:
    rng = np.random.default_rng(seed)
    if textured:  # textura com detalhe suficiente para não ser marcada como borrada
        arr = rng.integers(40, 220, size=(size[1], size[0], 3), dtype=np.uint8)
    else:
        arr = np.full((size[1], size[0], 3), 128, dtype=np.uint8)
    buf = io.BytesIO()
    Image.fromarray(arr).save(buf, format=fmt)
    return buf.getvalue()


@pytest.fixture
def jpeg_bytes():
    return make_image_bytes()


def build_client(monkeypatch, tmp_path, model_path=None, meta_path=None, knowledge_dir=None, policy="dummy"):
    monkeypatch.setenv("MODEL_PATH", str(model_path or tmp_path / "nao_existe.onnx"))
    monkeypatch.setenv("MODEL_META_PATH", str(meta_path or tmp_path / "nao_existe.json"))
    monkeypatch.setenv("MISSING_MODEL_POLICY", policy)
    monkeypatch.setenv("LLM_PROVIDER", "none")
    monkeypatch.setenv("RETRIEVER_BACKEND", "lexical")
    if knowledge_dir is not None:
        monkeypatch.setenv("KNOWLEDGE_DIR", str(knowledge_dir))
    from fastapi.testclient import TestClient

    from app.main import app

    return TestClient(app)


DEMO_EMAIL, DEMO_SENHA = "demo@example.com", "senha-de-teste"


def usar_banco_de_teste(monkeypatch, tmp_path):
    """Banco vazio e conta de demonstração conhecida, sem depender do ambiente de quem roda os testes."""
    monkeypatch.setenv("OCORRENCIAS_DB", str(tmp_path / "oc.db"))
    monkeypatch.delenv("DATABASE_URL", raising=False)
    monkeypatch.setenv("DEMO_EMAIL", DEMO_EMAIL)
    monkeypatch.setenv("DEMO_SENHA", DEMO_SENHA)


def entrar(client, email=DEMO_EMAIL, senha=DEMO_SENHA) -> dict:
    r = client.post("/api/acesso/entrar", json={"email": email, "senha": senha})
    assert r.status_code == 200, r.text
    return {"Authorization": f"Bearer {r.json()['token']}"}
