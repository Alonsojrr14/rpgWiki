"""Pinta a faixa de cor que acompanha a fronteira de cada reino por dentro, em assets/mapa/fronteiras.webp."""
import json

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

from base import ALTURA, LARGURA, RAIZ, distancia, mascara, subcaminhos, terreno

E = 2
CORES = ['#c8432f', '#e8b13a', '#3f74c9', '#8a4fc0', '#2fa08c', '#e07a2c', '#d65a94']


def principal():
    texto = (RAIZ / 'dados/territorios.js').read_text(encoding='utf8')
    T = json.loads(texto[texto.index('{'):texto.rindex(';')])
    terra = mascara(terreno()['terra'], E) | mascara(T['ilhotas'], E)
    dono = np.full(terra.shape, -1, np.int16)
    slugs = list(T['reinos'])
    for i, s in enumerate(slugs):
        tela = Image.new('1', (LARGURA * E, ALTURA * E))
        for p in subcaminhos(T['reinos'][s]['borda']):
            ImageDraw.Draw(tela).polygon([tuple(q) for q in p * E], fill=1)
        dono[np.asarray(tela) & terra & (dono < 0)] = i

    vizinhos = {i: set() for i in range(len(slugs))}
    for i in range(len(slugs)):
        perto = np.unique(dono[ndimage.binary_dilation(dono == i, iterations=26)])
        vizinhos[i] = {int(j) for j in perto if j >= 0 and j != i}
    cor = {}
    usos = [0] * len(CORES)
    for i in sorted(vizinhos, key=lambda i: -len(vizinhos[i])):
        livres = [c for c in range(len(CORES)) if c not in {cor.get(j) for j in vizinhos[i]}] or list(range(len(CORES)))
        cor[i] = min(livres, key=lambda c: usos[c])
        usos[cor[i]] += 1

    quadro = np.zeros((*dono.shape, 4), np.float32)
    for i in range(len(slugs)):
        m = dono == i
        d = distancia(m) / E
        a = np.where(m, .1 + .62 * np.exp(-((d - .5) / 3.6) ** 2), 0)
        quadro[m, :3] = [int(CORES[cor[i]][k:k + 2], 16) for k in (1, 3, 5)]
        quadro[..., 3] += a * 255
    im = Image.fromarray(np.clip(quadro, 0, 255).astype(np.uint8), 'RGBA')
    destino = RAIZ / 'assets/mapa/fronteiras.webp'
    im.save(destino, quality=70, alpha_quality=80, method=4)
    print(destino.stat().st_size // 1024, 'KB', {s: cor[i] for i, s in enumerate(slugs)}, 'sem cor igual ao lado:', all(cor[i] != cor[j] for i in vizinhos for j in vizinhos[i]))


if __name__ == '__main__':
    principal()
