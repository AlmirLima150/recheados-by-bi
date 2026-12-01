"""Atualiza o site e o PDF a partir da planilha "Produtos do cardápio" (Google Drive).

Uso, na pasta do projeto:
    python ferramentas/sincronizar_cardapio.py              lê a planilha, trata as fotos, gera site/js/catalogo.js e o PDF
    python ferramentas/sincronizar_cardapio.py --verificar  só lê e mostra o relatório, sem mudar nada
    python ferramentas/sincronizar_cardapio.py --csv arq.csv  usa um CSV local em vez da planilha online
    python ferramentas/sincronizar_cardapio.py --sem-pdf    não gera o PDF

Colunas da planilha (a ordem não importa, os nomes sim):
    id         identificador fixo (ex.: tortinha-limao). Em branco, o script cria a partir do nome.
               Depois de criado, não mude: é ele que liga o produto à foto e às cores.
    mostrar    sim | não | só no site   (em branco = sim)
    destaque   sim = ganha página própria no PDF e entra no carrossel do site (só docinhos)
    categoria  texto livre; a ordem das categorias segue a primeira vez que aparecem
               (categoria com "bolo" no nome vai para a parte de encomendas)
    nome, descrição, preço (em branco = não aparece), etiqueta (opcional, ex.: Aniversário)
    foto       link do arquivo no Google Drive (pasta Fotos) ou nome de um arquivo em fotos-cardapio/
               Em branco = usa a foto que o produto já tem.

Se a planilha não puder ser lida, vier com o cabeçalho errado ou quase vazia, o script para
sem mudar nada no site nem no PDF.
"""
import argparse
import colorsys
import csv
import datetime
import hashlib
import io
import json
import pathlib
import re
import sys
import unicodedata
import urllib.request

from PIL import Image, ImageOps

try:  # fotos HEIC do iPhone (pip install pillow-heif); sem isso, use JPEG
    import pillow_heif
    pillow_heif.register_heif_opener()
except ImportError:
    pass

RAIZ = pathlib.Path(__file__).resolve().parent.parent
DADOS = RAIZ / 'dados'
SITE = RAIZ / 'site'
FOTOS_LOCAIS = RAIZ / 'fotos-cardapio'
CATALOGO_JS = SITE / 'js' / 'catalogo.js'
CACHE_FOTOS = DADOS / 'fotos.json'
COLUNAS = ['id', 'mostrar', 'destaque', 'categoria', 'nome', 'descrição', 'preço', 'etiqueta', 'foto']
MINIMO_NO_CARDAPIO = 3

avisos = []


def avisar(msg):
    avisos.append(msg)


# ---------------------------------------------------------------- texto

def norm(t):
    t = unicodedata.normalize('NFKD', str(t or '')).encode('ascii', 'ignore').decode()
    return re.sub(r'\s+', ' ', t).strip().lower()


def slug(t):
    return re.sub(r'[^a-z0-9]+', '-', norm(t)).strip('-') or 'produto'


def sim(v):
    return norm(v) in {'sim', 's', 'x', 'yes', 'y', '1', 'true', 'verdadeiro', 'v'}


def mostrar_de(v, linha):
    n = norm(v)
    if n in {'', 'sim', 's', 'x', '1', 'true', 'verdadeiro'}:
        return 'sim'
    if n in {'nao', 'n', '0', 'false', 'falso', 'oculto', 'esconder'}:
        return 'nao'
    if 'site' in n:
        return 'site'
    avisar(f'linha {linha}: "mostrar" = "{v}" não reconhecido; tratei como "sim".')
    return 'sim'


def preco_de(v):
    t = str(v or '').strip().replace('R$', '').strip()
    if not t:
        return ''
    m = re.fullmatch(r'(\d+)(?:[.,](\d{1,2}))?', t)
    if m:  # 12 -> 12,00 ; 12.5 -> 12,50 (a planilha em pt-BR às vezes transforma 12,00 em 12)
        return f'{m.group(1)},{(m.group(2) or "").ljust(2, "0")}'
    return t


# ---------------------------------------------------------------- planilha

def baixar(url, tipo_esperado):
    req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (cardapio-sync)'})
    with urllib.request.urlopen(req, timeout=60) as r:
        tipo = r.headers.get('Content-Type', '')
        dados = r.read()
    if tipo_esperado not in tipo:
        raise RuntimeError(f'resposta {tipo or "sem tipo"} em vez de {tipo_esperado}')
    return dados


def ler_planilha(caminho_csv):
    if caminho_csv:
        return pathlib.Path(caminho_csv).read_text(encoding='utf-8-sig')
    cfg = json.loads((DADOS / 'config.json').read_text(encoding='utf-8'))
    url = f'https://docs.google.com/spreadsheets/d/{cfg["planilha_id"]}/export?format=csv'
    if cfg.get('aba_gid'):  # vazio = primeira aba da planilha
        url += f'&gid={cfg["aba_gid"]}'
    try:
        return baixar(url, 'text/csv').decode('utf-8-sig')
    except Exception as e:
        sys.exit(f'Não consegui ler a planilha ({e}).\n'
                 'Confira se ela está compartilhada como "Qualquer pessoa com o link: leitor". Nada foi alterado.')


def interpretar(texto):
    linhas = list(csv.reader(io.StringIO(texto)))
    if not linhas:
        sys.exit('A planilha veio vazia. Nada foi alterado.')
    cab = [norm(c) for c in linhas[0]]
    faltando = [c for c in COLUNAS if norm(c) not in cab]
    if faltando:
        sys.exit(f'Isso não parece a planilha do cardápio: faltam as colunas {", ".join(faltando)}. Nada foi alterado.')
    pos = {c: cab.index(norm(c)) for c in COLUNAS}

    produtos, ids = [], set()
    for n, linha in enumerate(linhas[1:], start=2):
        val = lambda c: (linha[pos[c]] if pos[c] < len(linha) else '').strip()
        if not val('nome'):
            if any(x.strip() for x in linha):
                avisar(f'linha {n}: sem nome, ignorei.')
            continue
        pid = slug(val('id')) if val('id') else ''
        if not pid:
            pid = slug(val('nome'))
            avisar(f'linha {n} ({val("nome")}): sem id; usei "{pid}". Copie esse id para a planilha.')
        base, k = pid, 2
        while pid in ids:
            pid = f'{base}-{k}'
            k += 1
        if pid != base:
            avisar(f'linha {n}: id "{base}" repetido; usei "{pid}".')
        ids.add(pid)
        categoria = val('categoria') or 'Outros'
        if not val('categoria'):
            avisar(f'linha {n} ({val("nome")}): sem categoria; foi para "Outros".')
        produtos.append({
            'id': pid,
            'mostrar': mostrar_de(val('mostrar'), n),
            'destaque': sim(val('destaque')),
            'bolo': 'bolo' in norm(categoria),
            'categoria': categoria,
            'nome': val('nome'),
            'descricao': val('descrição'),
            'preco': preco_de(val('preço')),
            'etiqueta': val('etiqueta'),
            '_foto': val('foto'),
            '_linha': n,
        })
    return produtos


# ---------------------------------------------------------------- fotos

def destino(p):
    if p['bolo']:
        return SITE / 'img' / 'bolos' / 'recortes' / f'{p["id"]}.webp'
    return SITE / 'img' / 'doces' / f'{p["id"]}.png'


def id_drive(fonte):
    m = re.search(r'/d/([\w-]{20,})', fonte) or re.search(r'[?&]id=([\w-]{20,})', fonte)
    return m.group(1) if m else None


def obter_bytes(fonte):
    if fonte.startswith('http'):
        fid = id_drive(fonte)
        if not fid:
            raise RuntimeError('o link não é de um arquivo do Google Drive')
        return baixar(f'https://drive.google.com/uc?export=download&id={fid}', 'image/')
    arq = FOTOS_LOCAIS / fonte
    if not arq.exists():
        raise RuntimeError(f'não achei {arq.relative_to(RAIZ)}')
    return arq.read_bytes()


_sessao = None


def recortar(img):
    """Tira o fundo, a não ser que a foto já venha recortada (PNG/WebP com transparência)."""
    global _sessao
    alfa = img.getchannel('A')
    transparentes = sum(alfa.histogram()[:250]) / (img.width * img.height)
    if transparentes > 0.05:
        return img
    from rembg import new_session, remove
    _sessao = _sessao or new_session('isnet-general-use')
    return remove(img, session=_sessao)


def processar_foto(p, bruto):
    img = ImageOps.exif_transpose(Image.open(io.BytesIO(bruto))).convert('RGBA')
    img.thumbnail((1600, 1600))
    img = recortar(img)
    caixa = img.getchannel('A').point(lambda a: 255 if a > 8 else 0).getbbox()
    if not caixa:
        raise RuntimeError('o recorte ficou vazio')
    img = img.crop(caixa)
    dest = destino(p)
    dest.parent.mkdir(parents=True, exist_ok=True)
    if p['bolo']:  # mesmo formato dos bolos atuais: 1000x1200, apoiado no chão
        img.thumbnail((960, 1160), Image.LANCZOS)
        tela = Image.new('RGBA', (1000, 1200), (0, 0, 0, 0))
        tela.alpha_composite(img, ((1000 - img.width) // 2, 1200 - img.height - 20))
        tela.save(dest, 'WEBP', quality=88, method=6)
    else:
        img.thumbnail((800, 800), Image.LANCZOS)
        img.save(dest, 'PNG', optimize=True)
    return dest


def tratar_fotos(produtos, gravar):
    cache = json.loads(CACHE_FOTOS.read_text(encoding='utf-8')) if CACHE_FOTOS.exists() else {}
    novas = []
    for p in produtos:
        dest, fonte = destino(p), p['_foto']
        chave = hashlib.sha1(fonte.encode()).hexdigest()[:12] if fonte else ''
        if fonte and not (cache.get(p['id']) == chave and dest.exists()):
            if not gravar:
                avisar(f'{p["nome"]}: foto nova para tratar ({fonte[:60]}).')
            else:
                try:
                    processar_foto(p, obter_bytes(fonte))
                    cache[p['id']] = chave
                    novas.append((p['nome'], dest))
                except Exception as e:
                    avisar(f'{p["nome"]}: não consegui usar a foto ({e}).'
                           + (' Fiquei com a foto antiga.' if dest.exists() else ''))
        p['foto'] = dest.exists()
        if not p['foto'] and p['mostrar'] != 'nao':
            avisar(f'{p["nome"]}: sem foto. No cardápio aparece um quadrado colorido; no site fica de fora.')
    if gravar:
        CACHE_FOTOS.write_text(json.dumps(cache, indent=2), encoding='utf-8')
    return novas


# ---------------------------------------------------------------- cores

def luminancia(rgb):
    def c(v):
        v /= 255
        return v / 12.92 if v <= 0.03928 else ((v + 0.055) / 1.055) ** 2.4
    r, g, b = (c(x) for x in rgb)
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def contraste(a, b):
    la, lb = sorted((luminancia(a), luminancia(b)), reverse=True)
    return (la + 0.05) / (lb + 0.05)


def hexa(rgb):
    return '#' + ''.join(f'{round(v):02X}' for v in rgb)


def hls(h, l, s):
    return tuple(v * 255 for v in colorsys.hls_to_rgb(h, l, s))


def cores_da_foto(arquivo, semente):
    """Fundo pastel, brilho e tinta a partir da cor média da foto (ou do id, sem foto)."""
    if arquivo and arquivo.exists():
        img = Image.open(arquivo).convert('RGBA')
        img.thumbnail((80, 80))
        d = img.tobytes()
        px = [d[i:i + 3] for i in range(0, len(d), 4) if d[i + 3] > 200]
        r, g, b = (sum(c[i] for c in px) / len(px) for i in range(3)) if px else (210, 13, 154)
        h, _, s = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
    else:
        h, s = (int(hashlib.sha1(semente.encode()).hexdigest()[:4], 16) % 360) / 360, 0.5
    s = max(0.35, min(s, 0.7))
    fundo = hls(h, 0.93, s * 0.8)
    brilho = hls(h, 0.78, s)
    l = 0.28
    tinta = hls(h, l, s)
    while contraste(tinta, fundo) < 4.5 and l > 0.08:
        l -= 0.03
        tinta = hls(h, l, s)
    return hexa(fundo), hexa(brilho), hexa(tinta)


# ---------------------------------------------------------------- saída

def montar(produtos):
    ajustes = json.loads((DADOS / 'ajustes.json').read_text(encoding='utf-8'))['produtos']
    saida = []
    for p in produtos:
        if p['mostrar'] == 'nao':
            continue
        aj = ajustes.get(p['id'], {})
        fundo, brilho, tinta = (aj['fundo'], aj['brilho'], aj['tinta']) if 'fundo' in aj else \
            cores_da_foto(destino(p) if p['foto'] else None, p['id'])
        saida.append({
            'id': p['id'], 'mostrar': p['mostrar'], 'destaque': p['destaque'] and not p['bolo'], 'bolo': p['bolo'],
            'categoria': p['categoria'], 'nome': p['nome'], 'descricao': p['descricao'], 'preco': p['preco'],
            'etiqueta': p['etiqueta'], 'foto': p['foto'],
            'rotulo': aj.get('rotulo') or f'{p["categoria"]} de {p["nome"]}',
            'alt': aj.get('alt') or f'{p["categoria"]}: {p["nome"]}. {p["descricao"]}',
            'fundo': fundo, 'brilho': brilho, 'tinta': tinta,
            'ingrediente': aj.get('ingrediente', ''),
        })
    return saida


def gravar_catalogo(itens):
    agora = datetime.datetime.now().strftime('%Y-%m-%d %H:%M')
    corpo = ',\n'.join('  ' + json.dumps(i, ensure_ascii=False) for i in itens)
    js = ('// GERADO por ferramentas/sincronizar_cardapio.py a partir da planilha "Produtos do cardápio".\n'
          '// Não edite à mão: mude a planilha e rode o comando de novo.\n'
          f"export const ATUALIZADO = '{agora}';\n"
          f'export const PRODUTOS = [\n{corpo},\n];\n')
    tmp = CATALOGO_JS.with_suffix('.tmp')
    tmp.write_text(js, encoding='utf-8', newline='\n')
    tmp.replace(CATALOGO_JS)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--csv', help='usar um CSV local em vez da planilha online')
    ap.add_argument('--verificar', action='store_true', help='só ler e mostrar o relatório')
    ap.add_argument('--sem-pdf', action='store_true', help='não gerar o PDF')
    ap.add_argument('--forcar', action='store_true', help='publicar mesmo com poucos produtos')
    a = ap.parse_args()
    sys.stdout.reconfigure(encoding='utf-8')
    sys.stderr.reconfigure(encoding='utf-8')

    texto = ler_planilha(a.csv)
    produtos = interpretar(texto)
    no_cardapio = [p for p in produtos if p['mostrar'] == 'sim']
    if len(no_cardapio) < MINIMO_NO_CARDAPIO and not a.forcar:
        sys.exit(f'A planilha tem só {len(no_cardapio)} produto(s) marcados para o cardápio. '
                 'Parece que linhas foram apagadas sem querer, então não mudei nada. Use --forcar se for isso mesmo.')

    gravar = not a.verificar
    novas = tratar_fotos(produtos, gravar)
    itens = montar(produtos)

    cats = list(dict.fromkeys(p['categoria'] for p in no_cardapio))
    print(f'Planilha: {len(produtos)} produtos · {len(no_cardapio)} no cardápio · '
          f'{sum(p["mostrar"] == "site" for p in produtos)} só no site · {sum(p["mostrar"] == "nao" for p in produtos)} ocultos')
    print(f'Categorias: {", ".join(cats)}')
    print(f'Destaques: {", ".join(i["nome"] for i in itens if i["destaque"]) or "nenhum"}')
    if avisos:
        print('\nAvisos:')
        for m in avisos:
            print(f'  - {m}')
    if not gravar:
        print('\n(--verificar: nada foi alterado)')
        return

    gravar_catalogo(itens)
    (DADOS / 'ultima-planilha.csv').write_text(texto, encoding='utf-8')
    print(f'\nAtualizei {CATALOGO_JS.relative_to(RAIZ)}.')
    # nova versão nos links de CSS/JS: o catálogo novo chega aos celulares sem esperar o cache de 4 h
    sys.path.insert(0, str(pathlib.Path(__file__).parent))
    import versao
    versao.carimbar()
    if novas:
        print('\nFotos novas. Confira antes de publicar (recorte bom, sem nomes de crianças):')
        for nome, dest in novas:
            print(f'  - {nome}: {dest.relative_to(RAIZ)}')
    if not a.sem_pdf:
        sys.path.insert(0, str(pathlib.Path(__file__).parent))
        import gerar_cardapio_pdf
        gerar_cardapio_pdf.main()


if __name__ == '__main__':
    main()
