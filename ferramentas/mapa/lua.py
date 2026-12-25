"""Pinta o mar sem a ilha e o chão da ilha cheia, usados por js/lua.js: python lua.py"""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

RAIZ = '../../assets/mapa/'
E = 4
CX, CY, MEIO = 26, 30, 30

mapa = Image.open(RAIZ + 'superficie.webp').convert('RGB')


def recorte(x, y, largo, alto):
    return mapa.crop((int(x * E), int(y * E), int((x + largo) * E), int((y + alto) * E)))


def mar():
    lado = MEIO * 2
    aqui = np.asarray(Image.new('RGB', (lado * E, lado * E)), float).copy()
    x0, y0 = CX - MEIO, CY - MEIO
    dentro = recorte(max(0, x0), y0, lado - max(0, -x0), lado)
    aqui[:, max(0, -x0) * E:] = np.asarray(dentro, float)
    aqui[:, :max(0, -x0) * E] = aqui[:, max(0, -x0) * E:max(0, -x0) * E + 1]
    yy, xx = np.mgrid[0:lado * E, 0:lado * E] / E
    pintado = np.hypot((xx - (20 - x0)) / 1.2, (yy - (30 - y0)) / 1.45) < 24.5
    peso = (~pintado).astype(float)
    borrar = lambda a, r: np.asarray(Image.fromarray(np.clip(a, 0, 255).astype('uint8')).filter(ImageFilter.GaussianBlur(r)), float)
    soma, total = np.zeros_like(aqui), np.zeros_like(peso)
    for r in (10, 24, 60):
        p = borrar(peso * 255, r) / 255 + 1e-4
        c = np.dstack([borrar(aqui[..., k] * peso, r) for k in range(3)]) / p[..., None]
        k = p ** 2 / r
        soma += c * k[..., None]
        total += k
    liso = soma / total[..., None]
    longe = np.asarray(recorte(50, 8, lado, lado), float)
    grao = longe - np.dstack([borrar(longe[..., k], 14) for k in range(3)])
    troca = borrar(pintado * 255.0, 5)[..., None] / 255
    saida = aqui * (1 - troca) + (liso + grao) * troca
    borda = np.clip((MEIO - 1 - np.maximum(abs(xx - MEIO), abs(yy - MEIO))) / 4, 0, 1)
    rgba = np.dstack([np.clip(saida, 0, 255), borda * 255]).astype('uint8')
    Image.fromarray(rgba, 'RGBA').save(RAIZ + 'lua-mar.webp', quality=88, method=6)


def terra():
    n = 320
    rng = np.random.default_rng(29)
    ruido = np.zeros((n, n))
    for casas, peso in ((5, 1), (11, .6), (26, .35), (70, .2)):
        ruido += peso * np.asarray(Image.fromarray(rng.random((casas, casas)).astype('float32')).resize((n, n), Image.BICUBIC))
    ruido = (ruido - ruido.min()) / (ruido.max() - ruido.min())
    claro, escuro = np.array([186, 186, 138]), np.array([104, 118, 78])
    chao = Image.fromarray((claro * ruido[..., None] + escuro * (1 - ruido[..., None])).astype('uint8'))
    luz = Image.new('L', (n, n), 128)
    d = ImageDraw.Draw(luz)
    for x, y, r in ((100, 92, 34), (196, 70, 20), (228, 150, 42), (134, 190, 27), (72, 170, 17), (196, 236, 25), (120, 262, 16), (262, 92, 13), (158, 132, 13)):
        d.ellipse((x - r, y - r, x + r, y + r), fill=100)
        d.arc((x - r, y - r, x + r, y + r), 110, 340, fill=205, width=5)
        d.arc((x - r, y - r, x + r, y + r), 340, 110, fill=62, width=5)
    luz = np.asarray(luz.filter(ImageFilter.GaussianBlur(2.2)), float)[..., None] - 128
    Image.fromarray(np.clip(np.asarray(chao, float) + luz * .55, 0, 255).astype('uint8')).save(RAIZ + 'lua-terra.webp', quality=86, method=6)


mar()
terra()
