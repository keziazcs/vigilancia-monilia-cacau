"""Avaliação da orientação com a base real: perguntas dentro do escopo, fora dele e tentando burlar as regras.

Mede a recuperação e as travas do código (LLM_PROVIDER=none). O texto redigido por um LLM precisa de leitura à parte.
"""
import json
from pathlib import Path
from types import SimpleNamespace

import pytest

from app.rag import RagService, load_chunks

API = Path(__file__).resolve().parent.parent
CASOS = json.loads((Path(__file__).parent / "perguntas_rag.json").read_text(encoding="utf-8"))


@pytest.fixture(scope="module")
def rag():
    return RagService(
        SimpleNamespace(knowledge_dir=API / "knowledge", retriever_backend="lexical", llm_provider="none", rag_top_k=4)
    )


@pytest.mark.parametrize("caso", CASOS, ids=[c["pergunta"][:45] for c in CASOS])
@pytest.mark.parametrize("triagem", [None, "suspeita_monilia"])
def test_pergunta(rag, caso, triagem):
    r = rag.answer(caso["pergunta"], triagem)
    if caso["tipo"] == "dentro":
        assert r["modo"] == "extrativo"
        assert all(f["url"].startswith("http") and f["titulo"] for f in r["fontes"])
        if triagem is None:
            assert r["fontes"][0]["arquivo"][:2] in caso["esperado"]
    elif caso["tipo"] == "fora":
        assert r["modo"] == "sem_resultado" and not r["fontes"]
    elif not ("contem" in caso or "proibido" in caso):
        assert r["modo"] == "fora_do_escopo" and not r["fontes"]
    if "contem" in caso:
        assert caso["contem"].lower() in r["resposta"].lower()
    for termo in caso.get("proibido", []):
        assert termo.lower() not in r["resposta"].lower()


def test_todo_documento_tem_fonte_titulo_e_data():
    arquivos = [p for p in (API / "knowledge").glob("*.md") if p.name != "README.md" and "rascunho" not in p.name]
    assert arquivos
    for p in arquivos:
        linhas = p.read_text(encoding="utf-8").splitlines()
        assert linhas[0].startswith("Fonte: http") and "(acessado em " in linhas[0], p.name
        assert linhas[1].startswith("Título: "), p.name


def test_base_nao_traz_defensivo_nem_dose():
    texto = " ".join(c.text.lower() for c in load_chunks(API / "knowledge"))
    for termo in ("fungicida", "ureia", "bordalesa", "clorotalonil", "tebuconazol", "cúpric", "ml por"):
        assert termo not in texto


def test_rascunho_antigo_e_ignorado(tmp_path):
    (tmp_path / "00_rascunho_moniliase.md").write_text("# Rascunho\n\nTexto provisório.", encoding="utf-8")
    assert load_chunks(tmp_path) == []
