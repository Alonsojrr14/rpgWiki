"""Pinta assets/mapa/superficie.webp a partir do contorno e dos territórios. O mundo de baixo está em subsolo.py."""
import json
import sys

import numpy as np
from PIL import Image, ImageChops, ImageDraw
from scipy import ndimage

import base
from base import ALTURA, LARGURA, RAIZ, distancia, esticar, mascara, terreno

E = next((int(a) for a in sys.argv[1:] if a.isdigit()), 4)
FORMA = (ALTURA * E, LARGURA * E)
DESTINO = RAIZ / 'assets/mapa'
Z = E / 2


def ruido(forma, periodo, semente, oitavas=5, ganho=.5):
    return base.ruido(forma, periodo * Z, semente, oitavas + int(Z > 1), ganho)


def dados():
    texto = (RAIZ / 'dados/territorios.js').read_text(encoding='utf8')
    return json.loads(texto[texto.index('{'):texto.rindex(';')])


def cor(h):
    return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], np.float32)


def misturar(a, b, t):
    return a + (b - a) * t[..., None]


def rampa(t, *paradas):
    saida = np.empty(t.shape + (3,), np.float32)
    xs = [p[0] for p in paradas]
    cs = np.array([cor(p[1]) for p in paradas])
    for k in range(3):
        saida[..., k] = np.interp(t, xs, cs[:, k])
    return saida


def suave(a, s, passo=4):
    if s < passo * 1.5:
        return ndimage.gaussian_filter(a, s)
    p = np.asarray(Image.fromarray(a.astype(np.float32)).resize((a.shape[1] // passo, a.shape[0] // passo), Image.BOX))
    p = ndimage.gaussian_filter(p, s / passo)
    return np.asarray(Image.fromarray(p).resize((a.shape[1], a.shape[0]), Image.BICUBIC))


def passo_suave(a, x, y):
    t = np.clip((a - x) / (y - x), 0, 1)
    return t * t * (3 - 2 * t)


def cristas(forma, periodo, semente, oitavas=6):
    total = np.zeros(forma, np.float32)
    peso = np.ones(forma, np.float32)
    amp, soma = 1., 0.
    for k in range(oitavas):
        n = 1 - np.abs(ruido(forma, periodo, semente + k * 7, 1) * 2 - 1)
        n = n * n * peso
        peso = np.clip(n * 1.8, 0, 1)
        total += n * amp
        soma += amp
        amp *= .52
        periodo /= 2.05
    return total / soma


def relevo(h, forca):
    gy, gx = np.gradient(h)
    nx, ny = -gx * forca, -gy * forca
    n = 1 / np.sqrt(nx * nx + ny * ny + 1)
    luz = (nx * -.58 + ny * -.62 + .53) * n
    return np.clip(luz / .53, 0, 2.2).astype(np.float32)


def mapa_de(reinos, valores, borrao):
    """Campo suave com um valor por reino, para trocar de paisagem sem degrau na fronteira."""
    campo = np.zeros((ALTURA, LARGURA), np.float32)
    for s, v in valores.items():
        if v:
            campo[reinos[s]] = v
    campo = ndimage.gaussian_filter(campo, borrao)
    return np.asarray(Image.fromarray(campo).resize((FORMA[1], FORMA[0]), Image.BICUBIC))


def desenho_montanha(rng, tom):
    """Uma montanha pintada, com face clara, face escura, cristas e neve, em alta definição para depois reduzir."""
    L, A = 560, 520
    im = Image.new('RGBA', (L, A))
    d = ImageDraw.Draw(im)
    claro, medio, escuro, fundo, neve = tom
    px, py = L * rng.uniform(.42, .58), A * rng.uniform(.05, .16)
    base = A * .93

    def lado(x0, y0, x1, y1, n, amp):
        pts = [(x0, y0)]
        for k in range(1, n):
            f = k / n
            pts.append((x0 + (x1 - x0) * f ** 1.12 + rng.normal(0, amp), y0 + (y1 - y0) * f + rng.normal(0, amp * .6)))
        return pts + [(x1, y1)]
    esq = lado(px, py, L * .04, base, 9, 12)
    dir_ = lado(px, py, L * .96, base, 9, 12)
    meio = lado(px, py, px + rng.uniform(-60, 40), base + 14, 11, 17)
    d.polygon(esq + [(L * .3, base + 14)] + meio[::-1], fill=claro)
    d.polygon(dir_ + [(L * .7, base + 14)] + meio[::-1], fill=escuro)
    for _ in range(9):
        k = rng.integers(1, 8)
        x, y = meio[k]
        w = rng.uniform(50, 135) * (.35 + k / 9)
        h = rng.uniform(60, 130)
        d.polygon([(x, y), (x + w * .55, y + h * .55), (x + w * .3, y + h * 1.15)], fill=fundo)
        d.polygon([(x - 6, y + 6), (x - w * .75, y + h * .7), (x - w * .35, y + h * 1.1)], fill=medio)
    for _ in range(6):
        k = rng.integers(2, 8)
        x, y = esq[k]
        d.polygon([(x + 12, y), (x + rng.uniform(40, 90), y + rng.uniform(40, 90)), (x + rng.uniform(14, 40), y + rng.uniform(70, 120))], fill=medio)
    if neve:
        corte = rng.uniform(.34, .56)
        yc = py + (base - py) * corte
        capa = Image.new('RGBA', im.size)
        c = ImageDraw.Draw(capa)
        dentes = [(L * f, yc + (rng.uniform(-10, 70) if k % 2 else rng.uniform(-70, -10))) for k, f in enumerate(np.linspace(.98, .02, 17))]
        c.polygon([(0, 0), (L, 0)] + dentes, fill=(255, 255, 255, 255))
        luz = np.asarray(im).astype(np.float32)
        mascara_neve = (np.asarray(capa)[..., 3] > 0) & (luz[..., 3] > 0)
        brilho = luz[..., :3].mean(-1)
        f = np.clip((brilho - 70) / 110, 0, 1)[..., None]
        branco = np.array([146, 170, 196], np.float32) * (1 - f) + np.array([252, 253, 253], np.float32) * f
        luz[mascara_neve, :3] = branco[mascara_neve]
        im = Image.fromarray(luz.astype(np.uint8), 'RGBA')
        d = ImageDraw.Draw(im)
    d.line(esq, fill=(38, 30, 22, 255), width=9, joint='curve')
    d.line(dir_, fill=(30, 24, 20, 255), width=9, joint='curve')
    d.line(meio[:7], fill=(38, 30, 22, 170), width=5, joint='curve')
    v = np.asarray(im).astype(np.float32)
    yy = np.arange(A)[:, None]
    v[..., 3] *= np.clip((base + 12 - yy) / 95, 0, 1) ** .8
    grao = rng.normal(0, 7, (A // 4, L // 4))
    v[..., :3] = np.clip(v[..., :3] + np.asarray(Image.fromarray(grao.astype(np.float32)).resize((L, A), Image.BICUBIC))[..., None], 0, 255)
    return Image.fromarray(v.astype(np.uint8), 'RGBA')


def desenho_arvore(rng, escuro, claro, pinheiro=False):
    im = Image.new('RGBA', (160, 190))
    d = ImageDraw.Draw(im)
    d.ellipse((22, 118, 158, 180), fill=(12, 18, 10, 95))
    if pinheiro:
        d.rectangle((74, 140, 86, 172), fill=(52, 38, 26, 255))
        for k, (w, y0, y1) in enumerate(((30, 6, 62), (44, 38, 104), (58, 78, 152))):
            d.polygon([(80, y0), (80 - w, y1), (80 + w, y1)], fill=escuro)
            d.polygon([(80, y0 + 4), (80 - w + 6, y1 - 4), (74, y1 - 8)], fill=claro)
        return im
    d.rectangle((70, 130, 84, 170), fill=(58, 42, 26, 255))
    bolas = [(80 + rng.normal(0, 24), 82 + rng.normal(0, 20), rng.uniform(30, 44)) for _ in range(6)]
    for x, y, r in bolas:
        d.ellipse((x - r - 4, y - r - 4, x + r + 4, y + r + 4), fill=(20, 32, 14, 255))
    for x, y, r in bolas:
        d.ellipse((x - r, y - r, x + r, y + r), fill=escuro)
    for x, y, r in bolas:
        d.ellipse((x - r * .85, y - r * .9, x + r * .35, y + r * .25), fill=claro)
    return im


PEDRA = ((176, 160, 132, 255), (142, 126, 102, 255), (92, 80, 68, 255), (66, 58, 52, 255), False)
NEVADA = ((190, 184, 172, 255), (150, 146, 140, 255), (92, 92, 98, 255), (66, 68, 78, 255), True)
GELADA = ((226, 234, 240, 255), (176, 194, 208, 255), (118, 140, 162, 255), (88, 110, 134, 255), True)
BARRO = ((222, 160, 98, 255), (190, 120, 62, 255), (134, 76, 38, 255), (102, 56, 30, 255), False)
FERRO = ((158, 128, 100, 255), (124, 98, 76, 255), (80, 62, 52, 255), (56, 44, 40, 255), False)


SERRAS = [
    ('pedra', 13, [(424, 455), (470, 470), (512, 462), (556, 474), (596, 452), (622, 430)]),
    ('pedra', 11, [(512, 462), (520, 505), (498, 548), (470, 566)]),
    ('pedra', 8, [(556, 474), (572, 512), (560, 546)]),
    ('pedra', 12, [(236, 288), (268, 270), (300, 236), (322, 262), (362, 288), (396, 296)]),
    ('pedra', 8, [(300, 236), (286, 206), (300, 176)]),
    ('gelada', 12, [(372, 52), (396, 36), (424, 44), (440, 72), (430, 98), (396, 96)]),
    ('gelada', 7, [(468, 78), (500, 70), (536, 66), (560, 62)]),
    ('gelada', 5, [(498, 24), (516, 20), (532, 30)]),
    ('ferro', 9, [(852, 92), (868, 100), (884, 118), (878, 130)]),
    ('ferro', 8, [(120, 500), (150, 482), (190, 470), (226, 440)]),
    ('ferro', 8, [(172, 398), (186, 420), (164, 440), (130, 444)]),
    ('ferro', 6, [(56, 398), (68, 424), (62, 446)]),
    ('pedra', 9, [(700, 128), (736, 118), (778, 132), (806, 164)]),
    ('pedra', 7, [(582, 160), (570, 196), (574, 236), (562, 262)]),
    ('pedra', 8, [(862, 318), (884, 336), (890, 362), (878, 384)]),
    ('pedra', 6, [(816, 254), (850, 236), (884, 232), (910, 246)]),
    ('pedra', 6, [(700, 552), (736, 534), (770, 540)]),
    ('pedra', 6, [(520, 330), (556, 334), (584, 352)]),
    ('pedra', 5, [(340, 352), (366, 340), (396, 348)]),
    ('barro', 7, [(428, 690), (440, 676), (470, 668)]),
    ('barro', 5, [(566, 668), (588, 690), (582, 716)]),
]
RIOS = [
    [(556, 480), (590, 505), (640, 497)], [(470, 470), (430, 500), (388, 538)], [(500, 550), (478, 590), (466, 598)],
    [(300, 236), (330, 215), (362, 226), (384, 233)], [(300, 176), (292, 150), (274, 122)], [(396, 296), (420, 270), (412, 262)], [(268, 270), (258, 300), (268, 330)],
    [(736, 118), (700, 100), (690, 60), (706, 34)], [(778, 132), (820, 120), (814, 62)], [(700, 128), (680, 150), (664, 158)], [(806, 164), (800, 196), (776, 238)],
    [(570, 196), (530, 215), (500, 250), (490, 292)], [(470, 156), (456, 190), (446, 218)],
    [(862, 318), (820, 330), (790, 350), (740, 330), (668, 340)], [(850, 236), (880, 262), (930, 262)],
    [(878, 384), (850, 408), (838, 425)], [(790, 350), (770, 400), (740, 430), (700, 440), (672, 470)], [(736, 534), (760, 570), (808, 580)], [(736, 534), (700, 548), (676, 556)],
    [(150, 482), (170, 520), (166, 540)], [(186, 420), (212, 404), (232, 390)], [(256, 548), (246, 580), (240, 610), (226, 636)], [(396, 96), (380, 80), (356, 60)],
    [(556, 334), (540, 380), (526, 404)], [(367, 640), (350, 600), (300, 566)],
]


def curva_suave(pontos, passo=1.2):
    p = np.array([pontos[0]] + pontos + [pontos[-1]], float)
    saida = []
    for a, b, c, d in zip(p, p[1:], p[2:], p[3:]):
        n = max(2, int(np.hypot(*(c - b)) / passo))
        f = np.linspace(0, 1, n, endpoint=False)[:, None]
        saida.append(.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f ** 2 + (3 * b - a - 3 * c + d) * f ** 3))
    return np.concatenate(saida + [p[-1:]])


def linhas_dos_rios(rng):
    """O leito de cada rio, da nascente à foz: pontos e largura, em unidades do mapa."""
    for pontos in RIOS:
        c = curva_suave(pontos)
        s = np.linspace(0, 1, len(c))
        v = np.gradient(c, axis=0)
        v /= np.maximum(np.hypot(*v.T), 1e-6)[:, None]
        fase = rng.uniform(0, 6.28, 3)
        dist = np.arange(len(c)) * 1.2
        serpente = np.sin(dist / 5.2 + fase[0]) * 1.7 + np.sin(dist / 12 + fase[1]) * 2.6 + np.sin(dist / 2.6 + fase[2]) * .5
        yield c + np.stack([-v[:, 1], v[:, 0]], 1) * (serpente * np.sin(np.pi * np.clip(s, .02, 1)) ** .5)[:, None], .55 + 1.75 * s ** .8


def tracar_rios(terra, rng):
    """Cada rio nasce fino na serra e engrossa até a foz; o que passa da costa é cortado pela máscara da terra."""
    tela = Image.new('L', (FORMA[1], FORMA[0]))
    d = ImageDraw.Draw(tela)
    for c, larguras in linhas_dos_rios(rng):
        for k in range(len(c) - 1):
            w = larguras[k] * E
            d.line([tuple(c[k] * E), tuple(c[k + 1] * E)], fill=255, width=max(1, int(w)))
            d.ellipse((c[k][0] * E - w / 2, c[k][1] * E - w / 2, c[k][0] * E + w / 2, c[k][1] * E + w / 2), fill=255)
    return (np.asarray(tela) > 0) & terra


def desenho_colina(rng, tom):
    im = Image.new('RGBA', (300, 150))
    d = ImageDraw.Draw(im)
    claro, medio, escuro = tom
    cx, topo = 150 + rng.uniform(-24, 24), rng.uniform(24, 44)
    f = np.linspace(0, 1, 26)
    borda = [(12 + 276 * a, 140 - (140 - topo) * np.exp(-((12 + 276 * a - cx) / 74) ** 2)) for a in f]
    d.polygon(borda, fill=medio)
    d.polygon([p for p in borda if p[0] <= cx] + [(cx + 12, topo + 30), (cx - 16, 100), (cx - 40, 140)], fill=claro)
    d.polygon([p for p in borda if p[0] >= cx + 16] + [(cx + 60, 140), (cx + 46, 90)], fill=escuro)
    d.line([p for p in borda if 34 < p[0] < 266], fill=(44, 40, 22, 190), width=6, joint='curve')
    v = np.asarray(im).astype(np.float32)
    v[..., 3] *= np.clip((142 - np.arange(150)[:, None]) / 46, 0, 1)
    return Image.fromarray(v.astype(np.uint8), 'RGBA')


def semear(densidade, quantos, distancia_minima, rng):
    ys = rng.integers(0, FORMA[0], quantos)
    xs = rng.integers(0, FORMA[1], quantos)
    fica = rng.random(quantos) < densidade[ys, xs]
    grade, pontos, c = {}, [], distancia_minima
    for x, y in zip(xs[fica].tolist(), ys[fica].tolist()):
        gx, gy = int(x / c), int(y / c)
        if all((x - a) ** 2 + ((y - b) * 1.5) ** 2 >= c * c for i in (-1, 0, 1) for j in (-1, 0, 1) for a, b in grade.get((gx + i, gy + j), ())):
            grade.setdefault((gx, gy), []).append((x, y))
            pontos.append((x, y))
    return pontos


def carimbar(quadro, lista):
    """lista: (y, x, desenho, largura). Do fundo para a frente, para um cobrir o outro."""
    guarda = {}
    for y, x, chave, im, w in sorted(lista, key=lambda c: c[0]):
        w = max(4, int(w))
        k = (chave, w)
        if k not in guarda:
            guarda[k] = im.resize((w, max(4, int(im.height * w / im.width))), Image.LANCZOS)
        s = guarda[k]
        quadro.paste(s, (int(x - s.width / 2), int(y - s.height * .9)), s)


def contexto():
    T = dados()
    t = terreno()
    terra = mascara(t['terra'] + T['ilhotas'], E)
    reinos = {}
    for s, r in T['reinos'].items():
        reinos[s] = mascara(r['borda'])
    return T, t, terra, reinos


def cobertura(t, reinos, dentro, n2):
    """Frio, deserto, serra, lavoura e mata de cima. O subsolo usa os mesmos campos para sair ao contrário."""
    frio = mapa_de(reinos, {'chammonix': 1, 'aurora': 1, 'argus': 1}, 5)
    gelo = np.asarray(Image.fromarray(mascara(t['gelo'], 1).astype(np.float32)).resize((FORMA[1], FORMA[0]), Image.BICUBIC))
    frio = np.clip(np.maximum(suave(gelo, 10 * Z), frio * .55) * 1.25 + (n2 - .5) * .35, 0, 1)
    seco = suave(mascara(t['areia'], E).astype(np.float32), 9 * Z)
    pincel = Image.new('L', (LARGURA, ALTURA))
    for _, largura, pontos in SERRAS:
        ImageDraw.Draw(pincel).line([tuple(q) for q in curva_suave(pontos)], fill=255, width=int(largura * 1.7))
    serra_perto = np.asarray(Image.fromarray(ndimage.gaussian_filter(np.asarray(pincel).astype(np.float32) / 255, 7)).resize((FORMA[1], FORMA[0]), Image.BICUBIC))
    onde = np.clip(serra_perto * 1.5, 0, 1)
    trigo = mapa_de(reinos, {'ager': 1, 'gawic': .6, 'vaxtz': .75, 'eilimoor': .5, 'zigwa': .5, 'venturielli': .25}, 7)
    campos = passo_suave(esticar(ruido(FORMA, 95, 19, 3)) + trigo * .42, .82, 1.02) * (1 - onde) * passo_suave(dentro, 2, 7)
    mata = mapa_de(reinos, {'agnath': 1, 'surass': .75, 'venturielli': .55, 'haubergeron': .5, 'lantbruk': .5, 'montehara': .55, 'zigwa': .4, 'rysengard': .5, 'thalassa': .5,
                            'hikaan': .55, 'kahayopan': .85, 'persoutez': .35, 'vaxtz': .45, 'gawic': .35, 'eilimoor': .45, 'ager': .2, 'lasthope': .4, 'potamis': .6, 'von-born': .45, 'ambare': .4}, 8)
    return frio, seco, onde, campos, esticar(ruido(FORMA, 170, 31, 5, .55)) + mata * .42


def superficie():
    rng = np.random.default_rng(4)
    T, t, terra, reinos = contexto()
    dentro = distancia(terra) / E
    fora = distancia(~terra) / E
    n1 = esticar(ruido(FORMA, 520, 1, 6))
    n2 = esticar(ruido(FORMA, 150, 2, 6, .6))
    fino = esticar(ruido(FORMA, 22, 3, 4, .65))

    fundo = passo_suave(fora, 0, 75)
    mar = rampa(np.clip(fundo * .86 + n1 * .2 - .04, 0, 1), (0, '#5d9aa0'), (.16, '#437d89'), (.45, '#2b5a6b'), (.8, '#1d4153'), (1, '#142f40'))
    onda = ruido(FORMA, 60, 8, 3)
    for raio, alfa in ((3.2, .5), (7.5, .3), (13, .17)):
        faixa = np.exp(-((fora - raio - (onda - .5) * 5) / .62) ** 2) * alfa
        mar = misturar(mar, cor('#c5e6e2'), faixa)
    mar *= (.9 + .2 * fino)[..., None]
    mar = misturar(mar, cor('#a9dcd6'), np.exp(-fora / 1.7) * .62)

    frio, seco, onde, campos, arvoredo = cobertura(t, reinos, dentro, n2)
    sal = mapa_de(reinos, {'salar': 1}, 6) * seco
    monte = mapa_de(reinos, {'montehara': 1, 'rysengard': .95, 'chammonix': .85, 'argus': .5, 'aurora': .45, 'von-born': .55, 'haubergeron': .5, 'ambare': .45,
                             'eilimoor': .3, 'surass': .38, 'venturielli': .34, 'zigwa': .22, 'agnath': .16, 'lantbruk': .32, 'hikaan': .28, 'thalassa': .3,
                             'persoutez': .12, 'edimos': .45, 'waddis': .1, 'salar': .1, 'ager': .06, 'gawic': .12, 'vaxtz': .08, 'kahayopan': .16, 'lasthope': .4, 'potamis': .06}, 9)
    miolo = passo_suave(dentro, 2, 17)
    cadeia = cristas(FORMA, 300, 40)
    rio = tracar_rios(terra, rng)
    molhado = rio
    dist_rio = distancia(~rio) / E
    altura = cadeia * onde * miolo * .42
    colina = ruido(FORMA, 130, 77, 6, .5)
    duna = np.sin((ruido(FORMA, 340, 88, 3) * 60 + np.mgrid[0:FORMA[0], 0:FORMA[1]][1] * .035 / Z)) * .5 + .5
    h = altura * 210 + colina * 46 * (1 - seco * .7) + fino * 3.4 + duna * 7 * seco * (1 - sal)
    luz = relevo(ndimage.gaussian_filter(h, .9), .55 / Z)
    sombra = suave(np.clip(1 - luz, 0, 1), 9 * Z)

    grama = rampa(np.clip(n2 * .62 + n1 * .42, 0, 1), (0, '#48622f'), (.35, '#657f38'), (.62, '#839447'), (.85, '#a3a457'), (1, '#b9ab68'))
    sulco = np.sin((np.mgrid[0:FORMA[0], 0:FORMA[1]][0] * .55 / Z + np.mgrid[0:FORMA[0], 0:FORMA[1]][1] * .32 / Z) + ruido(FORMA, 200, 21, 2) * 26) * .5 + .5
    ouro = rampa(np.clip(sulco * .45 + n2 * .55, 0, 1), (0, '#a4892f'), (.5, '#c9a742'), (1, '#e3c766'))
    chao = misturar(grama, ouro, campos * .8)
    cinza = mapa_de(reinos, {'haubergeron': 1, 'von-born': .7, 'ambare': .7}, 7)
    chao = misturar(chao, rampa(n2, (0, '#5b4a33'), (.6, '#87704a'), (1, '#a78f5f')), np.clip(cinza * .62 + (n1 - .5) * .5, 0, .78))
    rocha = rampa(np.clip(cadeia * .7 + fino * .3, 0, 1), (0, '#5c5546'), (.5, '#8a7f69'), (1, '#b9ad93'))
    chao = misturar(chao, rocha, passo_suave(altura, .13, .26) * .7)
    areia = rampa(np.clip(n2 * .5 + duna * .5, 0, 1), (0, '#a35a22'), (.5, '#c97a31'), (1, '#e6a657'))
    chao = misturar(chao, areia, np.clip(seco * 1.15, 0, 1))
    chao = misturar(chao, rampa(fino * .5 + n2 * .5, (0, '#cdb79d'), (1, '#f3e7d4')), passo_suave(sal + (n2 - .5) * .5, .5, .8) * .88)
    neve = rampa(np.clip(n2 * .5 + fino * .3 + .1, 0, 1), (0, '#b9cfdc'), (.5, '#dfe9ee'), (1, '#fbfdfd'))
    chao = misturar(chao, neve, passo_suave(frio, .3, .62))

    ey, ex = 733 * E, 465 * E
    yy, xx = np.ogrid[:FORMA[0], :FORMA[1]]
    raio = np.sqrt(((xx - ex) / (24. * E)) ** 2 + ((yy - ey) / (13. * E)) ** 2) + (ruido(FORMA, 60, 5, 3) - .5) * .5
    chao = misturar(chao, cor('#3a2418'), passo_suave(-raio, -.95, -.55).astype(np.float32) * .92)
    aro = np.exp(-((raio - 1.0) / .1) ** 2).astype(np.float32)
    chao = misturar(chao, cor('#f0c083'), aro * .6)

    mata_base = passo_suave(arvoredo, .8, 1.0) * (1 - np.clip(seco * 2, 0, 1)) * (1 - passo_suave(frio, .3, .6)) * (1 - campos)
    chao = misturar(chao, rampa(fino, (0, '#2c3f1d'), (1, '#4c6630')), mata_base * .78)
    quente = np.where(luz[..., None] > 1, cor('#fff2cf') / 255 * 1.04, 1)
    chao = chao * (.42 + .58 * luz)[..., None] * quente
    chao = misturar(chao, cor('#1c2a3a'), np.clip(sombra - .16, 0, 1) * .36)
    chao = misturar(chao, cor('#23301a'), np.exp(-dentro / 1.5) * .5)
    chao = misturar(chao, cor('#efe2b0'), np.exp(-((dentro - 1.1) / .5) ** 2) * .28)

    tela = np.where(terra[..., None], chao, mar)
    margem = np.exp(-dist_rio / .8) * terra
    tela = misturar(tela, cor('#2c3a1e'), margem * .45 * (1 - np.clip(seco + frio, 0, .7)))
    tela = misturar(tela, rampa(np.clip(distancia(rio) / E / 1.1, 0, 1), (0, '#7db4b4'), (.5, '#4b8c98'), (1, '#33707f')), rio.astype(np.float32))
    cobre = np.exp(-((np.where(terra, dentro, fora)) / .34) ** 2) * .85 * ~rio
    tela = misturar(tela, cor('#241d12'), cobre)
    quadro = Image.fromarray(np.clip(tela, 0, 255).astype(np.uint8))
    del tela, chao, mar, quente

    tons = {'pedra': PEDRA, 'nevada': NEVADA, 'gelada': GELADA, 'barro': BARRO, 'ferro': FERRO}
    montes = {n: [desenho_montanha(rng, t_) for _ in range(9)] for n, t_ in tons.items()}
    verdes = [desenho_colina(rng, ((158, 166, 82, 255), (122, 136, 58, 255), (78, 92, 42, 255))) for _ in range(5)]
    secas = [desenho_colina(rng, ((226, 164, 98, 255), (194, 124, 64, 255), (138, 80, 40, 255))) for _ in range(4)]
    brancas = [desenho_colina(rng, ((250, 252, 253, 255), (214, 226, 234, 255), (150, 172, 192, 255))) for _ in range(4)]
    ferros = [desenho_colina(rng, ((166, 142, 92, 255), (128, 106, 68, 255), (84, 68, 46, 255))) for _ in range(4)]
    coisas, picos = [], []
    ocupado = np.ones((ALTURA, LARGURA), bool)
    dentro_p = dentro[::E, ::E]
    for nome, largura, pontos in SERRAS:
        eixo = curva_suave(pontos)
        novos = []
        for _ in range(int(len(eixo) * largura * .9)):
            k = rng.integers(len(eixo))
            lado = rng.normal(0, .55)
            x, y = eixo[k] + rng.normal(0, 1, 2) * largura * .12 + np.array([lado * largura * .35, lado * largura])
            fator = np.exp(-lado ** 2 * 1.4) * np.sin(np.pi * np.clip(k / len(eixo), .1, .9)) ** .35
            tam = (6 + largura * 1.28 * fator) * rng.uniform(.82, 1.16)
            if not (0 <= int(y) < ALTURA and 0 <= int(x) < LARGURA) or dentro_p[int(y), int(x)] < tam * .34 or molhado[int(y * E), int(x * E)]:
                continue
            if all((x - a) ** 2 + ((y - b) * 1.75) ** 2 > ((tam + c) * .4) ** 2 for a, b, c in novos + picos):
                novos.append((x, y, tam))
                tom = 'nevada' if nome == 'pedra' and tam > 14.5 else nome
                j = int(rng.integers(9))
                coisas.append((y * E, x * E, (tom, j), montes[tom][j], tam * E // 4 * 4))
                ocupado[int(y), int(x)] = False
        picos += novos
        familia = {'gelada': brancas, 'barro': secas, 'ferro': ferros}.get(nome, verdes)
        for _ in range(len(eixo) // 2):
            k = rng.integers(len(eixo))
            x, y = eixo[k] + rng.choice([-1, 1]) * np.array([rng.uniform(.3, 1.2), rng.uniform(1.1, 2.1)]) * largura + rng.normal(0, 2, 2)
            if not (0 <= int(y) < ALTURA and 0 <= int(x) < LARGURA) or dentro_p[int(y), int(x)] < 4 or molhado[int(y * E), int(x * E)]:
                continue
            if all((x - a) ** 2 + ((y - b) * 1.6) ** 2 > (c * .5 + 3) ** 2 for a, b, c in picos):
                j = int(rng.integers(len(familia)))
                tam = rng.uniform(7, 11)
                picos.append((x, y, tam * .7))
                coisas.append((y * E, x * E, (nome, 'colina', j), familia[j], tam * E // 4 * 4))
                ocupado[int(y), int(x)] = False
    livre = (np.asarray(Image.fromarray(distancia(ocupado)).resize((FORMA[1], FORMA[0]), Image.BILINEAR)) > 4.6) & ~molhado
    bosque = passo_suave(arvoredo, .86, 1.0)
    dens = bosque * livre * (1 - np.clip(seco * 2, 0, 1)) * (1 - passo_suave(frio, .3, .6)) * passo_suave(dentro, 1.6, 3) * (1 - campos) * terra
    pinhal = passo_suave(frio, .3, .6) * livre * passo_suave(esticar(ruido(FORMA, 120, 33, 4)), .5, .7) * passo_suave(dentro, 1.8, 3.4) * terra
    folhas = [((48, 74, 30, 255), (104, 134, 52, 255)), ((40, 66, 34, 255), (84, 120, 54, 255)), ((60, 80, 28, 255), (132, 146, 56, 255))]
    arvores = [desenho_arvore(rng, *folhas[k % 3]) for k in range(12)]
    pinheiros = [desenho_arvore(rng, (44, 70, 70, 255), (142, 172, 172, 255), True), desenho_arvore(rng, (36, 60, 58, 255), (110, 146, 142, 255), True), desenho_arvore(rng, (60, 84, 86, 255), (206, 222, 226, 255), True)]
    for x, y in semear(dens, 130000, 2.3 * E, rng):
        k = int(rng.integers(0, 12))
        coisas.append((y, x, ('a', k), arvores[k], E * rng.uniform(3, 4.6)))
    for x, y in semear(pinhal, 90000, 2.4 * E, rng):
        k = int(rng.integers(0, 3))
        coisas.append((y, x, ('p', k), pinheiros[k], E * rng.uniform(3, 4.4)))
    carimbar(quadro, coisas)
    salvar(quadro, 'superficie')
    print(len(picos), 'montanhas,', len(coisas), 'desenhos')


def salvar(quadro, nome, leve=80):
    DESTINO.mkdir(parents=True, exist_ok=True)
    quadro.save(DESTINO / f'{nome}.webp', quality=80, method=4)
    quadro.resize((LARGURA * 2, ALTURA * 2), Image.LANCZOS).save(DESTINO / f'{nome}-p.webp', quality=leve, method=4)
    print([(p.name, p.stat().st_size // 1024) for p in sorted(DESTINO.glob(f'{nome}*'))])


if __name__ == '__main__':
    superficie()
