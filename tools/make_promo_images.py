#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Créer les images promos et manquantes pour la Phase 11."""
from PIL import Image, ImageDraw
from pathlib import Path

root = Path('site')
files_dir = root / 'files'

slides = ['cda_slide_1.jpg', 'cda_slide_2.jpg', 'cda_slide_3.jpg', 'cda_slide_4.jpg']
for i, s in enumerate(slides, 1):
    src = files_dir / s
    if src.exists():
        img = Image.open(src).convert('RGB')
        img = img.resize((135, 85), Image.LANCZOS)
        out = files_dir / f'promo_{i}.jpg'
        img.save(out, 'JPEG', quality=85)
        print(f'Créé {out} ({out.stat().st_size} o)')

src = files_dir / 'cda_slide_1.jpg'
if src.exists():
    img = Image.open(src).convert('RGB')
    img = img.resize((135, 85), Image.LANCZOS)
    out = files_dir / '631.png'
    img.save(out, 'PNG')
    print(f'Créé {out} ({out.stat().st_size} o)')

img = Image.new('RGB', (135, 85), '#4B0082')
draw = ImageDraw.Draw(img)
draw.rectangle([5, 5, 130, 80], outline='#8A2BE2', width=3)
draw.text((15, 35), 'LOCKED', fill='#FFFFFF')
out = files_dir / 'promo_PrizeLocked.jpg'
img.save(out, 'JPEG', quality=85)
print(f'Créé {out} ({out.stat().st_size} o)')

print('Terminé.')
