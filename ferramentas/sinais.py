from pathlib import Path

from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen

SAIDA = Path(__file__).resolve().parent.parent / 'assets/fontes/sinais.woff2'
CASA = 560
ALTO, FUNDO = 1100, -500


def desenho(*formas):
    pena = TTGlyphPen(None)
    for forma in formas:
        pena.moveTo(forma[0])
        for ponto in forma[1:]:
            if isinstance(ponto[0], tuple):
                pena.qCurveTo(*ponto)
            else:
                pena.lineTo(ponto)
        pena.closePath()
    return pena.glyph()


def caixa(x0, y0, x1, y1):
    return [(x0, y0), (x0, y1), (x1, y1), (x1, y0)]


def girar(forma, vezes, cx, cy):
    def ponto(p):
        x, y = p[0] - cx, p[1] - cy
        for _ in range(vezes):
            x, y = y, -x
        return (x + cx, y + cy)
    return [tuple(ponto(q) for q in p) if isinstance(p[0], tuple) else ponto(p) for p in forma]


ESTRELA = [(400, 740), ((446, 396), (790, 350)), ((446, 304), (400, -40)), ((354, 304), (10, 350)), ((354, 396), (400, 740))]
AVISO = [
    [(400, 760), (795, 40), (770, -10), (30, -10), (5, 40)],
    [(400, 640), (118, 78), (682, 78)],
    [(355, 480), (445, 480), (425, 250), (375, 250)],
    [(400, 215), (450, 165), (400, 115), (350, 165)],
]
SETA = [(60, 310), (60, 390), (640, 390), (470, 560), (530, 616), (796, 350), (530, 84), (470, 140), (640, 310)]
DUPLA = [
    [(204, 310), (204, 390), (1196, 390), (1196, 310)],
    [(330, 616), (64, 350), (330, 84), (390, 140), (180, 350), (390, 560)],
    [(1070, 616), (1010, 560), (1220, 350), (1010, 140), (1070, 84), (1336, 350)],
]
MEIO, GROSSO = CASA // 2, 34
EM_PE = caixa(MEIO - GROSSO // 2, FUNDO, MEIO + GROSSO // 2, ALTO)
DEITADO = caixa(0, 333, CASA, 333 + GROSSO)
METADE = caixa(MEIO, 333, CASA, 333 + GROSSO)
CANTO = caixa(MEIO - GROSSO // 2, 333, MEIO + GROSSO // 2, ALTO)

GLIFOS = {
    '.notdef': (None, CASA, desenho()),
    'estrela': (0x2726, 800, desenho(ESTRELA)),
    'aviso': (0x26A0, 800, desenho(*AVISO)),
    'direita': (0x2192, 860, desenho(SETA)),
    'baixo': (0x2193, 860, desenho(girar(SETA, 1, 430, 350))),
    'esquerda': (0x2190, 860, desenho(girar(SETA, 2, 430, 350))),
    'cima': (0x2191, 860, desenho(girar(SETA, 3, 430, 350))),
    'dupla': (0x27F7, 1400, desenho(*DUPLA)),
    'galhoVazio': (0x2007, CASA, desenho()),
    'galhoDeitado': (0x2500, CASA, desenho(DEITADO)),
    'galhoEmPe': (0x2502, CASA, desenho(EM_PE)),
    'galhoCanto': (0x2514, CASA, desenho(CANTO, METADE)),
    'galhoMeio': (0x251C, CASA, desenho(EM_PE, METADE)),
}

fonte = FontBuilder(1000, isTTF=True)
fonte.setupGlyphOrder(list(GLIFOS))
fonte.setupCharacterMap({codigo: nome for nome, (codigo, _, _) in GLIFOS.items() if codigo})
fonte.setupGlyf({nome: glifo for nome, (_, _, glifo) in GLIFOS.items()})
tabela = fonte.font['glyf']
fonte.setupHorizontalMetrics({nome: (largura, getattr(tabela[nome], 'xMin', 0)) for nome, (_, largura, _) in GLIFOS.items()})
fonte.setupHorizontalHeader(ascent=900, descent=-250)
fonte.setupNameTable({'familyName': 'Aedros Sinais', 'styleName': 'Regular'})
fonte.setupOS2(sTypoAscender=900, sTypoDescender=-250, usWinAscent=900, usWinDescent=250)
fonte.setupPost()
fonte.font.flavor = 'woff2'
fonte.save(SAIDA)
print(SAIDA.name, SAIDA.stat().st_size, 'bytes')
