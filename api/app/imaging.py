"""Validação segura do upload e checagens simples de qualidade da foto."""
from __future__ import annotations

import io

import numpy as np
from PIL import Image, ImageOps, UnidentifiedImageError

ALLOWED_FORMATS = {"JPEG", "PNG", "WEBP"}
ALLOWED_CONTENT_TYPES = {"image/jpeg", "image/jpg", "image/png", "image/webp"}

# Limiares heurísticos de qualidade (ajuste com fotos reais de campo)
BLUR_VAR_MIN = 60.0        # variância do Laplaciano abaixo disso -> foto borrada
BLUR_VAR_CRITICAL = 15.0
DARK_MEAN_MAX = 40.0       # brilho médio (0–255) abaixo disso -> escura
BRIGHT_MEAN_MIN = 225.0    # acima disso -> estourada


class ImageValidationError(ValueError):
    def __init__(self, message: str, status_code: int = 400):
        super().__init__(message)
        self.status_code = status_code


def load_image(data: bytes, content_type: str | None, max_pixels: int, min_side: int) -> Image.Image:
    if content_type and content_type.lower() not in ALLOWED_CONTENT_TYPES:
        raise ImageValidationError(
            f"Tipo de arquivo não suportado ({content_type}). Envie JPEG, PNG ou WEBP.", status_code=415
        )
    if not data:
        raise ImageValidationError("Arquivo vazio.")
    Image.MAX_IMAGE_PIXELS = max_pixels  # proteção contra 'decompression bomb'
    try:
        with Image.open(io.BytesIO(data)) as probe:
            fmt = probe.format
            probe.verify()  # checa integridade sem decodificar tudo
        if fmt not in ALLOWED_FORMATS:
            raise ImageValidationError(f"Formato {fmt} não suportado. Envie JPEG, PNG ou WEBP.", status_code=415)
        img = Image.open(io.BytesIO(data))
        img = ImageOps.exif_transpose(img)  # corrige rotação de fotos de celular
        img = img.convert("RGB")
    except ImageValidationError:
        raise
    except Image.DecompressionBombError as exc:
        raise ImageValidationError("Imagem com resolução excessiva.", status_code=413) from exc
    except (UnidentifiedImageError, OSError, SyntaxError) as exc:
        raise ImageValidationError("Arquivo não é uma imagem válida ou está corrompido.", status_code=415) from exc
    if min(img.size) < min_side:
        raise ImageValidationError(f"Imagem muito pequena ({img.size[0]}x{img.size[1]}); mínimo {min_side}px no menor lado.")
    return img


def _laplacian_var(gray: np.ndarray) -> float:
    g = gray.astype(np.float32)
    lap = -4 * g[1:-1, 1:-1] + g[:-2, 1:-1] + g[2:, 1:-1] + g[1:-1, :-2] + g[1:-1, 2:]
    return float(lap.var())


def quality_check(img: Image.Image) -> tuple[list[str], bool]:
    """Retorna (avisos, critico). Calculado numa versão reduzida (máx. 512 px) para ser barato."""
    small = img.copy()
    small.thumbnail((512, 512))
    gray = np.asarray(small.convert("L"))
    avisos: list[str] = []
    critico = False
    blur = _laplacian_var(gray)
    mean = float(gray.mean())
    if blur < BLUR_VAR_MIN:
        avisos.append("foto possivelmente fora de foco")
        critico |= blur < BLUR_VAR_CRITICAL
    if mean < DARK_MEAN_MAX:
        avisos.append("foto muito escura")
        critico |= mean < DARK_MEAN_MAX / 2
    elif mean > BRIGHT_MEAN_MIN:
        avisos.append("foto muito clara/estourada")
        critico |= mean > 245
    return avisos, critico
