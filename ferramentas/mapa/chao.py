"""Grava dados/chao.js: o tipo de chão de cada quadrado de 4 km, tirado dos mesmos campos que pintam o mapa."""
import json
import re
from itertools import groupby

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

from base import ALTURA, LARGURA, RAIZ, distancia, esticar
from pintar import E, FORMA, cobertura, contexto, passo_suave, ruido

CELULA = 4
TIPOS = ['agua', 'plano', 'mata', 'serra', 'neve', 'areia', 'mangue']
MANGUE = [(388, 546), (352, 540), (318, 528), (286, 524)]


def media(campo):
    passo = CELULA * E
    return np.asarray(campo, np.float32).reshape(ALTURA // CELULA, passo, LARGURA // CELULA, passo).mean((1, 3))


def abrir_canais(chao, terra):
    """Um canal mais fino que o quadrado some na média. Onde duas terras separadas se encostam, a menor vira água."""
    passo = CELULA * E
    ilhas, _ = ndimage.label(terra, np.ones((3, 3)))
    quadros = ilhas.reshape(chao.shape[0], passo, chao.shape[1], passo).transpose(0, 2, 1, 3).reshape(*chao.shape, -1)
    dona = np.array([[np.bincount(q[q > 0]).argmax() if q.any() else 0 for q in linha] for linha in quadros])
    cobre = (quadros > 0).mean(-1)
    for y, x in np.argwhere(chao > 0):
        for a, b in ((0, 1), (1, -1), (1, 0), (1, 1)):
            v, w = y + a, x + b
            if v < chao.shape[0] and 0 <= w < chao.shape[1] and chao[y, x] and chao[v, w] and dona[y, x] != dona[v, w]:
                if cobre[y, x] <= cobre[v, w]:
                    chao[y, x] = 0
                else:
                    chao[v, w] = 0


def secar_vilas(chao, terra):
    """Vila em terra firme, na beira d'água, não pode cair num quadrado de água: dali só se sairia de barco."""
    reinos = json.loads(re.search(r'\{.*\}', (RAIZ / 'dados/territorios.js').read_text(encoding='utf8'), re.S).group(0))['reinos']
    for r in reinos.values():
        for x, y, *_ in r['locais'].values():
            q = int(y // CELULA), int(x // CELULA)
            if not chao[q] and terra[int(y * E), int(x * E)]:
                chao[q] = TIPOS.index('plano')


def principal():
    _, t, terra, reinos = contexto()
    frio, seco, onde, campos, arvoredo = cobertura(t, reinos, distancia(terra) / E, esticar(ruido(FORMA, 150, 2, 6, .6)))
    mata = passo_suave(arvoredo, .8, 1.0) * (1 - np.clip(seco * 2, 0, 1)) * (1 - passo_suave(frio, .3, .6)) * (1 - campos)
    chao = np.ones((ALTURA // CELULA, LARGURA // CELULA), np.uint8)
    for tipo, campo, corte in (('mata', mata, .5), ('areia', seco, .5), ('neve', frio, .5), ('serra', onde, .5)):
        chao[media(campo) > corte] = TIPOS.index(tipo)
    chao[media(terra) < .5] = 0
    abrir_canais(chao, terra)
    secar_vilas(chao, terra)
    pincel = Image.new('L', (LARGURA // CELULA, ALTURA // CELULA))
    ImageDraw.Draw(pincel).line([(x / CELULA, y / CELULA) for x, y in MANGUE], fill=1, width=1)
    chao[(np.asarray(pincel) > 0) & (chao > 0)] = TIPOS.index('mangue')
    trechos = ''.join(f'{"abcdefg"[v]}{len(list(g))}' for v, g in groupby(chao.ravel().tolist()))
    (RAIZ / 'dados/chao.js').write_text(
        f"Aedros.CHAO = {{\n    largura: {LARGURA // CELULA}, altura: {ALTURA // CELULA}, celula: {CELULA},\n    tipos: {TIPOS},\n    trechos: '{trechos}'\n}};\n",
        encoding='utf8', newline='\n')
    print(len(trechos), 'letras,', {n: int((chao == i).sum()) for i, n in enumerate(TIPOS)})


principal()
