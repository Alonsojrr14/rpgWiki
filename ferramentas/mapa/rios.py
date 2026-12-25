"""Grava dados/rios.js: o leito dos rios que pintar.py desenha, para o mapa poder mostrá-los de perto sem borrar."""
import numpy as np

from base import RAIZ
from pintar import linhas_dos_rios


def gravar():
    linhas = []
    for c, larguras in linhas_dos_rios(np.random.default_rng(4)):
        linhas.append('    [' + ', '.join(f'[{x:.2f}, {y:.2f}, {w:.2f}]' for (x, y), w in zip(c, larguras)) + ']')
    texto = '// Gerado por ferramentas/mapa/rios.py. Cada rio, da nascente à foz: x, y e largura em unidades do mapa.\nAedros.RIOS = [\n' + ',\n'.join(linhas) + '\n];\n'
    (RAIZ / 'dados/rios.js').write_text(texto, encoding='utf8', newline='\n')


if __name__ == '__main__':
    gravar()
