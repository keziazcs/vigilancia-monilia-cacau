"""Grava suspeitas SIMULADAS para demonstrar o mapa. Nenhuma corresponde a um caso real.

Uso (na pasta api/):  python scripts/seed_demo.py            -> grava as simuladas
                      python scripts/seed_demo.py --limpar   -> apaga só as simuladas
Com DATABASE_URL no ambiente, grava no Postgres; sem ela, no SQLite local.
"""
from __future__ import annotations

import argparse
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.config import get_settings  # noqa: E402
from app.ocorrencias import OcorrenciaRepo  # noqa: E402
from app.schemas import OcorrenciaCreate  # noqa: E402

# município, lat, lon (aproximadas; None = sem localização), resultado, p(monília), sinais, situação, dias atrás
SIMULADAS = [
    ("Ilhéus", -14.79, -39.05, "suspeita_monilia", 0.62, ["mancha_oleosa", "po_branco_creme"], "nova", 1),
    ("Ilhéus", -14.79, -39.05, "suspeita_monilia", 0.41, ["mancha_oleosa"], "nova", 2),
    ("Itabuna", -14.79, -39.28, "incerto", 0.22, ["deformacao"], "nova", 3),
    ("Itabuna", -14.84, -39.25, "suspeita_monilia", 0.88, [], "nova", 5),
    ("Uruçuca", None, None, "nao_analisada", None, ["mancha_oleosa"], "nova", 7),
    ("Camacan", -15.42, -39.49, "suspeita_monilia", 0.55, ["deformacao", "mancha_oleosa"], "comunicada_adab", 4),
    ("Una", -15.29, -39.08, "podridao_parda", 0.11, ["mancha_oleosa"], "descartada", 6),
    ("Gandu", -13.74, -39.49, "suspeita_monilia", 0.36, [], "descartada", 9),
]


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--limpar", action="store_true", help="apaga os registros simulados")
    args = ap.parse_args()
    s = get_settings()
    repo = OcorrenciaRepo(s.database_url, s.ocorrencias_db)
    antigas = [o for o in repo.listar() if o["simulado"]]
    for o in antigas:  # rodar duas vezes não duplica
        repo.apagar(o["id"])
    if args.limpar:
        print(f"{len(antigas)} registros simulados apagados.")
        return
    agora = datetime.now(timezone.utc)
    for mun, lat, lon, res, pm, sinais, status, dias in SIMULADAS:
        body = OcorrenciaCreate(
            municipio=mun, lat=lat, lon=lon, consentimento_localizacao=lat is not None,
            versao_consentimento="simulado",
            resultado=res, confianca=max(pm, 1 - pm) if pm is not None else 0, prob_monilia=pm, sinais=sinais, versao_modelo="simulado",
        )
        repo.criar(body, simulado=True, status=status, criado_em=(agora - timedelta(days=dias)).isoformat(timespec="seconds"))
    print(f"{len(SIMULADAS)} registros SIMULADOS gravados.")


if __name__ == "__main__":
    main()
