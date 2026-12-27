# As folhas da árvore e da hera das salas, montadas com folhas fotografadas (ambientCG, LeafSet016 e LeafSet017, CC0).
#   python ferramentas/folhas.py PASTA_AMBIENTCG assets/modelos
# Escreve por cima de copa.webp e hera.webp, que ferramentas/modelos.mjs faz lisas: rode depois dele.
import sys, site; sys.path.append(site.getusersitepackages())
import math, os, random
from PIL import Image, ImageChops, ImageEnhance, ImageFilter
import numpy as np
from scipy import ndimage
DE, PARA = sys.argv[1:3]
def folhas(n):
    c = Image.open(f'{DE}/{n}/LeafSet{n}_1K-PNG_Color.png').convert('RGB'); a = Image.open(f'{DE}/{n}/LeafSet{n}_1K-PNG_Opacity.png').convert('L'); c.putalpha(a)
    m, k = ndimage.label(np.asarray(a) > 60); out = []
    for i, s in enumerate(ndimage.find_objects(m)):
        y, x = s
        if (y.stop - y.start) * (x.stop - x.start) < 9000: continue
        out.append(c.crop((x.start - 2, y.start - 2, x.stop + 2, y.stop + 2)))
    return out
def media(i, alvo, cinza=False):
    v = np.asarray(i).astype(float); q = v[..., 3] > 120
    if cinza: v[..., :3] = (v[..., :3] @ [.3, .55, .15])[..., None]
    v[..., :3] *= np.array(alvo) / v[..., :3][q].mean(0); v[..., :3] = np.clip(v[..., :3], 0, 255); return Image.fromarray(v.astype('uint8'), 'RGBA')
# por baixo do vazado fica a cor média, para a borda não escurecer de longe
def fundo(i):
    v = np.asarray(i).copy(); q = v[..., 3] > 200; d = ndimage.distance_transform_edt(~q, return_distances=False, return_indices=True); v[..., :3] = v[..., :3][d[0], d[1]]; return Image.fromarray(v, 'RGBA')
random.seed(7); L = 1024; tela = Image.new('RGBA', (L, L)); F = folhas('016'); N = 62
for k in range(N):
    t = k / N; f = media(random.choice(F), [70 + 34 * t, 104 + 34 * t, 30 + 16 * t]); r = (1 - t) ** .6 * L * .36 + random.uniform(0, 40); g = random.uniform(0, 2 * math.pi)
    e = random.uniform(210, 270) / f.height; f = f.resize((int(f.width * e), int(f.height * e)), Image.LANCZOS).rotate(math.degrees(-g) + 0 + random.uniform(-35, 35), expand=True, resample=Image.BICUBIC)
    x, y = int(L / 2 + math.sin(g) * r - f.width / 2), int(L / 2 - math.cos(g) * r - f.height / 2)
    x, y = max(4, min(L - f.width - 4, x)), max(4, min(L - f.height - 4, y))
    # cada folha escurece um pouco as de baixo
    s = Image.new('RGBA', f.size, (10, 18, 4, 0)); s.putalpha(f.getchannel('A').filter(ImageFilter.GaussianBlur(9)).point(lambda v: v * .5)); base = tela.getchannel('A'); tela.alpha_composite(s, (x, y + 6)) ; tela.putalpha(base); tela.alpha_composite(f, (x, y))
fundo(tela).save(f'{PARA}/copa.webp', quality=84, alpha_quality=92, method=6)
velha = Image.open(f'{PARA}/hera.webp').convert('RGBA').resize((L, L)); m, n = ndimage.label(np.asarray(velha.getchannel('A')) > 120); F = folhas('017'); tela = Image.new('RGBA', (L, L))
for i, (y, x) in enumerate(ndimage.find_objects(m)):
    l, a = x.stop - x.start, y.stop - y.start
    if l * a < 2000: continue
    # a ponta da folha antiga aponta para baixo; a da foto, para cima
    f = media(F[i % len(F)], [196] * 3, True).rotate(180 + random.uniform(-14, 14), expand=True, resample=Image.BICUBIC).resize((int(l * 1.12), int(a * 1.12)), Image.LANCZOS)
    tela.alpha_composite(f, (max(0, x.start - int(l * .06)), max(0, y.start - int(a * .06))))
fundo(tela).save(f'{PARA}/hera.webp', quality=84, alpha_quality=92, method=6)
