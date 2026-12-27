"""Recorta de assets/mapa a vista de cada reino, por cima e por baixo, para cabeçalhos e cartões."""
import json
import sys

from PIL import Image

from base import ALTURA, LARGURA, RAIZ

L, A = 1280, 480
PASTA = RAIZ / 'assets/mapa/reinos'


def principal(nivel):
    texto = (RAIZ / 'dados/territorios.js').read_text(encoding='utf8')
    T = json.loads(texto[texto.index('{'):texto.rindex(';')])
    mapa = Image.open(RAIZ / f'assets/mapa/{nivel}.webp').convert('RGB')
    if nivel == 'superficie':
        vao = Image.open(RAIZ / 'assets/mapa/edimos.webp').convert('RGBA').resize((400, 336), Image.LANCZOS)
        mapa.paste(vao, (418 * 4, 680 * 4), vao)
    recortar(mapa, nivel, T['reinos'])


def recortar(mapa, nivel, reinos):
    e = mapa.width / LARGURA
    PASTA.mkdir(parents=True, exist_ok=True)
    total = 0
    for slug, r in reinos.items():
        x0, y0, x1, y1 = r['caixa']
        cx, cy = next(iter(r['locais'].values()))[:2]
        cx, cy = (cx * 2 + (x0 + x1) / 2) / 3, (cy * 2 + (y0 + y1) / 2) / 3
        w = min(max((x1 - x0) * 1.15, 210), 300)
        h = w * A / L
        x = min(max(cx - w / 2, 0), LARGURA - w)
        y = min(max(cy - h / 2, 0), ALTURA - h)
        destino = PASTA / f"{slug}{'-baixo' if nivel == 'subsolo' else ''}.webp"
        mapa.crop([int(v * e) for v in (x, y, x + w, y + h)]).resize((L, A), Image.LANCZOS).save(destino, quality=74, method=4)
        total += destino.stat().st_size
    print(nivel, len(reinos), 'recortes,', total // 1024, 'KB')


LEGENDA = {'muralha': (612, 322), 'vao': (606, 442), 'fogo': (188, 424), 'gelo': (444, 72), 'escuro': (512, 70), 'raiz': (706, 352), 'cristal': (546, 500), 'musgo': (786, 62),
           'lago': (858, 408), 'trilha': (628, 362), 'ponte': (524, 462), 'parede': (836, 330), 'rio': (752, 300)}


def legenda():
    """Pedaços do mapa pintado, para a legenda mostrar o que a pessoa vê."""
    mapa = Image.open(RAIZ / 'assets/mapa/subsolo.webp').convert('RGB')
    e = mapa.width / LARGURA
    pasta = RAIZ / 'assets/mapa/legenda'
    pasta.mkdir(parents=True, exist_ok=True)
    for nome, (x, y) in LEGENDA.items():
        mapa.crop([int(v * e) for v in (x - 18, y - 12, x + 18, y + 12)]).resize((144, 96), Image.LANCZOS).save(pasta / f'{nome}.webp', quality=80, method=4)


if __name__ == '__main__':
    for n in sys.argv[1:] or ['superficie', 'subsolo']:
        principal(n)
    legenda()
