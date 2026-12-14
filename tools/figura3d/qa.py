"""Folhas de conferência: capas por grupo (qa/<grupo>.png, rótulo sob cada capa) e tiras de quadros por família.
Uso: python -I qa.py covers          -> qa/<grupo>.png a partir de out/covers
     python -I qa.py strips [ids]    -> qa/tiras-<n>.png a partir de out/frames (até 6 quadros por exercício)"""
import json
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

HERE = Path(__file__).resolve().parent
CAT = json.loads((HERE / 'build' / 'catalog.json').read_text(encoding='utf8'))
QA = HERE / 'qa'
QA.mkdir(exist_ok=True)
try:
    FONT = ImageFont.truetype('arial.ttf', 14)
    BOLD = ImageFont.truetype('arialbd.ttf', 22)
except Exception:
    FONT = BOLD = ImageFont.load_default()


def label_lines(text, width, draw):
    words, lines, cur = text.replace('-', '- ').split(' '), [], ''
    for w in words:
        t = (cur + w) if cur.endswith('-') or not cur else cur + ' ' + w
        if draw.textlength(t, font=FONT) > width and cur:
            lines.append(cur); cur = w
        else:
            cur = t
    lines.append(cur)
    return lines[:2]


def sheet(items, out, title, cols=6, cell=230):
    rows = (len(items) + cols - 1) // cols
    pad, lab, top = 10, 36, 40
    im = Image.new('RGB', (pad + cols * (cell + pad), top + rows * (cell + lab + pad)), (255, 255, 255))
    d = ImageDraw.Draw(im)
    d.text((pad, 8), title, fill=(20, 26, 40), font=BOLD)
    for i, (label, path) in enumerate(items):
        r, c = divmod(i, cols)
        x, y = pad + c * (cell + pad), top + r * (cell + lab + pad)
        if Path(path).exists():
            im.paste(Image.open(path).convert('RGB').resize((cell, cell), Image.LANCZOS), (x, y))
        else:
            d.rectangle([x, y, x + cell, y + cell], outline=(220, 60, 60))
        for j, ln in enumerate(label_lines(label, cell, d)):
            d.text((x + 2, y + cell + 2 + j * 16), ln, fill=(40, 46, 60), font=FONT)
    im.save(out)
    return out


mode = sys.argv[1] if len(sys.argv) > 1 else 'covers'
if mode == 'covers':
    groups = {}
    for e in CAT:
        g = 'custom' if e.get('custom') else e['group']
        groups.setdefault(g, []).append(e)
    for g, es in groups.items():
        items = [(f"{e['id']} [{e['tpl']}/{e['gear']}]", HERE / 'out' / 'covers' / f"{e['id']}.webp") for e in es]
        print(sheet(items, QA / f'{g}.png', f'{g} ({len(es)})'))
else:
    ids = sys.argv[2].split(',') if len(sys.argv) > 2 else [e['id'] for e in CAT]
    per, chunk = 6, 12
    for n in range(0, len(ids), chunk):
        items = []
        for i in ids[n:n + chunk]:
            a = HERE / 'out' / 'frames' / i / 'anim.json'
            if not a.exists():
                continue
            fr = json.loads(a.read_text(encoding='utf8'))['frames']
            total = sum(f['ms'] for f in fr)
            t, picks, acc = 0, [], []
            for f in fr:
                acc.append((t, f)); t += f['ms']
            for j in range(per):
                tt = total * j / per
                picks.append(max([x for x in acc if x[0] <= tt], key=lambda x: x[0])[1])
            for j, f in enumerate(picks):
                items.append((f"{i} k={f['k']:.2f}" if j == 0 else f"k={f['k']:.2f}", HERE / 'out' / 'frames' / i / (f['file'] + '.png')))
        print(sheet(items, QA / f'tiras-{n // chunk + 1:02d}.png', f'quadros {n + 1}-{min(len(ids), n + chunk)}', cols=per, cell=180))
