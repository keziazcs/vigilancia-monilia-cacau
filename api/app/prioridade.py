"""Fila de verificação: em que ordem visitar as áreas com suspeita aberta.

É uma regra de pontos fixa e explicável, não um modelo treinado. Os pesos, o raio e a janela são escolhas de projeto,
sem validação em campo. A ordem ajuda a decidir por onde começar; não mede a chance de haver monilíase.

Critérios que orientaram os pesos:
- O que o técnico viu no fruto vale mais do que a leitura da foto. Fora da região de treino o modelo acusa mais da
  metade dos frutos sadios (ml/RESULTADOS.md), então a foto sozinha nunca passa à frente de um sinal visto.
- O pó branco ou creme pesa mais, por ser o sinal mais característico entre os três.
- Só contam como vizinhas as suspeitas com sinal marcado. Se bastasse a foto, os alarmes falsos de uma mesma região
  somariam pontos uns aos outros.
- Área sem localização entra na fila e é comparada pelo município.
- Empate: primeiro a área com sinal visto pelo técnico; depois, a que espera há mais tempo.
"""
from __future__ import annotations

import math
import unicodedata
from datetime import datetime, timedelta, timezone

RAIO_KM = 10
JANELA_DIAS = 30
MAX_VIZINHAS = 3

PONTOS_SINAL = {"po_branco_creme": 4, "mancha_oleosa": 2, "deformacao": 2}
PONTOS_CONFIRMADA = 4
PONTOS_FOTO = 1
PONTOS_VIZINHA = 1

TEXTO_SINAL = {
    "po_branco_creme": "Pó branco ou creme visto no fruto",
    "mancha_oleosa": "Mancha marrom de aspecto oleoso vista no fruto",
    "deformacao": "Fruto visto com deformação ou inchaços",
}
ABERTAS = {"nova", "em_verificacao", "comunicada_adab"}

CRITERIOS = [
    *({"texto": TEXTO_SINAL[s], "pontos": p} for s, p in PONTOS_SINAL.items()),
    {"texto": "Caso confirmado por laudo oficial na área ou por perto", "pontos": PONTOS_CONFIRMADA},
    {"texto": f"Cada outra suspeita recente com sinais, na área ou por perto (até {MAX_VIZINHAS})", "pontos": PONTOS_VIZINHA},
    {"texto": "Foto com leitura compatível com monilíase", "pontos": PONTOS_FOTO},
]


def _distancia_km(a: dict, b: dict) -> float:
    la1, lo1, la2, lo2 = map(math.radians, (a["lat"], a["lon"], b["lat"], b["lon"]))
    h = math.sin((la2 - la1) / 2) ** 2 + math.cos(la1) * math.cos(la2) * math.sin((lo2 - lo1) / 2) ** 2
    return 2 * 6371 * math.asin(math.sqrt(h))


def _municipio(o: dict) -> str:
    texto = unicodedata.normalize("NFKD", o["municipio"].casefold())
    return "".join(c for c in texto if not unicodedata.combining(c))


def _tem_local(o: dict) -> bool:
    return o["lat"] is not None and o["lon"] is not None


def _perto(a: dict, b: dict) -> str | None:
    """Devolve como as duas foram comparadas ("raio" ou "municipio"), ou None se não são vizinhas."""
    if _tem_local(a) and _tem_local(b):
        return "raio" if _distancia_km(a, b) <= RAIO_KM else None
    return "municipio" if _municipio(a) == _municipio(b) else None


def _onde(modos: set[str]) -> str:
    partes = []
    if "raio" in modos:
        partes.append(f"a até {RAIO_KM} km")
    if "municipio" in modos:
        partes.append("no mesmo município")
    return " ou ".join(partes)


def _chave(o: dict) -> str:
    # Sem localização não dá para saber se dois registros são do mesmo lugar: cada um é uma área.
    local = f"{o['lat']:.2f},{o['lon']:.2f}" if _tem_local(o) else f"sem-local:{o['id']}"
    return f"{local}|simulado" if o["simulado"] else local


def _avaliar(itens: list[dict], todas: list[dict], agora: datetime) -> dict:
    ref = itens[0]
    ids = {o["id"] for o in itens}
    motivos: list[dict] = []

    vistos = {s for o in itens for s in o["sinais"]}
    motivos += [{"texto": TEXTO_SINAL[s], "pontos": p} for s, p in PONTOS_SINAL.items() if s in vistos]

    # Registros simulados e reais nunca influenciam uns aos outros.
    vizinhas = [
        (o, modo) for o in todas
        if o["id"] not in ids and o["simulado"] == ref["simulado"] and (modo := _perto(ref, o))
    ]

    confirmadas = {modo for o, modo in vizinhas if o["status"] == "confirmada_oficial"}
    if confirmadas:
        motivos.append({"texto": f"Caso confirmado por laudo oficial {_onde(confirmadas)}", "pontos": PONTOS_CONFIRMADA})

    limite = agora - timedelta(days=JANELA_DIAS)

    def conta(o: dict) -> bool:
        return bool(o["sinais"]) and o["status"] in ABERTAS and datetime.fromisoformat(o["criado_em"]) >= limite

    # Na própria área, a primeira suspeita com sinais já pontuou acima; só as demais contam aqui.
    na_area = max(0, min(sum(map(conta, itens)), sum(1 for o in itens if o["sinais"]) - 1))
    fora = [modo for o, modo in vizinhas if conta(o)]
    n = na_area + len(fora)
    if n:
        onde = " ou ".join(filter(None, ["na mesma área" if na_area else "", _onde(set(fora))]))
        quem = "1 outra suspeita" if n == 1 else f"{n} outras suspeitas"
        motivos.append({
            "texto": f"{quem} com sinais {onde}, nos últimos {JANELA_DIAS} dias",
            "pontos": PONTOS_VIZINHA * min(n, MAX_VIZINHAS),
        })

    if any(o["resultado"] == "suspeita_monilia" and not o["modelo_dummy"] for o in itens):
        motivos.append({"texto": "Foto com leitura compatível com monilíase", "pontos": PONTOS_FOTO})

    novas = [o for o in itens if o["status"] == "nova"]
    return {
        "chave": _chave(ref),
        "municipio": ref["municipio"],
        "lat": ref["lat"],
        "lon": ref["lon"],
        "simulado": ref["simulado"],
        "posicao": None,
        "pontos": sum(m["pontos"] for m in motivos),
        "motivos": motivos,
        "esperando_desde": min(o["criado_em"] for o in (novas or itens)),
        "registros": [o["id"] for o in itens],
    }


def montar_fila(ocorrencias: list[dict], agora: datetime | None = None) -> dict:
    """Agrupa as suspeitas abertas por área (~1 km) e ordena.

    Entra na fila a área com pelo menos um registro novo. As demais abertas já têm alguém cuidando e vão em
    `em_andamento`, para que nenhuma suspeita aberta fique fora da resposta.
    """
    agora = agora or datetime.now(timezone.utc)
    grupos: dict[str, list[dict]] = {}
    for o in ocorrencias:
        if o["status"] in ABERTAS:
            grupos.setdefault(_chave(o), []).append(o)

    a_verificar, em_andamento = [], []
    for itens in grupos.values():
        destino = a_verificar if any(o["status"] == "nova" for o in itens) else em_andamento
        destino.append(_avaliar(itens, ocorrencias, agora))

    com_sinal = {o["id"] for o in ocorrencias if o["sinais"]}

    def ordem(a: dict):
        sem_sinal = com_sinal.isdisjoint(a["registros"])
        return (-a["pontos"], sem_sinal, datetime.fromisoformat(a["esperando_desde"]), a["chave"])

    a_verificar.sort(key=ordem)
    em_andamento.sort(key=ordem)
    for i, area in enumerate(a_verificar, start=1):
        area["posicao"] = i
    return {
        "a_verificar": a_verificar,
        "em_andamento": em_andamento,
        "criterios": CRITERIOS,
        "raio_km": RAIO_KM,
        "janela_dias": JANELA_DIAS,
    }
