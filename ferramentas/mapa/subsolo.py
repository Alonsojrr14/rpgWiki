"""Pinta assets/mapa/subsolo.webp: o relevo de cima virado do avesso.

Água em cima é rocha embaixo, serra em cima é vão embaixo, mata em cima é raiz, lavoura em cima é musgo aceso.
Os lagos de LAGOS são a exceção: estão no texto do apêndice e ficam onde ele diz."""
import json
import sys

import numpy as np
from contourpy import contour_generator
from PIL import Image, ImageDraw
from scipy import ndimage
from scipy.spatial import cKDTree

from base import ALTURA, LARGURA, RAIZ, distancia, esticar, mascara, simplificar
from pintar import (E, FORMA, SERRAS, Z, carimbar, cobertura, contexto, cor, cristas, curva_suave, desenho_montanha, misturar,
                    passo_suave, rampa, relevo, ruido, salvar, semear, tracar_rios)

BIOMAS = {
    'gelo': dict(reinos='chammonix aurora argus', piso='#8aa0b4', luz='#a9d4f4', flora=[('cristal-claro', .7), ('cogumelo-azul', .3)], mata='cristal-claro'),
    'musgo': dict(reinos='ager lantbruk', piso='#7d7a45', luz='#e8c65a', flora=[('tufo-ouro', .6), ('cogumelo-ambar', .4)], mata='raiz-ouro'),
    'brasa': dict(reinos='ambare haubergeron von-born', piso='#74443a', luz='#ff7a3c', flora=[('cristal-brasa', .6), ('cogumelo-rubro', .4)], mata='cogumelo-rubro'),
    'raiz': dict(reinos='vaxtz agnath gawic', piso='#5f7350', luz='#9fe08a', flora=[('cogumelo-verde', .7), ('tufo-verde', .3)], mata='raiz-palida'),
    'vinha': dict(reinos='venturielli zigwa', piso='#6d4a68', luz='#e08ac8', flora=[('cogumelo-rosa', .7), ('tufo-verde', .3)], mata='raiz-roxa'),
    'cristal': dict(reinos='montehara', piso='#5f4c86', luz='#a878ff', flora=[('cristal-roxo', .7), ('cristal-azul', .3)], mata='cristal-roxo'),
    'mare': dict(reinos='surass thalassa hikaan potamis kahayopan eilimoor', piso='#3f7076', luz='#58d8d0', flora=[('coral', .55), ('cogumelo-azul', .45)], mata='raiz-agua'),
    'mina': dict(reinos='rysengard persoutez lasthope', piso='#7d624c', luz='#ffb066', flora=[('viga', .45), ('cogumelo-ambar', .55)], mata='raiz-ouro'),
    'sal': dict(reinos='salar edimos waddis', piso='#b3a592', luz='#ffe2a8', flora=[('cristal-claro', .6), ('tufo-ouro', .4)], mata='cristal-claro'),
}
BIOMA_DE = {r: b for b, d in BIOMAS.items() for r in d['reinos'].split()}
FUNDO = {'pedra': 'agua', 'nevada': 'agua', 'gelada': 'gelo', 'ferro': 'fogo', 'barro': 'areia'}
LAGOS = {'surass': (858, 408, 13), 'hikaan': (772, 283, 9), 'thalassa': (360, 366, 7), 'salar': (520, 670, 19), 'waddis': (558, 700, 9), 'potamis': (238, 604, 6),
         'agnath': (812, 598, 11), 'kahayopan': (394, 588, 9), 'chammonix': (404, 66, 7), 'edimos': None}
SEM_FUNDO = (468, 78)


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


def desenho_raiz(rng, tronco, sombra, folha):
    """Árvore de baixo: raiz que desce do teto e tronco que sobe do chão, até se encontrarem."""
    im = Image.new('RGBA', (170, 230))
    d = ImageDraw.Draw(im)
    d.ellipse((30, 192, 146, 226), fill=(4, 6, 8, 130))
    x = 86 + rng.uniform(-6, 6)
    for sinal in (-1, 1):
        for k in range(4):
            ponta = x + sinal * rng.uniform(26, 74)
            y0, y1 = rng.uniform(70, 96), rng.uniform(4, 34)
            d.line([(x, y0), ((x + ponta) / 2, y0 - 26), (ponta, y1)], fill=sombra, width=int(rng.uniform(8, 13)), joint='curve')
            d.line([(x - 2, y0 - 2), ((x + ponta) / 2 - 2, y0 - 29), (ponta - 2, y1)], fill=tronco, width=int(rng.uniform(4, 7)), joint='curve')
        for k in range(3):
            d.line([(x, 168), (x + sinal * rng.uniform(16, 30), 190), (x + sinal * rng.uniform(34, 58), 208)], fill=sombra, width=10, joint='curve')
    d.polygon([(x - 20, 60), (x + 20, 60), (x + 10, 120), (x + 24, 206), (x - 24, 206), (x - 10, 120)], fill=sombra)
    d.polygon([(x - 18, 62), (x + 4, 62), (x, 120), (x + 4, 204), (x - 21, 204), (x - 9, 120)], fill=tronco)
    for _ in range(15):
        a, b, r = x + rng.normal(0, 40), rng.uniform(8, 74), rng.uniform(7, 15)
        d.ellipse((a - r, b - r * .8, a + r, b + r * .8), fill=tuple(int(c * .55) for c in folha[:3]) + (255,))
        d.ellipse((a - r * .8, b - r * .75, a + r * .4, b + r * .3), fill=folha)
    return im


def desenho_coral(rng):
    im = Image.new('RGBA', (150, 160))
    d = ImageDraw.Draw(im)
    d.ellipse((24, 128, 130, 156), fill=(4, 6, 12, 110))

    def ramo(x, y, ang, tam, w):
        if w < 4:
            return
        a, b = x + np.cos(ang) * tam, y - np.sin(ang) * tam
        d.line([(x, y), (a, b)], fill=(150, 60, 84, 255), width=int(w + 5))
        d.line([(x - 1, y), (a - 1, b)], fill=(244, 138, 142, 255), width=int(w))
        d.ellipse((a - w * .7, b - w * .7, a + w * .7, b + w * .7), fill=(255, 190, 176, 255))
        for s in (-1, 1):
            ramo(a, b, ang + s * rng.uniform(.3, .6), tam * .74, w * .7)
    ramo(76, 146, 1.57, 42, 15)
    return im


def desenho_viga(rng):
    im = Image.new('RGBA', (160, 150))
    d = ImageDraw.Draw(im)
    d.ellipse((10, 124, 152, 148), fill=(4, 4, 8, 120))
    for x in (34, 118):
        d.rectangle((x, 30, x + 14, 138), fill=(74, 48, 30, 255))
        d.rectangle((x, 30, x + 6, 138), fill=(158, 108, 64, 255))
    d.rectangle((14, 16, 150, 34), fill=(88, 56, 34, 255))
    d.rectangle((14, 16, 150, 24), fill=(184, 128, 76, 255))
    d.line([(46, 62), (72, 34)], fill=(120, 80, 48, 255), width=8)
    d.line([(118, 62), (92, 34)], fill=(96, 62, 38, 255), width=8)
    return im


def desenho_tufo(rng, tom):
    im = Image.new('RGBA', (140, 90))
    d = ImageDraw.Draw(im)
    r, g, b = tom
    for _ in range(26):
        x, y, w = 70 + rng.normal(0, 28), 58 + rng.normal(0, 10), rng.uniform(5, 13)
        f = rng.uniform(.5, 1)
        d.ellipse((x - w, y - w * .7, x + w, y + w * .7), fill=(int(r * f), int(g * f), int(b * f), 235))
    for _ in range(9):
        x, y = 70 + rng.normal(0, 26), 50 + rng.normal(0, 9)
        d.ellipse((x - 4, y - 4, x + 4, y + 4), fill=(255, 250, 214, 255))
    return im


def subir(a, piso=-2, teto=1):
    return np.asarray(Image.fromarray(np.clip(a, piso, teto).astype(np.float32)).resize((FORMA[1], FORMA[0]), Image.BICUBIC))


def subir_cor(a):
    return np.stack([subir(a[..., k], 0, 255) for k in range(3)], -1)


def torto(rng, a, b, desvio, n=5):
    pts = [np.array(a, float), np.array(b, float)]
    for _ in range(n):
        novos = [pts[0]]
        for p, q in zip(pts, pts[1:]):
            v = q - p
            m = (p + q) / 2 + np.array([-v[1], v[0]]) * rng.normal(0, desvio)
            novos += [m, q]
        pts = novos
    return pts


def tracar(linhas, escala=1):
    im = Image.new('1', (LARGURA * escala, ALTURA * escala), 1)
    d = ImageDraw.Draw(im)
    for l in linhas:
        d.line([(p[0] * escala, p[1] * escala) for p in l], fill=0, width=1)
    return distancia(np.asarray(im)) / escala


def dist_de(pontos):
    m = np.ones((ALTURA, LARGURA), bool)
    for x, y in pontos:
        m[int(y), int(x)] = False
    return distancia(m)


def paineis(rng, d_terra, d_rio):
    """Salões de formigueiro: a rocha que sobra entre eles são as paredes do diagrama de Voronoi, tortas."""
    pts = np.empty((0, 2))
    for q in rng.uniform((0, 0), (LARGURA, ALTURA), (6000, 2)):
        if not len(pts) or ((pts - q) ** 2).sum(1).min() > 27 ** 2:
            pts = np.vstack([pts, q])
    yy, xx = np.mgrid[0:ALTURA, 0:LARGURA].astype(np.float32)
    torce = lambda s: (base_ruido((ALTURA, LARGURA), 46, s) - .5) * 30
    d, _ = cKDTree(pts).query(np.stack([xx + torce(301), yy + torce(302)], -1), k=2)
    celula = (d[..., 1] - d[..., 0]).astype(np.float32)
    return np.minimum.reduce([(d_terra - 4.2) / 4, (d_rio - 2.6) / 2.2, (celula - 3.4) / 2.6])


def base_ruido(forma, periodo, semente):
    import base
    return base.ruido(forma, periodo, semente, 4)


def ligar(rng, campo, rede):
    """Todo salão grande precisa de porta: o que ficou solto ganha uma galeria até a rede. Os pequenos viram rocha."""
    portas = []
    rotulos, n = ndimage.label(campo > .12)
    presos = np.zeros(n + 1, bool)
    presos[np.unique(rotulos[rede])] = True
    presos[0] = False
    grande = ndimage.sum_labels(campo > .12, rotulos, range(n + 1)) >= 90
    while (grande & ~presos)[1:].any():
        d, (iy, ix) = ndimage.distance_transform_edt(~presos[rotulos], return_indices=True)
        soltos = [k for k in np.flatnonzero(grande & ~presos) if k]
        cantos = np.array(ndimage.minimum_position(d, rotulos, soltos))
        longe = d[cantos[:, 0], cantos[:, 1]]
        for k, (y, x) in zip(soltos, cantos):
            if d[y, x] <= max(9, longe.min() + 2):
                portas.append(torto(rng, (x, y), (ix[y, x], iy[y, x]), .08, 3))
                presos[k] = True
    campo[~presos[rotulos] & (rotulos > 0)] = -.6
    campo[:] = np.maximum(campo, 1 - tracar(portas) / 2.4)
    return portas


def ler(arquivo):
    texto = (RAIZ / arquivo).read_text(encoding='utf8')
    return json.loads(texto[texto.index('{'):texto.rindex(';')])


def cavar():
    """A planta de baixo em escala 1: onde é chão, vão, água, ponte, e de que tipo é o fundo de cada vão."""
    T, t, terra, reinos = contexto()
    S = ler('gerado/subterraneo.js')
    onde = {c['reino']: next(iter(T['reinos'][c['reino']]['locais'].values()))[:2] for c in S['cidades']}
    vilas = {c['reino']: [T['reinos'][c['reino']]['locais'][v['local']][:2] for v in c['vilas']] for c in S['cidades']}
    rng = np.random.default_rng(77)
    grandes, rio, tuneis = [], [], {}
    for c in S['caminhos']:
        for a, b in zip(c['reinos'], c['reinos'][1:]):
            l = torto(rng, onde[a], onde[b], .11)
            grandes.append(l)
            tuneis.setdefault(c['nome'], []).append('M' + 'L'.join(f'{x:.1f} {y:.1f}' for x, y in l))
            if c.get('agua'):
                rio.append(l)
    (RAIZ / 'dados/tuneis.js').write_text('Aedros.TUNEIS = ' + json.dumps({n: ''.join(d) for n, d in tuneis.items()}, ensure_ascii=False, indent=4) + ';\n', encoding='utf8', newline='\n')
    if sys.argv[1:2] == ['tuneis']:
        return
    medios = [torto(rng, onde[r], v, .16) for r, vs in vilas.items() for v in vs]

    um = mascara(t['terra'] + T['ilhotas'])
    d_terra = distancia(um)
    rios = tracar_rios(terra, np.random.default_rng(4))
    d_rio = (distancia(~rios) / E)[::E, ::E]
    reino = np.any(list(reinos.values()), 0)
    d_cidade, d_vila = dist_de(onde.values()), dist_de([v for vs in vilas.values() for v in vs])

    campo = paineis(rng, d_terra, d_rio)
    campo[~reino] = -1
    vao, tipo = np.full(um.shape, -1, np.float32), np.zeros(um.shape, np.uint8)
    yy, xx = np.mgrid[0:ALTURA, 0:LARGURA].astype(np.float32)
    for nome, largura, pontos in SERRAS:
        c = curva_suave(pontos)
        grande = 1.6 if 420 < c[:, 0].mean() < 600 and 430 < c[:, 1].mean() < 540 else 1.25
        fundo = 4 if pontos[0] == SEM_FUNDO else ('agua', 'gelo', 'fogo', 'areia').index(FUNDO[nome])
        fase = rng.uniform(0, 6.28, 2)
        for k in range(0, len(c), 3):
            f = k / max(1, len(c) - 1)
            r = largura * grande * (.45 + .55 * np.sin(np.pi * np.clip(f, .04, .96)) ** .6) * (1 + .22 * np.sin(k / 9 + fase[0]) + .14 * np.sin(k / 3.7 + fase[1]))
            x, y = c[k] + rng.normal(0, largura * .1, 2)
            j = (slice(max(0, int(y - 2 * r)), int(y + 2 * r) + 1), slice(max(0, int(x - 2 * r)), int(x + 2 * r) + 1))
            cone = 1 - np.hypot(xx[j] - x, yy[j] - y) / r
            tipo[j][cone > vao[j]] = fundo
            vao[j] = np.maximum(vao[j], cone)
    vao = np.minimum.reduce([vao, (d_terra - 3.5) / 5, (d_cidade - 9.5) / 6, (d_vila - 5.5) / 4])
    d_grandes, d_medios = tracar(grandes, 2), tracar(medios, 2)
    lagos = np.full(um.shape, -1, np.float32)
    for v in LAGOS.values():
        if v:
            lagos = np.maximum(lagos, 1 - np.hypot((xx - v[0]) / 1.3, yy - v[1]) / v[2])
    praca = np.maximum(1 - d_cidade / 13, 1 - d_vila / 7.5)
    campo = np.maximum.reduce([campo, vao * 1.3 + .15, lagos * 1.4 + .35, praca, (1 - d_grandes / 4)[::2, ::2], (1 - d_medios / 2.7)[::2, ::2]])
    rede = d_grandes[::2, ::2] < 1.5
    portas = ligar(rng, campo, rede)
    lagos = np.minimum.reduce([lagos, (d_cidade - 5.5) / 5, (d_vila - 4) / 4])
    fio = np.maximum(1 - tracar(rio, 2) / 1.15, -1)[::2, ::2] * .7
    return dict(terra=terra, reinos=reinos, onde=onde, vilas=vilas, campo=campo, vao=vao, tipo=tipo, lagos=lagos, agua=np.maximum(lagos, fio), rios=rios,
                pontes=tracar(grandes + medios + portas, 2), trilha=d_grandes, vereda=np.minimum(d_medios, tracar(portas, 2)), um=um, reino=reino, d_terra=d_terra, d_mar=distancia(~um), d_rio=d_rio, d_cidade=d_cidade, d_vila=d_vila, t=t)


def escavado(P):
    """O relevo na escala da pintura: a aspereza, onde é chão, a fundura e onde ela vira vão."""
    aspero = (ruido(FORMA, 58, 5, 6, .6) - .5) * 1.35
    chao = subir(P['campo']) + aspero * .8 > .02
    fundura = subir(P['vao'], -1) + aspero * .3
    return aspero, chao, fundura, (fundura > .13) & chao


def fundos():
    """Grava dados/fundos.js: o contorno dos lagos e dos vãos pintados, para a estrada de perto saber onde pôr ponte."""
    P = cavar()
    aspero, chao, _, vao = escavado(P)
    lago = (subir(P['lagos'], -1) + aspero * .5 > .1) & chao & ~vao
    aneis = {}
    for nome, m in (('lagos', lago), ('vaos', vao)):
        borda = np.pad(m.astype(np.float32), 1)
        linhas = [simplificar((l - .5) / E, .16) for l in contour_generator(z=borda).lines(.5)]
        area = lambda l: abs(np.dot(l[:-1, 0], l[1:, 1]) - np.dot(l[1:, 0], l[:-1, 1])) / 2
        aneis[nome] = [l for l in map(np.asarray, linhas) if len(l) > 4 and area(l) > 1.2]
        print(nome, len(aneis[nome]), sum(map(len, aneis[nome])), 'pontos')
    corpo = ',\n'.join(f'    {n}: [\n' + ',\n'.join('        [' + ', '.join(f'{v:.1f}' for v in l.ravel()) + ']' for l in ls) + '\n    ]' for n, ls in aneis.items())
    (RAIZ / 'dados/fundos.js').write_text('// Gerado por ferramentas/mapa/subsolo.py fundos. O contorno da água e dos vãos de baixo: x, y, x, y...\nAedros.FUNDOS = {\n' + corpo + '\n};\n', encoding='utf8', newline='\n')


def subsolo():
    P = cavar()
    if not P:
        return
    rng = np.random.default_rng(78)
    reinos, terra = P['reinos'], P['terra']
    n1 = esticar(ruido(FORMA, 300, 21, 5))
    fino = esticar(ruido(FORMA, 14, 22, 4, .6))
    dentro = distancia(terra) / E
    frio, seco, serra, campos, arvoredo = cobertura(P['t'], reinos, dentro, esticar(ruido(FORMA, 150, 2, 6, .6)))
    mata = (passo_suave(arvoredo, .84, 1.) * (1 - np.clip(seco * 2, 0, 1)) * (1 - passo_suave(frio, .3, .6)) * (1 - campos))[::E, ::E]
    lavoura = campos[::E, ::E].copy()
    del frio, seco, serra, campos, arvoredo, dentro
    mata = np.maximum(mata, np.clip(1.5 - np.hypot(*(np.mgrid[0:ALTURA, 0:LARGURA] - np.array(P['onde']['vaxtz'])[::-1, None, None])) / 26, 0, 1))

    nomes = list(BIOMAS)
    perto = np.stack([distancia(~np.any([reinos[r] for r in BIOMAS[b]['reinos'].split()], 0)) for b in nomes])
    bioma = perto.argmin(0).astype(np.uint8)
    peso = np.exp(-perto / 9)
    peso /= peso.sum(0)
    mistura = lambda chave: np.tensordot(np.stack([cor(BIOMAS[b][chave]) for b in nomes]).T, peso, 1).transpose(1, 2, 0)
    piso1, luz1 = mistura('piso'), mistura('luz')
    del perto, peso

    linhas, colunas = np.arange(FORMA[0], dtype=np.float32)[:, None], np.arange(FORMA[1], dtype=np.float32)[None]
    aspero, chao, fundura, vao = escavado(P)
    molhado = (subir(P['agua'], -1) + aspero * .5 > .1) & chao & ~vao
    fora = distancia(~chao) / E

    pedra = cristas(FORMA, 95, 60, 6)
    luz = relevo(ndimage.gaussian_filter(pedra * 70 * Z + fino * 3 * Z, .8), .5 / Z)
    d_mar = subir(P['d_mar'], 0, 200)
    sob_mar = passo_suave(d_mar, 0, 3)
    rocha = rampa(np.clip(pedra * .6 + n1 * .4, 0, 1), (0, '#2a2028'), (.45, '#4d3c42'), (.8, '#6d575a'), (1, '#8d7672'))
    alta = rampa(np.clip(pedra * .6 + n1 * .4, 0, 1), (0, '#1a2230'), (.45, '#33424f'), (.8, '#526471'), (1, '#7f929b'))
    tela = misturar(rocha, alta, sob_mar)
    del rocha, alta
    tela *= (.26 + .74 * luz)[..., None]
    tela *= (1 - .62 * passo_suave(d_mar, 14, 60))[..., None]
    tela = misturar(tela, cor('#050409'), np.exp(-fora / 3.5) * .55)
    tela = misturar(tela, cor('#d9c0ac'), np.exp(-((fora - .45) / .45) ** 2) * .5 * np.clip(luz, .4, 1.3))

    piso = subir_cor(piso1) * (.62 + .5 * (fino * .35 + n1 * .65))[..., None]
    piso *= (.7 + .3 * relevo(fino * 3 * Z, .5 / Z))[..., None]
    aceso = subir(lavoura, 0) * (.55 + .45 * (np.sin((linhas * .55 + colunas * .32) / Z + n1 * 26) > .1))
    piso = misturar(piso, cor('#d6c256'), np.clip(aceso, 0, 1).astype(np.float32) * .5)
    piso = misturar(piso, cor('#26351f'), subir(mata, 0) * .4)
    del aceso, luz, pedra

    tipo = np.asarray(Image.fromarray(P['tipo']).resize((FORMA[1], FORMA[0]), Image.NEAREST))
    prof = np.clip((fundura - .13) / .34, 0, 1)
    degrau = np.floor(prof * 3) / 3
    face = distancia(vao) / E
    abismo = subir_cor(piso1) * .62 * (1 - .74 * degrau)[..., None] * (.8 + .4 * fino)[..., None]
    borda = np.abs(prof * 3 - np.round(prof * 3)) < .07
    abismo = misturar(abismo, cor('#0a070d'), (borda & (prof > .05)).astype(np.float32) * .6)
    fundo = fundura > .47
    lamina = np.clip((fundura - .47) / .3, 0, 1)
    veia = np.clip(1 - np.abs(ruido(FORMA, 26, 71, 4) - .5) * 9, 0, 1)
    fundos = [lambda: rampa(lamina, (0, '#58d2d4'), (.16, '#22869a'), (1, '#0b3a58')),
              lambda: rampa(np.clip(lamina * .5 + fino * .5, 0, 1), (0, '#e6f4fb'), (.5, '#9cc8de'), (1, '#5f93b4')),
              lambda: misturar(rampa(lamina, (0, '#ff9a3c'), (.4, '#d8481c'), (1, '#8a1c10')), cor('#ffe08a'), veia),
              lambda: rampa(np.clip(lamina * .4 + fino * .6, 0, 1), (0, '#7a4a26'), (1, '#c98a4c')),
              lambda: rampa(lamina, (0, '#120f1c'), (.3, '#07060d'), (1, '#010103'))]
    for k, f in enumerate(fundos):
        abismo = np.where((fundo & (tipo == k))[..., None], f(), abismo)
    del fundos, veia, lamina
    abismo = misturar(abismo, cor('#f0dcc0'), np.exp(-((face - .35) / .3) ** 2) * .55)
    acima = np.zeros(FORMA, np.float32)
    alto = int(4.2 * E)
    for k in range(0, alto, max(1, E // 2)):
        linha = np.zeros(FORMA, bool)
        linha[k + 1:] = ~vao[:-(k + 1)]
        acima = np.maximum(acima, linha * (1 - k / alto))
    risca = np.clip(ruido((1, FORMA[1]), 5, 73, 3) * 1.4 - .2, 0, 1)
    paredao = misturar(np.broadcast_to(subir_cor(piso1) * .34, FORMA + (3,)), cor('#e2c4a0'), np.broadcast_to(risca, FORMA) * .22)
    abismo = misturar(abismo, paredao, np.clip(acima * 1.5, 0, 1) * vao)
    piso = np.where(vao[..., None], abismo, piso)
    del abismo, paredao, acima

    d_lago = distancia(molhado) / E
    piso = np.where(molhado[..., None], rampa(np.clip(d_lago / 6, 0, 1), (0, '#5cc4c4'), (.25, '#23788a'), (1, '#0e3a52')), piso)
    piso = misturar(piso, cor('#c6f4ea'), np.exp(-((d_lago - .5) / .35) ** 2) * molhado * .7)
    passo = np.sin((linhas * .9 + colunas) * 1.5 / E) > -.35
    for linha, meia, forca in ((P['trilha'], .62, .62), (P['vereda'], .36, .42)):
        piso = misturar(piso, cor('#f3dfb4'), (passo_suave(-subir(linha, 0, 8), -meia - .3, -meia + .1) * forca * passo * (chao & ~vao & ~molhado)).astype(np.float32))
    d_ponte = subir(P['pontes'][::2, ::2], 0, 8)
    ponte = (d_ponte < 1.15) & vao
    sombra = np.zeros(FORMA, bool)
    sombra[int(1.6 * E):] = ponte[:-int(1.6 * E)]
    piso = misturar(piso, cor('#000000'), (sombra & vao & ~ponte) * np.float32(.55))
    piso = np.where(ponte[..., None], misturar(rampa(fino, (0, '#a58a68'), (1, '#dcc49a')), cor('#3a2a1e'), (d_ponte > .8).astype(np.float32) * .85), piso)

    sombra_de_rocha = np.zeros(FORMA, np.float32)
    alto = int(3.4 * E)
    for k in range(0, alto, max(1, E // 2)):
        linha = np.zeros(FORMA, bool)
        linha[k + 1:] = ~chao[:-(k + 1)]
        sombra_de_rocha = np.maximum(sombra_de_rocha, linha * (1 - k / alto))
    piso = misturar(piso, cor('#0b0810'), np.clip(sombra_de_rocha * 1.05, 0, .92) * .8)
    piso = misturar(piso, cor('#0b0810'), np.exp(-distancia(chao) / E / .7) * .5)
    tela = np.where(chao[..., None], piso, tela)
    del piso, sombra_de_rocha, sombra

    brilho = np.zeros((ALTURA, LARGURA, 3), np.float32)

    def acender(x, y, raio, tom, forca):
        x0, x1, y0, y1 = [int(v) for v in (max(0, x - raio * 3), min(LARGURA, x + raio * 3), max(0, y - raio * 3), min(ALTURA, y + raio * 3))]
        yy, xx = np.mgrid[y0:y1, x0:x1].astype(np.float32)
        brilho[y0:y1, x0:x1] += (np.exp(-((xx - x) ** 2 + (yy - y) ** 2) / raio ** 2) * forca)[..., None] * cor(tom)
    for r, (x, y) in P['onde'].items():
        acender(x, y, 26, BIOMAS[BIOMA_DE[r]]['luz'], .4)
        acender(x, y, 8, '#ffcf90', .6)
        for a, b in P['vilas'][r]:
            acender(a, b, 8, '#ffc98a', .5)
    x, y = P['onde']['edimos']
    acender(x, y, 13, '#fff0c0', 1.1)
    quente = ndimage.gaussian_filter(((P['vao'] > .4) & (P['tipo'] == 2)).astype(np.float32), 5)
    brilho += quente[..., None] * cor('#ff6a28') * .9
    brilho += ndimage.gaussian_filter(lavoura * (P['campo'] > 0), 3)[..., None] * cor('#e8d060') * .22

    coisas = []
    tons = {'azul': (86, 214, 224), 'verde': (136, 226, 128), 'ambar': (244, 178, 84), 'rubro': (236, 96, 64), 'rosa': (232, 124, 196)}
    desenhos = {f'cogumelo-{k}': [desenho_cogumelo(rng, c)] for k, c in tons.items()}
    desenhos |= {f'cristal-{k}': [desenho_cristal(rng, c)] for k, c in {'roxo': (150, 84, 224), 'azul': (84, 140, 232), 'claro': (190, 214, 232), 'brasa': (226, 92, 44)}.items()}
    desenhos |= {f'raiz-{k}': [desenho_raiz(rng, *c) for _ in range(5)] for k, c in {
        'palida': ((232, 226, 204, 255), (128, 124, 112, 255), (214, 240, 206, 255)), 'ouro': ((176, 130, 84, 255), (86, 58, 38, 255), (236, 186, 92, 255)),
        'roxa': ((168, 116, 150, 255), (82, 48, 78, 255), (226, 132, 206, 255)), 'agua': ((132, 162, 150, 255), (52, 78, 78, 255), (108, 222, 206, 255))}.items()}
    desenhos |= {'coral': [desenho_coral(rng) for _ in range(3)], 'viga': [desenho_viga(rng)], 'tufo-ouro': [desenho_tufo(rng, (226, 196, 84)) for _ in range(3)],
                 'tufo-verde': [desenho_tufo(rng, (130, 206, 112)) for _ in range(3)]}
    livre = np.ones(FORMA, bool)
    for x, y in list(P['onde'].values()) + [v for vs in P['vilas'].values() for v in vs]:
        livre[int((y - 4.5) * E):int((y + 4) * E), int((x - 5) * E):int((x + 5) * E)] = False
    livre &= chao & ~vao & ~molhado & (d_ponte > 1.6)
    recuo = distancia(livre) / E
    grupo = passo_suave(esticar(ruido(FORMA, 70, 91, 3)), .56, .72)
    copa = subir(mata, 0)
    for x, y in semear(copa * .6 * (recuo > .9), 120000, 3.7 * E, rng):
        b = BIOMAS[nomes[bioma[y // E, x // E]]]
        nome = b['mata']
        k = int(rng.integers(len(desenhos[nome])))
        coisas.append((y, x, (nome, k), desenhos[nome][k], E * (rng.uniform(5, 7.6) if nome.startswith('raiz') else rng.uniform(3.4, 6))))
    for x, y in semear((grupo * .35 + .006) * (1 - copa) * (recuo > .7), 160000, 3.6 * E, rng):
        b = BIOMAS[nomes[bioma[y // E, x // E]]]
        opcoes, pesos = zip(*b['flora'])
        nome = 'tufo-ouro' if lavoura[y // E, x // E] > .4 and rng.random() < .8 else str(rng.choice(opcoes, p=pesos))
        k = int(rng.integers(len(desenhos[nome])))
        tam = {'viga': 5.4, 'cora': 4.6, 'tufo': 4.2}.get(nome[:4], 4) * rng.choice([.8, 1, 1.35], p=[.4, .4, .2])
        coisas.append((y, x, (nome, k), desenhos[nome][k], E * tam))
        acender(x / E, y / E, 5, b['luz'], .1)

    escuras = [desenho_montanha(rng, ((122, 130, 144, 255), (78, 88, 102, 255), (38, 45, 58, 255), (24, 29, 40, 255), False)) for _ in range(8)]
    pardas = [desenho_montanha(rng, ((142, 118, 108, 255), (98, 80, 76, 255), (54, 43, 47, 255), (36, 29, 34, 255), False)) for _ in range(6)]
    d_mar1, fora1, ocupados = P['d_mar'], fora[::E, ::E], {}

    def erguer(x, y, tam, lista, nome):
        """Só ergue a montanha se ela couber inteira na rocha, para não tapar túnel, salão nem cidade."""
        if tam < 3.4 or not (tam < x < LARGURA - tam and tam < y < ALTURA - 2):
            return
        if fora1[int(y), int(x)] < tam * .2 or fora1[int(y - tam * .4), int(x)] < tam * .34 or fora1[int(y - tam * .82), int(x)] < tam * .1:
            return
        g = (int(x // 12), int(y // 12))
        if any((x - a) ** 2 + ((y - b) * 1.6) ** 2 < ((tam + c) * .3) ** 2 for i in (-2, -1, 0, 1, 2) for j in (-2, -1, 0, 1, 2) for a, b, c in ocupados.get((g[0] + i, g[1] + j), ())):
            return
        ocupados.setdefault(g, []).append((x, y, tam))
        k = int(rng.integers(len(lista)))
        coisas.append((y * E, x * E, (nome, k), lista[k], tam * E // 4 * 4))
    cercado = distancia(d_mar1 <= 38) > 34
    lagoas, n = ndimage.label(~P['um'])
    for k in range(1, n + 1):
        folga = np.where(lagoas == k, np.minimum(d_mar1, fora1), 0)
        if 60 < (lagoas == k).sum() < 12000:
            for _ in range(3):
                y, x = np.unravel_index(folga.argmax(), folga.shape)
                erguer(x, y + folga[y, x] * .7, min(34, folga[y, x] * 1.9), escuras, 'm')
                folga[max(0, y - 9):y + 9, max(0, x - 11):x + 11] = 0
    ys, xs = np.nonzero((d_mar1 > 1.2) & (cercado | (d_mar1 < 34)))
    for k in rng.permutation(len(ys))[:70000]:
        d = d_mar1[ys[k], xs[k]]
        if cercado[ys[k], xs[k]] or rng.random() < np.exp(-max(0, d - 7) / 6):
            erguer(xs[k] + rng.random(), ys[k] + rng.random(), (7 + min(d, 14) * 1.1) * rng.uniform(.7, 1.15), escuras, 'm')
    ys, xs = np.nonzero((P['d_rio'] < 1.6) & (P['d_terra'] > 1) & P['reino'])
    for k in rng.permutation(len(ys)):
        erguer(xs[k] + rng.random(), ys[k] + 1.2, rng.uniform(3.6, 5.4), pardas, 'p')
    ys, xs = np.nonzero((fora1 > 1.3) & (P['d_terra'] > 1) & (P['d_rio'] > 3) & P['reino'])
    for k in rng.permutation(len(ys))[:16000]:
        erguer(xs[k] + rng.random(), ys[k] + 1, rng.uniform(3.8, 7), pardas, 'p')

    brilho = 255 * (1 - np.exp(-brilho / 255 * 1.1))
    brilho = subir_cor(brilho)
    forca = np.where(chao, 1., .5).astype(np.float32)[..., None]
    tela = tela * (.74 + brilho / 255 * 1.1 * forca) + brilho * .1 * forca
    quadro = Image.fromarray(np.clip(tela, 0, 255).astype(np.uint8))
    del tela, brilho, forca
    carimbar(quadro, coisas)
    salvar(quadro, 'subsolo', leve=58)
    print(len(coisas), 'desenhos, chão em', round(100 * chao.mean()), '% do quadro')


if __name__ == '__main__':
    fundos() if sys.argv[1:2] == ['fundos'] else subsolo()
