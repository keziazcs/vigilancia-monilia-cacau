import numpy as np
import pytest

from conftest import build_client, make_image_bytes


def test_health_dummy(monkeypatch, tmp_path):
    with build_client(monkeypatch, tmp_path) as client:
        r = client.get("/health")
    assert r.status_code == 200
    body = r.json()
    assert body["status"] == "ok"
    assert body["modelo_dummy"] is True and body["modelo_carregado"] is False
    assert body["classes"] == ["sadio", "monilia", "podridao_parda"]


def test_triagem_dummy_retorna_incerto(monkeypatch, tmp_path, jpeg_bytes):
    with build_client(monkeypatch, tmp_path) as client:
        r = client.post("/api/triagem", files={"imagem": ("fruto.jpg", jpeg_bytes, "image/jpeg")})
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["resultado"] == "incerto"  # probabilidades uniformes 1/3 < limiar de confiança
    assert body["modelo"]["dummy"] is True
    assert abs(sum(body["probabilidades"].values()) - 1) < 1e-3
    assert "laudo" in body["aviso_legal"]


def test_triagem_com_onnx(monkeypatch, tmp_path, jpeg_bytes):
    from make_dummy_onnx import build, write_meta

    model = build(tmp_path / "m.onnx")
    meta = write_meta(tmp_path / "meta.json")
    with build_client(monkeypatch, tmp_path, model_path=model, meta_path=meta) as client:
        h = client.get("/health").json()
        assert h["modelo_carregado"] is True and h["versao_modelo"] == "0.0.1-dummy-onnx"
        r = client.post("/api/triagem", files={"imagem": ("f.png", make_image_bytes("PNG"), "image/png")})
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["resultado"] in {"suspeita_monilia", "sadio", "podridao_parda", "incerto"}
    assert body["modelo"]["dummy"] is False


def test_onnx_monilia_forcada(monkeypatch, tmp_path, jpeg_bytes):
    """Pesos que favorecem fortemente a classe monilia -> resultado deve ser suspeita_monilia."""
    from make_dummy_onnx import build, write_meta

    w = np.zeros((3, 3), dtype=np.float32)
    b_model = build(tmp_path / "m.onnx", weights=w)  # logits iguais
    meta = write_meta(tmp_path / "meta.json", threshold_monilia=0.30)
    with build_client(monkeypatch, tmp_path, model_path=b_model, meta_path=meta) as client:
        r = client.post("/api/triagem", files={"imagem": ("f.jpg", jpeg_bytes, "image/jpeg")})
    # probabilidades 1/3 cada: p(monilia)=0.333 >= 0.30 -> suspeita (limiar conservador)
    assert r.json()["resultado"] == "suspeita_monilia"


def test_rejeita_tipo_nao_suportado(monkeypatch, tmp_path):
    with build_client(monkeypatch, tmp_path) as client:
        r = client.post("/api/triagem", files={"imagem": ("x.txt", b"ola", "text/plain")})
    assert r.status_code == 415


def test_rejeita_conteudo_falso(monkeypatch, tmp_path):
    with build_client(monkeypatch, tmp_path) as client:
        r = client.post("/api/triagem", files={"imagem": ("x.jpg", b"nao sou jpeg" * 100, "image/jpeg")})
    assert r.status_code == 415


def test_rejeita_arquivo_grande(monkeypatch, tmp_path):
    monkeypatch.setenv("MAX_UPLOAD_MB", "0.01")
    big = make_image_bytes("PNG", size=(800, 800))
    with build_client(monkeypatch, tmp_path) as client:
        r = client.post("/api/triagem", files={"imagem": ("g.png", big, "image/png")})
    assert r.status_code == 413


def test_rejeita_imagem_pequena(monkeypatch, tmp_path):
    with build_client(monkeypatch, tmp_path) as client:
        r = client.post("/api/triagem", files={"imagem": ("p.jpg", make_image_bytes(size=(64, 64)), "image/jpeg")})
    assert r.status_code == 400


def test_imagem_lisa_gera_aviso_de_qualidade(monkeypatch, tmp_path):
    from make_dummy_onnx import build, write_meta

    w = np.zeros((3, 3), dtype=np.float32)
    model = build(tmp_path / "m.onnx", weights=w)
    meta = write_meta(tmp_path / "meta.json", threshold_monilia=0.9, threshold_confidence=0.2)
    flat = make_image_bytes(textured=False)
    with build_client(monkeypatch, tmp_path, model_path=model, meta_path=meta) as client:
        body = client.post("/api/triagem", files={"imagem": ("l.jpg", flat, "image/jpeg")}).json()
    assert "foto possivelmente fora de foco" in body["avisos"]
    assert body["resultado"] == "incerto"  # qualidade crítica bloqueia "sadio"/"podridão"


def test_policy_error_sem_modelo(monkeypatch, tmp_path):
    with pytest.raises(FileNotFoundError):
        with build_client(monkeypatch, tmp_path, policy="error"):
            pass


def test_orientacao_extrativa(monkeypatch, tmp_path):
    kdir = tmp_path / "kb"
    kdir.mkdir()
    (kdir / "doc.md").write_text(
        "Fonte: teste\n\nEm caso de suspeita de monilíase, comunique a Adab e não transporte frutos.\n\n"
        "A vassoura-de-bruxa é outra doença do cacaueiro.",
        encoding="utf-8",
    )
    with build_client(monkeypatch, tmp_path, knowledge_dir=kdir) as client:
        r = client.post("/api/orientacao", json={"pergunta": "O que fazer com suspeita de monilíase?", "resultado_triagem": "suspeita_monilia"})
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["modo"] == "extrativo"
    assert body["fontes"] and "Adab" in body["fontes"][0]["trecho"]


def test_orientacao_validacao(monkeypatch, tmp_path):
    with build_client(monkeypatch, tmp_path) as client:
        r = client.post("/api/orientacao", json={"pergunta": "oi", "resultado_triagem": "qualquer"})
    assert r.status_code == 422
