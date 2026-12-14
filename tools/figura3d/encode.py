"""Monta os arquivos finais do app: assets/ex3d/<id>/cover.webp e anim.webp (WebP animado, loop infinito, com o
tempo de src/figure/timing.ts gravado em cada quadro) e assets/ex3d/manifest.json.
Uso: python -I encode.py [--q 75] [ids separados por vírgula]   (lê out/frames/<id>/)"""
import json
import shutil
import sys
from pathlib import Path
from PIL import Image

HERE = Path(__file__).resolve().parent
FRAMES = HERE / 'out' / 'frames'
ASSETS = HERE.parent.parent / 'assets' / 'ex3d'
args = sys.argv[1:]
Q = 75
if '--q' in args:
    i = args.index('--q'); Q = int(args[i + 1]); del args[i:i + 2]
ids = args[0].split(',') if args else sorted(p.name for p in FRAMES.iterdir() if (p / 'anim.json').exists())

ASSETS.mkdir(parents=True, exist_ok=True)
man_path = ASSETS / 'manifest.json'
manifest = json.loads(man_path.read_text(encoding='utf8')) if man_path.exists() else {}
for id_ in ids:
    d = FRAMES / id_
    a = json.loads((d / 'anim.json').read_text(encoding='utf8'))
    seq = a['frames']
    cache = {}
    frames = []
    for f in seq:
        if f['file'] not in cache:
            cache[f['file']] = Image.open(d / (f['file'] + '.png')).convert('RGB')
        frames.append(cache[f['file']])
    durs = [max(20, int(f['ms'])) for f in seq]
    out = ASSETS / id_
    out.mkdir(exist_ok=True)
    frames[0].save(out / 'anim.webp', save_all=True, append_images=frames[1:], duration=durs, loop=0,
                   quality=Q, method=6, minimize_size=True)
    shutil.copy(d / 'cover.webp', out / 'cover.webp')
    kb = ((out / 'anim.webp').stat().st_size + (out / 'cover.webp').stat().st_size) / 1024
    manifest[id_] = {'frames': a['unique'], 'periodMs': sum(durs), 'kb': round(kb, 1)}
man_path.write_text(json.dumps(dict(sorted(manifest.items())), indent=1, ensure_ascii=False), encoding='utf8')
total = sum(p.stat().st_size for p in ASSETS.rglob('*') if p.is_file()) / 1024 / 1024
print(f'{len(ids)} exercícios codificados (q={Q}); assets/ex3d: {len(manifest)} itens, {total:.2f} MB')
