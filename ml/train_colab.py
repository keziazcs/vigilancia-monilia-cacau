# -*- coding: utf-8 -*-
"""Treino do classificador de triagem do fruto do cacau (sadio / monilia / podridao_parda).

Formato: script com células "# %%" (abre como notebook no VS Code/Colab; ou rode tudo com `python train_colab.py`).

Uso, preparação dos dados e tempos: ml/README.md. Resultados e limitações: ml/RESULTADOS.md.
Teste rápido do pipeline, sem GPU e sem internet (dados sintéticos; as métricas não têm significado):
    python ml/train_colab.py --smoke --out /tmp/cacau_smoke

Fontes de dados:
  1. CocoaMoniliaDataSet (Zenodo 10.5281/zenodo.17716661, CC BY 4.0) — baixado automaticamente (6,2 GB).
     Classes h0/m1/m2/m3 com anotações COCO; usamos recortes por fruto (bbox + margem) e a foto inteira.
  2. Mendeley ykbtpsyfv9 (CC BY 4.0, sadio x monilia) — baixe o zip manualmente pelo botão "Download All" e
     passe --mendeley-zip. Pastas são mapeadas para classes por palavra-chave (confira o log!).
  3. Kaggle serranosebas/enfermedades-cacao-yolov4 (ODbL, YOLO: healthy/monilia/phytophthora) — única fonte
     aberta de podridão-parda (Phytophthora) com licença clara. Baixe pelo Kaggle e passe --yolo-zip.
  4. Kaggle bryandarquea/cocoa-diseases (Peru, CC BY-NC-SA 4.0) — SOMENTE teste externo, nunca treino: --external-zip.
"""

# %% [1] Configuração
from __future__ import annotations

import argparse
import json
import math
import os
import random
import re
import shutil
import sys
import time
import urllib.request
import zipfile
from collections import Counter, defaultdict
from dataclasses import asdict, dataclass, field
from datetime import datetime, timezone
from pathlib import Path

import numpy as np
from PIL import Image, ImageOps

CLASSES = ["sadio", "monilia", "podridao_parda"]
MONILIA = "monilia"
IMAGENET_MEAN = [0.485, 0.456, 0.406]
IMAGENET_STD = [0.229, 0.224, 0.225]
ZENODO_URL = "https://zenodo.org/records/17716661/files/CocoaMoniliaDataSet.zip?download=1"

# mapeamento por palavra-chave (nome de pasta ou classe YOLO, minúsculo, sem acento) -> classe do MVP
KEYWORD_MAP = [
    (r"monil", "monilia"),
    (r"phyto|fito|black.?pod|podrid|mazorca.?negra", "podridao_parda"),  # "Fitoftora" na base da UNAB
    (r"health|sano|sana|sadio|h0|^healthy", "sadio"),
]


@dataclass
class Config:
    out: str = "/content/artifacts"
    data_root: str = "/content/data"
    mendeley_zip: str = ""
    yolo_zip: str = ""
    external_zip: str = ""           # base externa (Peru): só avaliação, nunca entra em treino/validação/limiares
    cocoa_zip: str = ""              # CocoaMoniliaDataSet.zip já baixado (dispensa o download)
    reuse_crops: bool = False        # reaproveita os recortes de uma execução anterior (útil para rodar várias seeds)
    split_seed: int = 42             # o split fica fixo quando só --seed muda (compara seeds no MESMO teste)
    min_box_px: int = 150            # menor lado do fruto; abaixo disso é fruto de fundo, não o objeto da foto
    holdout_source: str = ""        # ex.: "mendeley" -> toda essa fonte vira teste (mede generalização entre fontes)
    extra_ood_dir: str = ""          # pasta com fotos fora de distribuição (outros frutos, folhas, fotos da Bahia...)
    model_name: str = "tf_efficientnet_b0.ns_jft_in1k"  # pesos Noisy Student: generalizaram melhor que os da ImageNet comum
    pretrained: bool = True
    weights_file: str = ""           # pesos ImageNet (.pth) já baixados; vazio = timm baixa sozinho
    img_size: int = 224
    crop_cache_size: int = 384      # lado maior dos recortes salvos em disco (acelera o treino)
    bbox_margin: float = 0.15
    batch_size: int = 32
    epochs_full: int = 4             # ajuste fino CURTO e suave: o longo (lr 3e-4) piorou muito na base externa
    lr_full: float = 1e-4
    lp_c: float = 0.003              # regularização do classificador linear que inicializa a cabeça
    weight_decay: float = 0.02
    label_smoothing: float = 0.05
    num_workers: int = 2
    seed: int = 42
    whole_photos: bool = True        # treino, calibração e limiar usam também a foto inteira, que é o que o app recebe
    monilia_threshold: float = 0.0   # limiar fixado à mão a partir da validação; 0 = regra do target_recall_monilia
    checkpoint: str = ""             # pesos já treinados (.pt): pula o treino e refaz calibração, avaliação e exportação
    test_frac: float = 0.15
    val_frac: float = 0.15
    group_gap_seconds: int = 30    # EXIF: mesma câmera e mesmo rótulo com intervalo <= 30 s = provável mesmo fruto
    group_gap_seconds_yolo: int = 6  # na base da UNAB o fotógrafo troca de árvore a cada ~9 s; repetições vêm em <= 5 s
    dup_hamming: int = 6           # dHash: distância <= 6 bits = quase-duplicata (mesmo grupo)
    target_recall_monilia: float = 0.95
    target_selective_acc: float = 0.92
    max_abstention: float = 0.30
    default_conf: float = 0.60       # limiar de confiança se a meta de acurácia seletiva não for atingível
    smoke: bool = False
    mount_drive: bool = False
    download: bool = True


def parse_config(argv=None) -> Config:
    ap = argparse.ArgumentParser()
    for f_name, f_def in Config.__dataclass_fields__.items():
        default = f_def.default
        flag = "--" + f_name.replace("_", "-")
        if isinstance(default, bool):
            ap.add_argument(flag, action="store_true", default=default)
            if default:
                ap.add_argument("--no-" + f_name.replace("_", "-"), dest=f_name, action="store_false")
        else:
            ap.add_argument(flag, type=type(default), default=default)
    args, _unknown = ap.parse_known_args(argv)  # ignora argumentos que o Jupyter/Colab injeta
    cfg = Config(**vars(args))
    if cfg.smoke:
        cfg.pretrained, cfg.download = False, False
        cfg.model_name = "mobilenetv3_small_100"
        cfg.epochs_full, cfg.batch_size, cfg.num_workers, cfg.img_size = 2, 8, 0, 96
        cfg.data_root = str(Path(cfg.out) / "data")
    return cfg


CFG = parse_config()
OUT = Path(CFG.out)
OUT.mkdir(parents=True, exist_ok=True)
DATA = Path(CFG.data_root)
DATA.mkdir(parents=True, exist_ok=True)
CROPS = DATA / "crops"
print("Config:", json.dumps(asdict(CFG), indent=1))

# %% [2] Ambiente (torch/timm importados aqui para o resto do script ser legível sem GPU)
import torch
import torch.nn as nn
import torch.nn.functional as F
import timm
from torch.utils.data import DataLoader, Dataset, WeightedRandomSampler
from torchvision import transforms as T


def seed_everything(seed: int):
    random.seed(seed)
    np.random.seed(seed)
    torch.manual_seed(seed)
    torch.cuda.manual_seed_all(seed)


seed_everything(CFG.seed)
DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")
print("Dispositivo:", DEVICE, "| torch", torch.__version__, "| timm", timm.__version__)
if CFG.mount_drive:
    from google.colab import drive  # type: ignore

    drive.mount("/content/drive")


# %% [3] Download e extração
def download(url: str, dest: Path, chunk: int = 8 * 1024 * 1024) -> Path:
    if dest.exists() and dest.stat().st_size > 0:
        print("Já existe:", dest)
        return dest
    tmp = dest.with_suffix(dest.suffix + ".part")
    print("Baixando", url)
    with urllib.request.urlopen(url) as r, open(tmp, "wb") as f:
        total = int(r.headers.get("Content-Length", 0))
        done, t0 = 0, time.time()
        while True:
            buf = r.read(chunk)
            if not buf:
                break
            f.write(buf)
            done += len(buf)
            if total:
                print(f"\r  {done / 1e9:.2f}/{total / 1e9:.2f} GB ({done / max(time.time() - t0, 1e-6) / 1e6:.1f} MB/s)", end="")
    print()
    tmp.rename(dest)
    return dest


def extract(zip_path: Path, dest: Path) -> Path:
    marker = dest / ".extracted"
    if marker.exists():
        return dest
    dest.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(zip_path) as z:
        for member in z.infolist():  # evita 'zip slip'
            target = (dest / member.filename).resolve()
            if not str(target).startswith(str(dest.resolve())):
                raise RuntimeError(f"Caminho suspeito no zip: {member.filename}")
        z.extractall(dest)
    marker.touch()
    return dest


# %% [4] Ingestão -> recortes padronizados + metadados
IMG_EXT = {".jpg", ".jpeg", ".png", ".webp", ".bmp"}


def norm(s: str) -> str:
    import unicodedata

    s = unicodedata.normalize("NFKD", s.lower())
    return "".join(c for c in s if not unicodedata.combining(c))


def map_label(name: str) -> str | None:
    n = norm(name)
    for pattern, label in KEYWORD_MAP:
        if re.search(pattern, n):
            return label
    return None


PAD_RGB = tuple(round(255 * m) for m in IMAGENET_MEAN)


def pad_square(img: Image.Image) -> Image.Image:
    """Completa a imagem até um quadrado (cor média da ImageNet). IGUAL a api/app/inference.py::pad_square."""
    img = img.convert("RGB")
    side = max(img.size)
    out = Image.new("RGB", (side, side), PAD_RGB)
    out.paste(img, ((side - img.width) // 2, (side - img.height) // 2))
    return out


def square_context(box, others, W: int, H: int):
    """Janela quadrada com o fruto INTEIRO e fundo real, como numa foto do app. None se outro fruto de classe
    diferente ocupa mais de 10% da janela (nesse caso usa-se só a caixa do fruto)."""
    x0, y0, x1, y1 = box
    side = min((1 + CFG.bbox_margin) * max(x1 - x0, y1 - y0), W, H)
    if side < max(x1 - x0, y1 - y0):  # fruto maior que o lado menor da foto: não cabe em janela quadrada
        return None
    sx = min(max(0, (x0 + x1 - side) / 2), W - side)
    sy = min(max(0, (y0 + y1 - side) / 2), H - side)
    for a0, b0, a1, b1 in others:
        iw, ih = min(sx + side, a1) - max(sx, a0), min(sy + side, b1) - max(sy, b0)
        if iw > 0 and ih > 0 and iw * ih > 0.10 * side * side:
            return None
    return (int(sx), int(sy), int(sx + side), int(sy + side))


def save_crop(img: Image.Image, box, label: str, name: str, others=()) -> Path:
    """box = (x0, y0, x1, y1) em pixels ou None (imagem inteira); others = caixas de frutos de OUTRA classe."""
    window = square_context(box, others, *img.size) if box is not None else None
    if window is not None:
        img = img.crop(window)
    elif box is not None:
        x0, y0, x1, y1 = box
        w, h = x1 - x0, y1 - y0
        m = CFG.bbox_margin
        x0, y0 = max(0, x0 - m * w), max(0, y0 - m * h)
        x1, y1 = min(img.width, x1 + m * w), min(img.height, y1 + m * h)
        img = img.crop((int(x0), int(y0), int(math.ceil(x1)), int(math.ceil(y1))))
    img = img.convert("RGB")
    img.thumbnail((CFG.crop_cache_size, CFG.crop_cache_size), Image.Resampling.LANCZOS)
    path = CROPS / label / f"{name}.jpg"
    path.parent.mkdir(parents=True, exist_ok=True)
    img.save(path, quality=92)
    return path


def exif_info(im: Image.Image) -> tuple[float | None, str]:
    """(instante da foto em segundos, câmera). O nome do arquivo NÃO serve: em parte da base ele é a hora da exportação."""
    ex = im.getexif()
    raw = ex.get_ifd(0x8769).get(36867) or ex.get(306)
    try:
        ts = datetime.strptime(str(raw).strip()[:19].replace(" 24:", " 00:"), "%Y:%m:%d %H:%M:%S").timestamp()
    except ValueError:
        ts = None
    return ts, str(ex.get(272, "")).strip()


def ingest_cocoa_monilia(root: Path) -> list[dict]:
    """CocoaMoniliaDataSet: cocoapod(s)_images/{h0,m1,m2,m3} + COCO_annotations/instances_{cls}.json."""
    rows: list[dict] = []
    fine_to_label = {"h0": "sadio", "m1": "monilia", "m2": "monilia", "m3": "monilia"}
    ann_files = {p.stem.replace("instances_", ""): p for p in root.rglob("instances_*.json")}
    if not ann_files:
        raise FileNotFoundError(f"Anotações COCO não encontradas em {root}")
    img_index = {p.name: p for p in root.rglob("*") if p.suffix.lower() in IMG_EXT and "mask" not in str(p).lower()}
    out_of_bounds_raw = total_boxes = 0
    skipped, seen = Counter(), set()
    for fine, ann_path in sorted(ann_files.items()):
        coco = json.loads(ann_path.read_text())
        images = {im["id"]: im for im in coco["images"]}
        cat_name = {c["id"]: c["name"] for c in coco["categories"]}
        by_img = defaultdict(list)
        for a in coco["annotations"]:
            by_img[a["image_id"]].append(a)
        for img_id, anns in by_img.items():
            info = images[img_id]
            src = img_index.get(Path(info["file_name"]).name)
            if src is None:
                print("  imagem ausente:", info["file_name"])
                continue
            with Image.open(src) as im:
                raw_w, raw_h = im.size
                ts, camera = exif_info(im)
                # as caixas foram desenhadas com a foto JÁ girada pelo EXIF. Fotos quadradas escondem isso (o tamanho
                # não muda ao girar), então o EXIF é aplicado sempre que o resultado casa com o tamanho do COCO.
                upright = ImageOps.exif_transpose(im)
                expected = (info.get("width", raw_w), info.get("height", raw_h))
                im = upright if upright.size == expected else im.copy()
                if im.size != expected:
                    skipped["tamanho não casa com o COCO"] += len(anns)
                    continue
            for k, a in enumerate(anns):
                x, y, w, h = a["bbox"]
                total_boxes += 1
                # rótulo do FRUTO (categoria da anotação), não da pasta: ~12% dos frutos diferem da pasta da foto
                real = cat_name[a["category_id"]]
                key = (Path(src).stem, round(x), round(y), round(w), round(h))
                if real not in fine_to_label:
                    skipped[f"classe {real} (não documentada)"] += 1
                    continue
                if key in seen:
                    skipped["fruto repetido em outra pasta"] += 1
                    continue
                if min(w, h) < CFG.min_box_px:
                    skipped["fruto pequeno demais"] += 1
                    continue
                seen.add(key)
                if x + w > im.width + 2 or y + h > im.height + 2:
                    out_of_bounds_raw += 1
                path = save_crop(im, (x, y, x + w, y + h), fine_to_label[real], f"cmd_{fine}_{real}_{Path(src).stem}_{k}",
                                 [(b[0], b[1], b[0] + b[2], b[1] + b[3]) for o in anns for b in [o["bbox"]]
                                  if fine_to_label.get(cat_name[o["category_id"]]) != fine_to_label[real]])
                rows.append({"path": str(path), "label": fine_to_label[real], "fine": real, "source": "cocoamonilia",
                             "stem": Path(src).stem, "ts": ts, "camera": camera})
    print(f"CocoaMonilia: {len(rows)} recortes; descartados: {dict(skipped)}; bboxes fora da imagem: {out_of_bounds_raw}/{total_boxes}")
    if total_boxes and out_of_bounds_raw / total_boxes > 0.02:
        print("  ATENÇÃO: muitas bboxes fora da imagem — verifique orientação EXIF na grade de amostras!")
    return rows


def ingest_class_folders(root: Path, source: str) -> list[dict]:
    """Dataset em pastas por classe (ex.: Mendeley). Rótulo = primeira pasta ancestral que casa com KEYWORD_MAP."""
    rows, unmapped = [], Counter()
    for p in sorted(root.rglob("*")):
        if p.suffix.lower() not in IMG_EXT:
            continue
        label = next((map_label(part) for part in reversed(p.relative_to(root).parts[:-1]) if map_label(part)), None)
        if label is None:
            unmapped[str(p.parent.relative_to(root))] += 1
            continue
        with Image.open(p) as im:
            im = ImageOps.exif_transpose(im)
            path = save_crop(im, None, label, f"{source}_{label}_{p.stem}")
        rows.append({"path": str(path), "label": label, "fine": label, "source": source, "stem": p.stem})
    print(f"{source}: {len(rows)} imagens; por classe: {Counter(r['label'] for r in rows)}")
    if unmapped:
        print(f"  pastas NÃO mapeadas (ignoradas): {dict(unmapped)} — ajuste KEYWORD_MAP se necessário")
    return rows


def ingest_yolo(root: Path, source: str) -> list[dict]:
    """Dataset YOLO (Darknet): <img>.jpg + <img>.txt com 'cls cx cy w h' normalizados; nomes em obj.names/classes.txt."""
    names_file = next((p for pat in ("obj.names", "classes.txt", "*.names", "_darknet.labels") for p in root.rglob(pat)), None)
    if names_file is None:
        raise FileNotFoundError(f"Arquivo de nomes de classes (obj.names/classes.txt) não encontrado em {root}")
    class_names = [l.strip() for l in names_file.read_text().splitlines() if l.strip()]
    id_to_label = {i: map_label(n) for i, n in enumerate(class_names)}
    print(f"{source}: classes YOLO {class_names} -> {id_to_label}")
    rows = []
    for img_path in sorted(p for p in root.rglob("*") if p.suffix.lower() in IMG_EXT):
        txt = img_path.with_suffix(".txt")
        if not txt.exists():
            continue
        with Image.open(img_path) as im:
            ts, camera = exif_info(im)
            im = im.copy()  # YOLO normalmente rotulado sobre o pixel bruto (sem EXIF)
        W, H = im.size
        lines = txt.read_text().splitlines()
        all_boxes = [(id_to_label.get(int(q[0])), *(float(v) for v in q[1:5])) for q in map(str.split, lines) if len(q) >= 5]
        for k, line in enumerate(lines):
            parts = line.split()
            if len(parts) < 5:
                continue
            label = id_to_label.get(int(parts[0]))
            if label is None:
                continue
            cx, cy, w, h = (float(v) for v in parts[1:5])
            box = ((cx - w / 2) * W, (cy - h / 2) * H, (cx + w / 2) * W, (cy + h / 2) * H)
            if min(w * W, h * H) < CFG.min_box_px:  # frutos minúsculos no fundo não servem para classificação
                continue
            path = save_crop(im, box, label, f"{source}_{label}_{img_path.stem}_{k}",
                             [((bx - bw / 2) * W, (by - bh / 2) * H, (bx + bw / 2) * W, (by + bh / 2) * H)
                              for lb, bx, by, bw, bh in all_boxes if lb != label])
            rows.append({"path": str(path), "label": label, "fine": label, "source": source, "stem": img_path.stem,
                         "ts": ts, "camera": camera})
    print(f"{source}: {len(rows)} recortes; por classe: {Counter(r['label'] for r in rows)}")
    return rows


def make_synthetic_dataset(root: Path, n_per_fine: int = 12) -> Path:
    """Gera um mini-dataset no layout do CocoaMoniliaDataSet (somente para --smoke)."""
    rng = np.random.default_rng(0)
    colors = {"h0": (60, 140, 50), "m1": (150, 140, 60), "m2": (110, 70, 30), "m3": (200, 190, 170)}
    (root / "COCO_annotations").mkdir(parents=True, exist_ok=True)
    base_ts = 1728667861354
    for fi, (fine, color) in enumerate(colors.items()):
        img_dir = root / "cocoapods_images" / fine
        img_dir.mkdir(parents=True, exist_ok=True)
        coco = {"images": [], "annotations": [], "categories": [{"id": 1, "name": fine}]}
        for i in range(n_per_fine):
            arr = rng.integers(0, 40, size=(320, 320, 3)).astype(np.int16) + np.array(color, dtype=np.int16)
            name = f"{base_ts + fi * 10_000_000 + i * 400_000}.jpg"  # ~6,7 min entre fotos
            Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8)).save(img_dir / name)
            coco["images"].append({"id": i, "file_name": name, "width": 320, "height": 320})
            coco["annotations"].append({"id": i, "image_id": i, "category_id": 1, "bbox": [40, 40, 220, 240]})
        (root / "COCO_annotations" / f"instances_{fine}.json").write_text(json.dumps(coco))
    # algumas imagens de "podridão" em pastas por classe para exercitar ingest_class_folders
    for i in range(n_per_fine * 2):
        d = root.parent / "synthetic_folders" / "Phytophthora"
        d.mkdir(parents=True, exist_ok=True)
        arr = rng.integers(0, 30, size=(256, 256, 3)) + np.array((30, 20, 20))
        Image.fromarray(arr.astype(np.uint8)).save(d / f"p_{i}.jpg")
    return root


rows: list[dict] = []
rows_cache = DATA / "rows.json"
if CFG.reuse_crops and rows_cache.exists():
    rows = json.loads(rows_cache.read_text(encoding="utf-8"))
    print("Recortes reaproveitados:", len(rows))
else:
    if CROPS.exists():
        shutil.rmtree(CROPS)
    if CFG.smoke:
        syn = make_synthetic_dataset(DATA / "synthetic" / "CocoaMoniliaDataSet")
        rows += ingest_cocoa_monilia(syn)
        rows += ingest_class_folders(DATA / "synthetic" / "synthetic_folders", "synthetic_phyto")
    else:
        if CFG.cocoa_zip or CFG.download:
            z = Path(CFG.cocoa_zip) if CFG.cocoa_zip else download(ZENODO_URL, DATA / "CocoaMoniliaDataSet.zip")
            rows += ingest_cocoa_monilia(extract(z, DATA / "cocoamonilia"))
        if CFG.mendeley_zip:
            rows += ingest_class_folders(extract(Path(CFG.mendeley_zip), DATA / "mendeley"), "mendeley")
        if CFG.yolo_zip:
            rows += ingest_yolo(extract(Path(CFG.yolo_zip), DATA / "yolov4"), "yolov4_unab")
    rows_cache.write_text(json.dumps(rows, ensure_ascii=False), encoding="utf-8")

if not rows:
    sys.exit("Nenhuma imagem ingerida. Verifique os caminhos/downloads.")
present = sorted({r["label"] for r in rows})
missing = [c for c in CLASSES if c not in present]
if missing:
    print(f"ATENÇÃO: classes sem dados: {missing}. O modelo será treinado só com {present}.")
    CLASSES = [c for c in CLASSES if c in present]
assert MONILIA in CLASSES, "Sem imagens de monilíase não há produto: confira os downloads."
print("Total:", len(rows), Counter((r["source"], r["label"]) for r in rows))


# %% [5] Grupos anti-vazamento: sessão de fotos (horário EXIF) + quase-duplicatas (dHash)
def dhash(path: str, size: int = 8) -> int:
    with Image.open(path) as im:
        g = np.asarray(im.convert("L").resize((size + 1, size), Image.Resampling.BILINEAR), dtype=np.int16)
    bits = (g[:, 1:] > g[:, :-1]).flatten()
    return int("".join("1" if b else "0" for b in bits), 2)


class UnionFind:
    def __init__(self, n):
        self.p = list(range(n))

    def find(self, a):
        while self.p[a] != a:
            self.p[a] = self.p[self.p[a]]
            a = self.p[a]
        return a

    def union(self, a, b):
        self.p[self.find(a)] = self.find(b)


uf = UnionFind(len(rows))
# (a) recortes da mesma foto e fotos em sequência (horário EXIF, mesma câmera e mesmo rótulo)
by_key = defaultdict(list)
for i, r in enumerate(rows):
    by_key[(r["source"], r["stem"])].append(i)
for idxs in by_key.values():
    for j in idxs[1:]:
        uf.union(idxs[0], j)
seq = defaultdict(list)
for i, r in enumerate(rows):
    if r.get("ts") is not None:
        seq[(r["source"], r["camera"], r["fine"])].append((r["ts"], i))
for (src_name, _cam, _fine), items in seq.items():
    items.sort()
    gap = CFG.group_gap_seconds_yolo if src_name.startswith("yolov4") else CFG.group_gap_seconds
    for (t0, i0), (t1, i1) in zip(items, items[1:]):
        if t1 - t0 <= gap:
            uf.union(i0, i1)
print("Frutos com horário EXIF:", sum(r.get("ts") is not None for r in rows), "de", len(rows))
# (b) quase-duplicatas entre quaisquer fontes (o mesmo fruto/foto pode estar em 2 datasets)
hashes = np.array([dhash(r["path"]) for r in rows], dtype=np.uint64)
n_dup = 0
for i in range(len(rows)):
    x = np.bitwise_xor(hashes[i + 1 :], hashes[i])
    dist = np.unpackbits(x.view(np.uint8).reshape(-1, 8), axis=1).sum(axis=1)
    for j in np.nonzero(dist <= CFG.dup_hamming)[0]:
        uf.union(i, i + 1 + int(j))
        n_dup += 1
groups = np.array([uf.find(i) for i in range(len(rows))])
group_sizes = Counter(groups.tolist())
print(f"Grupos: {len(group_sizes)} para {len(rows)} recortes; pares quase-duplicados unidos: {n_dup}; maior grupo: {max(group_sizes.values())}")
if max(group_sizes.values()) > 0.05 * len(rows):
    print("  ATENÇÃO: grupo gigante (>5% dos dados) — dHash pode estar unindo frutos diferentes; reduza --dup-hamming ou --group-gap-seconds")

# %% [6] Split estratificado por grupo (treino/val/teste)
from sklearn.model_selection import StratifiedGroupKFold

labels_all = np.array([CLASSES.index(r["label"]) for r in rows])
strat = np.array([f"{r['source']}|{r['fine']}" for r in rows])  # estratifica por fonte+estágio, não só pela classe
idx_all = np.arange(len(rows))


def group_split(idx, frac, seed):
    k = max(2, round(1 / frac))
    sgkf = StratifiedGroupKFold(n_splits=k, shuffle=True, random_state=seed)
    tr, te = next(sgkf.split(idx, strat[idx], groups[idx]))
    return idx[tr], idx[te]


if CFG.holdout_source:
    src_arr = np.array([r["source"] for r in rows])
    assert CFG.holdout_source in set(src_arr), f"fonte {CFG.holdout_source} não ingerida"
    test_idx, trval_idx = idx_all[src_arr == CFG.holdout_source], idx_all[src_arr != CFG.holdout_source]
    # grupos que cruzam fontes (quase-duplicatas) saem do treino para não vazar
    trval_idx = trval_idx[~np.isin(groups[trval_idx], groups[test_idx])]
    print(f"Teste = fonte inteira '{CFG.holdout_source}' ({len(test_idx)} recortes)")
else:
    trval_idx, test_idx = group_split(idx_all, CFG.test_frac, CFG.split_seed)
train_idx, val_idx = group_split(trval_idx, CFG.val_frac / (1 - CFG.test_frac), CFG.split_seed + 1)
assert not (set(groups[train_idx]) & set(groups[test_idx])) and not (set(groups[train_idx]) & set(groups[val_idx]))
for name, ix in [("treino", train_idx), ("val", val_idx), ("teste", test_idx)]:
    print(f"{name}: {len(ix)}", dict(Counter(rows[i]["label"] for i in ix)))
split_df = [{**rows[i], "split": s, "group": int(groups[i])} for s, ix in
            [("train", train_idx), ("val", val_idx), ("test", test_idx)] for i in ix]
(OUT / "splits.json").write_text(json.dumps(split_df, ensure_ascii=False))

# %% [6b] Fotos inteiras. O app recebe a foto inteira, e os recortes sozinhos subestimavam o alarme falso.
def whole_photo_rows() -> dict[str, list[dict]]:
    """Fotos do CocoaMoniliaDataSet com UM só fruto anotado. Cada uma herda a parte (treino/val/teste) do seu recorte."""
    root = DATA / ("synthetic/CocoaMoniliaDataSet" if CFG.smoke else "cocoamonilia")
    n_boxes = Counter()
    for ann in root.rglob("instances_*.json"):
        coco = json.loads(ann.read_text())
        name = {im["id"]: Path(im["file_name"]).stem for im in coco["images"]}
        n_boxes.update(name[a["image_id"]] for a in coco["annotations"])
    photos = {q.stem: q for q in root.rglob("*") if q.suffix.lower() in IMG_EXT and "mask" not in str(q).lower()}
    out = {"train": [], "val": [], "test": []}
    for r in split_df:
        if r["source"] != "cocoamonilia" or n_boxes[r["stem"]] != 1:
            continue
        path = photos[r["stem"]]
        if r["split"] == "train":  # cópia reduzida para acelerar o treino; validação e teste usam a foto original
            small = DATA / "whole" / f"{r['stem']}.jpg"
            if not small.exists():
                small.parent.mkdir(parents=True, exist_ok=True)
                with Image.open(path) as im:
                    im = ImageOps.exif_transpose(im).convert("RGB")
                im.thumbnail((CFG.crop_cache_size, CFG.crop_cache_size), Image.Resampling.LANCZOS)
                im.save(small, quality=92)
            path = small
        out[r["split"]].append({**r, "path": str(path)})
    return out


whole = whole_photo_rows() if CFG.whole_photos else {"train": [], "val": [], "test": []}
if CFG.whole_photos:
    for part, items in whole.items():
        print(f"fotos inteiras, {part}: {len(items)}", dict(Counter(r["fine"] for r in items)))
train_rows = [rows[i] for i in train_idx] + whole["train"]

# %% [7] Dataset e augmentation
train_tf = T.Compose([
    T.Lambda(pad_square),
    # escala 0,75–1,1: no app o fruto nem sempre preenche o quadro
    T.RandomAffine(degrees=25, translate=(0.05, 0.05), scale=(0.75, 1.1), interpolation=T.InterpolationMode.BILINEAR, fill=PAD_RGB),
    T.RandomResizedCrop(CFG.img_size, scale=(0.6, 1.0), ratio=(0.8, 1.25)),
    T.RandomHorizontalFlip(),
    # cor é sinal diagnóstico (mancha marrom, esporos brancos): jitter moderado e matiz quase fixa
    T.ColorJitter(brightness=0.4, contrast=0.4, saturation=0.4, hue=0.03),
    T.RandomGrayscale(p=0.05),
    T.RandomApply([T.GaussianBlur(5, sigma=(0.1, 1.5))], p=0.2),  # simula foto tremida de celular
    T.ToTensor(),
    T.Normalize(IMAGENET_MEAN, IMAGENET_STD),
    T.RandomErasing(p=0.2, scale=(0.02, 0.15)),
])
# DEVE bater com api/app/inference.py::preprocess (modo "pad_square"): fruto inteiro, sem cortar as pontas
view_tf = T.Compose([
    T.Lambda(pad_square),
    T.Resize((CFG.img_size, CFG.img_size), interpolation=T.InterpolationMode.BILINEAR),
])
eval_tf = T.Compose([view_tf, T.ToTensor(), T.Normalize(IMAGENET_MEAN, IMAGENET_STD)])


class CropDataset(Dataset):
    def __init__(self, items, tf):
        self.items = [(r["path"], CLASSES.index(r["label"])) for r in items]
        self.tf = tf

    def __len__(self):
        return len(self.items)

    def __getitem__(self, i):
        path, y = self.items[i]
        with Image.open(path) as im:
            x = self.tf(ImageOps.exif_transpose(im).convert("RGB"))
        return x, y


dl_kw = dict(batch_size=CFG.batch_size, num_workers=CFG.num_workers, pin_memory=DEVICE.type == "cuda")
# amostragem proporcional a 1/raiz(frequência): dá mais peso à podridão-parda sem repetir demais as mesmas fotos
_y_train = np.array([CLASSES.index(r["label"]) for r in train_rows])
_n_cls = np.bincount(_y_train, minlength=len(CLASSES)).astype(float)
_sampler = WeightedRandomSampler(torch.tensor((1 / np.sqrt(np.maximum(_n_cls, 1)))[_y_train]), len(train_rows),
                                 generator=torch.Generator().manual_seed(CFG.seed))
train_dl = DataLoader(CropDataset(train_rows, train_tf), sampler=_sampler, drop_last=len(train_rows) > CFG.batch_size, **dl_kw)
val_dl = DataLoader(CropDataset([rows[i] for i in val_idx], eval_tf), shuffle=False, **dl_kw)
test_dl = DataLoader(CropDataset([rows[i] for i in test_idx], eval_tf), shuffle=False, **dl_kw)

# grade de amostras para conferência visual (rótulo x recorte)
import matplotlib
import matplotlib.ticker

matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.colors import LinearSegmentedColormap

INK, INK2, BLUE, ORANGE = "#191919", "#666666", "#257de0", "#f47230"
SEQ_BLUE = LinearSegmentedColormap.from_list("seq_blue", ["#ffffff", "#cce3fd", "#84b9f3", "#257de0", "#0e3d7e"])
plt.rcParams.update({"axes.edgecolor": INK2, "axes.labelcolor": INK, "xtick.color": INK2, "ytick.color": INK2,
                     "axes.spines.top": False, "axes.spines.right": False, "font.size": 10})

sample = random.Random(CFG.seed).sample(list(train_idx), min(16, len(train_idx)))
fig, axes = plt.subplots(4, 4, figsize=(9, 9))
for ax, i in zip(axes.flat, sample):
    with Image.open(rows[i]["path"]) as im:
        ax.imshow(im)
    ax.set_title(f"{rows[i]['label']} ({rows[i]['fine']})\n{rows[i]['source']}", fontsize=8, color=INK)
    ax.axis("off")
for ax in axes.flat[len(sample):]:
    ax.axis("off")
fig.tight_layout()
fig.savefig(OUT / "amostras_treino.png", dpi=110)
plt.close(fig)

# %% [8] Modelo e treino em duas fases: (1) classificador linear sobre a rede congelada; (2) ajuste fino curto e suave.
# A fase 1 inicializa a cabeça sem distorcer a rede; a BatchNorm fica com as estatísticas do pré-treino.
_pre = dict(pretrained=CFG.pretrained)
if CFG.pretrained and CFG.weights_file:
    _pre["pretrained_cfg_overlay"] = dict(file=CFG.weights_file)
model = timm.create_model(CFG.model_name, num_classes=len(CLASSES), **_pre).to(DEVICE)
criterion = nn.CrossEntropyLoss(label_smoothing=CFG.label_smoothing)

from sklearn.metrics import classification_report, confusion_matrix, f1_score, recall_score


@torch.no_grad()
def predict_logits(dl) -> tuple[np.ndarray, np.ndarray]:
    model.eval()
    out, ys = [], []
    for x, y in dl:
        out.append(model(x.to(DEVICE, non_blocking=True)).float().cpu())
        ys.append(y)
    return torch.cat(out).numpy(), torch.cat(ys).numpy()


def run_epoch(opt, sched, scaler) -> float:
    model.train()
    for mod in model.modules():
        if isinstance(mod, nn.modules.batchnorm._BatchNorm):
            mod.eval()
    total, n = 0.0, 0
    for x, y in train_dl:
        x, y = x.to(DEVICE, non_blocking=True), y.to(DEVICE, non_blocking=True)
        opt.zero_grad(set_to_none=True)
        with torch.autocast(device_type=DEVICE.type, enabled=DEVICE.type == "cuda"):
            loss = criterion(model(x), y)
        scaler.scale(loss).backward()
        scaler.step(opt)
        scaler.update()
        if sched is not None:
            sched.step()
        total += loss.item() * len(y)
        n += len(y)
    return total / max(n, 1)


history = []
ckpt = OUT / "best.pt"


def log_val(phase, loss, t0):
    vl, vy = predict_logits(val_dl)
    vp = vl.argmax(1)
    f1m = f1_score(vy, vp, average="macro", zero_division=0)
    rec_m = recall_score(vy, vp, labels=[CLASSES.index(MONILIA)], average="macro", zero_division=0)
    history.append({"phase": phase, "epoch": len(history), "loss": loss, "val_f1_macro": f1m, "val_recall_monilia": rec_m})
    print(f"[{phase} {len(history) - 1}] loss={loss:.4f} val_f1={f1m:.3f} val_rec_mon={rec_m:.3f} ({time.time() - t0:.0f}s)")


@torch.no_grad()
def linear_probe_init():
    """Regressão logística sobre as features congeladas; os coeficientes viram a cabeça da rede."""
    from sklearn.linear_model import LogisticRegression
    from sklearn.preprocessing import StandardScaler

    model.eval()
    feats, ys = [], []
    for x, y in DataLoader(CropDataset(train_rows, eval_tf), shuffle=False, **dl_kw):
        feats.append(model.forward_head(model.forward_features(x.to(DEVICE)), pre_logits=True).float().cpu())
        ys.append(y)
    feats, ys = torch.cat(feats).numpy(), torch.cat(ys).numpy()
    sc = StandardScaler().fit(feats)
    lr = LogisticRegression(C=CFG.lp_c, max_iter=600, class_weight="balanced").fit(sc.transform(feats), ys)
    coef, inter = lr.coef_, lr.intercept_
    if len(CLASSES) == 2:  # sklearn devolve um só vetor no caso binário
        coef, inter = np.vstack([-coef / 2, coef / 2]), np.r_[-inter / 2, inter / 2]
    w_ = coef / sc.scale_
    head = model.get_classifier()
    head.weight.copy_(torch.tensor(w_, dtype=head.weight.dtype))
    head.bias.copy_(torch.tensor(inter - w_ @ sc.mean_, dtype=head.bias.dtype))


if CFG.checkpoint:
    model.load_state_dict(torch.load(CFG.checkpoint, map_location=DEVICE))
    torch.save(model.state_dict(), ckpt)
    best = {"criterio": f"pesos carregados de {Path(CFG.checkpoint).name}"}
else:
    _t = time.time()
    linear_probe_init()
    log_val("linear", float("nan"), _t)
    opt = torch.optim.AdamW(model.parameters(), lr=CFG.lr_full, weight_decay=CFG.weight_decay)
    sched = torch.optim.lr_scheduler.OneCycleLR(opt, max_lr=CFG.lr_full, total_steps=max(1, CFG.epochs_full * len(train_dl)), pct_start=0.15)
    scaler = torch.amp.GradScaler(enabled=DEVICE.type == "cuda")
    for _ in range(CFG.epochs_full):
        _t = time.time()
        log_val("ajuste_fino", run_epoch(opt, sched, scaler), _t)
    torch.save(model.state_dict(), ckpt)  # época final do cronograma: sem escolher época pela validação
    best = {"epoch": CFG.epochs_full, "criterio": "epoca final do cronograma"}

# %% [9] Calibração (temperature scaling no conjunto de validação)
val_logits, val_y = predict_logits(val_dl)
test_logits, test_y = predict_logits(test_dl)
# conjunto que decide temperatura e limiar: fotos inteiras, quando existem; senão, recortes
if whole["val"]:
    ref_logits, ref_y = predict_logits(DataLoader(CropDataset(whole["val"], eval_tf), shuffle=False, **dl_kw))
else:
    ref_logits, ref_y = val_logits, val_y


def fit_temperature(logits: np.ndarray, y: np.ndarray) -> float:
    lt = torch.tensor(logits, dtype=torch.float32)
    yt = torch.tensor(y, dtype=torch.long)
    log_t = torch.zeros(1, requires_grad=True)
    opt = torch.optim.LBFGS([log_t], lr=0.1, max_iter=200)

    def closure():
        opt.zero_grad()
        loss = F.cross_entropy(lt / log_t.exp(), yt)
        loss.backward()
        return loss

    opt.step(closure)
    return float(log_t.exp().clamp(0.05, 20).item())


def softmax_np(z, t=1.0):
    z = z / t
    z = z - z.max(1, keepdims=True)
    e = np.exp(z)
    return e / e.sum(1, keepdims=True)


def ece(probs, y, n_bins=10):
    conf, pred = probs.max(1), probs.argmax(1)
    bins = np.linspace(0, 1, n_bins + 1)
    e = 0.0
    for lo, hi in zip(bins[:-1], bins[1:]):
        m = (conf > lo) & (conf <= hi)
        if m.any():
            e += m.mean() * abs((pred[m] == y[m]).mean() - conf[m].mean())
    return float(e)


TEMP = fit_temperature(ref_logits, ref_y)
ref_p, test_p = softmax_np(ref_logits, TEMP), softmax_np(test_logits, TEMP)
calib = {"temperature": TEMP, "ece_val_antes": ece(softmax_np(ref_logits), ref_y), "ece_val_depois": ece(ref_p, ref_y),
         "ece_teste_antes": ece(softmax_np(test_logits), test_y), "ece_teste_depois": ece(test_p, test_y)}
print("Calibração:", calib)

# %% [10] Limiares: recall da monilíase primeiro, depois abstenção
MI = CLASSES.index(MONILIA)


def apply_policy(p, t_mon, t_conf):
    """Mesma regra de app/inference.py::decide. Retorna índice da classe (monilia = suspeita) ou -1 (incerto)."""
    out = np.where(p[:, MI] >= t_mon, MI, np.where(p.max(1) < t_conf, -1, p.argmax(1)))
    return out


grid = np.round(np.arange(0.02, 0.96, 0.01), 2)
# maior limiar de monilia que ainda dá recall >= alvo na validação (maior limiar = menos falsos alarmes)
t_mon_ok = [t for t in grid if (ref_p[ref_y == MI, MI] >= t).mean() >= CFG.target_recall_monilia]
T_MON = CFG.monilia_threshold or (float(max(t_mon_ok)) if t_mon_ok else float(grid[0]))
# menor limiar de confiança cuja acurácia entre os aceitos (não-monilia) >= alvo, respeitando abstenção máxima
T_CONF = CFG.default_conf
for t in grid:
    pred = apply_policy(ref_p, T_MON, t)
    accepted = pred != -1
    if accepted.mean() < 1 - CFG.max_abstention:
        break
    if accepted.any() and (pred[accepted] == ref_y[accepted]).mean() >= CFG.target_selective_acc:
        T_CONF = float(t)
        break
T_CONF = max(T_CONF, 1.0 / len(CLASSES) + 0.05)
print(f"Limiares escolhidos na validação: monilia={T_MON:.2f} confiança={T_CONF:.2f}")


# %% [11] Avaliação no teste (nunca usado para escolher nada acima)
def policy_metrics(p, y):
    pred = apply_policy(p, T_MON, T_CONF)
    is_m = y == MI
    acc_mask = pred != -1
    return {
        "recall_monilia_politica": float((pred[is_m] == MI).mean()) if is_m.any() else None,
        "falso_alarme_monilia": float((pred[~is_m] == MI).mean()) if (~is_m).any() else None,
        "taxa_abstencao": float((pred == -1).mean()),
        "acuracia_nos_aceitos": float((pred[acc_mask] == y[acc_mask]).mean()) if acc_mask.any() else None,
        "monilia_vira_incerto": float((pred[is_m] == -1).mean()) if is_m.any() else None,
        "monilia_vira_sadio": float((pred[is_m] == CLASSES.index("sadio")).mean()) if is_m.any() and "sadio" in CLASSES else None,
    }


np.savez_compressed(OUT / "teste_predicoes.npz", logits=test_logits, y=test_y, val_logits=val_logits, val_y=val_y)
test_pred = test_p.argmax(1)
report = classification_report(test_y, test_pred, labels=list(range(len(CLASSES))), target_names=CLASSES,
                               output_dict=True, zero_division=0)
cm_raw = confusion_matrix(test_y, test_pred, labels=list(range(len(CLASSES))))
pol = policy_metrics(test_p, test_y)
# recall por estágio da monilíase (m1 = calombos, mais difícil) e por fonte
test_rows = [rows[i] for i in test_idx]
by_stage = {}
for fine in sorted({r["fine"] for r in test_rows if r["label"] == MONILIA}):
    m = np.array([r["fine"] == fine for r in test_rows])
    by_stage[fine] = {"n": int(m.sum()), "recall_politica": float((apply_policy(test_p[m], T_MON, T_CONF) == MI).mean())}
by_source = {}
for src in sorted({r["source"] for r in test_rows}):
    m = np.array([r["source"] == src for r in test_rows])
    by_source[src] = {"n": int(m.sum()), "acuracia_argmax": float((test_pred[m] == test_y[m]).mean())}


def group_bootstrap_ci(ok: np.ndarray, g: np.ndarray, n_boot: int = 2000) -> list[float]:
    """IC 95% reamostrando GRUPOS (frutos), porque fotos do mesmo fruto não são independentes."""
    rng = np.random.default_rng(0)
    ug = np.unique(g)
    hit = np.array([ok[g == u].sum() for u in ug], dtype=float)
    tot = np.array([(g == u).sum() for u in ug], dtype=float)
    pick = rng.integers(0, len(ug), size=(n_boot, len(ug)))
    m = hit[pick].sum(1) / tot[pick].sum(1)
    return [float(np.quantile(m, 0.025)), float(np.quantile(m, 0.975))]


_pol, _g, _mon = apply_policy(test_p, T_MON, T_CONF), groups[test_idx], test_y == MI
pol["recall_monilia_ic95"] = group_bootstrap_ci(_pol[_mon] == MI, _g[_mon])
pol["falso_alarme_ic95"] = group_bootstrap_ci(_pol[~_mon] == MI, _g[~_mon])
for fine in by_stage:
    m = np.array([r["fine"] == fine for r in test_rows])
    by_stage[fine]["ic95"] = group_bootstrap_ci(_pol[m] == MI, _g[m])
print(classification_report(test_y, test_pred, labels=list(range(len(CLASSES))), target_names=CLASSES, zero_division=0))
print("Política:", pol, "\nPor estágio:", by_stage, "\nPor fonte:", by_source)

# foto inteira: a medida que mais se parece com o uso no app
inteira = {}
for parte in ("val", "test"):
    if not whole[parte]:
        continue
    z_, y_ = (ref_logits, ref_y) if parte == "val" else predict_logits(DataLoader(CropDataset(whole["test"], eval_tf), shuffle=False, **dl_kw))
    fine_ = np.array([r["fine"] for r in whole[parte]])
    g_ = np.array([r["group"] for r in whole[parte]])
    hit_ = apply_policy(softmax_np(z_, TEMP), T_MON, T_CONF) == MI
    np.savez_compressed(OUT / f"foto_inteira_{parte}.npz", logits=z_, y=y_, estagio=fine_, grupo=g_)
    inteira[parte] = {nome: {"n": int(m.sum()), "acusados_de_monilia": float(hit_[m].mean()), "ic95": group_bootstrap_ci(hit_[m], g_[m])}
                      for nome, m in [("sadio", y_ != MI), ("monilia", y_ == MI), *((e, fine_ == e) for e in sorted(set(fine_)) if e != "h0")]}
print("Foto inteira:", json.dumps(inteira, ensure_ascii=False))


def plot_cm(cm, labels, title, path):
    fig, ax = plt.subplots(figsize=(1.4 * len(labels) + 2, 1.2 * len(cm) + 1.6))
    ax.imshow(cm, cmap=SEQ_BLUE)
    vmax = cm.max() if cm.size else 1
    for (i, j), v in np.ndenumerate(cm):
        ax.text(j, i, str(v), ha="center", va="center", color="#ffffff" if v > 0.6 * vmax else INK, fontsize=11)
    ax.set_xticks(range(len(labels)), labels, rotation=20)
    ax.set_yticks(range(len(cm)), CLASSES)
    ax.set_xlabel("previsto")
    ax.set_ylabel("verdadeiro")
    ax.set_title(title, color=INK)
    for s in ax.spines.values():
        s.set_visible(False)
    fig.tight_layout()
    fig.savefig(path, dpi=130)
    plt.close(fig)


plot_cm(cm_raw, CLASSES, "Teste — argmax (sem política)", OUT / "matriz_confusao_argmax.png")
pol_pred = apply_policy(test_p, T_MON, T_CONF)
pol_labels = CLASSES + ["incerto"]
cm_pol = np.zeros((len(CLASSES), len(pol_labels)), dtype=int)
for yt, yp in zip(test_y, pol_pred):
    cm_pol[yt, yp if yp >= 0 else len(CLASSES)] += 1
plot_cm(cm_pol, pol_labels, f"Teste — política (t_mon={T_MON:.2f}, t_conf={T_CONF:.2f})", OUT / "matriz_confusao_politica.png")

# curvas de treino (duas métricas na mesma escala 0–1, legenda + rótulo direto); vazias com --checkpoint
fig, ax = plt.subplots(figsize=(7, 3.6))
ep = [h["epoch"] for h in history]
ax.plot(ep, [h["val_f1_macro"] for h in history], color=BLUE, lw=2, marker="o", ms=4, label="F1 macro (val)")
ax.plot(ep, [h["val_recall_monilia"] for h in history], color=ORANGE, lw=2, marker="o", ms=4, label="recall monilia (val)")
ax.set_ylim(0, 1.02)
ax.set_xlabel("época (0 = classificador linear, rede congelada)")
ax.xaxis.set_major_locator(matplotlib.ticker.MaxNLocator(integer=True))
ax.grid(axis="y", color="#e6e6e6", lw=0.8)
ax.legend(frameon=False, loc="lower right")
fig.tight_layout()
fig.savefig(OUT / "curvas_treino.png", dpi=130)
plt.close(fig)

# diagrama de confiabilidade (teste, após calibração)
conf, correct = test_p.max(1), test_p.argmax(1) == test_y
bins = np.linspace(0, 1, 11)
centers, accs = [], []
for lo, hi in zip(bins[:-1], bins[1:]):
    m = (conf > lo) & (conf <= hi)
    if m.sum() >= 3:
        centers.append(conf[m].mean())
        accs.append(correct[m].mean())
fig, ax = plt.subplots(figsize=(4.2, 4.2))
ax.plot([0, 1], [0, 1], color=INK2, lw=1, ls="--", label="calibração perfeita")
ax.plot(centers, accs, color=BLUE, lw=2, marker="o", ms=6, label=f"modelo (T={TEMP:.2f})")
ax.set_xlabel("confiança prevista")
ax.set_ylabel("acerto observado")
ax.set_xlim(0, 1)
ax.set_ylim(0, 1)
ax.legend(frameon=False, loc="upper left")
fig.tight_layout()
fig.savefig(OUT / "confiabilidade.png", dpi=130)
plt.close(fig)

# %% [11b] Teste EXTERNO: outra base, outro país (Peru). É a estimativa mais honesta de uso em lugar novo.
EXT_CLASSES = {"health": "sadio", "roreri": "monilia", "phytoph": "podridao_parda",
               "carmenta": "outra: broca (Carmenta)", "perniciosa": "outra: vassoura-de-bruxa"}
externo: dict = {}


def bootstrap_ci(ok: np.ndarray, n_boot: int = 2000) -> list[float]:
    """IC 95% por bootstrap simples sobre imagens (não corrige correlação entre fotos do mesmo fruto)."""
    rng = np.random.default_rng(0)
    m = ok[rng.integers(0, len(ok), size=(n_boot, len(ok)))].mean(1)
    return [float(np.quantile(m, 0.025)), float(np.quantile(m, 0.975))]


if CFG.external_zip:
    ext_root = extract(Path(CFG.external_zip), DATA / "externo")
    cats = json.loads(next(ext_root.rglob("*.json")).read_text(encoding="utf-8"))["categories"]
    id_to_ext = {c["id"]: next(v for k, v in EXT_CLASSES.items() if k in norm(c["name"])) for c in cats}
    from sklearn.metrics import roc_auc_score as _auc

    # A base foi dividida por data de captura. "decisao" ajudou a escolher a receita de treino; "final" não foi usada
    # em nenhuma escolha. Quase-duplicatas (dHash) entre as partes saem da parte de decisão.
    def ext_part(name: str) -> str:
        return "decisao" if name.startswith("IMG-") or re.match(r"(IMG_|Image )2024-?07-?20", name) else "final"

    def embed(batch):
        with torch.no_grad():
            return model(torch.stack(batch).to(DEVICE)).float().cpu().numpy()

    ext_z = {"foto_inteira": [], "recorte_do_fruto": []}
    ext_buf = {k: [] for k in ext_z}
    ext_true, ext_img, ext_hash = [], [], []
    model.eval()
    for lab_path in sorted(ext_root.rglob("labels/*.txt")):
        img_path = lab_path.parent.parent / "images" / (lab_path.stem + ".jpg")
        boxes = [l.split() for l in lab_path.read_text().splitlines() if len(l.split()) == 5]
        if not img_path.exists() or len(boxes) != 1:  # só fotos de UM fruto: rótulo sem ambiguidade, igual ao uso do app
            continue
        with Image.open(img_path) as im:
            im = im.convert("RGB")
        W, H = im.size
        cx, cy, w_, h_ = (float(v) for v in boxes[0][1:])
        box = ((cx - w_ / 2) * W, (cy - h_ / 2) * H, (cx + w_ / 2) * W, (cy + h_ / 2) * H)
        win = square_context(box, (), W, H) or tuple(int(v) for v in (max(0, box[0]), max(0, box[1]), min(W, box[2]), min(H, box[3])))
        ext_buf["foto_inteira"].append(eval_tf(im))
        ext_buf["recorte_do_fruto"].append(eval_tf(im.crop(win)))
        g_ = np.asarray(im.convert("L").resize((9, 8), Image.Resampling.BILINEAR), dtype=np.int16)
        ext_hash.append((g_[:, 1:] > g_[:, :-1]).ravel())
        if len(ext_buf["foto_inteira"]) == 64:
            for k in ext_z:
                ext_z[k].append(embed(ext_buf[k]))
                ext_buf[k] = []
        ext_true.append(id_to_ext[int(boxes[0][0])])
        ext_img.append(img_path.name)
    for k in ext_z:
        if ext_buf[k]:
            ext_z[k].append(embed(ext_buf[k]))
    all_true, all_img, all_hash = np.array(ext_true), np.array(ext_img), np.array(ext_hash)
    all_part = np.array([ext_part(n) for n in ext_img])
    dev_i, fin_i = np.where(all_part == "decisao")[0], np.where(all_part == "final")[0]
    dup = [i for i in dev_i if ((all_hash[fin_i] != all_hash[i]).sum(1) <= CFG.dup_hamming).any()]
    all_part[dup] = "descartada"
    print("Base externa por parte:", dict(Counter(all_part.tolist())))
    for modo, parte in [("foto_inteira", "final"), ("recorte_do_fruto", "final"), ("foto_inteira", "decisao")]:
        sel = all_part == parte
        z_, ext_true = np.concatenate(ext_z[modo])[sel], all_true[sel]
        modo = f"{modo}_{parte}"
        np.savez_compressed(OUT / f"externo_{modo}.npz", logits=z_, classe=ext_true, imagem=all_img[sel])
        known = np.isin(ext_true, CLASSES)
        y_known = np.array([CLASSES.index(c) for c in ext_true[known]])
        is_mon = ext_true == MONILIA
        p_ = softmax_np(z_, TEMP)
        pr = apply_policy(p_, T_MON, T_CONF)
        rep = classification_report(y_known, p_[known].argmax(1), labels=list(range(len(CLASSES))), target_names=CLASSES,
                                    output_dict=True, zero_division=0)
        externo[modo] = {
            "n": int(len(ext_true)), "f1_macro_argmax": rep["macro avg"]["f1-score"], "argmax": rep,
            "ece": ece(p_[known], y_known), "auroc_monilia": float(_auc(is_mon[known], p_[known, MI])),
            "recall_monilia_politica": float((pr[is_mon] == MI).mean()), "recall_monilia_ic95": bootstrap_ci(pr[is_mon] == MI),
            "monilia_vira_sadio": float((pr[is_mon] == CLASSES.index("sadio")).mean()),
            "falso_alarme_monilia": float((pr[known & ~is_mon] == MI).mean()),
            "falso_alarme_em_sadios": float((pr[ext_true == "sadio"] == MI).mean()),
            "falso_alarme_em_sadios_ic95": bootstrap_ci(pr[ext_true == "sadio"] == MI),
            "auroc_monilia_vs_sadio": float(_auc(is_mon[is_mon | (ext_true == "sadio")], p_[is_mon | (ext_true == "sadio"), MI])),
            "taxa_abstencao": float((pr[known] == -1).mean()),
            "por_classe": {c: {"n": int((ext_true == c).sum()),
                               **{k: round(float((pr[ext_true == c] == j).mean()), 4) for j, k in [*enumerate(CLASSES), (-1, "incerto")]}}
                           for c in sorted(set(ext_true))}}
        print("TESTE EXTERNO", modo, json.dumps({k: v for k, v in externo[modo].items() if k != "argmax"}, ensure_ascii=False))
        plot_cm(np.array([[int((pr[ext_true == c] == j).sum()) for j in [*range(len(CLASSES)), -1]] for c in CLASSES]),
                CLASSES + ["incerto"], f"Teste externo (Peru), {modo.replace('_', ' ')}", OUT / f"matriz_externo_{modo}.png")

# %% [12] Teste fora de distribuição (OOD): o modelo deve se abster em imagens que não são fruto de cacau
ood = {}


def ood_eval(name, images: list[Image.Image]):
    if not images:
        return
    x = torch.stack([eval_tf(im.convert("RGB")) for im in images])
    with torch.no_grad():
        logits = torch.cat([model(b.to(DEVICE)).float().cpu() for b in x.split(CFG.batch_size)]).numpy()
    p = softmax_np(logits, TEMP)
    pred = apply_policy(p, T_MON, T_CONF)
    from sklearn.metrics import roc_auc_score

    id_conf = test_p.max(1)
    auroc = roc_auc_score(np.r_[np.ones(len(id_conf)), np.zeros(len(p))], np.r_[id_conf, p.max(1)])
    ood[name] = {"n": len(images), "abstencao": float((pred == -1).mean()),
                 "falso_alarme_monilia": float((pred == MI).mean()), "auroc_msp": float(auroc)}
    print("OOD", name, ood[name])


if CFG.smoke:
    rng = np.random.default_rng(1)
    ood_eval("ruido_sintetico", [Image.fromarray(rng.integers(0, 255, (200, 200, 3), dtype=np.uint8)) for _ in range(20)])
else:
    try:
        from torchvision.datasets import Flowers102

        fl = Flowers102(root=str(DATA / "ood"), split="test", download=True)
        ood_eval("flowers102", [fl[i][0] for i in random.Random(0).sample(range(len(fl)), 300)])
    except Exception as exc:  # sem internet / mirror fora do ar: segue sem este teste
        print("Flowers102 indisponível:", exc)
def background_patches(root: Path, n: int = 300) -> list[Image.Image]:
    """Recortes SEM fruto (folha, tronco, chão) das fotos YOLO: o que o usuário fotografa por engano no cacaual."""
    rnd, out = random.Random(0), []
    files = [p for p in sorted(root.rglob("*")) if p.suffix.lower() in IMG_EXT and p.with_suffix(".txt").exists()]
    for p in files:
        with Image.open(p) as im:
            im.draft("RGB", (1200, 1200))
            im = im.convert("RGB")
        boxes = [[float(v) for v in l.split()[1:5]] for l in p.with_suffix(".txt").read_text().splitlines() if len(l.split()) >= 5]
        for _ in range(20):
            side = rnd.uniform(0.3, 0.5)
            sw, sh = side, side * im.width / im.height
            x, y = rnd.uniform(0, 1 - sw), rnd.uniform(0, 1 - sh)
            if all(x + sw < cx - w / 2 or x > cx + w / 2 or y + sh < cy - h / 2 or y > cy + h / 2 for cx, cy, w, h in boxes):
                out.append(im.crop((int(x * im.width), int(y * im.height), int((x + sw) * im.width), int((y + sh) * im.height))))
                break
    return rnd.sample(out, min(n, len(out)))


if not CFG.smoke and CFG.yolo_zip:
    ood_eval("fundo_sem_fruto", background_patches(extract(Path(CFG.yolo_zip), DATA / "yolov4")))
if CFG.extra_ood_dir:
    paths = [p for p in Path(CFG.extra_ood_dir).rglob("*") if p.suffix.lower() in IMG_EXT]
    ood_eval("pasta_extra", [ImageOps.exif_transpose(Image.open(p)) for p in paths])


# %% [13] Explicabilidade: Grad-CAM em exemplos do teste (útil no pitch e para achar atalhos espúrios)
def grad_cam(x: torch.Tensor, cls: int) -> np.ndarray:
    model.eval()
    feats = model.forward_features(x)
    feats.retain_grad()
    logits = model.forward_head(feats)
    model.zero_grad(set_to_none=True)
    logits[0, cls].backward()
    weights = feats.grad.mean(dim=(2, 3), keepdim=True)
    cam = F.relu((weights * feats).sum(1))[0].detach().cpu().numpy()
    return cam / (cam.max() + 1e-8)


try:
    errs = [i for i in range(len(test_idx)) if pol_pred[i] != test_y[i]][:4]
    oks = [i for i in range(len(test_idx)) if pol_pred[i] == test_y[i]][: 8 - len(errs)]
    pick = errs + oks
    fig, axes = plt.subplots(2, 4, figsize=(11, 6))
    for ax, k in zip(axes.flat, pick):
        path = rows[test_idx[k]]["path"]
        with Image.open(path) as im:
            im = im.convert("RGB")
            x = eval_tf(im).unsqueeze(0).to(DEVICE)
        cam = grad_cam(x, int(test_p[k].argmax()))
        disp = view_tf(im)
        ax.imshow(disp)
        ax.imshow(np.asarray(Image.fromarray((cam * 255).astype(np.uint8)).resize(disp.size)), cmap=SEQ_BLUE, alpha=0.45)
        lab = CLASSES[pol_pred[k]] if pol_pred[k] >= 0 else "incerto"
        ax.set_title(f"real: {CLASSES[test_y[k]]}\nprevisto: {lab}", fontsize=8, color=INK)
        ax.axis("off")
    for ax in axes.flat[len(pick):]:
        ax.axis("off")
    fig.tight_layout()
    fig.savefig(OUT / "gradcam_exemplos.png", dpi=110)
    plt.close(fig)
except Exception as exc:
    print("Grad-CAM não gerado:", exc)

# %% [14] Exportação ONNX (batch=1, CPU) + checagem de paridade com o PyTorch
model_cpu = model.to("cpu").eval()
dummy = torch.randn(1, 3, CFG.img_size, CFG.img_size)
onnx_path = OUT / "cacau_classifier.onnx"
try:
    torch.onnx.export(model_cpu, (dummy,), str(onnx_path), input_names=["input"], output_names=["logits"],
                      opset_version=17, dynamo=False)
except Exception as exc:  # versões novas do torch podem não ter mais o exportador TorchScript
    print("Exportador TorchScript falhou (", exc, ") — tentando exportador dynamo")
    torch.onnx.export(model_cpu, (dummy,), str(onnx_path), input_names=["input"], output_names=["logits"], dynamo=True)
import onnxruntime as ort

sess = ort.InferenceSession(str(onnx_path), providers=["CPUExecutionProvider"])
x_chk = next(iter(DataLoader(CropDataset([rows[i] for i in test_idx[:1]], eval_tf), batch_size=1)))[0]
with torch.no_grad():
    ref = model_cpu(x_chk).numpy()
onx = sess.run(None, {sess.get_inputs()[0].name: x_chk.numpy()})[0]
max_diff = float(np.abs(ref - onx).max())
print(f"ONNX salvo ({onnx_path.stat().st_size / 1e6:.1f} MB); diferença máx. PyTorch x ONNX = {max_diff:.2e}")
assert max_diff < 1e-3, "Paridade ONNX falhou"
t0 = time.time()
for _ in range(20):
    sess.run(None, {sess.get_inputs()[0].name: x_chk.numpy()})
lat_ms = (time.time() - t0) / 20 * 1000

version = datetime.now(timezone.utc).strftime("%Y%m%d-%H%M") + ("-smoke" if CFG.smoke else "")
meta = {
    "model_name": CFG.model_name, "version": version, "classes": CLASSES, "monilia_class": MONILIA,
    "input_size": CFG.img_size, "preprocess": "pad_square", "mean": IMAGENET_MEAN, "std": IMAGENET_STD,
    "temperature": TEMP, "threshold_monilia": T_MON, "threshold_confidence": T_CONF,
}
(OUT / "model_meta.json").write_text(json.dumps(meta, indent=2, ensure_ascii=False))
metrics = {"config": asdict(CFG), "best": best, "history": history, "calibracao": calib, "limiares": {"monilia": T_MON, "confianca": T_CONF},
           "teste_argmax": report, "teste_matriz_confusao": cm_raw.tolist(), "teste_politica": pol,
           "teste_por_estagio": by_stage, "teste_por_fonte": by_source, "foto_inteira": inteira, "teste_externo": externo, "ood": ood,
           "onnx": {"tamanho_mb": onnx_path.stat().st_size / 1e6, "paridade_max_diff": max_diff, "latencia_cpu_ms": lat_ms},
           "split": {"treino": len(train_idx), "treino_fotos_inteiras": len(whole["train"]), "val": len(val_idx), "teste": len(test_idx), "grupos": int(len(set(groups)))}}
(OUT / "metrics.json").write_text(json.dumps(metrics, indent=2, ensure_ascii=False, default=float))


# %% [15] Model card (markdown)
def fmt(v):
    return "—" if v is None else (f"{v:.3f}" if isinstance(v, float) else str(v))


per_class = "\n".join(f"| {c} | {fmt(report[c]['precision'])} | {fmt(report[c]['recall'])} | {fmt(report[c]['f1-score'])} | {int(report[c]['support'])} |" for c in CLASSES)
src_counts = Counter((r["source"], r["label"]) for r in rows)
card = f"""# Model card — Triagem do fruto do cacau ({version})

**Uso pretendido:** triagem por foto de UM fruto de cacau, centralizado, para priorizar inspeção técnica.
**Não é laudo.** Suspeita de monilíase deve ser comunicada à Adab; só análise oficial confirma.
**Fora de escopo:** folhas, ramos, vassoura-de-bruxa, outras doenças, fotos de vários frutos, fotos noturnas/flash.

## Dados
| fonte | classe | recortes |
|---|---|---|
""" + "\n".join(f"| {s} | {l} | {n} |" for (s, l), n in sorted(src_counts.items())) + f"""

- CocoaMoniliaDataSet — Alvarado et al., Data in Brief 64 (2026) 112447, doi:10.1016/j.dib.2025.112447; Zenodo 10.5281/zenodo.17716661; CC BY 4.0.
- Cocoa Diseases (YOLOv4), Serrano & Torres, UNAB 2020, Kaggle serranosebas/enfermedades-cacao-yolov4, ODbL.
- **Todas as imagens de treino são da Colômbia; nenhuma é da Bahia.** Desempenho em campo baiano é desconhecido.

Split por grupos (mesma foto, mesma câmera e rótulo com intervalo EXIF ≤ {CFG.group_gap_seconds}s (UNAB: ≤ {CFG.group_gap_seconds_yolo}s), quase-duplicatas dHash ≤ {CFG.dup_hamming} bits):
treino {len(train_idx)} / val {len(val_idx)} / teste {len(test_idx)}; {len(set(groups))} grupos.
Fotos inteiras de um só fruto, nas mesmas partes: treino {len(whole["train"])} / val {len(whole["val"])} / teste {len(whole["test"])}.

## Modelo
{CFG.model_name} (timm, pré-treino ImageNet={CFG.pretrained}), entrada {CFG.img_size}px, classificador linear + ajuste fino de {CFG.epochs_full} épocas (lr {CFG.lr_full}), BatchNorm congelada, semente {CFG.seed},
calibração por temperatura T={TEMP:.3f} (ECE teste {calib['ece_teste_antes']:.3f} → {calib['ece_teste_depois']:.3f}).

## Política de decisão (limiares escolhidos na validação)
1. p(monilia) ≥ **{T_MON:.2f}** → suspeita de monilíase ({"fixado a partir da validação com foto inteira" if CFG.monilia_threshold else f"alvo de recall na validação: {CFG.target_recall_monilia}"})
2. senão, confiança máxima < **{T_CONF:.2f}** → incerto (pedir nova foto)
3. senão → classe mais provável

## Resultados no teste (separado; não usado para escolher nada)
| classe | precisão | recall | F1 | n |
|---|---|---|---|---|
{per_class}

F1 macro (argmax): {fmt(report['macro avg']['f1-score'])} · acurácia: {fmt(report['accuracy'])}

**Com a política:** recall monilia {fmt(pol['recall_monilia_politica'])} · falso alarme de monilia {fmt(pol['falso_alarme_monilia'])} ·
abstenção {fmt(pol['taxa_abstencao'])} · acurácia nos aceitos {fmt(pol['acuracia_nos_aceitos'])} · monilia classificada como sadio {fmt(pol['monilia_vira_sadio'])}

Recall por estágio: {json.dumps(by_stage, ensure_ascii=False)}

**Foto inteira, como no app:** {json.dumps(inteira.get("test", {}), ensure_ascii=False)}

**Teste externo (Peru, fora do treino; CC BY-NC-SA 4.0, só avaliação; a parte _final não participou das escolhas):** {json.dumps({m: {k: v for k, v in e.items() if k != 'argmax'} for m, e in externo.items()}, ensure_ascii=False) if externo else 'não executado'}

OOD: {json.dumps(ood, ensure_ascii=False) if ood else 'não avaliado'}

ONNX: {onnx_path.stat().st_size / 1e6:.1f} MB, paridade {max_diff:.1e}, latência CPU ≈ {lat_ms:.0f} ms/imagem (máquina de treino).

## Limitações e riscos conhecidos
- Mudança de domínio: variedades, iluminação, câmeras e fundo da Bahia diferem dos dados de treino.
- Podridão-parda tem poucos exemplos e vem de uma única fonte → métricas dessa classe são instáveis.
- Em lugar novo a escala das probabilidades muda: o limiar da Colômbia acusa muitos sadios (ver teste externo e ml/calibrar_limiar.py).
- Estágio inicial (m1, calombos) é visualmente sutil; ver recall por estágio.
- Confusão monilia (mancha marrom, m2) × podridão-parda é esperada; por isso a política favorece "suspeita".
- Não detecta se a foto é de cacau: depende de abstenção por baixa confiança (ver OOD).
"""
(OUT / "MODEL_CARD.md").write_text(card, encoding="utf-8")
print("Artefatos em", OUT, ":", sorted(p.name for p in OUT.iterdir()))
print("Copie cacau_classifier.onnx e model_meta.json para api/models/.")
