"""Registro e acompanhamento de suspeitas (vigilância precoce da monilíase).

- Armazenamento: SQLite por padrão (desenvolvimento) ou Postgres/Supabase quando DATABASE_URL estiver definida.
  No Render free o disco é efêmero: em produção use DATABASE_URL, senão os registros somem a cada reinício.
- Privacidade: a coordenada é arredondada para 2 casas (~1 km) ANTES de gravar e só é gravada com consentimento.
  A foto não é armazenada. O registro não guarda nome, telefone, documento nem a conta de quem o fez.
- Acesso: todas as rotas exigem a sessão de um técnico (ver contas.py).
"""
from __future__ import annotations

import json
import logging
import uuid

from fastapi import APIRouter, Depends, HTTPException, Request

from .banco import Banco, agora
from .contas import exigir_sessao
from .prioridade import montar_fila
from .schemas import FilaResponse, OcorrenciaCreate, OcorrenciaLista, OcorrenciaResponse, StatusUpdate

logger = logging.getLogger(__name__)

CASAS_DECIMAIS = 2  # ~1,1 km

COLUNAS = [
    "id", "criado_em", "atualizado_em", "municipio", "lat", "lon", "resultado", "confianca", "prob_monilia",
    "sinais", "versao_modelo", "modelo_dummy", "versao_consentimento", "consentido_em", "status", "simulado",
]

DDL = """
create table if not exists ocorrencias (
  id text primary key,
  criado_em text not null,
  atualizado_em text not null,
  municipio text not null,
  lat double precision,
  lon double precision,
  resultado text not null,
  confianca double precision not null,
  prob_monilia double precision,
  sinais text not null,
  versao_modelo text not null,
  modelo_dummy integer not null,
  versao_consentimento text,
  consentido_em text,
  status text not null,
  simulado integer not null
)
"""


class OcorrenciaRepo(Banco):
    TABELAS = {"ocorrencias": DDL}

    @staticmethod
    def _linha(row) -> dict:
        d = dict(zip(COLUNAS, row))
        d["sinais"] = json.loads(d["sinais"])
        d["simulado"], d["modelo_dummy"] = bool(d["simulado"]), bool(d["modelo_dummy"])
        return d

    def criar(self, body: OcorrenciaCreate, simulado: bool = False, status: str = "nova", criado_em: str | None = None) -> dict:
        momento = criado_em or agora()
        com_local = body.consentimento_localizacao and body.lat is not None and body.lon is not None
        valores = {
            "id": f"occ_{uuid.uuid4().hex[:12]}",
            "criado_em": momento,
            "atualizado_em": momento,
            "municipio": body.municipio,
            "lat": round(body.lat, CASAS_DECIMAIS) if com_local else None,
            "lon": round(body.lon, CASAS_DECIMAIS) if com_local else None,
            "resultado": body.resultado,
            "confianca": body.confianca,
            "prob_monilia": body.prob_monilia,
            "sinais": json.dumps(sorted(set(body.sinais))),
            "versao_modelo": body.versao_modelo,
            "modelo_dummy": int(body.modelo_dummy),
            "versao_consentimento": body.versao_consentimento if com_local else None,
            "consentido_em": momento if com_local else None,
            "status": status,
            "simulado": int(simulado),
        }
        marcas = ", ".join("?" for _ in COLUNAS)
        with self._conn() as conn:
            conn.execute(
                self._sql(f"insert into ocorrencias ({', '.join(COLUNAS)}) values ({marcas})"),
                tuple(valores[c] for c in COLUNAS),
            )
        return self._linha([valores[c] for c in COLUNAS])

    def listar(self, limite: int = 10_000) -> list[dict]:
        with self._conn() as conn:
            rows = conn.execute(
                self._sql(f"select {', '.join(COLUNAS)} from ocorrencias order by criado_em desc limit ?"), (limite,)
            ).fetchall()
        return [self._linha(r) for r in rows]

    def mudar_status(self, id_: str, status: str) -> dict | None:
        with self._conn() as conn:
            conn.execute(
                self._sql("update ocorrencias set status = ?, atualizado_em = ? where id = ?"), (status, agora(), id_)
            )
            row = conn.execute(
                self._sql(f"select {', '.join(COLUNAS)} from ocorrencias where id = ?"), (id_,)
            ).fetchone()
        return self._linha(row) if row else None

    def apagar(self, id_: str) -> bool:
        with self._conn() as conn:
            return conn.execute(self._sql("delete from ocorrencias where id = ?"), (id_,)).rowcount > 0


def _repo(request: Request) -> OcorrenciaRepo:
    return request.app.state.ocorrencias


# Rotas síncronas de propósito: o FastAPI as executa em threadpool e o banco não trava o event loop.
router = APIRouter(prefix="/api/ocorrencias", tags=["ocorrências"], dependencies=[Depends(exigir_sessao)])


@router.post("", response_model=OcorrenciaResponse, status_code=201)
def criar_ocorrencia(body: OcorrenciaCreate, repo: OcorrenciaRepo = Depends(_repo)):
    oc = repo.criar(body)
    logger.info("ocorrencia criada id=%s resultado=%s", oc["id"], oc["resultado"])  # sem localização no log
    return oc


@router.get("", response_model=OcorrenciaLista)
def listar_ocorrencias(repo: OcorrenciaRepo = Depends(_repo)):
    itens = repo.listar()
    return {"itens": itens, "total": len(itens)}


@router.get("/fila", response_model=FilaResponse)
def fila_de_verificacao(repo: OcorrenciaRepo = Depends(_repo)):
    return montar_fila(repo.listar())


@router.patch("/{id_}", response_model=OcorrenciaResponse)
def atualizar_status(id_: str, body: StatusUpdate, repo: OcorrenciaRepo = Depends(_repo)):
    oc = repo.mudar_status(id_, body.status)
    if oc is None:
        raise HTTPException(status_code=404, detail="Registro não encontrado.")
    return oc


@router.delete("/{id_}", status_code=204)
def apagar_ocorrencia(id_: str, repo: OcorrenciaRepo = Depends(_repo)):
    if not repo.apagar(id_):
        raise HTTPException(status_code=404, detail="Registro não encontrado.")
