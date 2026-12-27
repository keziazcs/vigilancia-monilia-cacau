"""API de triagem fitossanitária do cacau por foto (FastAPI).

Rodar localmente:  uvicorn app.main:app --reload --port 8000   (a partir da pasta backend/)
"""
from __future__ import annotations

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, File, HTTPException, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.concurrency import run_in_threadpool

from .config import get_settings
from .contas import ContasRepo, LimiteDeTentativas, router as acesso_router
from .imaging import ImageValidationError, load_image, quality_check
from .inference import load_classifier, run_triagem
from .ocorrencias import OcorrenciaRepo, router as ocorrencias_router
from .rag import RagService
from .schemas import HealthResponse, OrientacaoRequest, OrientacaoResponse, TriagemResponse

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
logger = logging.getLogger("cacau-api")


@asynccontextmanager
async def lifespan(app: FastAPI):
    settings = get_settings()
    app.state.settings = settings
    app.state.classifier = load_classifier(settings.model_path, settings.model_meta_path, settings.missing_model_policy)
    app.state.rag = RagService(settings)
    app.state.ocorrencias = OcorrenciaRepo(settings.database_url, settings.ocorrencias_db)
    app.state.contas = ContasRepo(
        settings.database_url, settings.ocorrencias_db, demo=(settings.demo_email, settings.demo_senha)
    )
    app.state.limite_login = LimiteDeTentativas()
    yield


app = FastAPI(
    title="Triagem do Cacau — API",
    version="0.1.0",
    description="Triagem por foto de doenças do fruto do cacau (foco: monilíase). Não é laudo.",
    lifespan=lifespan,
)

_settings = get_settings()
app.add_middleware(
    CORSMiddleware,
    allow_origins=_settings.allowed_origins,
    allow_methods=["GET", "POST", "PATCH", "DELETE"],
    allow_headers=["*"],
)
app.include_router(acesso_router)
app.include_router(ocorrencias_router)


async def _read_limited(file: UploadFile, max_bytes: int) -> bytes:
    """Lê em blocos e interrompe assim que passar do limite (não carrega arquivos gigantes na memória)."""
    chunks, total = [], 0
    while True:
        block = await file.read(1024 * 1024)
        if not block:
            break
        total += len(block)
        if total > max_bytes:
            raise HTTPException(status_code=413, detail=f"Arquivo maior que {max_bytes // (1024 * 1024)} MB.")
        chunks.append(block)
    return b"".join(chunks)


@app.get("/health", response_model=HealthResponse)
async def health(request: Request):
    clf = request.app.state.classifier
    return HealthResponse(
        status="ok",
        modelo_carregado=not clf.is_dummy,
        modelo_dummy=clf.is_dummy,
        versao_modelo=str(clf.meta.get("version")),
        classes=list(clf.meta["classes"]),
        rag_pronto=request.app.state.rag.ready,
    )


@app.post("/api/triagem", response_model=TriagemResponse)
async def triagem(request: Request, imagem: UploadFile = File(..., description="Foto do fruto (JPEG/PNG/WEBP)")):
    settings = request.app.state.settings
    data = await _read_limited(imagem, int(settings.max_upload_mb * 1024 * 1024))
    try:
        img = load_image(data, imagem.content_type, settings.max_image_pixels, settings.min_image_side)
    except ImageValidationError as exc:
        raise HTTPException(status_code=exc.status_code, detail=str(exc)) from exc
    avisos, critico = quality_check(img)
    # inferência é CPU-bound: roda fora do event loop
    result = await run_in_threadpool(run_triagem, request.app.state.classifier, img, avisos, critico)
    logger.info("triagem resultado=%s conf=%.3f tempo_ms=%s", result["resultado"], result["confianca"], result["tempo_ms"])
    return result  # a imagem não é armazenada (minimização de dados / LGPD)


@app.post("/api/orientacao", response_model=OrientacaoResponse)
async def orientacao(request: Request, body: OrientacaoRequest):
    rag: RagService = request.app.state.rag
    return await run_in_threadpool(rag.answer, body.pergunta, body.resultado_triagem)
