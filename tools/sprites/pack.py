"""Packs the studio's pictures into WebP sheets plus a JSON index.
usage: pack.py <assets dir> <pictures dir> [<newer pictures dir> ...]   (later folders win)"""
import glob, json, os, sys
from PIL import Image

out, dirs = sys.argv[1], sys.argv[2:]
os.makedirs(out, exist_ok=True)
where = {}
for d in dirs:
    for f in glob.glob(f'{d}/*.png'):
        where[os.path.basename(f)[:-4]] = d
meta = json.load(open(f'{dirs[-1]}/_meta.json'))
idx = {}


def clean(p, j):
    """Drops the faintest shadow haze, then trims to what is left."""
    a = p.getchannel('A').point(lambda v: 0 if v < 30 else min(255, round((v - 30) * 255 / 225)))
    p.putalpha(a)
    b = a.getbbox()
    return p.crop(b), {**j, 'ox': j['ox'] - b[0], 'oy': j['oy'] - b[1]}


def sheet(names, file, W, q, k=1):
    small = lambda p: p if k == 1 else p.resize((round(p.width * k), round(p.height * k)), Image.LANCZOS)
    im = []
    for n in names:
        p, j = Image.open(f'{where[n]}/{n}.png').convert('RGBA'), json.load(open(f'{where[n]}/{n}.json'))
        if not n.startswith('room'):
            p, j = clean(p, j)
        im.append((n, small(p), j))
    im.sort(key=lambda a: -a[1].height)
    x = y = row = 0
    pos = []
    for n, p, j in im:
        if x + p.width + 2 > W:
            x, y, row = 0, y + row + 2, 0
        pos.append((n, p, j, x, y))
        x += p.width + 2
        row = max(row, p.height)
    S = Image.new('RGBA', (W, y + row))
    for n, p, j, x, y in pos:
        S.paste(p, (x, y))
        idx[n.replace('~', '/')] = [file, x, y, p.width, p.height, round(j['ox'] * k, 1), round(j['oy'] * k, 1), k]
    S.save(f'{out}/{file}.webp', quality=q, method=6, alpha_quality=85)
    print(file, S.size, os.path.getsize(f'{out}/{file}.webp') // 1024, 'KB')


N = sorted(where)
# several sheets under 4096 pixels: phones refuse to decode anything much bigger
for pre, W, q, k in (('item', 3000, 82, 1), ('who', 2400, 78, 0.8)):
    names = sorted({n.split('~')[1] for n in N if n.startswith(pre)})
    for h in range(2):
        half = set(names[h::2])
        sheet([n for n in N if n.startswith(pre) and n.split('~')[1] in half], f'{pre}{h}', W, q, k)
for r in range(3):
    names = [f'room~{r}~back', f'room~{r}~front']
    sheet(names, f'room{r}', max(Image.open(f'{where[n]}/{n}.png').width for n in names) + 2, 78)
json.dump({**meta, 'f': idx}, open(f'{out}/sprites.json', 'w'), separators=(',', ':'))
