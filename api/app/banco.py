"""Conexão com o banco: SQLite por padrão (desenvolvimento) ou Postgres/Supabase com DATABASE_URL."""
from __future__ import annotations

import sqlite3
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path


def agora() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


class Banco:
    """Uma conexão por operação: simples, segura entre threads e suficiente para o volume do MVP."""

    # nome da tabela -> comando de criação. Tipos escolhidos para funcionar igual nos dois bancos (datas em ISO 8601 UTC).
    TABELAS: dict[str, str] = {}

    def __init__(self, database_url: str, sqlite_path: Path):
        self.database_url = database_url
        self.sqlite_path = Path(sqlite_path)
        self._pronto = False

    @contextmanager
    def _conn(self):
        if self.database_url:
            import psycopg  # dependência necessária só com DATABASE_URL

            # prepare_threshold=None: compatível com o pooler do Supabase em modo transação
            conn = psycopg.connect(self.database_url, connect_timeout=10, prepare_threshold=None)
        else:
            self.sqlite_path.parent.mkdir(parents=True, exist_ok=True)
            conn = sqlite3.connect(self.sqlite_path, timeout=10)
        try:
            if not self._pronto:
                for tabela, ddl in self.TABELAS.items():
                    conn.execute(ddl)
                    if self.database_url:  # RLS sem políticas: a chave pública do Supabase não lê nada
                        conn.execute(f"alter table {tabela} enable row level security")
                self._ao_preparar(conn)
                conn.commit()
                self._pronto = True
            yield conn
            conn.commit()
        except BaseException:
            conn.rollback()
            raise
        finally:
            conn.close()

    def _ao_preparar(self, conn) -> None:
        """Gancho para o que precisa rodar uma vez, na primeira conexão."""

    def _sql(self, sql: str) -> str:
        return sql.replace("?", "%s") if self.database_url else sql
