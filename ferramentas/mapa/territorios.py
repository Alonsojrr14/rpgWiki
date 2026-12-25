"""Gera dados/territorios.js: fronteira de cada reino, posição e divisa de cada localidade.

Lugar já publicado fica onde está. POSTOS fixa a posição de quem ocupa ilha ou terra vazia, e o texto
da região decide a dos outros.
"""
import json
import re

import numpy as np
from contourpy import contour_generator
from PIL import Image, ImageDraw
from scipy import ndimage
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra

from base import ALTURA, LARGURA, RAIZ, json_reinos, limpo, mascara, distancia, ruido, simplificar, slug, terreno

SEMENTES = {
    'persoutez': [(300, 165), (330, 150), (285, 205), (240, 150), (290, 103), (167, 205)],
    'rysengard': [(300, 275), (230, 262), (360, 300), (400, 300), (270, 240)],
    'thalassa': [(318, 347), (345, 350), (385, 352), (350, 378), (378, 411)],
    'zigwa': [(510, 226), (470, 200), (520, 265), (567, 140), (450, 270)],
    'venturielli': [(596, 200), (640, 225), (600, 235), (625, 262)],
    'ager': [(716, 60), (660, 60), (780, 70), (650, 100)],
    'lantbruk': [(762, 157), (715, 160), (830, 165)],
    'hikaan': [(750, 262), (700, 285), (645, 300), (830, 222), (890, 180)],
    'ambare': [(869, 105)],
    'eilimoor': [(885, 280), (930, 240), (850, 312)],
    'gawic': [(758, 364), (690, 350), (800, 345)],
    'surass': [(866, 412), (850, 445), (886, 375), (845, 480)],
    'vaxtz': [(732, 471), (690, 425), (700, 505)],
    'agnath': [(782, 590), (715, 590), (800, 550)],
    'lasthope': [(549, 371)],
    'montehara': [(505, 517), (600, 460), (560, 535), (460, 480), (645, 610)],
    'kahayopan': [(367, 605), (340, 630), (325, 540), (400, 600)],
    'potamis': [(236, 593), (272, 655)],
    'haubergeron': [(66, 425), (122, 388), (180, 395), (185, 335), (145, 440)],
    'von-born': [(134, 512), (200, 480), (255, 430), (74, 505), (95, 570)],
    'salar': [(497, 668), (545, 668)],
    'waddis': [(548, 712), (570, 700)],
    'edimos': [(462, 732), (440, 700)],
    'chammonix': [(417, 57), (385, 70), (440, 30)],
    'argus': [(489, 99), (545, 72), (503, 128)],
    'aurora': [(512, 21)],
}
POSTOS = {
    'ambare': {'grao-fino': (976, 37)},
    'zigwa': {'prazo': (552, 130), 'livro-doente': (438, 172)},
    'persoutez': {'boa-paga': (160, 197), 'canforal': (172, 206)},
    'eilimoor': {'promocao': (984, 181), 'grao-sozinho': (990, 191)},
    'haubergeron': {'longe-bastante': (42, 234), 'machado-enterrado': (190, 330), 'doca-morta': (44, 441)},
    'rysengard': {'pedra-alheia': (394, 234), 'olho-aberto': (422, 266), 'folego': (442, 346)},
    'surass': {'chuva-guardada': (958, 528), 'conves': (978, 684), 'voz-baixa': (969, 692)},
    'agnath': {'traves': (898, 588), 'meia-volta': (859, 683), 'setima': (781, 723)},
    'vaxtz': {'sem-vizinho': (671, 593)},
    'potamis': {'rio-de-cor': (225, 630), 'casca-grossa': (270, 651), 'longe-d-agua': (262, 540)},
    'von-born': {'tiro-longo': (58, 736), 'segundo-filho': (282, 434)},
    'montehara': {'meia-tropa': (610, 522), 'lousa-fina': (614, 438), 'carga-parada': (398, 450)},
    'argus': {'erro-de-conta': (576, 60)},
    'kahayopan': {'cana-brava': (324, 641), 'pau-de-cheiro': (322, 546)},
    'gawic': {'devo-nada': (651, 353)},
    'hikaan': {'isca-seca': (866, 178)},
}
RUMOS = {'nordeste': (1, -1), 'noroeste': (-1, -1), 'sudeste': (1, 1), 'sudoeste': (-1, 1), 'norte': (0, -1), 'setentrional': (0, -1),
         'sul': (0, 1), 'leste': (1, 0), 'oeste': (-1, 0)}
COSTA = r'costa|praia|enseada|\bfoz\b|\bcabo\b|\bbaia\b|\bcais\b|\bdocas?\b|orla|mangue|fiorde|frente de agua|\bbarra\b|\bmare\b|molhe|promontorio|litoral|ponta norte'
PORTUARIOS = {'surass', 'potamis', 'thalassa', 'agnath', 'persoutez', 'hikaan', 'kahayopan'}


def publicado():
    arquivo = RAIZ / 'dados/territorios.js'
    if not arquivo.exists():
        return [], {}
    texto = arquivo.read_text(encoding='utf8')
    dados = json.loads(texto[texto.index('{'):texto.rindex(';')])
    ilhas = [np.array([p.split() for p in forma.split('L')], float) for forma in re.findall(r'M([^Z]+)Z', dados['ilhotas'])]
    return ilhas, {s: {k: np.array(v[:2], float) for k, v in r['locais'].items()} for s, r in dados['reinos'].items()}


def inundar(custo, sementes, divisa=None):
    """Distância com custo a partir de várias origens; devolve o índice da origem mais próxima de cada ponto."""
    h, w = custo.shape
    ids = np.arange(h * w, dtype=np.int32).reshape(h, w)
    linhas, colunas, pesos = [], [], []
    for dy, dx in ((0, 1), (1, 0), (1, 1), (1, -1)):
        a = (slice(0, h - dy), slice(max(0, -dx), w - max(0, dx)))
        b = (slice(dy, h), slice(max(0, dx), w + min(0, dx)))
        p = (custo[a] + custo[b]) * .5 * np.hypot(dx, dy)
        vale = np.isfinite(p)
        if divisa is not None:
            vale &= divisa[a] == divisa[b]
        linhas.append(ids[a][vale])
        colunas.append(ids[b][vale])
        pesos.append(p[vale].astype(np.float32))
    grafo = coo_matrix((np.concatenate(pesos), (np.concatenate(linhas), np.concatenate(colunas))), shape=(h * w, h * w)).tocsr()
    origem = np.array([int(y) * w + int(x) for x, y in sementes])
    _, _, fonte = dijkstra(grafo, directed=False, indices=origem, min_only=True, return_predecessors=True)
    dono = np.full(h * w, -1, np.int32)
    primeiro = {}
    for k, o in enumerate(origem):
        primeiro.setdefault(o, k)
    achou = fonte >= 0
    tabela = np.full(h * w, -1, np.int32)
    for o, k in primeiro.items():
        tabela[o] = k
    dono[achou] = tabela[fonte[achou]]
    return dono.reshape(h, w)


def contorno(m, suave, tol):
    campo = ndimage.gaussian_filter(np.pad(m, 2).astype(np.float32), suave)
    partes = []
    for linha in contour_generator(z=campo).lines(.5):
        linha = simplificar(linha - 2 + .5, tol)
        if len(linha) > 3:
            partes.append('M' + 'L'.join(f'{x:.1f} {y:.1f}'.replace('.0', '') for x, y in linha[:-1]) + 'Z')
    return ''.join(partes)


def alargar(dono, passo):
    d, (iy, ix) = ndimage.distance_transform_edt(dono < 0, return_indices=True)
    novo = dono[iy, ix]
    novo[d > passo] = -1
    return novo


def ler_regiao(local, nomes, capital):
    t = limpo(local['regiao'])
    dito = {'ref': capital, 'rumo': None, 'raio': None, 'costa': bool(re.search(COSTA, t)), 'ilha': False, 'interior': 'interior' in t or 'longe' in t}
    dito['ilha'] = bool(re.search(r'\bilha\b|ilhota|recife|ao largo', t)) and not re.search(r'fluvial|no rio|consagrada, acima', t)
    citados = [n for n in sorted(nomes, key=len, reverse=True) if n != local['nome'] and re.search(r'\b' + re.escape(limpo(n)) + r'\b', t)]
    if citados and not re.search(r'terras de|rumo a', t):
        dito['ref'] = citados[0]
        dito['raio'] = .16
        if len(citados) > 1 and 'entre' in t:
            dito['ref'] = (citados[0], citados[1])
            dito['raio'] = .06
    for palavra, v in RUMOS.items():
        if re.search(r'\b' + palavra + r'\b', t):
            dito['rumo'] = np.array(v, float) / np.hypot(*v)
            break
    if dito['raio'] is None:
        for padrao, r in ((r'extremo|divisa|fronteira', .95), (r'dois dias|segundo dia', .8), (r'um dia\b|primeira legua', .5), (r'meio dia', .35),
                          (r'\bhoras?\b', .28), (r'meio caminho', .5), (r'centr', .2)):
            if re.search(padrao, t):
                dito['raio'] = r
                break
        else:
            dito['raio'] = .62 if dito['rumo'] is not None else .42
    if re.search(r'distrito|bairro|colonia', limpo(local['tipo'])) or re.search(r'dentro da cidade|dentro dos muros|na capital', t):
        dito['raio'] = min(dito['raio'], .13)
    if re.search(r'\blago\b|extremo', t) and dito['rumo'] is not None:
        dito['raio'] = .95
    return dito


def principal():
    rng = np.random.default_rng(1746)
    ilhas_prontas, prontos = publicado()
    terra = mascara(terreno()['terra'])
    forma = terra.shape
    aspero = np.abs(ruido(forma, 90, 11, 5) - .5) * 2
    custo = np.where(terra, 1 + 5 * aspero, 9).astype(np.float32)
    reinos = json_reinos()
    slugs = [slug(r['nome']) for r in reinos]

    pontos, de = [], []
    for i, s in enumerate(slugs):
        for x, y in SEMENTES[s]:
            pontos.append((x, y))
            de.append(i)
    dono = np.array(de)[inundar(custo, pontos)]
    partes, n = ndimage.label(terra, np.ones((3, 3)))
    tocadas = {partes[y, x] for pts in SEMENTES.values() for x, y in pts} - {0}
    dono[~terra] = -1
    dono[~np.isin(partes, list(tocadas))] = -1
    for i, s in enumerate(slugs):
        for x, y in POSTOS.get(s, {}).values():
            if dono[y, x] < 0:
                dono[partes == partes[y, x]] = i

    dagua = distancia(terra)
    rotulos = json.loads(re.sub(r"'", '"', re.search(r'reinos: (\{.*?\})', (RAIZ / 'dados/mapa.js').read_text(encoding='utf8'), re.S)[1]))
    saida, ilhotas, locais_pontos, locais_de, donos_locais = {}, [], [], [], []
    ys, xs = np.nonzero(dono >= 0)
    for i, (r, s) in enumerate(zip(reinos, slugs)):
        meu = dono == i
        area = int(meu.sum())
        borda = distancia(meu)
        my, mx = np.nonzero(meu & (borda > 1.6))
        amostra = rng.permutation(len(mx))[:2600]
        cand = np.stack([mx[amostra], my[amostra]], 1).astype(float)
        dcosta = dagua[my[amostra], mx[amostra]]
        dborda = borda[my[amostra], mx[amostra]]
        R = np.sqrt(area / np.pi) * 1.35
        separa = .62 * np.sqrt(area / len(r['locais']))
        nomes = [a['nome'] for a in r['locais']]
        capital = nomes[0]
        postos = {}
        alvo = np.array(rotulos[s], float)
        c = np.hypot(*(cand - alvo).T) / R
        if s in PORTUARIOS:
            c = c + np.abs(dcosta - 3) / R * 2.2
        else:
            c = c + np.maximum(0, .22 * R - dborda) / R * 3
        postos[capital] = cand[c.argmin()]
        fila = [(a, ler_regiao(a, nomes, capital)) for a in r['locais'][1:]]
        giro = 0
        while fila:
            a, d = fila.pop(0)
            refs = d['ref'] if isinstance(d['ref'], tuple) else (d['ref'],)
            if any(n not in postos for n in refs) and giro < 400:
                fila.append((a, d))
                giro += 1
                continue
            refs = [postos.get(n, postos[capital]) for n in refs]
            centro = np.mean(refs, 0)
            v = cand - centro
            dist = np.hypot(v[:, 0], v[:, 1])
            c = np.abs(dist / R - d['raio']) * 1.6 + rng.random(len(cand)) * .05
            if d['rumo'] is not None:
                c += (1 - (v @ d['rumo']) / np.maximum(dist, 1e-6)) * 1.1
            if d['costa'] and dcosta.min() < 4:
                c += np.minimum(np.abs(dcosta - 3) / R * 3, 2)
            elif d['interior']:
                c += np.maximum(0, .3 * R - dcosta) / R * 3
            else:
                c += np.maximum(0, 4 - dborda) * .12
            for q in postos.values():
                e = np.hypot(cand[:, 0] - q[0], cand[:, 1] - q[1])
                c += np.maximum(0, 1 - e / separa) * 3.2
            p = cand[c.argmin()]
            if d['ilha']:
                rumo = d['rumo'] if d['rumo'] is not None else None
                melhor = None
                for _ in range(4000):
                    ang = rng.random() * 2 * np.pi
                    raio = rng.uniform(.5, 1.5) * R
                    x, y = postos[capital] + raio * np.array([np.cos(ang), np.sin(ang)])
                    if not (12 < x < LARGURA - 12 and 12 < y < ALTURA - 12) or terra[int(y), int(x)]:
                        continue
                    agua = distancia_agua[int(y), int(x)]
                    if not 7 < agua < 20 or perto_de[int(y), int(x)] != i:
                        continue
                    if any(np.hypot(x - q[0], y - q[1]) < 13 for q in [*postos.values(), *ilhotas]):
                        continue
                    nota = raio / R + (0 if rumo is None else 1.5 * (1 - np.dot(rumo, [np.cos(ang), np.sin(ang)])))
                    if melhor is None or nota < melhor[0]:
                        melhor = (nota, np.array([x, y]))
                if melhor:
                    p = melhor[1]
                    ilhotas.append(p)
            postos[a['nome']] = p
        saida[s] = {'postos': {n: {**prontos.get(s, {}), **{k: np.array(v, float) for k, v in POSTOS.get(s, {}).items()}}.get(slug(n), p) for n, p in postos.items()}, 'area': area}

    lote = []
    for p in ilhotas:
        ang = np.linspace(0, 2 * np.pi, 15)[:-1]
        raio = 3.6 * (1 + .45 * (rng.random(14) - .5))
        lote.append(np.stack([p[0] + raio * np.cos(ang) * 1.25, p[1] + raio * np.sin(ang)], 1).round(1))
    lote = ilhas_prontas or lote
    quadro = Image.new('L', (LARGURA, ALTURA))
    for pol in lote:
        ImageDraw.Draw(quadro).polygon([tuple(q) for q in pol], fill=1)
    novas = np.asarray(quadro) > 0

    for i, s in enumerate(slugs):
        for nome, p in saida[s]['postos'].items():
            locais_pontos.append(p)
            locais_de.append((i, nome))
    dono_ilhas = dono.copy()
    for (i, _), p in zip(locais_de, locais_pontos):
        x, y = int(p[0]), int(p[1])
        if dono_ilhas[y, x] < 0:
            dono_ilhas[max(0, y - 7):y + 8, max(0, x - 8):x + 9][novas[max(0, y - 7):y + 8, max(0, x - 8):x + 9]] = i

    distritos = {slug(r['nome']): {a['nome'] for a in r['locais'][1:] if re.search(r'distrito|bairro|colonia', limpo(a['tipo']))} for r in reinos}
    indices = [k for k, (i, n) in enumerate(locais_de) if n not in distritos[slugs[i]]]
    custo2 = np.where(dono_ilhas >= 0, 1 + 4 * np.abs(ruido(forma, 26, 23, 4) - .5) * 2, np.inf).astype(np.float32)
    vilas = inundar(custo2, [locais_pontos[k] for k in indices], dono_ilhas)

    largo = alargar(dono_ilhas, 5)
    vlargo = alargar(np.where(dono_ilhas >= 0, vilas, -1), 5)
    fim = {}
    for i, (r, s) in enumerate(zip(reinos, slugs)):
        m = dono_ilhas == i
        ly, lx = np.nonzero(m)
        fim[s] = {'borda': contorno(largo == i, 1.1, .3), 'caixa': [int(lx.min()), int(ly.min()), int(lx.max()) + 1, int(ly.max()) + 1], 'locais': {}}
    for j, k in enumerate(indices):
        i, nome = locais_de[k]
        fim[slugs[i]]['locais'][slug(nome)] = [round(float(locais_pontos[k][0]), 1), round(float(locais_pontos[k][1]), 1), contorno(vlargo == j, .8, .35)]
    for k, (i, nome) in enumerate(locais_de):
        if nome in distritos[slugs[i]]:
            fim[slugs[i]]['locais'][slug(nome)] = [round(float(locais_pontos[k][0]), 1), round(float(locais_pontos[k][1]), 1)]
    ilhas = ''.join('M' + 'L'.join(f'{x:.1f} {y:.1f}' for x, y in pol) + 'Z' for pol in lote)
    texto = 'Aedros.TERRITORIOS = ' + json.dumps({'ilhotas': ilhas, 'reinos': fim}, ensure_ascii=False, separators=(',', ':')) + ';\n'
    (RAIZ / 'dados/territorios.js').write_text(texto, encoding='utf8', newline='\n')
    print(f"{len(fim)} reinos, {len(locais_pontos)} localidades, {len(ilhotas)} ilhotas, {len(texto) // 1024} KB")
    print({s: saida[s]['area'] for s in slugs})


if __name__ == '__main__':
    terra_ = mascara(terreno()['terra'])
    distancia_agua = distancia(~terra_)
    _, (iy_, ix_) = ndimage.distance_transform_edt(~terra_, return_indices=True)
    principal_dono = None
    perto_de = None
    # O dono da água mais próxima só existe depois de repartir a terra; a primeira passada calcula os reinos.
    aspero_ = np.abs(ruido(terra_.shape, 90, 11, 5) - .5) * 2
    custo_ = np.where(terra_, 1 + 5 * aspero_, 9).astype(np.float32)
    ordem = [slug(r['nome']) for r in json_reinos()]
    pts, de_ = [], []
    for i_, s_ in enumerate(ordem):
        for q_ in SEMENTES[s_]:
            pts.append(q_)
            de_.append(i_)
    perto_de = np.array(de_)[inundar(custo_, pts)][iy_, ix_]
    principal()
