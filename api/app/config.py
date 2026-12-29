"""Configuração da API via variáveis de ambiente (nenhuma chave fica no código)."""
from __future__ import annotations

import os
from dataclasses import dataclass, field
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent


def _env_list(name: str, default: str) -> list[str]:
    raw = os.getenv(name, default)
    return [item.strip() for item in raw.split(",") if item.strip()]


@dataclass(frozen=True)
class Settings:
    # Modelo de visão
    model_path: Path = field(default_factory=lambda: Path(os.getenv("MODEL_PATH", BASE_DIR / "models" / "cacau_classifier.onnx")))
    model_meta_path: Path = field(default_factory=lambda: Path(os.getenv("MODEL_META_PATH", BASE_DIR / "models" / "model_meta.json")))
    # Se o ONNX não existir: "dummy" (sobe com modelo fictício, para dev/testes) ou "error" (falha no boot — use em produção)
    missing_model_policy: str = field(default_factory=lambda: os.getenv("MISSING_MODEL_POLICY", "dummy"))

    # Upload
    max_upload_mb: float = field(default_factory=lambda: float(os.getenv("MAX_UPLOAD_MB", "8")))
    max_image_pixels: int = field(default_factory=lambda: int(os.getenv("MAX_IMAGE_PIXELS", str(40_000_000))))
    min_image_side: int = field(default_factory=lambda: int(os.getenv("MIN_IMAGE_SIDE", "128")))

    # CORS (front Angular no Vercel)
    allowed_origins: list[str] = field(default_factory=lambda: _env_list("ALLOWED_ORIGINS", "http://localhost:4200"))

    # Registro de suspeitas (ocorrências)
    database_url: str = field(default_factory=lambda: os.getenv("DATABASE_URL", ""))  # Postgres/Supabase; vazio = SQLite
    ocorrencias_db: Path = field(default_factory=lambda: Path(os.getenv("OCORRENCIAS_DB", BASE_DIR / "data" / "ocorrencias.db")))

    # Conta de demonstração (as dos técnicos são criadas por scripts/contas.py); vazio = não existe
    demo_email: str = field(default_factory=lambda: os.getenv("DEMO_EMAIL", ""))
    demo_senha: str = field(default_factory=lambda: os.getenv("DEMO_SENHA", ""), repr=False)

    # RAG / LLM
    knowledge_dir: Path = field(default_factory=lambda: Path(os.getenv("KNOWLEDGE_DIR", BASE_DIR / "knowledge")))
    llm_provider: str = field(default_factory=lambda: os.getenv("LLM_PROVIDER", "none"))  # none | gemini | openai | bedrock
    gemini_api_key: str = field(default_factory=lambda: os.getenv("GEMINI_API_KEY", "").strip(), repr=False)
    gemini_model: str = field(default_factory=lambda: os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite"))
    # Endereço do Gemini compatível com a biblioteca openai (ai.google.dev/gemini-api/docs/openai, lido em 28/12/2026)
    gemini_base_url: str = field(default_factory=lambda: os.getenv("GEMINI_BASE_URL", "https://generativelanguage.googleapis.com/v1beta/openai/"))
    llm_timeout_s: float = field(default_factory=lambda: float(os.getenv("LLM_TIMEOUT_S", "15")))
    openai_model: str = field(default_factory=lambda: os.getenv("OPENAI_MODEL", "gpt-4o-mini"))
    openai_embedding_model: str = field(default_factory=lambda: os.getenv("OPENAI_EMBEDDING_MODEL", "text-embedding-3-small"))
    bedrock_model_id: str = field(default_factory=lambda: os.getenv("BEDROCK_MODEL_ID", ""))
    aws_region: str = field(default_factory=lambda: os.getenv("AWS_REGION", "us-east-1"))
    retriever_backend: str = field(default_factory=lambda: os.getenv("RETRIEVER_BACKEND", "lexical"))  # lexical | faiss
    rag_top_k: int = field(default_factory=lambda: int(os.getenv("RAG_TOP_K", "4")))


def get_settings() -> Settings:
    return Settings()
