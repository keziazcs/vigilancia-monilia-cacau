from datetime import datetime, timedelta, timezone

import pytest

from app.prioridade import JANELA_DIAS, PONTOS_FOTO, PONTOS_SINAL, montar_fila
from conftest import build_client, entrar, usar_banco_de_teste

AGORA = datetime(2026, 12, 26, 12, tzinfo=timezone.utc)


def oc(id_, *, dias=1, lat=-14.79, lon=-39.05, municipio="Ilhéus", sinais=(), resultado="incerto", status="nova",
       simulado=False, dummy=False):
    return {
        "id": id_, "criado_em": (AGORA - timedelta(days=dias)).isoformat(), "municipio": municipio, "lat": lat, "lon": lon,
        "sinais": list(sinais), "resultado": resultado, "status": status, "simulado": simulado, "modelo_dummy": dummy,
    }


def fila(*itens):
    return montar_fila(list(itens), AGORA)


def area(f, id_):
    return next(a for a in f["a_verificar"] + f["em_andamento"] if id_ in a["registros"])


LONGE = {"lat": -13.0, "lon": -39.0, "municipio": "Outro"}


def test_foto_sozinha_nao_passa_a_frente_de_nenhum_sinal_visto():
    assert all(PONTOS_FOTO < p for p in PONTOS_SINAL.values())
    f = fila(oc("foto", dias=20, resultado="suspeita_monilia"), oc("sinal", sinais=["deformacao"], **LONGE))
    assert [a["registros"] for a in f["a_verificar"]] == [["sinal"], ["foto"]]


def test_alarmes_falsos_da_foto_nao_se_reforcam():
    itens = [oc(f"f{i}", lat=-14.79 + i / 100, resultado="suspeita_monilia") for i in range(5)]
    assert {a["pontos"] for a in fila(*itens)["a_verificar"]} == {PONTOS_FOTO}


def test_pontos_sao_a_soma_dos_motivos():
    f = fila(oc("a", sinais=["po_branco_creme", "mancha_oleosa"], resultado="suspeita_monilia"),
             oc("b", lat=-14.84, sinais=["deformacao"]))
    a = area(f, "a")
    assert a["posicao"] == 1 and a["pontos"] == 4 + 2 + 1 + 1 == sum(m["pontos"] for m in a["motivos"])
    assert "1 outra suspeita com sinais a até 10 km, nos últimos 30 dias" in [m["texto"] for m in a["motivos"]]


@pytest.mark.parametrize("vizinha,conta", [
    ({"lat": -14.84}, True),                                   # ~5,6 km
    ({"lat": -14.99}, False),                                  # ~22 km, embora no mesmo município
    ({"lat": -14.84, "dias": JANELA_DIAS + 1}, False),         # antiga
    ({"lat": -14.84, "status": "descartada"}, False),
    ({"lat": -14.84, "simulado": True}, False),                # simulado não influencia real
    ({"lat": None, "lon": None, "municipio": "ILHEUS"}, True),  # sem localização: compara o município
    ({"lat": None, "lon": None, "municipio": "Una"}, False),
])
def test_quem_conta_como_vizinha(vizinha, conta):
    f = fila(oc("a", sinais=["mancha_oleosa"]), oc("v", sinais=["mancha_oleosa"], **vizinha))
    assert area(f, "a")["pontos"] == (3 if conta else 2)


def test_vizinhas_tem_teto():
    itens = [oc(f"v{i}", lat=-14.80 - i / 100, sinais=["deformacao"]) for i in range(6)]
    assert area(fila(oc("a", sinais=["deformacao"]), *itens), "a")["pontos"] == 2 + 3


def test_caso_confirmado_perto_sobe_a_area_mesmo_antigo():
    f = fila(oc("a"), oc("c", lat=-14.84, dias=200, status="confirmada_oficial"))
    assert area(f, "a")["pontos"] == 4
    assert len(f["a_verificar"]) == 1  # a confirmada não é suspeita aberta


def test_mesma_area_vira_uma_visita_e_nao_repete_sinal():
    f = fila(oc("a", sinais=["mancha_oleosa"]), oc("b", sinais=["mancha_oleosa"]))
    assert len(f["a_verificar"]) == 1
    assert area(f, "a")["pontos"] == 2 + 1 and "na mesma área" in area(f, "a")["motivos"][1]["texto"]


def test_nenhuma_aberta_some():
    itens = [
        oc("sem1", lat=None, lon=None), oc("sem2", lat=None, lon=None), oc("antiga", dias=400, **LONGE),
        oc("verif", lat=-15.5, status="em_verificacao"), oc("adab", lat=-16.0, status="comunicada_adab"),
    ]
    f = fila(*itens)
    assert {i for a in f["a_verificar"] for i in a["registros"]} == {"sem1", "sem2", "antiga"}
    assert {i for a in f["em_andamento"] for i in a["registros"]} == {"verif", "adab"}
    assert len(f["a_verificar"]) == 3  # sem localização, cada registro é uma área


def test_empate_vai_para_quem_espera_ha_mais_tempo():
    f = fila(oc("nova", dias=1, sinais=["deformacao"]), oc("velha", dias=9, sinais=["mancha_oleosa"], **LONGE))
    assert [a["registros"][0] for a in f["a_verificar"]] == ["velha", "nova"]


def test_no_empate_sinal_visto_vem_antes_de_foto_com_vizinha():
    f = fila(oc("foto", dias=9, lat=-14.84, resultado="suspeita_monilia"), oc("sinal", sinais=["deformacao"]))
    assert area(f, "foto")["pontos"] == area(f, "sinal")["pontos"] == 2
    assert [a["registros"][0] for a in f["a_verificar"]] == ["sinal", "foto"]


def test_modelo_de_demonstracao_nao_pontua():
    assert fila(oc("a", resultado="suspeita_monilia", dummy=True))["a_verificar"][0]["pontos"] == 0


def test_fila_vazia():
    f = fila()
    assert f["a_verificar"] == [] and f["em_andamento"] == [] and f["criterios"]


def test_rota_exige_sessao_e_aceita_foto_nao_analisada(monkeypatch, tmp_path):
    usar_banco_de_teste(monkeypatch, tmp_path)
    with build_client(monkeypatch, tmp_path) as c:
        assert c.get("/api/ocorrencias/fila").status_code == 401
        sessao = entrar(c)
        r = c.post("/api/ocorrencias", headers=sessao, json={
            "municipio": "Ilhéus", "resultado": "nao_analisada", "confianca": 0.9, "prob_monilia": 0.9,
            "sinais": ["po_branco_creme"], "versao_modelo": "sem-analise",
        })
        assert r.status_code == 201 and r.json()["confianca"] == 0 and r.json()["prob_monilia"] is None
        a = c.get("/api/ocorrencias/fila", headers=sessao).json()["a_verificar"][0]
        assert a["registros"] == [r.json()["id"]] and a["pontos"] == 4 and a["lat"] is None
