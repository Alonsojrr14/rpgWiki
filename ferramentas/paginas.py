import json
from pathlib import Path

import pypdfium2 as pdfium

LIVROS = Path(__file__).resolve().parent.parent / 'assets/books'
LARGURA = 1100

for arquivo in sorted(LIVROS.glob('*.pdf')):
    pasta = LIVROS / arquivo.stem
    pasta.mkdir(exist_ok=True)
    for velho in pasta.iterdir():
        velho.unlink()
    pdf = pdfium.PdfDocument(arquivo)
    paginas = []
    for n, pagina in enumerate(pdf, 1):
        imagem = pagina.render(scale=LARGURA / pagina.get_width()).to_pil().convert('RGB')
        imagem.save(pasta / f'{n:02}.webp', quality=78, method=6)
        paginas.append({'largura': imagem.width, 'altura': imagem.height, 'texto': ' '.join(pagina.get_textpage().get_text_bounded().replace('\ufffe', '').split())})
    (pasta / 'paginas.json').write_text(json.dumps(paginas, ensure_ascii=False), encoding='utf8', newline='\n')
    print(arquivo.name, len(paginas), 'paginas', sum(f.stat().st_size for f in pasta.iterdir()) // 1024, 'KB', 'letras:', [len(p['texto']) for p in paginas])
