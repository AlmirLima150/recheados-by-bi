"""Troca a versão (?v=...) de todos os CSS e JS do site, para furar o cache do Cloudflare.

O Cloudflare guarda .css, .js e imagens por 4 h, mas não guarda o HTML. Cada link de CSS/JS
(e cada import entre módulos) carrega um ?v=...; trocando esse valor, o endereço muda e todo
mundo baixa a versão nova na hora.

Uso (na pasta do projeto):
    python ferramentas/versao.py            carimba uma versão nova (data e hora de agora)
    python ferramentas/versao.py --checar   só mostra links locais de CSS/JS que estão sem ?v=

Rode depois de mudar qualquer CSS ou JS do site, antes do commit. O sincronizar_cardapio.py
já chama isto sozinho. As fotos dos produtos usam a data da planilha (ATUALIZADO, em
catalogo.js) e mudam junto com cada sincronização.
"""
import argparse
import datetime
import pathlib
import re
import sys

RAIZ = pathlib.Path(__file__).resolve().parent.parent
SITE = RAIZ / 'site'
IGNORAR = {'vendor'}

# ".css?v=..." ou ".js?v=..." dentro de href, src ou import
COM_VERSAO = re.compile(r'(\.(?:css|js))\?v=[\w.-]+')
# links locais sem versão: href="x.css", src="x.js", from './x.js', from '../js/x.js'
SEM_VERSAO = re.compile(r'''(?:href|src)="(?!https?:|//|vendor/)[^"?]+\.(?:css|js)"|from\s+['"]\.{1,2}/[^'"?]+\.js['"]''')
# (vendor/ fica de fora: bibliotecas de terceiros com versão fixa, não mudam)


def arquivos():
    for p in sorted(SITE.rglob('*')):
        if p.suffix in ('.html', '.js') and p.is_file() and not IGNORAR & set(p.relative_to(SITE).parts):
            yield p


def checar():
    faltando = []
    for p in arquivos():
        for n, linha in enumerate(p.read_text(encoding='utf-8').splitlines(), 1):
            if SEM_VERSAO.search(linha):
                faltando.append(f'{p.relative_to(RAIZ)}:{n}: {linha.strip()}')
    return faltando


def carimbar(versao=None):
    versao = versao or datetime.datetime.now().strftime('%Y%m%d-%H%M')
    mudados = []
    for p in arquivos():
        texto = p.read_text(encoding='utf-8')
        novo = COM_VERSAO.sub(lambda m: f'{m.group(1)}?v={versao}', texto)
        if novo != texto:
            p.write_text(novo, encoding='utf-8', newline='')
            mudados.append(p)
    print(f'Versão dos CSS/JS: {versao} ({len(mudados)} arquivos)')
    for linha in checar():
        print(f'  aviso, link sem ?v= (não fura o cache): {linha}')
    return versao


def main():
    sys.stdout.reconfigure(encoding='utf-8')
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--checar', action='store_true', help='só listar links locais sem ?v=')
    a = ap.parse_args()
    if a.checar:
        faltando = checar()
        print('\n'.join(faltando) if faltando else 'Todos os links locais de CSS/JS têm ?v=.')
        sys.exit(1 if faltando else 0)
    carimbar()


if __name__ == '__main__':
    main()
