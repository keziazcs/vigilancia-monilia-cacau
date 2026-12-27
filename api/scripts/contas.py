"""Cria e administra as contas dos técnicos. Não há cadastro aberto no aplicativo.

Uso (na pasta api/):  python scripts/contas.py salvar EMAIL    -> cria a conta ou troca a senha (pergunta a senha)
                      python scripts/contas.py apagar EMAIL    -> apaga a conta e encerra as sessões dela
                      python scripts/contas.py listar
Com DATABASE_URL no ambiente, mexe no Postgres; sem ela, no SQLite local.
"""
from __future__ import annotations

import argparse
import sys
from getpass import getpass
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.config import get_settings  # noqa: E402
from app.contas import SENHA_MIN, ContasRepo, normalizar_email, validar_senha  # noqa: E402


def main() -> None:
    ap = argparse.ArgumentParser(description="Contas dos técnicos")
    sub = ap.add_subparsers(dest="acao", required=True)
    for acao in ("salvar", "apagar"):
        sub.add_parser(acao).add_argument("email")
    sub.add_parser("listar")
    args = ap.parse_args()

    s = get_settings()
    repo = ContasRepo(s.database_url, s.ocorrencias_db)
    print("Banco:", "Postgres (DATABASE_URL)" if s.database_url else f"SQLite local ({s.ocorrencias_db})")
    try:
        if args.acao == "salvar":
            email = normalizar_email(args.email)
            senha = validar_senha(getpass(f"Senha (mínimo {SENHA_MIN} caracteres, não aparece ao digitar): "))
            if getpass("Repita a senha: ") != senha:
                raise ValueError("As senhas não são iguais.")
            repo.salvar(email, senha)
            print(f"Conta {email} pronta.")
        elif args.acao == "apagar":
            print("Conta apagada." if repo.apagar(args.email) else "Não existe conta com esse e-mail.")
        else:
            contas = repo.listar()
            for email, demo in contas:
                print(email, "(demonstração)" if demo else "")
            print(f"{len(contas)} conta(s).")
    except ValueError as exc:
        sys.exit(str(exc))


if __name__ == "__main__":
    main()
