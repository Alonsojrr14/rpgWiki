"""Pinta o mapa dos planos em assets/planos: a roda (igual nas duas eras), os mundos da Era do Multiverso e Aedros sozinho.

As medidas são as de dados/planos.js: a folha tem 1600 por 2300, com o centro em (800, 900).
Só precisa de numpy e Pillow. Sem argumento pinta tudo; com "roda", "mundos" ou "aedros", só aquela parte.
"""
import json
import math
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

RAIZ = Path(__file__).resolve().parents[2]
SAIDA = RAIZ / 'assets/planos'
FOLHA = (1600, 2300)
E = 1.5
CX, CY = 800, 900
TAU = 2 * math.pi
N = 1024


def dados():
    texto = (RAIZ / 'dados/planos.js').read_text(encoding='utf8')
    bloco = texto[texto.index('/*DESENHO*/') + 11:texto.index('/*FIM*/')]
    return json.loads(bloco)


def ladrilho(semente, expoente=1.7):
    """Ruído que se repete sem emenda, de 0 a 1."""
    g = np.random.default_rng(semente)
    f = np.hypot(np.fft.fftfreq(N)[:, None], np.fft.fftfreq(N)[None])
    f[0, 0] = 1
    a = np.fft.ifft2(np.fft.fft2(g.standard_normal((N, N))) / f ** expoente).real
    a = (a - a.mean()) / a.std()
    return np.clip(a * .2 + .5, 0, 1).astype(np.float32)


R = [ladrilho(s) for s in range(4)]
FINO = ladrilho(9, 1.15)


def le(tile, x, y):
    xi, yi = np.floor(x).astype(np.int32), np.floor(y).astype(np.int32)
    fx, fy = (x - xi).astype(np.float32), (y - yi).astype(np.float32)
    a, b = tile[yi % N, xi % N], tile[yi % N, (xi + 1) % N]
    c, d = tile[(yi + 1) % N, xi % N], tile[(yi + 1) % N, (xi + 1) % N]
    return (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy


def crista(v, forca=9):
    return np.clip(1 - np.abs(v - .5) * forca, 0, 1)


def suave(v, a, b):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def cor(h):
    return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], np.float32)


def rampa(t, *cores):
    xs = np.linspace(0, 1, len(cores))
    cs = np.array([cor(c) for c in cores])
    return np.stack([np.interp(t, xs, cs[:, k]) for k in range(3)], -1).astype(np.float32)


def por(base, cima, alfa):
    return base + (cima - base) * alfa[..., None]


def luz(base, tom, forca):
    """Soma luz sem estourar."""
    return 255 - (255 - base) * (1 - cor(tom) / 255 * np.clip(forca, 0, 1)[..., None])


def imagem(a):
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))


def ponto_a_ponto(cor8, alfa):
    return Image.fromarray(np.dstack([np.clip(cor8, 0, 255), np.clip(alfa, 0, 1) * 255]).astype(np.uint8), 'RGBA')


def malha(lado):
    v = (np.arange(lado, dtype=np.float32) + .5) / lado * 2 - 1
    return np.meshgrid(v, v)


# ---------------------------------------------------------------- a roda

def materia(nome, x, y):
    a, b = le(R[0], x * 1.5, y * 1.5), le(R[1], x * 3 + 300, y * 3)
    f = le(FINO, x * 2.2, y * 2.2)
    if nome == 'agua':
        c = rampa(a * .7 + f * .3, '#04182f', '#0d4a7c', '#2f8fc0', '#a9e4ef')
        return luz(c, '#d8fbff', crista(le(R[2], x * 4 + 60 * b, y * 4 + 60 * a), 26) * .6)
    if nome == 'lodo':
        return luz(rampa(b * .6 + f * .4, '#17150c', '#3d4021', '#6d6c3c', '#a49d68'), '#d9dc9a', suave(f, .72, .9) * .5)
    if nome == 'terra':
        c = rampa(f * .75 + a * .25, '#1b130d', '#51392a', '#8a6848', '#c9a77b')
        return c * (1 - crista(b, 22) * .8)[..., None]
    if nome == 'magma':
        c = rampa(f, '#0d0606', '#2d1512', '#4b2620')
        return luz(luz(c, '#ff5a14', crista(b, 9) * .95), '#ffe08a', crista(b, 24))
    if nome == 'fogo':
        v = le(R[2], x * 2.4 + 90 * a, y * 1.3 + 90 * b)
        return rampa(np.clip(v * 1.25 - .1, 0, 1), '#3d0702', '#b52a06', '#f57a14', '#ffd257', '#fff6cf')
    if nome == 'cinza':
        return luz(rampa(a * .5 + f * .5, '#0b0a0b', '#2a2627', '#56504e', '#857b75'), '#ff7a2a', suave(le(FINO, x * 5, y * 5), .78, .92))
    if nome == 'ar':
        v = le(R[3], x * 1.1 + 160 * a, y * 1.1 + 160 * b)
        return rampa(v * .8 + f * .2, '#5f7f94', '#a8c3cd', '#dfe9e6', '#ffffff')
    c = rampa(a * .5 + f * .5, '#2c6f93', '#7fc6dd', '#d2f3f8', '#ffffff')
    return luz(c, '#ffffff', crista(b, 30) * .8)


ELEMENTOS = [('agua', -90), ('lodo', -45), ('terra', 0), ('magma', 45), ('fogo', 90), ('cinza', 135), ('ar', 180), ('gelo', 225)]


def roda(d):
    w, h = int(FOLHA[0] * E), int(FOLHA[1] * E)
    borda = d['raios']['orla']

    # A névoa é mole: pinta em meia resolução e amplia. O Nada fica fora da orla.
    x, y = np.meshgrid((np.arange(w // 2, dtype=np.float32) + .5) * 2 / E, (np.arange(h // 2, dtype=np.float32) + .5) * 2 / E)
    r, ang = np.hypot(x - CX, y - CY), np.arctan2(y - CY, x - CX)
    n0 = le(R[0], x * .5, y * .5)
    tela = rampa(n0, '#020406', '#05090d', '#0b141b')
    tela = luz(tela, '#5a4a8c', np.exp(-np.abs(r - borda) / 46) * .5)

    # O Astral: névoa que gira para dentro.
    giro = ang + 1.5 * np.log(r / 300 + .25)
    gx, gy = np.cos(giro) * r, np.sin(giro) * r
    a, b = le(R[1], gx * .75 + 500, gy * .75), le(R[2], gx * 1.6, gy * 1.6 + 200)
    astral = rampa(np.clip(a * .75 + b * .4 - .05, 0, 1), '#0a0a20', '#1b1745', '#3a2a73', '#6b4ea3', '#b293d6')
    astral = luz(astral, '#3f86b8', suave(le(R[3], gx * .6, gy * .6), .55, .85) * .5)
    grande = lambda a: np.asarray(imagem(a).resize((w, h), Image.BICUBIC), np.float32)
    tela, astral = grande(tela), grande(astral)
    x, y = np.meshgrid((np.arange(w, dtype=np.float32) + .5) / E, (np.arange(h, dtype=np.float32) + .5) / E)
    r = np.hypot(x - CX, y - CY)
    tela = por(tela, astral, suave(-r, -borda - 1, -borda + 3))

    g = np.random.default_rng(5)
    estrelas = Image.new('L', (w, h))
    risco = ImageDraw.Draw(estrelas)
    for _ in range(2600):
        px, py, t = g.uniform(0, w), g.uniform(0, h), g.uniform(.4, 1.7) ** 2
        fora = math.hypot(px / E - CX, py / E - CY) > borda
        if fora and g.random() < .8:
            continue
        risco.ellipse([px - t / 2, py - t / 2, px + t / 2, py + t / 2], fill=int(g.uniform(80, 255)))
    tela = luz(tela, '#fff3dc', np.asarray(estrelas, np.float32) / 255)

    # O anel dos elementos.
    e0, e1 = d['raios']['elementos']
    caixa = np.s_[int((CY - e1 - 40) * E):int((CY + e1 + 40) * E), int((CX - e1 - 40) * E):int((CX + e1 + 40) * E)]
    X, Y, RR = x[caixa], y[caixa], r[caixa]
    AA = np.arctan2(Y - CY, X - CX)
    franja = (le(R[1], X * 3, Y * 3) - .5) * 62 + (le(FINO, X * 4, Y * 4) - .5) * 34
    vira = (le(R[2], X * 2, Y * 2) - .5) * 1.1
    pesos, total = [], 0
    for _, graus in ELEMENTOS:
        dist = np.abs((AA + vira - math.radians(graus) + math.pi) % TAU - math.pi)
        p = suave(-dist, -TAU / 13, -TAU / 21)
        pesos.append(p)
        total = total + p
    anel = np.zeros(X.shape + (3,), np.float32)
    no_anel = np.abs(RR - (e0 + e1) / 2) < (e1 - e0) / 2 + 45
    for (nome, _), p in zip(ELEMENTOS, pesos):
        aqui = no_anel & (p > 0)
        anel[aqui] += materia(nome, X[aqui], Y[aqui]) * (p[aqui] / total[aqui])[:, None]
    meio, meia = (e0 + e1) / 2, (e1 - e0) / 2
    vulto = 1.12 - .5 * ((RR - meio + 10) / meia) ** 2 * (RR > meio)
    recorte = tela[caixa]
    recorte = por(recorte, np.zeros(3, np.float32), suave(-np.abs(RR - meio), -meia - 46, -meia) * .6)
    recorte = por(recorte, anel * vulto[..., None], suave(meia - np.abs(RR - meio) + franja, -1.5, 3))

    # O Etéreo: a neblina entre os elementos e o mundo.
    m0 = d['raios']['material']
    v = le(R[0], X * 1.3 + 90 * np.sin(AA * 3), Y * 1.3)
    nevoa = suave(RR, m0 - 4, m0 + 10) * suave(-RR, -e0 - 16, -e0 + 34)
    recorte = por(recorte, rampa(v, '#4d4a66', '#8f8bac', '#d5d3e4'), nevoa * (.62 + .3 * v))

    # Os dois espelhos: o plano feérico por cima, o das sombras por baixo.
    f0, f1 = d['raios']['espelhos']
    fm, fl = (f0 + f1) / 2, (f1 - f0) / 2
    for sinal, nome in ((-1, 'feerico'), (1, 'sombras')):
        longe = np.abs((AA - sinal * math.pi / 2 + math.pi) % TAU - math.pi) / math.radians(76)
        corpo = fl * np.sqrt(np.clip(1 - longe ** 2.6, 0, 1)) - np.abs(RR - fm) + (le(FINO, X * 5, Y * 5) - .5) * 15 * (longe < 1)
        f, m = le(FINO, X * 3, Y * 3), le(R[1], X * 4, Y * 4)
        halo = np.exp(-np.clip(-corpo, 0, None) / 12) * suave(-longe, -1.02, -.8)
        if nome == 'feerico':
            c = rampa(f * .6 + m * .4, '#062a26', '#0f6a50', '#4fb573', '#c6ec9a')
            c = luz(c, '#8ffff0', crista(m, 20) * .75)
            c = luz(c, '#ffd0fb', suave(le(FINO, X * 7, Y * 7), .8, .92))
            recorte = luz(recorte, '#5cf0b4', halo * .6)
        else:
            c = rampa(f * .6 + m * .4, '#050509', '#14131f', '#2b2740', '#4a4266')
            c = luz(c, '#8f6fe0', crista(m, 24) * .5)
            recorte = por(recorte, cor('#07060d'), halo * .75)
        recorte = por(recorte, c, suave(corpo, 0, 2.5))
    # A fresta onde fica o plano material.
    recorte = por(recorte, rampa(le(R[3], X * 2, Y * 2), '#060507', '#170d12', '#321a1c'), suave(-RR, -m0 - 1, -m0 + 2))
    recorte = luz(recorte, '#e8a94d', np.exp(-np.abs(RR - m0) / 7) * .55)
    tela[caixa] = recorte

    tela = luz(tela, '#e8b858', np.exp(-np.abs(r - borda) / 3.2) * .95)

    # Fios que somem no Ponto de Fuga.
    fx, fy, fr = d['fuga']
    q, qa = np.hypot(x - fx, y - fy), np.arctan2(y - fy, x - fx)
    fios = np.clip(np.cos(qa * 48) * 30 - 29, 0, 1) * np.exp(-q / 170)
    tela = luz(tela, '#dfe9ff', fios * .7 * (r > borda - 30))
    tela = luz(tela, '#e9f1ff', np.exp(-np.clip(q - fr, 0, None) / 16) * .85)
    tela = por(tela, np.array([250, 251, 255], np.float32), suave(-q, -fr - 1, -fr + 1))
    return imagem(tela)


# ---------------------------------------------------------------- moradas

def cena(nome, lado):
    """Paisagem redonda da morada de um deus."""
    x, y = malha(lado)
    k = 150
    f, m, g = le(FINO, x * k + 77, y * k), le(R[1], x * k, y * k + 300), le(R[2], x * k * .8 + 40, y * k * .8)

    def serra(altura, amplitude, passo, semente, tom, alto=None):
        nonlocal c
        linha = altura - (le(R[semente], x[0] * passo + semente * 130, np.full(lado, 40. + semente * 90)) - .35) * amplitude
        fundo = y - linha[None]
        chao = por(np.broadcast_to(cor(tom), c.shape), cor('#000000'), np.clip(.55 - f * .8 + fundo * .3, 0, .8))
        if alto:
            chao = por(chao, cor(alto), suave(-fundo, -.13, -.0) * suave(f, .3, .6))
        c = por(c, chao, suave(fundo, 0, .02))

    def ceu(*cores):
        return rampa(np.clip((y + 1) / 1.6 + (m - .5) * .5, 0, 1), *cores)

    def astro(px, py, raio, tom, halo=.35):
        nonlocal c
        q = np.hypot(x - px, y - py)
        c = luz(c, tom, np.exp(-np.clip(q - raio, 0, None) / halo) * .8)
        c = por(c, cor('#fffdf2'), suave(-q, -raio - .02, -raio))

    def coluna(px, base, topo, largura, tom):
        nonlocal c
        dentro = suave(-np.abs(x - px), -largura - .012, -largura) * (y < base) * (y > topo)
        c = por(c, cor(tom) * (.55 + .6 * suave(x - px, -largura, largura))[..., None], dentro)

    if nome == 'lecas':
        c = ceu('#0e1b3c', '#33538a', '#b9cfe6', '#ffffff')
        serra(.02, .5, 260, 1, '#3f5a86', '#ffffff')
        espelho = c[::-1]
        c = np.where((y > .06)[..., None], espelho * .72 + cor('#1c3354') * .22, c)
        c = luz(c, '#ffffff', np.exp(-np.abs(y - .06) / .012) * .9)
        astro(0, -.42, .1, '#dce9ff', .2)
    elif nome == 'elrond':
        c = ceu('#4e7fa8', '#94bcd4', '#e3eef0', '#fff8e4')
        c = luz(c, '#ffffff', suave(m, .5, .75) * .8)
        serra(.55, .35, 200, 2, '#9fb0b4', '#ffffff')
        for i, px in enumerate((-.36, -.12, .12, .36)):
            coluna(px, .5, -.16, .05, '#f3ead2')
        c = por(c, cor('#d9caa2'), ((np.abs(x) < .5) & (np.abs(y + .2) < .05)).astype(np.float32))
        c = por(c, cor('#efe4c4'), ((y < -.25) & (y > -.52 + np.abs(x) * .5)).astype(np.float32))
    elif nome == 'laxus':
        c = rampa(np.clip(m * 1.3 - .15, 0, 1), '#0e1822', '#334a5e', '#8499a6', '#eef3f3')
        serra(.62, .7, 300, 3, '#26343f', '#dfe8ec')
        raio = Image.new('L', (lado, lado))
        t, sorte = ImageDraw.Draw(raio), np.random.default_rng(3)
        for inicio in (-.35, .3):
            p = [(inicio, -1.)]
            while p[-1][1] < .45:
                p.append((p[-1][0] + sorte.uniform(-.16, .16), p[-1][1] + .13))
            t.line([((a + 1) / 2 * lado, (b + 1) / 2 * lado) for a, b in p], fill=255, width=max(2, lado // 90))
        c = luz(c, '#7fb8ff', np.asarray(raio.filter(ImageFilter.GaussianBlur(lado / 26)), np.float32) / 70)
        c = luz(c, '#ffffff', np.asarray(raio, np.float32) / 255)
    elif nome == 'solaris':
        c = ceu('#b5560f', '#eb9a2a', '#ffd56e', '#fff3c4')
        q = np.arctan2(y + .2, x)
        c = luz(c, '#fff2b8', np.clip(np.cos(q * 16) * 2 - .9, 0, 1) * np.exp(-np.hypot(x, y + .2) / .6) * .6)
        astro(0, -.2, .24, '#ffe07a', .3)
        serra(.42, .22, 160, 1, '#a8691a', '#ffd873')
        serra(.62, .2, 200, 2, '#d79a2d', '#ffeaa0')
    elif nome == 'rowan':
        c = ceu('#1c0406', '#6b0f12', '#c0311d', '#f2934a')
        serra(.3, .45, 240, 3, '#3a0c0d')
        serra(.55, .2, 300, 1, '#1d0808', '#8c2a1c')
        sorte = np.random.default_rng(8)
        t = Image.new('L', (lado, lado))
        lanca = ImageDraw.Draw(t)
        for _ in range(26):
            px, py = sorte.uniform(-.8, .8), sorte.uniform(.4, .75)
            fim = (px + sorte.uniform(-.09, .09), py - sorte.uniform(.25, .6))
            lanca.line([((px + 1) / 2 * lado, (py + 1) / 2 * lado), ((fim[0] + 1) / 2 * lado, (fim[1] + 1) / 2 * lado)], fill=235, width=max(1, lado // 130))
        c = por(c, cor('#0a0404'), np.asarray(t, np.float32) / 255)
    elif nome == 'bessemer':
        c = rampa(m, '#0d0706', '#2b1510', '#5a2a18')
        c = luz(c, '#ff7a1e', np.exp(-np.hypot(x, (y - .5) * 1.3) / .55))
        for px in (-.72, -.5, .5, .72):
            coluna(px, .8, -1, .06, '#4a3a35')
        big = ((np.abs(x) < .34) & (np.abs(y - .02) < .1)) | ((np.abs(x) < .12) & (y > .05) & (y < .36)) | ((np.abs(x) < .28) & (y > .32) & (y < .46)) | ((x < -.3) & (x > -.6) & (y > -.08) & (y < .06 - (np.abs(x) - .3) * .4))
        c = por(c, cor('#17110f'), big.astype(np.float32))
        c = luz(c, '#ffd98a', np.exp(-np.hypot(x - .02, (y + .1) * 2.4) / .1))
        c = luz(c, '#ff9a3a', crista(g, 16) * (y > .45) * .95)
        c = luz(c, '#ffc873', suave(np.random.default_rng(6).random((lado, lado)).astype(np.float32), .985, 1) * np.exp(-np.hypot(x, y + .3) / .4))
    elif nome == 'kyrion':
        c = ceu('#7fe0e0', '#1f8fae', '#0a4a78', '#031c3a')
        q = np.arctan2(y + 1.5, x)
        c = luz(c, '#d5ffff', np.clip(np.cos(q * 34) * 2 - 1.1, 0, 1) * suave(-y, -.6, .8) * .6)
        ramo = Image.new('L', (lado * 2, lado * 2))
        pinta, sorte = ImageDraw.Draw(ramo), np.random.default_rng(12)

        def cresce(px, py, para, tamanho, grosso):
            qx, qy = px + math.sin(para) * tamanho, py - math.cos(para) * tamanho
            pinta.line([((px + 1) * lado, (py + 1) * lado), ((qx + 1) * lado, (qy + 1) * lado)], fill=int(150 + 105 * min(1, .05 / grosso)), width=max(2, int(grosso * lado)))
            if grosso > .012:
                for lance in (-1, 1) if sorte.random() < .85 else (-1, 0, 1):
                    cresce(qx, qy, para * .7 + lance * sorte.uniform(.3, .62), tamanho * sorte.uniform(.68, .86), grosso * .68)
        for px, alto in ((-.5, .2), (.02, .3), (.52, .22)):
            cresce(px, .75, 0, alto, .085)
        v = np.asarray(ramo.resize((lado, lado), Image.LANCZOS), np.float32) / 255
        c = por(c, rampa(v, '#6d1f3a', '#c94f5a', '#ffb79c'), suave(v, .1, .45))
        serra(.6, .3, 420, 2, '#8c3e58', '#ffb093')
    elif nome == 'tyrier':
        c = ceu('#9fc7a8', '#c9dcae', '#eef0c8', '#eef0c8')
        serra(.05, .75, 220, 1, '#51705d', '#ffffff')
        serra(.32, .4, 320, 2, '#2c5a38', '#8dbb5c')
        serra(.55, .35, 520, 3, '#1a3d22', '#6fa04a')
        coluna(.02, .75, -.3, .06, '#4a3323')
        copa = np.hypot(x - .02, (y + .34) * 1.25) + (f - .5) * .32
        c = por(c, rampa(f, '#123a1d', '#2f7a37', '#a5d468'), suave(-copa, -.44, -.4))
        c = luz(c, '#e3b8ff', suave(le(FINO, x * 500, y * 500), .8, .88) * (copa < .42))
    elif nome == 'serenity':
        c = ceu('#04060f', '#0f1736', '#28305f', '#5a5f91')
        c = luz(c, '#ffffff', suave(np.random.default_rng(4).random((lado, lado)).astype(np.float32), .988, 1) * (y < .3))
        astro(.05, -.32, .24, '#c8d4ff', .28)
        c = por(c, rampa(np.clip((y + 1) / 1.6, 0, 1), '#0a1026', '#182048'), suave(-np.hypot(x - .17, y + .38), -.23, -.215))
        serra(.35, .3, 180, 3, '#141a3a', '#6b76b8')
        serra(.6, .18, 260, 1, '#090c1e', '#3d4680')
    elif nome == 'pahrs':
        c = ceu('#2a0a26', '#6a1838', '#b8443f', '#f0a45c')
        serra(.38, .3, 200, 2, '#4b1430')
        serra(.6, .15, 260, 3, '#7a2a2c', '#f2c063')
        for linha, cai in ((-.5, .24), (-.18, .3)):
            for i in range(9):
                px = -.86 + i * .215
                py = linha + cai * (1 - (px / .86) ** 2)
                q = np.hypot(x - px, y - py)
                c = luz(c, ('#ffd36b', '#ff8f6b', '#ffb3d9')[i % 3], np.exp(-q / .07))
                c = por(c, cor('#fff3cf'), suave(-q, -.036, -.022))
        c = luz(c, '#ffb04d', np.exp(-np.hypot(x, (y - .62) * 2) / .28))
    elif nome == 'wisz':
        c = ceu('#081226', '#17305a', '#3c5f92', '#c9b98a')
        t = np.clip(y - .02, 1e-3, None)
        casas = (np.floor(x / t * .55 + 50) + np.floor(1.1 / t)) % 2
        piso = por(np.broadcast_to(cor('#101c38'), c.shape), cor('#d8caa0'), casas.astype(np.float32)) * (.35 + .65 * np.clip(t * 1.6, 0, 1))[..., None]
        c = np.where((y > .02)[..., None], piso, c)
        for px, topo, l in ((-.5, -.5, .07), (-.2, -.3, .05), (.22, -.66, .08), (.54, -.24, .05)):
            coluna(px, .3, topo, l, '#e6dbb8')
            c = por(c, cor('#e6dbb8'), ((np.abs(x - px) < l * 1.5) & (np.abs(y - topo) < l * .5)).astype(np.float32))
            for dente in (-1.15, 0, 1.15):
                c = por(c, cor('#eab754'), ((np.abs(x - px - dente * l) < l * .34) & (np.abs(y - topo + l) < l * .55)).astype(np.float32))
    else:
        c = rampa(m, '#050305', '#1a0b0c', '#46180f')
        c = luz(c, '#ff6a1c', np.exp(-np.abs(y - .25 - (g - .5) * .3) / .16) * .9)
        serra(.3, .7, 260, 1, '#160a0c', '#7a2c18')
        for s in (-1, 1):
            coluna(s * .3, .62, -.42, .075, '#5b4a48')
        c = por(c, cor('#6d5a55'), ((np.abs(x) < .46) & (np.abs(y + .46) < .07)).astype(np.float32))
        c = luz(c, '#ffd9a0', np.exp(-np.hypot(x * 1.8, (y - .12)) / .22) * .95)
        serra(.62, .2, 300, 2, '#0a0506', '#c04a1a')
    q = np.hypot(x, y)
    c = c * (1.06 - .5 * q ** 4)[..., None]
    return ponto_a_ponto(c, suave(-q, -.995, -.975))


def moradas(folha, d):
    for nome, px, py, tom in d['moradas']:
        raio = d['raios']['morada'] * (1.18 if nome == 'orm' else 1)
        lado = int(raio * 2 * E)
        dist = np.hypot(*malha(int(lado * 1.7))) * 1.7
        halo = ponto_a_ponto(np.broadcast_to(cor(tom), dist.shape + (3,)), np.exp(-np.clip(dist - 1, 0, None) / .17) * .75 * suave(-dist, -1.7, -1.3))
        folha.alpha_composite(halo, (int(px * E - halo.width / 2), int(py * E - halo.height / 2)))
        folha.alpha_composite(cena(nome, lado), (int(px * E - lado / 2), int(py * E - lado / 2)))


# ---------------------------------------------------------------- o rio, a margem de Caronte e os infernos

def curva(pontos, passos=26):
    p = [pontos[0], *pontos, pontos[-1]]
    saida = []
    for i in range(1, len(p) - 2):
        a, b, c, e = (np.array(q, float) for q in p[i - 1:i + 3])
        for t in np.linspace(0, 1, passos, endpoint=False):
            saida.append(tuple(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - e) * t ** 2 + (3 * b - a - 3 * c + e) * t ** 3)))
    return saida + [tuple(pontos[-1])]


def rio(folha, d):
    """As Lágrimas de Örm, do mundo ao submundo, e a queda da porta até o primeiro inferno."""
    px0, py0 = int(700 * E), int(1080 * E)
    parte = folha.crop((px0, py0, int(900 * E), int(1690 * E)))
    trechos = [curva(d['rio']), [(800, v) for v in np.arange(1470, 1672, 1.)]]
    for largura, borrao, tom, alfa in ((26, 9, '#02060c', .8), (17, 3, '#1c6f8c', .95), (9, 1.2, '#8fe6ee', .9), (3, .8, '#ffffff', .8)):
        mascara = Image.new('L', parte.size)
        traco = ImageDraw.Draw(mascara)
        for n, linha in enumerate(trechos):
            for i, (px, py) in enumerate(linha):
                l = largura * E * (.55 + .45 * i / len(linha)) / 2 * (.6 if n else 1)
                px, py = px * E - px0, py * E - py0
                traco.ellipse([px - l, py - l, px + l, py + l], fill=int(255 * alfa))
        parte.paste(Image.new('RGBA', parte.size, tom), (0, 0), mascara.filter(ImageFilter.GaussianBlur(borrao * E)))
    folha.paste(parte, (px0, py0))


def caminhos(folha, d):
    """Os Caminhos: fios de aurora que atravessam todos os domínios. Não são um lugar: não têm começo nem fim na folha."""
    tons = ['#7dffc0', '#8fb8ff', '#c79bff', '#ffb0e0', '#e4fff4']
    base = np.asarray(folha.convert('RGB'), np.float32)
    # Os borrões são moles: pinta em meia resolução, um por cor, e amplia.
    meia = (folha.size[0] // 2, folha.size[1] // 2)
    linhas = [np.array(curva(f, 40)) for f in d['caminhos']]
    for n, tom in enumerate(tons):
        forca = np.zeros(folha.size[::-1], np.float32)
        for largura, borrao, alfa in ((15, 9, .3), (2, .7, .85)):
            fino = largura < 5
            esc = E if fino else E / 2
            mascara = Image.new('L', folha.size if fino else meia)
            traco = ImageDraw.Draw(mascara)
            for j, linha in enumerate(linhas):
                k = np.arange(len(linha))
                # Cada caminho é uma trança de fios que se afastam e se juntam.
                rumo = np.gradient(linha, axis=0)
                lado = np.stack([-rumo[:, 1], rumo[:, 0]], 1) / (np.hypot(rumo[:, 0], rumo[:, 1])[:, None] + 1e-6)
                fio = linha + lado * (np.sin(k / 47 + n * 1.26 + j) * (17 + 9 * np.sin(k / 90 + j)))[:, None]
                viva = .5 + .5 * np.sin(k / 61 + n * 2.1 + j * 1.7)
                for i in range(0, len(fio) - 3, 3):
                    traco.line([tuple(q * esc) for q in fio[i:i + 4]], fill=int(255 * alfa * (.12 + .88 * viva[i] ** 1.5)), width=max(1, round(largura * esc)))
            mascara = mascara.filter(ImageFilter.GaussianBlur(borrao * esc))
            forca = np.maximum(forca, np.asarray(mascara if fino else mascara.resize(folha.size, Image.BICUBIC), np.float32) / 255)
        onde = forca > .004
        base[onde] = 255 - (255 - base[onde]) * (1 - cor(tom) / 255 * forca[onde][:, None])
    folha.paste(imagem(base).convert('RGBA'))


def casa(folha, d):
    """A Casa do Tear: metade do céu é noite e metade é manhã, e o manto sai pela janela."""
    cx, cy, raio = d['casa']
    lado = int(raio * 2 * E) * 2
    x, y = malha(lado)
    q = np.hypot(x, y)
    a, f = le(R[1], x * 160 + 40, y * 160), le(FINO, x * 260, y * 260)
    noite = rampa(suave(y, -1, .5), '#0a1030', '#26306a', '#6a5a9a')
    manha = rampa(suave(y, -1, .5), '#5d86b8', '#e0b48c', '#ffe6b0')
    c = por(noite, manha, suave(x + (a - .5) * .5, -.25, .35))
    sorte = np.random.default_rng(12)
    for _ in range(26):
        px, py = sorte.uniform(-.9, -.1), sorte.uniform(-.9, .1)
        c = luz(c, '#ffffff', np.exp(-((x - px) ** 2 + (y - py) ** 2) / sorte.uniform(4e-5, 2.4e-4)) * .9)
    morro = .36 + .12 * x * x + .03 * np.sin(x * 5) + (a - .5) * .05
    trigo = rampa(np.clip(.5 + .5 * np.sin(x * 60 / (.6 + y.clip(0)) + a * 5) * .6 + (f - .5) * .6, 0, 1), '#5e4a1c', '#b08a34', '#f0cf74')
    c = por(c, trigo, suave(y - morro, 0, .02))
    dentro = lambda x0, x1, y0, y1: suave(x, x0 - .008, x0) * suave(-x, -x1 - .008, -x1) * suave(y, y0 - .008, y0) * suave(-y, -y1 - .008, -y1)
    c = por(c, np.array([86, 58, 40], np.float32) * (.75 + .5 * f[..., None]), dentro(-.42, .22, .02, .46))
    telhado = suave(y - (-.36 + np.abs(x + .1) * .86), 0, .015) * suave(-y, -.05, -.035)
    c = por(c, np.array([58, 40, 52], np.float32) * (.7 + .6 * f[..., None]), telhado)
    c = por(c, np.array([48, 34, 30], np.float32), dentro(.06, .13, -.36, -.14))
    c = por(c, cor('#2a1a14'), dentro(-.32, -.2, .2, .46))
    for x0, x1 in ((-.1, .12),):
        c = por(c, cor('#ffdf94'), dentro(x0, x1, .13, .31))
        c = por(c, cor('#4a2f1e'), dentro((x0 + x1) / 2 - .008, (x0 + x1) / 2 + .008, .13, .31))
    c = luz(c, '#ffc060', np.exp(-((x - .01) ** 2 + (y - .22) ** 2) / .05) * .6)
    # O manto: sai da janela, sobe e se desfaz em fios.
    t = np.clip((x - .06) / .9, 0, 1)
    eixo = .22 - 1.0 * t ** 1.4 + .09 * np.sin(t * 8)
    for k, tom in enumerate(['#c9d6ff', '#7dffc0', '#8fb8ff', '#c79bff', '#ffffff', '#ffb0e0']):
        fio = eixo + (k - 2.5) * (.022 + .085 * t) + .02 * np.sin(t * 14 + k)
        c = luz(c, tom, np.exp(-((y - fio) / (.016 + .008 * t)) ** 2) * suave(x, .04, .09) * .9)
    c = luz(c, '#e8b858', np.exp(-np.abs(q - .955) / .014))
    img = ponto_a_ponto(c, suave(-q, -.99, -.965)).resize((lado // 2, lado // 2), Image.LANCZOS)
    folha.paste(img, (int(cx * E - img.width / 2), int(cy * E - img.height / 2)), img)


def margem(folha, d):
    px, py, raio = d['caronte']
    lado = int(raio * 2.6 * E)
    x, y = malha(lado)
    x, y = x * 1.3, y * 1.3
    f = le(FINO, x * 120, y * 120)
    c = rampa(f, '#0d0c12', '#292733', '#565064')
    c = luz(c, '#ff9a3c', np.exp(-np.hypot(x + .1, y - .1) / .34))
    c = luz(c, '#fff0b8', np.exp(-np.hypot(x + .1, (y - .06) * .7) / .1))
    forma = np.hypot(x, y * 1.25) + (le(R[1], x * 90 + 50, y * 90) - .5) * .7
    folha.alpha_composite(ponto_a_ponto(luz(c * 1.3, '#8fe6ee', np.exp(-np.abs(forma - .96) / .05) * .8), suave(-forma, -1, -.94)), (int(px * E - lado / 2), int(py * E - lado / 2)))


INFERNOS = {
    'pyrrhos': ('#241a17', '#6f5a4e', '#c06a3a'), 'venatus': ('#2a0b1f', '#8d2350', '#ff8bb0'), 'mendacium': ('#17152e', '#5a4aa0', '#d9c8ff'),
    'inferna': ('#3a0903', '#cf3d0a', '#ffd257'), 'fornacium': ('#160c0a', '#7a3416', '#ffb04a'), 'glaciara': ('#0e2438', '#4f8fb5', '#e8fbff'),
    'ferrovia': ('#101315', '#4c5358', '#c08a55'), 'frigus': ('#1d2a35', '#8fa7b5', '#eef6f8'), 'finis': ('#000000', '#0a070d', '#2b1236'),
}


def infernos(folha, d):
    w, h = folha.size
    topo = d['infernos'][0][2] - 90
    esq, larg = int(380 * E), int(840 * E)
    corte = folha.crop((esq, int(topo * E), esq + larg, h)).convert('RGB')
    t = np.asarray(corte, np.float32).copy()
    hh = t.shape[0]
    x, y = np.meshgrid((np.arange(larg, dtype=np.float32) + .5 + esq) / E, (np.arange(hh, dtype=np.float32) + .5) / E + topo)
    t = luz(t, '#a8300c', np.exp(-(np.abs(x - CX) / 170) ** 2) * suave(y, topo, topo + 190) * suave(-y, -2290, -1980) * .5)
    for nome, _, py, rx in reversed(d['infernos']):
        ry, alto = rx * .2, 17
        f, m = le(FINO, x * 2.6, y * 7 + py), le(R[1], x * 3.2 + py, y * 9)
        lados = (le(R[2], x * 4 + py, np.full_like(x, py)) - .5) * 24
        cx = (x - CX) / rx
        frente = np.sqrt(np.clip(1 - cx ** 2, 0, None)) * ry
        tampo = 1 - np.sqrt(cx ** 2 + ((y - py) / ry) ** 2)
        lado = (np.abs(cx) < 1) & (y > py) & (y < py + frente + alto + lados * np.clip(1 - np.abs(cx), 0, 1))
        a, b, c = INFERNOS[nome]
        sombra = np.exp(-np.clip(np.hypot(cx, (y - py - 24) / (ry + 12)) - 1, 0, None) / .12) * .7
        t = por(t, np.zeros(3, np.float32), sombra)
        t = por(t, rampa(f, '#050304', a) * 1.2, lado.astype(np.float32))
        chao = rampa(np.clip(f * .7 + m * .4 - .03, 0, 1), a, b, c)
        chao = luz(chao, c, crista(m, 16) * .8)
        if nome == 'finis':
            chao = por(chao, np.zeros(3, np.float32), suave(tampo, .1, .5))
        t = por(t, chao, suave(tampo, 0, .012))
        t = luz(t, c, np.exp(-np.abs(tampo) / .012) * .7)
    folha.paste(imagem(t), (esq, int(topo * E)))


# ---------------------------------------------------------------- os mundos

MAPA = np.asarray(Image.open(RAIZ / 'assets/mapa/superficie-p.webp').convert('RGB'), np.float32)


PINTURAS = dados()['pinturas']


def pintura(c, padrao, tom, brilho, x, y, z, m, f, terra):
    """As terras que não têm pintura própria: um padrão e duas cores, os mesmos de js/planos3d-cena.js."""
    if padrao == 'igual':
        return c
    cinza, b = c.mean(-1, keepdims=True) / 255 * 1.75, cor(brilho)
    c = por(c, cinza * cor(tom), np.full(x.shape, .72, np.float32))
    d = np.sqrt((x - .08) ** 2 + (y + .22) ** 2 + (z - .97) ** 2)
    if padrao == 'veias':
        c = luz(c, brilho, crista(m, 13) * .85)
    elif padrao == 'luzes':
        c = luz(c, brilho, suave(f, .66, .76) * .95)
    elif padrao == 'faixas':
        c = luz(c, brilho, np.clip(np.cos(y * 20 + m * 7) * 4 - 3, 0, 1) * .75)
    elif padrao == 'aneis':
        c = luz(c, brilho, np.clip(np.cos(d * 30) * 4 - 3, 0, 1) * .75)
    elif padrao == 'buraco':
        c = luz(c * suave(d, .36, .5)[..., None], brilho, np.exp(-np.abs(d - .5) * 15) * .9)
    elif padrao == 'partido':
        d = np.abs(x + (m - .5) * .8 - y * .25)
        c = luz(c * suave(d, .04, .1)[..., None], brilho, np.exp(-np.abs(d - .1) * 22) * .9)
    elif padrao == 'metade':
        c = por(c, cinza * b, suave(x + (m - .5) * .5, -.06, .06))
    elif padrao == 'placas':
        px, py = (x + y * .5 + (m - .5) * .9) * 3.2 + 9, (y - x * .3 + (f - .5) * .3 - (m - .5) * .7) * 3.2 + 9
        sorte = np.modf(np.abs(np.sin(np.floor(px) * 12.9 + np.floor(py) * 78.2) * 43758.5))[0]
        junta = np.maximum(np.abs(px % 1 - .5), np.abs(py % 1 - .5))
        c = luz(c * (.62 + .7 * sorte)[..., None], brilho, suave(junta, .44, .49) * .7)
    elif padrao == 'manchas':
        c = por(c, b * (.45 + f[..., None] * .8), suave(m, .5, .56) * .85)
    elif padrao == 'nevoa':
        c = por(c, b * (.55 + f[..., None] * .7), suave(m * .7 + f * .3, .36, .62) * .88)
    return c


def globo(lado, destino='aedros', semente=0):
    x, y = malha(lado)
    q = np.hypot(x, y)
    z = np.sqrt(np.clip(1 - q ** 2, 0, 1))
    mx = np.clip((np.arcsin(np.clip(x, -1, 1)) / math.pi * .94 + .5) * MAPA.shape[1], 0, MAPA.shape[1] - 1).astype(int)
    my = np.clip((np.arcsin(np.clip(y, -1, 1)) / math.pi * .94 + .5) * MAPA.shape[0], 0, MAPA.shape[0] - 1).astype(int)
    c = MAPA[my, mx]
    p = 90
    m, f = le(R[semente % 4], x * p * 1.6 + semente * 97, y * p * 1.6), le(FINO, x * p * 2 + semente * 31, y * p * 2)
    cinza = c.mean(-1, keepdims=True)
    terra = suave(c[..., 0] - c[..., 2], -4, 22)
    alfa = suave(-q, -.985, -.95)
    brilho = '#9fd0ff'
    if destino == 'coroa':
        c = cinza * cor('#b48cff') / 150
        c = luz(c, '#c04bff', crista(m, 12) * .9)
        brilho = '#c78bff'
    elif destino == 'semguerra':
        c = c * cor('#ffe0a0') / 205
        c = luz(c, '#ffe9a8', suave(f, .75, .85) * terra)
        brilho = '#ffe08a'
    elif destino == 'semmontanha':
        c = por(c, cor('#cdb98a') * (.7 + f[..., None] * .5), terra * .8)
    elif destino == 'afogada':
        c = por(c, rampa(f, '#0a3557', '#1f7ea6', '#7fd3df'), 1 - terra * .16)
        brilho = '#7fe6ff'
    elif destino == 'mata':
        c = por(c, rampa(f, '#0b2e12', '#2c8a35', '#b9ea6a'), terra * .85 + .15)
        brilho = '#a8ff8f'
    elif destino == 'mortos':
        c = cinza * cor('#7fa8d8') / 200
        c = luz(c, '#4fa8ff', crista(m, 15))
    elif destino == 'inverno':
        c = por(c, rampa(f, '#9fc4da', '#e6f5fb', '#ffffff'), .5 + terra * .45)
        brilho = '#ffffff'
    elif destino == 'rosalith':
        c = c * cor('#ffc3cf') / 205
        c = luz(c, '#ff9ab8', np.exp(-np.hypot(x + .1, y + .1) / .12))
        brilho = '#ffb3c8'
    elif destino == 'costurada':
        c = c * cor('#c9e07a') / 190
        c = c * (1 - crista(m, 26) * .9)[..., None]
    elif destino == 'viajantes':
        c = c * cor('#8fe0d0') / 200
        c = luz(c, '#e4fff8', np.clip(np.cos((x + y) * 26) * 6 - 5.2, 0, 1) * .8)
        brilho = '#a8fff0'
    elif destino == 'cinzas':
        c = rampa(f, '#0e0b0b', '#2d2625', '#5c504b')
        c = luz(luz(c, '#ff5a14', crista(m, 9)), '#ffe08a', crista(m, 28))
        brilho = '#ff8a4a'
    elif destino == 'desfiada':
        alfa = alfa * suave(m + f * .3 - (x + 1) * .3 - .2, 0, .05)
        c = luz(c, '#fff2c8', suave(-(m + f * .3 - (x + 1) * .3 - .2), -.12, 0) * .9)
        brilho = '#fff2c8'
    elif destino in PINTURAS:
        c = pintura(c, *PINTURAS[destino], x, y, z, m, f, terra)
        brilho = PINTURAS[destino][2]
    elif destino != 'aedros':
        sorte = np.random.default_rng(semente)
        tom = 128 + sorte.uniform(-1, 1, 3) * 110
        c = cinza * .55 * tom / 128 + c * .4
        c = por(c, tom.astype(np.float32) * (.4 + f[..., None]), suave(m, .5, .7) * sorte.uniform(.2, .8))
    nx, ny = x, y
    sol = np.clip(-.55 * nx - .55 * ny + .63 * z, 0, 1)
    c = c * (.16 + 1.18 * sol)[..., None]
    if lado > 300:
        nuvem = suave(le(R[3], x * 210 / np.maximum(z, .35) + 80 * m, y * 330), .56, .8)
        c = por(c, np.array([236, 242, 246], np.float32) * (.25 + .85 * sol)[..., None], nuvem * .5)
    c = luz(c, brilho, suave(q, .74, 1) * (.25 + .75 * sol) * .75)
    return ponto_a_ponto(c, alfa)


def halo(lado, tom, forca):
    q = np.hypot(*malha(lado)) * 1.4
    return ponto_a_ponto(np.broadcast_to(cor(tom), q.shape + (3,)), np.exp(-np.clip(q - 1, 0, None) / .1) * forca * suave(-q, -1.4, -1.2))


def mundos(d):
    esc, meio = 4, d['raios']['material']
    folha = Image.new('RGBA', (meio * 2 * esc,) * 2)
    for i, (destino, px, py, raio) in enumerate(d['mundos']):
        lado = int(raio * 2 * esc)
        brilho = halo(int(lado * 1.4), '#ffd98a' if destino == 'aedros' else '#c86a4a', .8 if destino == 'aedros' else .5)
        for img in ([] if destino == 'desfiada' else [brilho]) + [globo(lado * 2, destino, i + 3).resize((lado, lado), Image.LANCZOS)]:
            folha.alpha_composite(img, (int((px - CX + meio) * esc - img.width / 2), int((py - CY + meio) * esc - img.height / 2)))
    folha.save(SAIDA / 'mundos.webp', quality=88, method=4)


def sozinho(d):
    esc, meio, raio = 2.5, d['raios']['material'], d['raios']['aedros']
    lado = int(meio * 2 * esc)
    x, y = malha(lado)
    q = np.hypot(x, y) * meio
    # As marcas de onde os outros mundos estavam.
    marcas = np.zeros((lado, lado), np.float32)
    for destino, px, py, r in d['mundos']:
        if destino != 'aedros':
            p = np.hypot(x * meio - (px - CX), y * meio - (py - CY))
            marcas += np.exp(-np.abs(p - r) / .9) * .3
    folha = ponto_a_ponto(np.broadcast_to(cor('#e8a94d'), (lado, lado, 3)), marcas * (q > raio + 8))
    for img in (halo(int(raio * 2 * esc * 1.4), '#ffd98a', .7), globo(int(raio * 2 * esc))):
        folha.alpha_composite(img, ((lado - img.width) // 2,) * 2)
    folha.save(SAIDA / 'aedros.webp', quality=90, method=4)


def pintar_roda(d):
    folha = roda(d).convert('RGBA')
    caminhos(folha, d)
    casa(folha, d)
    margem(folha, d)
    rio(folha, d)
    infernos(folha, d)
    moradas(folha, d)
    # As beiras somem na cor de fundo da página.
    w, h = folha.size
    x, y = np.meshgrid(np.arange(w, dtype=np.float32) / E, np.arange(h, dtype=np.float32) / E)
    beira = np.minimum(suave(np.minimum(x, FOLHA[0] - x), 0, 105), suave(np.minimum(y, FOLHA[1] - y), 0, 50))
    folha = imagem(por(np.broadcast_to(cor('#04070b'), (h, w, 3)), np.asarray(folha.convert('RGB'), np.float32), beira))
    folha.save(SAIDA / 'roda.webp', quality=84, method=4)


if __name__ == '__main__':
    SAIDA.mkdir(parents=True, exist_ok=True)
    partes = {'roda': pintar_roda, 'mundos': mundos, 'aedros': sozinho}
    for nome in sys.argv[1:] or partes:
        partes[nome](dados())
