"""Prepara o mapa em 3D: o chão sem montanha nem árvore desenhada, e a lista do que o pintor pôs em cada ponto.

Roda pintar.py e subsolo.py por dentro, sem gravar a pintura deles, e pega o quadro antes dos carimbos. Assim cada pico,
árvore e cristal do 3D fica no mesmo ponto do mapa pintado. Pede scipy, contourpy e uns 2 GB de memória.

    python ferramentas/mapa/relevo3d.py cima PASTA       guarda em PASTA a superfície (3 minutos)
    python ferramentas/mapa/relevo3d.py baixo PASTA      guarda em PASTA o mundo de baixo (3 minutos)
    python ferramentas/mapa/relevo3d.py gravar PASTA     escreve assets/mapa/3d e gerado/relevo-3d.js"""
import base64
import pickle
import sys
from pathlib import Path

PEDIDO, PASTA = sys.argv[1], Path(sys.argv[2])
sys.argv = [sys.argv[0], '4']

import numpy as np
from PIL import Image

import pintar
from base import ALTURA, LARGURA, RAIZ, distancia

LUA = (26, 30)


def capturar(nome):
    def carimbar(quadro, lista):
        quadro.save(PASTA / f'{nome}-chao.png', compress_level=1)
        coisas = [(float(y), float(x), chave, float(w)) for y, x, chave, _, w in lista]
        (PASTA / f'{nome}-coisas.pkl').write_bytes(pickle.dumps(coisas))
    return carimbar


def sem_luz(h, forca):
    """A luz vem do sol da cena, então o chão sai só com a cor."""
    return np.ones(h.shape, np.float32)


def cima():
    pintar.relevo, pintar.carimbar, pintar.salvar = sem_luz, capturar('cima'), lambda *a, **k: None
    pintar.superficie()


def baixo():
    import subsolo
    tuneis = RAIZ / 'dados/tuneis.js'
    antes = tuneis.read_bytes()
    cavar = subsolo.cavar

    def cavar_e_guardar():
        P = cavar()
        np.savez_compressed(PASTA / 'baixo.npz', **{k: P[k] for k in ('campo', 'vao', 'tipo', 'lagos', 'agua')})
        return P
    subsolo.cavar, subsolo.relevo, subsolo.carimbar, subsolo.salvar = cavar_e_guardar, sem_luz, capturar('baixo'), lambda *a, **k: None
    subsolo.subsolo()
    tuneis.write_bytes(antes)


def forma_de_baixo():
    """Um ponto por unidade: vermelho, distância até a parede; verde, fundura do vão; azul, o que há no fundo."""
    import subsolo
    P = dict(np.load(PASTA / 'baixo.npz'))
    aspero, chao, fundura, vao = subsolo.escavado(P)
    lago = (subsolo.subir(P['agua'], -1) + aspero * .5 > .1) & chao & ~vao
    passo = (slice(None, None, 4), slice(None, None, 4))
    parede = (np.where(chao, distancia(chao), -distancia(~chao)) / 4)[passo]
    prof = (np.clip((fundura - .13) / .34, 0, 1) * vao)[passo]
    azul = np.where(lago[passo], 6, np.where((fundura > .47)[passo] & vao[passo], P['tipo'] + 1, 0)) * 40 + 4
    return Image.fromarray(np.stack([np.clip(np.round(parede * 12 + 128), 0, 255), np.round(prof * 255), azul], -1).astype(np.uint8))


def texto(coisas, tipos):
    n = np.array([[round(x / 4 * 32), round(y / 4 * 32), round(w / 4 * 64), tipos.index(t)] for y, x, t, w in coisas], '<u2')
    return base64.b64encode(n.tobytes()).decode()


def nome_do_tipo(chave):
    return f'colina-{chave[0]}' if chave[1] == 'colina' else {'a': 'arvore', 'p': 'pinheiro'}.get(chave[0], chave[0])


def gravar():
    destino = RAIZ / 'assets/mapa/3d'
    destino.mkdir(exist_ok=True)
    chao = Image.open(PASTA / 'cima-chao.png').convert('RGB')
    mar = Image.open(RAIZ / 'assets/mapa/lua-mar.webp').convert('RGBA').resize((240, 240), Image.LANCZOS)
    # A Ilha da Lua muda com a fase e é posta na hora: aqui fica só o mar. O canto dela passa da folha.
    chao.paste(mar, ((LUA[0] - 30) * 4, (LUA[1] - 30) * 4), mar)
    for nome, quadro in (('chao', chao), ('baixo', Image.open(PASTA / 'baixo-chao.png').convert('RGB'))):
        quadro.save(destino / f'{nome}.webp', quality=78, method=6)
        quadro.resize((LARGURA * 2, ALTURA * 2), Image.LANCZOS).save(destino / f'{nome}-p.webp', quality=80, method=6)
    forma_de_baixo().save(destino / 'baixo-forma.webp', lossless=True, method=6)
    ler = lambda n: pickle.loads((PASTA / f'{n}-coisas.pkl').read_bytes())
    na_lua = lambda y, x: abs(x / 4 - LUA[0]) < 30 and abs(y / 4 - LUA[1]) < 30
    em_cima = [(y, x, nome_do_tipo(k), w) for y, x, k, w in ler('cima') if not na_lua(y, x)]
    embaixo = [(y, x, {'m': 'monte', 'p': 'pico'}.get(k[0], k[0]), w) for y, x, k, w in ler('baixo')]
    planta = {'arvore', 'pinheiro'}
    rocha = {'monte', 'pico'}
    grupos = {'montes': [c for c in em_cima if c[2] not in planta], 'mata': [c for c in em_cima if c[2] in planta],
              'montesDeBaixo': [c for c in embaixo if c[2] in rocha], 'mataDeBaixo': [c for c in embaixo if c[2] not in rocha]}
    linhas = []
    for nome, coisas in grupos.items():
        tipos = sorted({c[2] for c in coisas})
        linhas.append(f"    {nome}: {{ tipos: {tipos}, pontos: '{texto(coisas, tipos)}' }}")
        print(nome, len(coisas), tipos)
    corpo = ',\n'.join(linhas)
    (RAIZ / 'gerado/relevo-3d.js').write_text('// Gerado por ferramentas/mapa/relevo3d.py. Cada ponto: x, y, tamanho e tipo, em dezesseis bits.\nAedros.RELEVO_3D = {\n' + corpo + '\n};\n', encoding='utf8', newline='\n')
    print([(p.name, p.stat().st_size // 1024) for p in sorted(destino.iterdir())])


if __name__ == '__main__':
    PASTA.mkdir(parents=True, exist_ok=True)
    {'cima': cima, 'baixo': baixo, 'gravar': gravar}[PEDIDO]()
