import sqlite3

import pytest

from app import contas
from app.contas import ContasRepo, LimiteDeTentativas
from conftest import DEMO_EMAIL, DEMO_SENHA, build_client, entrar, usar_banco_de_teste

TECNICO, SENHA = "tecnico@example.com", "outra-senha-boa"


@pytest.fixture
def client(monkeypatch, tmp_path):
    usar_banco_de_teste(monkeypatch, tmp_path)
    with build_client(monkeypatch, tmp_path) as c:
        yield c


@pytest.fixture
def repo(tmp_path):
    return ContasRepo("", tmp_path / "oc.db")


def login(client, email, senha):
    return client.post("/api/acesso/entrar", json={"email": email, "senha": senha})


def test_entrar_usar_e_sair(client):
    h = entrar(client, f"  {DEMO_EMAIL.upper()} ")
    assert client.get("/api/ocorrencias", headers=h).status_code == 200
    assert client.post("/api/acesso/sair", headers=h).status_code == 204
    assert client.get("/api/ocorrencias", headers=h).status_code == 401
    assert client.post("/api/acesso/sair").status_code == 204


def test_erro_nao_revela_se_a_conta_existe(client):
    errada, inexistente = login(client, DEMO_EMAIL, "x"), login(client, "ninguem@example.com", DEMO_SENHA)
    assert errada.status_code == inexistente.status_code == 401
    assert errada.json() == inexistente.json()


def test_banco_nao_guarda_senha_nem_token(client, tmp_path):
    token = login(client, DEMO_EMAIL, DEMO_SENHA).json()["token"]
    with sqlite3.connect(tmp_path / "oc.db") as conn:
        tudo = str(conn.execute("select * from contas").fetchall() + conn.execute("select * from sessoes").fetchall())
    assert DEMO_SENHA not in tudo and token not in tudo and "scrypt$" in tudo


def test_limita_tentativas_por_email(client):
    for _ in range(5):
        assert login(client, DEMO_EMAIL, "errada").status_code == 401
    r = login(client, DEMO_EMAIL, DEMO_SENHA)
    assert r.status_code == 429 and int(r.headers["Retry-After"]) <= 61


def test_limite_termina_e_acerto_zera(monkeypatch):
    t = [0.0]
    monkeypatch.setattr(contas.time, "monotonic", lambda: t[0])
    limite = LimiteDeTentativas()
    assert [limite.tentar("a") > 0 for _ in range(6)] == [False] * 5 + [True]
    assert limite.tentar("b") == 0
    t[0] = 60
    assert limite.tentar("a") == 0
    limite.zerar("a")
    assert [limite.tentar("a") for _ in range(5)] == [0] * 5


def test_sessao_vence(client, monkeypatch):
    h = entrar(client)
    monkeypatch.setattr(contas, "agora", lambda: "2999-01-01T00:00:00+00:00")
    assert client.get("/api/ocorrencias", headers=h).status_code == 401


def test_trocar_senha_ou_apagar_encerra_a_sessao(client, repo):
    repo.salvar(TECNICO, SENHA)
    h = entrar(client, TECNICO, SENHA)
    repo.salvar(TECNICO, SENHA + "2")
    assert client.get("/api/ocorrencias", headers=h).status_code == 401
    assert login(client, TECNICO, SENHA).status_code == 401
    h = entrar(client, TECNICO, SENHA + "2")
    assert repo.apagar(TECNICO) and not repo.apagar(TECNICO)
    assert client.get("/api/ocorrencias", headers=h).status_code == 401


@pytest.mark.parametrize("email,senha", [("sem-arroba", SENHA), (TECNICO, "curta"), (TECNICO, "x" * 129)])
def test_conta_invalida(repo, email, senha):
    with pytest.raises(ValueError):
        repo.salvar(email, senha)
    assert repo.listar() == []


def test_conta_de_demonstracao_segue_o_ambiente(tmp_path):
    db = tmp_path / "oc.db"
    abrir = lambda *demo: ContasRepo("", db, demo=demo)  # noqa: E731
    token = abrir(DEMO_EMAIL, DEMO_SENHA).entrar(DEMO_EMAIL, DEMO_SENHA)["token"]
    assert abrir(DEMO_EMAIL, DEMO_SENHA).email_da_sessao(token) == DEMO_EMAIL  # reiniciar não derruba a sessão
    assert ContasRepo("", db).listar() == [(DEMO_EMAIL, True)]  # script sem as variáveis não apaga a conta
    assert abrir(DEMO_EMAIL, "senha-trocada-1").email_da_sessao(token) is None
    assert abrir(DEMO_EMAIL, "curta").listar() == []
    assert abrir(DEMO_EMAIL, DEMO_SENHA).listar() and abrir("", "").listar() == []


def test_demonstracao_nao_toma_conta_de_tecnico(repo, tmp_path):
    repo.salvar(TECNICO, SENHA)
    r = ContasRepo("", tmp_path / "oc.db", demo=(TECNICO, DEMO_SENHA))
    assert r.listar() == [(TECNICO, False)] and r.entrar(TECNICO, SENHA)
