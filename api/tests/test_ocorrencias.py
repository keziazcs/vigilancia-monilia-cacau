import pytest

from conftest import build_client, entrar, usar_banco_de_teste

BASE = {
    "municipio": "Ilhéus", "resultado": "suspeita_monilia", "confianca": 0.41, "prob_monilia": 0.41,
    "sinais": ["mancha_oleosa"], "versao_modelo": "t1",
}
COM_LOCAL = {**BASE, "consentimento_localizacao": True, "versao_consentimento": "v1", "lat": -14.79354, "lon": -39.04641}


@pytest.fixture
def client(monkeypatch, tmp_path):
    usar_banco_de_teste(monkeypatch, tmp_path)
    with build_client(monkeypatch, tmp_path) as c:
        c.headers.update(entrar(c))
        yield c


def test_grava_coordenada_arredondada(client):
    r = client.post("/api/ocorrencias", json=COM_LOCAL)
    assert r.status_code == 201
    assert (r.json()["lat"], r.json()["lon"], r.json()["status"]) == (-14.79, -39.05, "nova")
    lista = client.get("/api/ocorrencias").json()
    assert lista["total"] == 1 and lista["itens"][0] == r.json()


def test_sem_consentimento_nao_grava_coordenada(client):
    r = client.post("/api/ocorrencias", json={**COM_LOCAL, "consentimento_localizacao": False})
    assert r.status_code == 201
    assert r.json()["lat"] is None and r.json()["lon"] is None


@pytest.mark.parametrize("mudanca", [
    {"versao_consentimento": None}, {"lon": None}, {"lat": 14.79}, {"municipio": "   "},
    {"sinais": ["inventado"]}, {"resultado": "monilia"},
])
def test_entrada_invalida(client, mudanca):
    assert client.post("/api/ocorrencias", json={**COM_LOCAL, **mudanca}).status_code == 422


def test_simulado_nao_pode_vir_do_cliente(client):
    r = client.post("/api/ocorrencias", json={**COM_LOCAL, "simulado": True, "status": "confirmada_oficial"})
    assert r.json()["simulado"] is False and r.json()["status"] == "nova"


def test_situacao_e_exclusao(client):
    id_ = client.post("/api/ocorrencias", json=COM_LOCAL).json()["id"]
    r = client.patch(f"/api/ocorrencias/{id_}", json={"status": "em_verificacao"})
    assert r.status_code == 200 and r.json()["status"] == "em_verificacao"
    assert client.patch(f"/api/ocorrencias/{id_}", json={"status": "x"}).status_code == 422
    assert client.delete(f"/api/ocorrencias/{id_}").status_code == 204
    assert client.delete(f"/api/ocorrencias/{id_}").status_code == 404
    assert client.patch(f"/api/ocorrencias/{id_}", json={"status": "nova"}).status_code == 404


@pytest.mark.parametrize("cabecalho", ["", "Bearer errado", "Basic abc"])
def test_exige_sessao(client, cabecalho):
    h = {"Authorization": cabecalho}
    assert client.get("/api/ocorrencias", headers=h).status_code == 401
    assert client.get("/api/ocorrencias/fila", headers=h).status_code == 401
    assert client.post("/api/ocorrencias", json=COM_LOCAL, headers=h).status_code == 401
    assert client.patch("/api/ocorrencias/x", json={"status": "nova"}, headers=h).status_code == 401
    assert client.delete("/api/ocorrencias/x", headers=h).status_code == 401
