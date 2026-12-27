"""Contas de técnico, login e sessão.

- Sem cadastro aberto: as contas são criadas por scripts/contas.py. A conta de demonstração vem de DEMO_EMAIL e DEMO_SENHA.
- A senha é guardada só como hash (scrypt com sal). A sessão é um código aleatório que vale 12 horas; no banco fica só o hash dele.
- Dado pessoal guardado: o e-mail do técnico, usado apenas para entrar. Os registros de suspeita não guardam quem os fez.
"""
from __future__ import annotations

import base64
import hashlib
import hmac
import logging
import re
import secrets
import threading
import time
from datetime import datetime, timedelta, timezone
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from .banco import Banco, agora
from .schemas import LoginRequest, SessaoResponse

logger = logging.getLogger(__name__)

SENHA_MIN, SENHA_MAX = 10, 128
DURACAO_SESSAO = timedelta(hours=12)
TENTATIVAS, JANELA_S = 5, 60  # por e-mail

# Custo recomendado pela OWASP para scrypt com 16 MB de memória por cálculo.
_N, _R, _P = 2**14, 8, 5
# O plano grátis do Render tem 512 MB: poucos cálculos ao mesmo tempo, os outros esperam.
_vagas = threading.BoundedSemaphore(2)


def _scrypt(senha: str, sal: bytes, n: int, r: int, p: int) -> bytes:
    with _vagas:
        return hashlib.scrypt(senha.encode(), salt=sal, n=n, r=r, p=p, maxmem=64 * 1024 * 1024, dklen=32)


def gerar_hash(senha: str) -> str:
    sal = secrets.token_bytes(16)
    partes = (base64.b64encode(x).decode() for x in (sal, _scrypt(senha, sal, _N, _R, _P)))
    return "$".join(["scrypt", str(_N), str(_R), str(_P), *partes])


def conferir_senha(senha: str, guardado: str) -> bool:
    _, n, r, p, sal, esperado = guardado.split("$")
    calculado = _scrypt(senha, base64.b64decode(sal), int(n), int(r), int(p))
    return hmac.compare_digest(calculado, base64.b64decode(esperado))


# Conferido quando o e-mail não existe, para a resposta demorar o mesmo e não revelar quem tem conta.
_HASH_FALSO = gerar_hash(secrets.token_urlsafe(16))


def normalizar_email(email: str) -> str:
    email = email.strip().lower()
    if len(email) > 254 or not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", email):
        raise ValueError("E-mail inválido.")
    return email


def validar_senha(senha: str) -> str:
    if not SENHA_MIN <= len(senha) <= SENHA_MAX:
        raise ValueError(f"A senha precisa ter de {SENHA_MIN} a {SENHA_MAX} caracteres.")
    return senha


def _hash_token(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


class ContasRepo(Banco):
    TABELAS = {
        "contas": """
create table if not exists contas (
  email text primary key,
  senha_hash text not null,
  demonstracao integer not null,
  criado_em text not null
)""",
        "sessoes": """
create table if not exists sessoes (
  token_hash text primary key,
  email text not null,
  expira_em text not null
)""",
    }

    def __init__(self, database_url: str, sqlite_path: Path, demo: tuple[str, str] | None = None):
        """demo: (e-mail, senha) vindos do ambiente da API. None (scripts) = não mexe na conta de demonstração."""
        super().__init__(database_url, sqlite_path)
        self._demo = demo

    def _ao_preparar(self, conn) -> None:
        """As variáveis de ambiente mandam na conta de demonstração: mudar troca a senha, esvaziar apaga a conta."""
        if self._demo is None:
            return
        email, senha = self._demo
        if email or senha:
            try:
                email, senha = normalizar_email(email), validar_senha(senha)
            except ValueError as exc:
                logger.error("conta de demonstração desligada: confira DEMO_EMAIL e DEMO_SENHA. %s", exc)
                email = ""
        for (antigo,) in conn.execute("select email from contas where demonstracao = 1").fetchall():
            if antigo != email:
                self._apagar(conn, antigo)
        if not email:
            return
        atual = conn.execute(self._sql("select senha_hash, demonstracao from contas where email = ?"), (email,)).fetchone()
        if atual and not atual[1]:
            logger.error("DEMO_EMAIL é o e-mail de um técnico: a conta dele não foi alterada.")
        elif not atual or not conferir_senha(senha, atual[0]):
            self._gravar(conn, email, senha, demonstracao=True)

    def _gravar(self, conn, email: str, senha: str, demonstracao: bool = False) -> None:
        conn.execute(
            self._sql(
                "insert into contas (email, senha_hash, demonstracao, criado_em) values (?, ?, ?, ?) "
                "on conflict (email) do update set senha_hash = excluded.senha_hash"
            ),
            (email, gerar_hash(senha), int(demonstracao), agora()),
        )
        conn.execute(self._sql("delete from sessoes where email = ?"), (email,))  # senha nova derruba quem estava dentro

    def _apagar(self, conn, email: str) -> bool:
        conn.execute(self._sql("delete from sessoes where email = ?"), (email,))
        return conn.execute(self._sql("delete from contas where email = ?"), (email,)).rowcount > 0

    def salvar(self, email: str, senha: str) -> None:
        """Cria a conta ou troca a senha dela."""
        email, senha = normalizar_email(email), validar_senha(senha)
        with self._conn() as conn:
            self._gravar(conn, email, senha)

    def apagar(self, email: str) -> bool:
        with self._conn() as conn:
            return self._apagar(conn, normalizar_email(email))

    def listar(self) -> list[tuple[str, bool]]:
        with self._conn() as conn:
            return [(e, bool(d)) for e, d in conn.execute("select email, demonstracao from contas order by email").fetchall()]

    def entrar(self, email: str, senha: str) -> dict | None:
        with self._conn() as conn:
            linha = conn.execute(self._sql("select senha_hash from contas where email = ?"), (email,)).fetchone()
        if not conferir_senha(senha, linha[0] if linha else _HASH_FALSO) or not linha:
            return None
        token = secrets.token_urlsafe(32)
        expira = (datetime.now(timezone.utc) + DURACAO_SESSAO).isoformat(timespec="seconds")
        with self._conn() as conn:
            conn.execute(self._sql("delete from sessoes where expira_em <= ?"), (agora(),))
            conn.execute(
                self._sql("insert into sessoes (token_hash, email, expira_em) values (?, ?, ?)"),
                (_hash_token(token), email, expira),
            )
        return {"token": token, "email": email, "expira_em": expira}

    def email_da_sessao(self, token: str) -> str | None:
        with self._conn() as conn:
            linha = conn.execute(
                self._sql(
                    "select c.email from sessoes s join contas c on c.email = s.email where s.token_hash = ? and s.expira_em > ?"
                ),
                (_hash_token(token), agora()),
            ).fetchone()
        return linha[0] if linha else None

    def sair(self, token: str) -> None:
        with self._conn() as conn:
            conn.execute(self._sql("delete from sessoes where token_hash = ?"), (_hash_token(token),))


class LimiteDeTentativas:
    """Até 5 senhas por minuto para cada e-mail. Fica na memória: a API roda com um processo só."""

    def __init__(self) -> None:
        self._trava = threading.Lock()
        self._contagem: dict[str, tuple[int, float]] = {}

    def tentar(self, email: str) -> int:
        """Conta a tentativa e devolve quantos segundos esperar (0 = pode tentar)."""
        t = time.monotonic()
        with self._trava:
            self._contagem = {k: v for k, v in self._contagem.items() if t - v[1] < JANELA_S}
            n, inicio = self._contagem.get(email, (0, t))
            if n >= TENTATIVAS:
                return int(JANELA_S - (t - inicio)) + 1
            self._contagem[email] = (n + 1, inicio)
            return 0

    def zerar(self, email: str) -> None:
        with self._trava:
            self._contagem.pop(email, None)


_bearer = HTTPBearer(auto_error=False, description="Código de sessão devolvido por /api/acesso/entrar")


def _repo(request: Request) -> ContasRepo:
    return request.app.state.contas


def exigir_sessao(
    credenciais: HTTPAuthorizationCredentials | None = Depends(_bearer), repo: ContasRepo = Depends(_repo)
) -> str:
    email = repo.email_da_sessao(credenciais.credentials) if credenciais else None
    if email is None:
        raise HTTPException(
            status_code=401, detail="Sua sessão terminou. Entre de novo.", headers={"WWW-Authenticate": "Bearer"}
        )
    return email


router = APIRouter(prefix="/api/acesso", tags=["acesso"])


@router.post("/entrar", response_model=SessaoResponse)
def entrar(body: LoginRequest, request: Request, repo: ContasRepo = Depends(_repo)):
    email = body.email.strip().lower()
    limite: LimiteDeTentativas = request.app.state.limite_login
    espera = limite.tentar(email)
    if espera:
        raise HTTPException(
            status_code=429,
            detail=f"Muitas tentativas. Espere {espera} segundos e tente de novo.",
            headers={"Retry-After": str(espera)},
        )
    sessao = repo.entrar(email, body.senha)
    if sessao is None:
        raise HTTPException(status_code=401, detail="E-mail ou senha incorretos.")  # não diz qual dos dois
    limite.zerar(email)
    return sessao


@router.post("/sair", status_code=204)
def sair(credenciais: HTTPAuthorizationCredentials | None = Depends(_bearer), repo: ContasRepo = Depends(_repo)):
    if credenciais:
        repo.sair(credenciais.credentials)
