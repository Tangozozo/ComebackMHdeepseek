# -*- coding: utf-8 -*-
"""Génère les portraits carrés icon_twitter_<slug>.png / _0.png attendus par home_content.swf
à partir des artworks WEBP (.img) officiels G1 dans site/assets/bio-art/.

Sortie : site/files/icon_twitter_<slug>.png et icon_twitter_<slug>_0.png (100x100 PNG).
"""
import sys
from pathlib import Path
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
SRC_DIR = ROOT / "site" / "assets" / "bio-art"
OUT_DIR = ROOT / "site" / "files"
SIZE = (100, 100)

# Mapping slug -> fichier artwork (char uniquement, pas pet)
SLUG_TO_IMG = {
    "abbey": "abbey_char.img",
    "draculaura": "draculaura_char.img",
    "cleo": "cleo_char.img",
    "lagoona": "lagoona_char.img",
    "ghoulia": "ghoulia_char.img",
    "deuce": "deuce_char.img",
    "holt": "holt_char.img",
    "clawd": "clawd_char.img",
    "spectra": "spectra_char.img",
    "toralei": "toralei_char.img",
    "nefera": "nefera_char.img",
    "jackson": "jackson_char.img",
    "operetta": "operetta_char.img",
    "werecatsisters": "werecatsisters_char.img",
    "howleen": "howleen_char.img",
    "cupid": "cupid_char.img",
    "robecca": "robecca_char.img",
    "venus": "venus_char.img",
    "rochelle": "rochelle_char.img",
    "skelita": "skelita_char.img",
    "jinafire": "jinafire_char.img",
    "catrine": "catrine_char.img",
    "frankie": "frankie_char.img",
    # clawdeen n'a pas d'artwork .img dans bio-art ; on utilise son vrai skullette PNG officiel
    "clawdeen": "clawd_skullette.png",
}

def square_thumb(src: Path, out: Path, size=SIZE):
    img = Image.open(src).convert("RGBA")
    # Recadrage carré centré
    w, h = img.size
    m = min(w, h)
    left = (w - m) // 2
    top = (h - m) // 2
    img = img.crop((left, top, left + m, top + m))
    img = img.resize(size, Image.LANCZOS)
    out.parent.mkdir(parents=True, exist_ok=True)
    img.save(out, "PNG")

def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    generated = []
    for slug, fname in SLUG_TO_IMG.items():
        src = SRC_DIR / fname
        if not src.exists():
            print(f"SKIP (introuvable): {src}", file=sys.stderr)
            continue
        try:
            square_thumb(src, OUT_DIR / f"icon_twitter_{slug}.png")
            square_thumb(src, OUT_DIR / f"icon_twitter_{slug}_0.png")
            generated.append(slug)
        except Exception as e:
            print(f"ERREUR {slug}: {e}", file=sys.stderr)
    print(f"Générés {len(generated)} paires d'icônes twitter dans {OUT_DIR}")
    for s in sorted(generated):
        print(" -", s)

if __name__ == "__main__":
    main()
