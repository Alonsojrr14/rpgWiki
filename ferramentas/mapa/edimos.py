"""Tira de cima o retrato da cratera de Edimos no mapa em 3D e guarda em assets/mapa/edimos.webp, que o mapa comum põe por cima da pintura.

Uso, com a wiki aberta num servidor local: python ferramentas/mapa/edimos.py http://127.0.0.1:8000
Antes, rode node ferramentas/edimos-3d.mjs. Precisa do Chrome e do Playwright.
"""
import base64
import io
import sys
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

RAIZ = Path(__file__).resolve().parents[2]

# Pedaço do mapa que o retrato cobre: tem de ser o mesmo da caixa escrita por ferramentas/edimos-3d.mjs.
X, Y, W, H = 418, 680, 100, 84
K = 21

TIRAR = """async ([X, Y, W, H, K]) => {
    const M = Aedros.mapa3d, C = M.C, F = Aedros.FORMA_3D, T = C.T, esperar = t => new Promise(f => setTimeout(f, t));
    for (let i = 0; i < 80 && C.piso === C.alturaEm; i++) await esperar(250);
    C.voar({ x: X + W / 2, y: Y + H / 2, d: 78, el: 1.2 }, .01); C.chegarJa(); C.sujar();
    await esperar(1500);
    for (const l of M.lugares) if (F.SUSPENSOS[l.chave] === undefined) l.sumir?.(true);
    for (const g of Object.values(M.W3.camadas)) g.visible = false;
    const d = 4000, cam = new T.PerspectiveCamera(2 * Math.atan(H / 2 / d) * 180 / Math.PI, W / H, d - 60, d + 120);
    cam.position.set(X + W / 2 - C.MX, d, Y + H / 2 - C.MZ); cam.up.set(0, 0, -1); cam.lookAt(X + W / 2 - C.MX, 0, Y + H / 2 - C.MZ);
    C.cena.fog.near = C.U.pertoNevoa.value = 1e6; C.cena.fog.far = C.U.longeNevoa.value = 2e6;
    C.R.setPixelRatio(1); C.R.setSize(W * K, H * K, false);
    C.R.render(C.cena, cam);
    const t = document.createElement('canvas'); t.width = W * K; t.height = H * K;
    const x = t.getContext('2d'); x.drawImage(C.R.domElement, 0, 0);
    const i = x.getImageData(0, 0, t.width, t.height), sd = C.mundo.superficie.sd;
    for (let b = 0; b < t.height; b++) for (let a = 0; a < t.width; a++) { const p = X + a / K, q = Y + b / K, v = F.vao(p, q); i.data[(b * t.width + a) * 4 + 3] = 255 * F.liso(-6.4, -2.4, v) * F.liso(.3, 1.6, F.em(sd, p, q)); }
    x.putImageData(i, 0, 0);
    return t.toDataURL('image/png').split(',')[1];
}"""


def principal(site):
    with sync_playwright() as p:
        nav = p.chromium.launch(channel='chrome', headless=True, args=['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'])
        g = nav.new_page(viewport={'width': 1400, 'height': 1100})
        g.goto(f'{site}/mapa-3d.html')
        g.wait_for_selector('.mundo3d.pronto', timeout=60000)
        img = Image.open(io.BytesIO(base64.b64decode(g.evaluate(TIRAR, [X, Y, W, H, K])))).convert('RGBA')
        nav.close()
    destino = RAIZ / 'assets/mapa/edimos.webp'
    img.save(destino, quality=80, method=6)
    print(destino.name, img.size, destino.stat().st_size // 1024, 'KB')
    print('Agora refaça os recortes dos reinos: python ferramentas/mapa/recortes.py')


if __name__ == '__main__':
    principal(sys.argv[1].rstrip('/') if len(sys.argv) > 1 else 'http://127.0.0.1:8000')
