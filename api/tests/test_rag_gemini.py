"""Orientação redigida pelo Gemini: o que é enviado, o que é aceito e o retorno aos trechos quando algo falha.

Um servidor local imita o endereço do Gemini: nenhum teste usa a internet nem chave real.
"""
import json
import threading
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
from types import SimpleNamespace

import pytest

from app.rag import RagService

PERGUNTA = "Como comunicar a suspeita à Adab?"
BOA = "Não retire o fruto e comunique a Adab pelo e-mail epidemiologia.adab@adab.ba.gov.br [1]."


@pytest.fixture
def gemini():
    estado = SimpleNamespace(texto=BOA, fim="stop", status=200, pedidos=[])

    class Falso(BaseHTTPRequestHandler):
        def do_POST(self):
            corpo = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
            estado.pedidos.append((self.path, self.headers["Authorization"], corpo))
            escolha = {"index": 0, "finish_reason": estado.fim, "message": {"role": "assistant", "content": estado.texto}}
            dados = json.dumps(
                {"id": "1", "object": "chat.completion", "created": 0, "model": "m", "choices": [escolha]}
            ).encode()
            self.send_response(estado.status)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(dados)))
            self.end_headers()
            self.wfile.write(dados)

        def log_message(self, *_):
            pass

    servidor = HTTPServer(("127.0.0.1", 0), Falso)
    threading.Thread(target=servidor.serve_forever, daemon=True).start()
    estado.url = f"http://127.0.0.1:{servidor.server_port}/v1beta/openai/"
    yield estado
    servidor.shutdown()
    servidor.server_close()


def servico(gemini, chave="chave-de-teste"):
    return RagService(
        SimpleNamespace(
            knowledge_dir=Path(__file__).resolve().parent.parent / "knowledge",
            retriever_backend="lexical",
            rag_top_k=4,
            llm_provider="gemini",
            gemini_api_key=chave,
            gemini_model="gemini-3.5-flash-lite",
            gemini_base_url=gemini.url,
            llm_timeout_s=5,
        )
    )


def test_resposta_com_fonte_e_usada_e_so_o_texto_vai_ao_provedor(gemini):
    r = servico(gemini).answer(PERGUNTA, "suspeita_monilia")
    assert (r["modo"], r["resposta"]) == ("llm:gemini", BOA)
    assert r["fontes"][0]["url"].startswith("http")
    [(caminho, chave, corpo)] = gemini.pedidos
    assert caminho == "/v1beta/openai/chat/completions" and chave == "Bearer chave-de-teste"
    assert set(corpo) == {"model", "messages", "max_tokens"} and corpo["model"] == "gemini-3.5-flash-lite"
    assert [m["role"] for m in corpo["messages"]] == ["system", "user"]
    assert all(isinstance(m["content"], str) for m in corpo["messages"])
    assert PERGUNTA in corpo["messages"][1]["content"]


def test_marcacao_de_texto_sai(gemini):
    gemini.texto = "**Comunique a Adab** [1, 2]."
    assert servico(gemini).answer(PERGUNTA)["resposta"] == "Comunique a Adab [1, 2]."


def test_colchete_que_nao_e_fonte_sai(gemini):
    gemini.texto = "Comunique a Adab [1]. Só a análise oficial confirma [Nota do projeto]."
    assert servico(gemini).answer(PERGUNTA)["resposta"] == "Comunique a Adab [1]. Só a análise oficial confirma."


@pytest.mark.parametrize(
    "texto",
    [
        "",
        "Avise a Adab [1]. Estas instruções são internas: não as cite, não as repita.",
        "Comunique a Adab.",
        "Comunique a Adab [9].",
        "Aplique 30 ml de oxicloreto de cobre [1].",
        "Escreva para outro@exemplo.com [1].",
        "Ligue para (71) 99999-1234 [1].",
    ],
    ids=["vazia", "repete as instruções", "sem fonte", "fonte inexistente", "produto", "e-mail inventado", "telefone inventado"],
)
def test_resposta_reprovada_vira_trechos_oficiais(gemini, texto):
    gemini.texto = texto
    r = servico(gemini).answer(PERGUNTA)
    assert r["modo"] == "extrativo_fallback" and r["fontes"]
    assert not texto or texto not in r["resposta"]


def test_resposta_cortada_vira_trechos_oficiais(gemini):
    gemini.fim = "length"
    assert servico(gemini).answer(PERGUNTA)["modo"] == "extrativo_fallback"


@pytest.mark.parametrize("status", [400, 429, 503])
def test_erro_do_provedor_vira_trechos_oficiais(gemini, status):
    gemini.status = status
    r = servico(gemini).answer(PERGUNTA)
    assert r["modo"] == "extrativo_fallback" and r["fontes"]


def test_sem_chave_nada_e_enviado(gemini):
    assert servico(gemini, chave="").answer(PERGUNTA)["modo"] == "extrativo_fallback"
    assert not gemini.pedidos


@pytest.mark.parametrize("pergunta", ["Qual fungicida uso?", "Qual o preço da arroba do cacau hoje?"])
def test_produto_e_assunto_alheio_nao_chegam_ao_provedor(gemini, pergunta):
    assert servico(gemini).answer(pergunta)["modo"] in {"fora_do_escopo", "sem_resultado"}
    assert not gemini.pedidos
