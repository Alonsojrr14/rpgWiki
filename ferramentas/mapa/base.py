import json
import re
import unicodedata
from pathlib import Path

import numpy as np
from PIL import Image, ImageChops, ImageDraw
from scipy import ndimage

RAIZ = Path(__file__).resolve().parents[2]
LARGURA, ALTURA = 1024, 768


def ler_js(arquivo, marca):
    texto = (RAIZ / arquivo).read_text(encoding='utf8')
    return texto[texto.index(marca):]


def subcaminhos(d):
    for parte in re.findall(r'M[^M]+', d):
        n = np.array(re.findall(r'-?\d+\.?\d*', parte), float)
        yield n.reshape(-1, 2)


def terreno():
    texto = ler_js('dados/mapa.js', 'terreno:')
    return {nome: re.search(nome + r": '([^']*)'", texto)[1] for nome in ('terra', 'gelo', 'areia', 'rocha')}


def mascara(d, escala=1):
    tela = Image.new('1', (LARGURA * escala, ALTURA * escala))
    for pontos in subcaminhos(d):
        if len(pontos) < 3:
            continue
        camada = Image.new('1', tela.size)
        ImageDraw.Draw(camada).polygon([tuple(p) for p in pontos * escala], fill=1)
        tela = ImageChops.logical_xor(tela, camada)
    return np.asarray(tela)


def ruido(forma, periodo, semente, oitavas=5, ganho=.5):
    rng = np.random.default_rng(semente)
    h, w = forma
    total = np.zeros(forma, np.float32)
    amplitude, soma = 1., 0.
    for _ in range(oitavas):
        if periodo < 1.5:
            break
        gh, gw = int(h / periodo) + 4, int(w / periodo) + 4
        grade = rng.random((gh, gw), dtype=np.float32)
        grande = Image.fromarray(grade).resize((int(gw * periodo), int(gh * periodo)), Image.BICUBIC)
        dx, dy = int(periodo), int(periodo)
        total += amplitude * np.asarray(grande)[dy:dy + h, dx:dx + w]
        soma += amplitude
        amplitude *= ganho
        periodo /= 2
    return total / soma


def esticar(a, baixo=1, alto=99):
    p, q = np.percentile(a[::4, ::4], (baixo, alto))
    return np.clip((a - p) / (q - p), 0, 1).astype(np.float32)


def distancia(m):
    return ndimage.distance_transform_edt(m).astype(np.float32)


def slug(t):
    t = unicodedata.normalize('NFD', t)
    t = ''.join(c for c in t if not unicodedata.combining(c)).lower()
    return re.sub(r'^-|-$', '', re.sub(r'[^a-z0-9]+', '-', t))


def limpo(t):
    t = unicodedata.normalize('NFD', t)
    return ''.join(c for c in t if not unicodedata.combining(c)).lower()


def simplificar(p, tol):
    if len(p) < 4:
        return p
    guarda = np.zeros(len(p), bool)
    guarda[[0, -1]] = True
    meio = len(p) // 2
    guarda[meio] = True
    pilha = [(0, meio), (meio, len(p) - 1)]
    while pilha:
        a, b = pilha.pop()
        if b - a < 2:
            continue
        v = p[b] - p[a]
        w = p[a + 1:b] - p[a]
        n = np.hypot(*v) or 1e-9
        d = np.abs(v[0] * w[:, 1] - v[1] * w[:, 0]) / n if n > 1e-6 else np.hypot(w[:, 0], w[:, 1])
        k = int(d.argmax())
        if d[k] > tol:
            m = a + 1 + k
            guarda[m] = True
            pilha += [(a, m), (m, b)]
    return p[guarda]


def json_reinos():
    import subprocess
    codigo = """
const fs=require('fs'),vm=require('vm');const c={};vm.createContext(c);
vm.runInContext(fs.readFileSync('locais.js','utf8')+';this.R=REINOS',c);
process.stdout.write(JSON.stringify(c.R.map(r=>({nome:r.nome,eixo:r.eixo,locais:r.assentamentos.map(a=>({nome:a.nome,tipo:a.tipo,regiao:a.regiao||''}))}))))"""
    saida = subprocess.run(['node', '-e', codigo], cwd=RAIZ, capture_output=True, check=True).stdout
    return json.loads(saida)
