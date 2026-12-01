"""Gera os PDFs do cardápio em entregas/ a partir dos moldes em site/cardapio/ (veja MOLDES).

Uso (na pasta do projeto):  python ferramentas/gerar_cardapio_pdf.py

1. Sobe um servidor local temporário para a pasta site/. O sabores.js é um módulo ES,
   e o navegador não carrega módulos direto de file://.
2. Imprime cada molde com o Edge headless, com os links clicáveis.
3. Recomprime as fotos com o pymupdf para o arquivo ficar leve o bastante para mandar no WhatsApp.

Para mudar sabor, preço ou contato, edite site/js/sabores.js e rode de novo.
Precisa de internet para baixar as fontes do Google.
"""
import functools
import http.server
import pathlib
import socket
import subprocess
import sys
import tempfile
import threading

import pymupdf

RAIZ = pathlib.Path(__file__).resolve().parent.parent
SITE = RAIZ / 'site'
ENTREGAS = RAIZ / 'entregas'
# (molde em site/cardapio/, arquivo gerado em entregas/)
MOLDES = [
    ('pdf.html', 'cardapio-recheados-by-bi.pdf'),          # carrossel 4:5, uma página por destaque
    ('carta.html', 'cardapio-recheados-by-bi-carta.pdf'),  # carta tipográfica, proporção A4
    ('carta.html?fotos', 'cardapio-recheados-by-bi-carta-com-fotos.pdf'),  # a mesma carta, com fotos
]
EDGE = [
    pathlib.Path(r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'),
    pathlib.Path(r'C:\Program Files\Microsoft\Edge\Application\msedge.exe'),
]


def porta_livre():
    with socket.socket() as s:
        s.bind(('127.0.0.1', 0))
        return s.getsockname()[1]


def jpeg_nas_fotos(doc, qualidade=82):
    """O Edge grava as fotos sem perda (FlateDecode). Troca a cor de cada foto por JPEG e mantém
    a máscara de transparência (SMask) como está. Não usa doc.rewrite_images, que no PyMuPDF 1.28
    apaga os padrões dos degradês de fundo."""
    for xref in range(1, doc.xref_length()):
        if doc.xref_get_key(xref, 'Subtype')[1] != '/Image':
            continue
        if doc.xref_get_key(xref, 'Filter')[1] != '/FlateDecode':
            continue
        pix = pymupdf.Pixmap(doc, xref)
        if pix.n != 3 or pix.width * pix.height < 40_000:  # só fotos RGB; logo e máscaras ficam
            continue
        doc.update_stream(xref, pix.tobytes('jpeg', jpg_quality=qualidade), compress=False)
        doc.xref_set_key(xref, 'Filter', '/DCTDecode')
        doc.xref_set_key(xref, 'DecodeParms', 'null')
        doc.xref_set_key(xref, 'ColorSpace', '/DeviceRGB')
        doc.xref_set_key(xref, 'BitsPerComponent', '8')


def main():
    edge = next((p for p in EDGE if p.exists()), None)
    if not edge:
        sys.exit('Não achei o Microsoft Edge instalado.')

    porta = porta_livre()
    class Silencioso(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a):
            pass

    Handler = functools.partial(Silencioso, directory=str(SITE))
    servidor = http.server.ThreadingHTTPServer(('127.0.0.1', porta), Handler)
    threading.Thread(target=servidor.serve_forever, daemon=True).start()

    pasta = pathlib.Path(tempfile.mkdtemp())
    try:
        with tempfile.TemporaryDirectory() as perfil:
            for i, (molde, _) in enumerate(MOLDES):
                subprocess.run([
                    str(edge), '--headless=new', '--disable-gpu', '--no-pdf-header-footer',
                    '--run-all-compositor-stages-before-draw', '--virtual-time-budget=20000',
                    f'--user-data-dir={perfil}', f'--print-to-pdf={pasta / f"{i}.pdf"}',
                    f'http://127.0.0.1:{porta}/cardapio/{molde}',
                ], check=True, capture_output=True, timeout=120)
    finally:
        servidor.shutdown()

    ENTREGAS.mkdir(exist_ok=True)
    for i, (_, nome) in enumerate(MOLDES):
        doc = pymupdf.open(pasta / f'{i}.pdf')
        jpeg_nas_fotos(doc)
        saida = ENTREGAS / nome
        doc.save(saida, deflate=True)
        print(f'{saida.relative_to(RAIZ)}: {doc.page_count} páginas, {saida.stat().st_size / 1e6:.1f} MB')

if __name__ == '__main__':
    main()
