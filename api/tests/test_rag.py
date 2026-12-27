from pathlib import Path

from app.rag import LexicalRetriever, load_chunks, tokenize

KB = Path(__file__).resolve().parent.parent / "knowledge"


def test_tokenize_remove_acentos_e_stopwords():
    assert tokenize("A Monilíase é uma doença") == ["moniliase", "doenca"]


def test_base_padrao_carrega_e_ignora_readme():
    chunks = load_chunks(KB)
    assert chunks
    assert all(c.source != "README.md" for c in chunks)


def test_bm25_ranqueia_trecho_certo():
    chunks = load_chunks(KB)
    hits = LexicalRetriever(chunks).search("o que fazer em caso de suspeita? comunicar Adab", k=2)
    assert hits and "Adab" in hits[0][0].text
