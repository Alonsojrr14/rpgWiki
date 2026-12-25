"""Pinta assets/mapa/superficie.webp e assets/mapa/subsolo.webp a partir do contorno e dos territórios."""
import json
import sys

import numpy as np
from PIL import Image, ImageChops, ImageDraw
from scipy import ndimage

import base
from base import ALTURA, LARGURA, RAIZ, distancia, esticar, mascara, terreno

E = int(sys.argv[2]) if len(sys.argv) > 2 else 4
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


def tracar_rios(terra, rng):
    """Cada rio nasce fino na serra e engrossa até a foz; o que passa da costa é cortado pela máscara da terra."""
    tela = Image.new('L', (FORMA[1], FORMA[0]))
    d = ImageDraw.Draw(tela)
    for pontos in RIOS:
        c = curva_suave(pontos)
        s = np.linspace(0, 1, len(c))
        v = np.gradient(c, axis=0)
        v /= np.maximum(np.hypot(*v.T), 1e-6)[:, None]
        fase = rng.uniform(0, 6.28, 3)
        dist = np.arange(len(c)) * 1.2
        serpente = np.sin(dist / 5.2 + fase[0]) * 1.7 + np.sin(dist / 12 + fase[1]) * 2.6 + np.sin(dist / 2.6 + fase[2]) * .5
        c = c + np.stack([-v[:, 1], v[:, 0]], 1) * (serpente * np.sin(np.pi * np.clip(s, .02, 1)) ** .5)[:, None]
        for k in range(len(c) - 1):
            w = (.55 + 1.75 * s[k] ** .8) * E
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

    frio = mapa_de(reinos, {'chammonix': 1, 'aurora': 1, 'argus': 1}, 5)
    gelo = np.asarray(Image.fromarray(mascara(t['gelo'], 1).astype(np.float32)).resize((FORMA[1], FORMA[0]), Image.BICUBIC))
    frio = np.clip(np.maximum(suave(gelo, 10 * Z), frio * .55) * 1.25 + (n2 - .5) * .35, 0, 1)
    seco = suave(mascara(t['areia'], E).astype(np.float32), 9 * Z)
    sal = mapa_de(reinos, {'salar': 1}, 6) * seco
    monte = mapa_de(reinos, {'montehara': 1, 'rysengard': .95, 'chammonix': .85, 'argus': .5, 'aurora': .45, 'von-born': .55, 'haubergeron': .5, 'ambare': .45,
                             'eilimoor': .3, 'surass': .38, 'venturielli': .34, 'zigwa': .22, 'agnath': .16, 'lantbruk': .32, 'hikaan': .28, 'thalassa': .3,
                             'persoutez': .12, 'edimos': .45, 'waddis': .1, 'salar': .1, 'ager': .06, 'gawic': .12, 'vaxtz': .08, 'kahayopan': .16, 'lasthope': .4, 'potamis': .06}, 9)
    miolo = passo_suave(dentro, 2, 17)
    cadeia = cristas(FORMA, 300, 40)
    rio = tracar_rios(terra, rng)
    molhado = rio
    dist_rio = distancia(~rio) / E
    pincel = Image.new('L', (LARGURA, ALTURA))
    for _, largura, pontos in SERRAS:
        ImageDraw.Draw(pincel).line([tuple(q) for q in curva_suave(pontos)], fill=255, width=int(largura * 1.7))
    serra_perto = np.asarray(Image.fromarray(ndimage.gaussian_filter(np.asarray(pincel).astype(np.float32) / 255, 7)).resize((FORMA[1], FORMA[0]), Image.BICUBIC))
    onde = np.clip(serra_perto * 1.5, 0, 1)
    altura = cadeia * onde * miolo * .42
    colina = ruido(FORMA, 130, 77, 6, .5)
    duna = np.sin((ruido(FORMA, 340, 88, 3) * 60 + np.mgrid[0:FORMA[0], 0:FORMA[1]][1] * .035 / Z)) * .5 + .5
    h = altura * 210 + colina * 46 * (1 - seco * .7) + fino * 3.4 + duna * 7 * seco * (1 - sal)
    luz = relevo(ndimage.gaussian_filter(h, .9), .55 / Z)
    sombra = suave(np.clip(1 - luz, 0, 1), 9 * Z)

    grama = rampa(np.clip(n2 * .62 + n1 * .42, 0, 1), (0, '#48622f'), (.35, '#657f38'), (.62, '#839447'), (.85, '#a3a457'), (1, '#b9ab68'))
    trigo = mapa_de(reinos, {'ager': 1, 'gawic': .6, 'vaxtz': .75, 'eilimoor': .5, 'zigwa': .5, 'venturielli': .25}, 7)
    campos = passo_suave(esticar(ruido(FORMA, 95, 19, 3)) + trigo * .42, .82, 1.02) * (1 - onde) * passo_suave(dentro, 2, 7)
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

    mata = mapa_de(reinos, {'agnath': 1, 'surass': .75, 'venturielli': .55, 'haubergeron': .5, 'lantbruk': .5, 'montehara': .55, 'zigwa': .4, 'rysengard': .5, 'thalassa': .5,
                            'hikaan': .55, 'kahayopan': .85, 'persoutez': .35, 'vaxtz': .45, 'gawic': .35, 'eilimoor': .45, 'ager': .2, 'lasthope': .4, 'potamis': .6, 'von-born': .45, 'ambare': .4}, 8)
    mata_base = passo_suave(esticar(ruido(FORMA, 170, 31, 5, .55)) + mata * .42, .8, 1.0) * (1 - np.clip(seco * 2, 0, 1)) * (1 - passo_suave(frio, .3, .6)) * (1 - campos)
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
    bosque = passo_suave(esticar(ruido(FORMA, 170, 31, 5, .55)) + mata * .42, .86, 1.0)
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


def desenho_cogumelo(rng, cor_chapeu):
    im = Image.new('RGBA', (150, 170))
    d = ImageDraw.Draw(im)
    r, g, b = cor_chapeu
    d.ellipse((20, 132, 140, 166), fill=(4, 4, 10, 120))
    for x, topo, w, h in ((78, 26, 62, 46), (40, 70, 34, 26), (114, 82, 28, 22)):
        d.polygon([(x - w * .13, topo + h * .7), (x + w * .13, topo + h * .7), (x + w * .2, 150), (x - w * .2, 150)], fill=(178, 170, 178, 255))
        d.pieslice((x - w, topo, x + w, topo + h * 2), 180, 360, fill=(r // 2, g // 2, b // 2, 255))
        d.pieslice((x - w * .92, topo + 3, x + w * .7, topo + h * 1.8), 180, 360, fill=(r, g, b, 255))
        d.ellipse((x - w * .5, topo + h * .25, x - w * .16, topo + h * .55), fill=(255, 255, 255, 170))
        d.ellipse((x - w, topo + h * .82, x + w, topo + h * 1.18), fill=(int(r * .7), int(g * .7), int(b * .7), 255))
    return im


def desenho_cristal(rng, base_cor):
    im = Image.new('RGBA', (150, 170))
    d = ImageDraw.Draw(im)
    r, g, b = base_cor
    for x, topo, w, tomba in ((74, 14, 22, 0), (42, 62, 16, -14), (108, 54, 17, 14), (92, 92, 12, 6)):
        ponta, meio = (x + tomba, topo), topo + w * 1.3
        d.polygon([ponta, (x + tomba - w, meio), (x - w * .8, 154), (x, 158), (x + tomba * .6, meio + 6)], fill=(min(255, r + 70), min(255, g + 70), min(255, b + 70), 255))
        d.polygon([ponta, (x + tomba + w, meio), (x + w * .8, 154), (x, 158), (x + tomba * .6, meio + 6)], fill=(int(r * .62), int(g * .62), int(b * .62), 255))
    return im


CORES_DE_BAIXO = {
    'ager': '#e2b64a', 'gawic': '#d99a4a', 'lasthope': '#e6a05a', 'vaxtz': '#cfe3c0', 'montehara': '#a06ae0', 'rysengard': '#d08a55', 'ambare': '#ff7a3a', 'von-born': '#ff8a4a',
    'haubergeron': '#c9705c', 'surass': '#4ad0d0', 'thalassa': '#4aa8e0', 'hikaan': '#8fc8f0', 'chammonix': '#9fd8f0', 'aurora': '#a8a0ff', 'argus': '#90a8d0', 'potamis': '#5ac0b0',
    'kahayopan': '#6ad08a', 'agnath': '#5ab8a0', 'eilimoor': '#c88ad0', 'zigwa': '#e0c070', 'venturielli': '#c0609a', 'lantbruk': '#a8d070', 'persoutez': '#e0b070',
    'salar': '#d8e8f0', 'waddis': '#50c8e0', 'edimos': '#f0d080'}
LAGOS = {'surass': 13, 'hikaan': 9, 'thalassa': 9, 'salar': 9, 'waddis': 8, 'potamis': 8, 'agnath': 9, 'kahayopan': 9, 'chammonix': 6}


def subsolo(so_tuneis=False):
    rng = np.random.default_rng(77)
    T, t, terra, reinos = contexto()
    texto = (RAIZ / 'gerado/subterraneo.js').read_text(encoding='utf8')
    S = json.loads(texto[texto.index('{'):texto.rindex(';')])
    onde = {c['reino']: next(iter(T['reinos'][c['reino']]['locais'].values()))[:2] for c in S['cidades']}
    vilas = {c['reino']: [T['reinos'][c['reino']]['locais'][v['local']][:2] for v in c['vilas']] for c in S['cidades']}

    def torto(a, b, desvio, n=5):
        pts = [np.array(a, float), np.array(b, float)]
        for _ in range(n):
            novos = [pts[0]]
            for p, q in zip(pts, pts[1:]):
                v = q - p
                m = (p + q) / 2 + np.array([-v[1], v[0]]) * rng.normal(0, desvio)
                novos += [m, q]
            pts = novos
        return pts

    def tracar(linhas):
        im = Image.new('1', (LARGURA * 2, ALTURA * 2), 1)
        d = ImageDraw.Draw(im)
        for l in linhas:
            d.line([tuple(p * 2) for p in l], fill=0, width=1)
        return distancia(np.asarray(im)) / 2

    grandes, medios, finos, rio, tuneis = [], [], [], [], {}
    for c in S['caminhos']:
        for a, b in zip(c['reinos'], c['reinos'][1:]):
            l = torto(onde[a], onde[b], .11)
            grandes.append(l)
            tuneis.setdefault(c['nome'], []).append('M' + 'L'.join(f'{x:.1f} {y:.1f}' for x, y in l))
            if c.get('agua'):
                rio.append(l)
    (RAIZ / 'dados/tuneis.js').write_text('Aedros.TUNEIS = ' + json.dumps({n: ''.join(d) for n, d in tuneis.items()}, ensure_ascii=False, indent=4) + ';\n', encoding='utf8', newline='\n')
    if so_tuneis:
        return
    for r, vs in vilas.items():
        medios += [torto(onde[r], v, .16) for v in vs]
    fins = []
    camaras = []
    for r, p in onde.items():
        raio = float(np.clip(.4 * np.sqrt(reinos[r].sum() / np.pi), 11, 27))
        camaras.append((p, raio))
        for _ in range(6 if raio > 15 else 4):
            for _ in range(30):
                ang, d_ = rng.uniform(0, 6.28), raio * rng.uniform(.9, 2.1)
                q = np.array(p) + d_ * np.array([np.cos(ang) * 1.2, np.sin(ang)])
                if 8 < q[0] < LARGURA - 8 and 8 < q[1] < ALTURA - 8 and reinos[r][int(q[1]), int(q[0])]:
                    camaras.append((q, raio * rng.uniform(.3, .62)))
                    medios.append(torto(p, q, .14))
                    break
    troncos = grandes + medios
    pesos = np.array([len(l) for l in troncos], float)
    for _ in range(300):
        origem = troncos[rng.choice(len(troncos), p=pesos / pesos.sum())] if rng.random() < .62 or not finos else finos[rng.integers(len(finos))]
        p = origem[rng.integers(len(origem))]
        ang, tam = rng.uniform(0, 2 * np.pi), rng.uniform(9, 38)
        fim = np.clip(p + tam * np.array([np.cos(ang), np.sin(ang)]), 6, [LARGURA - 6, ALTURA - 6])
        finos.append(torto(p, fim, .17, 4))
        fins.append((fim, rng.uniform(2.2, 5.5)))

    def salas(lista):
        yy, xx = np.mgrid[0:ALTURA * 2, 0:LARGURA * 2].astype(np.float32) / 2
        campo = np.full(yy.shape, -9., np.float32)
        for (x, y), r in lista:
            y0, y1, x0, x1 = [int(v) for v in (max(0, (y - r * 3) * 2), (y + r * 3) * 2, max(0, (x - r * 3) * 2), (x + r * 3) * 2)]
            j = (slice(y0, y1), slice(x0, x1))
            campo[j] = np.maximum(campo[j], 1 - np.hypot((xx[j] - x) / 1.18, yy[j] - y) / r)
        return campo

    lagos = [(np.array(onde[r]) + [raio * 1.35, raio * .5], raio * 1.25) for r, raio in LAGOS.items()]
    lagos += [(p + rng.normal(0, 2, 2), r * rng.uniform(.35, .6)) for p, r in camaras[1:] if r < 14 and rng.random() < .22]
    campo = np.maximum.reduce([1 - tracar(grandes) / 4.2, 1 - tracar(medios) / 2.7, 1 - tracar(finos) / 1.35,
                               salas(camaras + [(v, 7.5) for vs in vilas.values() for v in vs] + fins + [(p, r * 1.35) for p, r in lagos])])
    agua = np.maximum(salas(lagos), (1 - tracar(rio) / 1.15) * .7)
    del grandes, medios, finos
    subir = lambda a: np.asarray(Image.fromarray(np.clip(a, -2, 1)).resize((FORMA[1], FORMA[0]), Image.BICUBIC))
    aspero = (ruido(FORMA, 58, 5, 6, .6) - .5) * 1.35
    chao = subir(campo) + aspero * 1.15 > .02
    molhado = (subir(agua) + aspero * .85 > .12) & chao
    dentro = distancia(chao) / E
    fora = distancia(~chao) / E
    n1 = esticar(ruido(FORMA, 300, 21, 5))
    fino = esticar(ruido(FORMA, 14, 22, 4, .6))
    costa = np.minimum(distancia(terra), distancia(~terra)) / E
    miolo = passo_suave(distancia(terra) / E, 0, 14)

    pedra = cristas(FORMA, 95, 60, 6)
    luz = relevo(ndimage.gaussian_filter(pedra * 46 * Z + fino * 3 * Z, .8), .5 / Z)
    rocha = rampa(np.clip(pedra * .55 + n1 * .45, 0, 1), (0, '#251d28'), (.45, '#43353f'), (.8, '#5f4c50'), (1, '#7a6460'))
    fundo_mar = rampa(np.clip(pedra * .5 + n1 * .5, 0, 1), (0, '#0c1520'), (.5, '#16283a'), (1, '#264257'))
    tela = misturar(fundo_mar, rocha, miolo * .95 + .02)
    tela *= (.3 + .7 * luz)[..., None]
    tela = misturar(tela, cor('#9fb6c4'), np.exp(-(costa / .55) ** 2) * .42)
    tela = misturar(tela, cor('#050409'), np.exp(-fora / 5.5) * .5)
    tela = misturar(tela, cor('#a48b84'), np.exp(-((fora - .5) / .5) ** 2) * .55 * np.clip(luz, .4, 1.3))
    piso = rampa(np.clip(fino * .4 + n1 * .6, 0, 1), (0, '#4d4350'), (.5, '#72626a'), (1, '#96837f'))
    piso *= (.72 + .28 * relevo(fino * 3 * Z, .5 / Z))[..., None]
    lago = rampa(np.clip(distancia(molhado) / E / 7, 0, 1), (0, '#4fb0b4'), (.25, '#1f6d80'), (1, '#0c3348'))
    piso = np.where(molhado[..., None], lago, piso)
    piso = misturar(piso, cor('#b9ece4'), (np.exp(-((distancia(molhado) / E - .5) / .35) ** 2) * molhado) * .7)
    parede = np.zeros(FORMA, np.float32)
    alto = int(3.4 * E)
    for k in range(alto):
        acima = np.zeros(FORMA, bool)
        acima[k + 1:] = ~chao[:-(k + 1)]
        parede = np.maximum(parede, acima * (1 - k / alto))
    piso = misturar(piso, cor('#0b0810'), np.clip(parede * 1.05, 0, .92) * .85)
    piso = misturar(piso, cor('#0b0810'), np.exp(-dentro / .7) * .5)
    tela = np.where(chao[..., None], piso, tela)
    del piso, rocha, fundo_mar, lago

    brilho = np.zeros((ALTURA, LARGURA, 3), np.float32)

    def acender(x, y, raio, tom, forca):
        x0, x1, y0, y1 = [int(v) for v in (max(0, x - raio * 3), min(LARGURA, x + raio * 3), max(0, y - raio * 3), min(ALTURA, y + raio * 3))]
        yy, xx = np.mgrid[y0:y1, x0:x1].astype(np.float32)
        brilho[y0:y1, x0:x1] += (np.exp(-((xx - x) ** 2 + (yy - y) ** 2) / raio ** 2) * forca)[..., None] * cor(tom)
    for r, (x, y) in onde.items():
        acender(x, y, 34, CORES_DE_BAIXO[r], .5)
        acender(x, y, 8, '#ffcf90', .55)
    for r, vs in vilas.items():
        for x, y in vs:
            acender(x, y, 9, '#ffc98a', .55)

    coisas = []
    cogumelos = {k: desenho_cogumelo(rng, c) for k, c in {'azul': (86, 214, 224), 'roxo': (178, 116, 240), 'verde': (136, 226, 128), 'ambar': (244, 178, 84)}.items()}
    cristais = {k: desenho_cristal(rng, c) for k, c in {'roxo': (150, 84, 224), 'azul': (84, 140, 232), 'claro': (190, 214, 232)}.items()}
    pedras = [desenho_montanha(rng, ((116, 100, 108, 255), (84, 72, 82, 255), (48, 40, 52, 255), (32, 27, 38, 255), False)) for _ in range(6)]
    livre = np.ones(FORMA, bool)
    for x, y in list(onde.values()) + [v for vs in vilas.values() for v in vs]:
        livre[int((y - 4.5) * E):int((y + 4) * E), int((x - 5) * E):int((x + 5) * E)] = False
    bosque = passo_suave(esticar(ruido(FORMA, 120, 91, 4)), .42, .6)
    grupo = esticar(ruido(FORMA, 210, 92, 2))
    frio = mapa_de(reinos, {'chammonix': 1, 'aurora': 1, 'argus': 1, 'hikaan': .8, 'salar': 1}, 6)
    cristalino = mapa_de(reinos, {'montehara': 1, 'rysengard': .4}, 6)
    for x, y in semear((bosque * .5 + .012) * chao * ~molhado * livre * (dentro > .8), 200000, 3.1 * E, rng):
        if cristalino[y, x] > .5 and rng.random() < .55 or frio[y, x] > .5 and rng.random() < .7:
            tom = 'claro' if frio[y, x] > .5 else ('roxo' if rng.random() < .65 else 'azul')
            coisas.append((y, x, ('c', tom), cristais[tom], E * rng.choice([3.4, 4.4, 5.6, 7.4], p=[.4, .3, .2, .1])))
            acender(x / E, y / E, 5, {'claro': '#a8d0f0', 'roxo': '#9a5af0', 'azul': '#4a80f0'}[tom], .13)
        else:
            tom = ('azul', 'verde', 'roxo', 'ambar')[min(3, int(grupo[y, x] * 4))]
            coisas.append((y, x, ('g', tom), cogumelos[tom], E * rng.choice([3, 4, 5.2, 7], p=[.42, .3, .2, .08])))
            acender(x / E, y / E, 5.5, {'azul': '#38c0d0', 'verde': '#58c060', 'roxo': '#9050e0', 'ambar': '#e09030'}[tom], .12)
    for x, y in semear((fora > 1.2) * (fora < 9) * .35 * miolo, 60000, 8.5 * E, rng):
        k = int(rng.integers(6))
        coisas.append((y, x, ('r', k), pedras[k], E * rng.uniform(5, 11)))
    brilho = 255 * (1 - np.exp(-brilho / 255 * 1.15))
    brilho = np.stack([np.asarray(Image.fromarray(brilho[..., k]).resize((FORMA[1], FORMA[0]), Image.BICUBIC)) for k in range(3)], -1)
    peso = np.where(chao, 1., .5).astype(np.float32)[..., None]
    tela = tela * (.6 + brilho / 255 * 1.35 * peso) + brilho * .11 * peso
    quadro = Image.fromarray(np.clip(tela, 0, 255).astype(np.uint8))
    del tela
    carimbar(quadro, coisas)
    salvar(quadro, 'subsolo')
    print(len(coisas), 'cogumelos, cristais e pedras')


def salvar(quadro, nome):
    DESTINO.mkdir(parents=True, exist_ok=True)
    quadro.save(DESTINO / f'{nome}.webp', quality=80, method=4)
    quadro.resize((LARGURA * 2, ALTURA * 2), Image.LANCZOS).save(DESTINO / f'{nome}-p.webp', quality=80, method=4)
    print([(p.name, p.stat().st_size // 1024) for p in sorted(DESTINO.glob(f'{nome}*'))])


if __name__ == '__main__':
    {'superficie': superficie, 'subsolo': subsolo}[sys.argv[1]]()
