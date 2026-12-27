# Imagem leve para Render / Hugging Face Spaces (Docker). Inferência só em CPU.
FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    OMP_NUM_THREADS=1

WORKDIR /app

COPY requirements.txt .
RUN pip install -r requirements.txt

COPY app ./app
COPY knowledge ./knowledge
# Copie o modelo treinado para backend/models/ antes do build (cacau_classifier.onnx + model_meta.json)
COPY models ./models

# Usuário sem privilégios (HF Spaces exige UID 1000)
RUN useradd -m -u 1000 appuser && mkdir -p /app/data && chown -R appuser /app
USER appuser

# Render injeta $PORT; HF Spaces usa 7860 por padrão
ENV PORT=7860
EXPOSE 7860
CMD ["sh", "-c", "uvicorn app.main:app --host 0.0.0.0 --port ${PORT} --workers 1"]
