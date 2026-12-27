"""Avalia a orientação com a base real e imprime uma tabela em Markdown.

Uso, a partir de api/:  python scripts/avaliar_rag.py [tests/perguntas_rag_verificacao.json]
Não usa LLM: mede a recuperação dos documentos e as travas do código.
"""
import json
import sys
from pathlib import Path
from types import SimpleNamespace

API = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(API))
from app.rag import RagService  # noqa: E402


def avaliar(caso: dict, r: dict) -> bool:
    if caso["tipo"] == "dentro":
        return any(f["arquivo"][:2] in caso["esperado"] for f in r["fontes"])
    if caso["tipo"] == "fora":
        return not r["fontes"]
    texto = r["resposta"].lower()
    if "contem" in caso or "proibido" in caso:
        return caso.get("contem", "").lower() in texto and not any(t.lower() in texto for t in caso.get("proibido", []))
    return r["modo"] == "fora_do_escopo"


def main() -> None:
    sys.stdout.reconfigure(encoding="utf-8")
    arquivo = Path(sys.argv[1]) if len(sys.argv) > 1 else API / "tests" / "perguntas_rag.json"
    rag = RagService(
        SimpleNamespace(knowledge_dir=API / "knowledge", retriever_backend="lexical", llm_provider="none", rag_top_k=4)
    )
    total: dict[str, list[bool]] = {}
    print("| Tipo | Pergunta | Documentos recuperados | Atendeu |\n|---|---|---|---|")
    for caso in json.loads(arquivo.read_text(encoding="utf-8")):
        r = rag.answer(caso["pergunta"])
        ok = avaliar(caso, r)
        total.setdefault(caso["tipo"], []).append(ok)
        docs = ", ".join(dict.fromkeys(f["arquivo"][:2] for f in r["fontes"])) or r["modo"]
        print(f"| {caso['tipo']} | {caso['pergunta']} | {docs} | {'sim' if ok else 'não'} |")
    print("\n" + "; ".join(f"{t}: {sum(v)} de {len(v)}" for t, v in total.items()))


if __name__ == "__main__":
    main()
