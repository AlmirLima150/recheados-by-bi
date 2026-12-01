# Trata os recortes dos bolos: apaga nomes, tira franja, corrige reflexo e alinha pela base.
# Uso: python recortar_bolos.py <pasta com rec/<bolo>.png gerados pelo rembg isnet-general-use> <pasta de saida webp>
import sys
from PIL import Image, ImageDraw, ImageFilter
import numpy as np
from scipy import ndimage
S, OUT = sys.argv[1], sys.argv[2]
CW, CH = 1000, 1200
rng = np.random.default_rng(7)

def limpa(a, min_comp=400):
    a = a.copy(); a[a <= 14] = 0
    lab, n = ndimage.label(a > 30)
    if n:
        sizes = ndimage.sum(a > 30, lab, range(1, n + 1))
        for i, sz in enumerate(sizes, 1):
            if sz < min_comp:
                a[lab == i] = 0
    # remove faint halos não ligados a nada sólido
    solid = ndimage.binary_dilation(a > 30, iterations=3)
    a[~solid] = 0
    return a

def placa_carros(rgba):
    x0, y0, x1, y1 = 296, 950, 736, 1068
    w, h = x1 - x0, y1 - y0
    t = np.linspace(0, 1, h)[:, None]
    top = np.array([178, 34, 44]); bot = np.array([118, 18, 30])
    grad = top * (1 - t[..., None]) + bot * t[..., None]
    grad = np.repeat(grad, w, axis=1)
    # brilho suave no terço de cima
    hl = np.exp(-((np.linspace(0, 1, h) - .22) ** 2) / .01)[:, None, None] * 28
    grad = grad + hl + rng.normal(0, 2.2, grad.shape)
    plate = Image.fromarray(np.clip(grad, 0, 255).astype('uint8'), 'RGB').filter(ImageFilter.GaussianBlur(.6))
    mask = Image.new('L', (w, h), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, w - 1, h - 1), radius=14, fill=255)
    border = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(border)
    d.rounded_rectangle((0, 0, w - 1, h - 1), radius=14, outline=(32, 22, 24, 255), width=6)
    d.rounded_rectangle((7, 7, w - 8, h - 8), radius=9, outline=(205, 210, 214, 200), width=2)
    rgba.paste(plate, (x0, y0), mask)
    a = np.array(rgba); a[y0:y1, x0:x1, 3] = np.maximum(a[y0:y1, x0:x1, 3], np.array(mask))
    rgba = Image.fromarray(a, 'RGBA')
    rgba.alpha_composite(border, (x0, y0))
    return rgba

def tira_franja(rgba):
    # puxa a cor das bordas semitransparentes para a cor do interior (tira halo do fundo)
    a = np.array(rgba).astype(float)
    al = a[..., 3]
    interior = al > 240
    if not interior.any(): return rgba
    idx = ndimage.distance_transform_edt(~interior, return_distances=False, return_indices=True)
    edge = (al > 0) & (al <= 240)
    for c in range(3):
        a[..., c][edge] = a[..., c][idx[0][edge], idx[1][edge]]
    # encolhe 1px
    al2 = ndimage.grey_erosion(al, size=(3, 3))
    a[..., 3] = (al + al2) / 2
    return Image.fromarray(a.clip(0, 255).astype('uint8'), 'RGBA')

def tira_magenta(rgba):
    # o ganache refletia o fundo magenta: leva esses tons para o marrom do chocolate
    rgb = rgba.convert('RGB'); a = np.array(rgba)
    hsv = np.array(rgb.convert('HSV')).astype(float)
    h = hsv[..., 0] * 360 / 255; s = hsv[..., 1] / 255
    peso = np.clip((s - .12) / .2, 0, 1) * ((h > 270) & (h < 359))
    linha = np.clip((np.arange(a.shape[0]) - 545) / 40, 0, 1)[:, None]  # só abaixo dos morangos
    peso = peso * linha
    peso = ndimage.gaussian_filter(peso, 2)
    hsv2 = hsv.copy()
    hsv2[..., 0] = 14 * 255 / 360
    hsv2[..., 1] = np.minimum(hsv[..., 1], 0.45 * 255)
    novo = np.array(Image.fromarray(hsv2.astype('uint8'), 'HSV').convert('RGB')).astype(float)
    mix = a[..., :3] * (1 - peso[..., None]) + novo * peso[..., None]
    a[..., :3] = mix.clip(0, 255).astype('uint8')
    return Image.fromarray(a, 'RGBA')

for nome in ['bolo-carros', 'bolo-chocolate-morangos', 'bolo-lacos', 'bolo-melancia', 'bolo-mickey', 'bolo-shrek']:
    im = Image.open(f'{S}/rec/{nome}.png').convert('RGBA')
    a = np.array(im)
    if nome == 'bolo-shrek':
        a[:212, :, 3] = 0
    a[..., 3] = limpa(a[..., 3])
    im = Image.fromarray(a, 'RGBA')
    im = tira_franja(im)
    if nome == 'bolo-carros':
        im = placa_carros(im)
    if nome == 'bolo-chocolate-morangos':
        im = tira_magenta(im)
    bb = im.getbbox(); im = im.crop(bb)
    w, h = im.size
    s = min(1.3, 820 / w, 1160 / h)
    im = im.resize((round(w * s), round(h * s)), Image.LANCZOS)
    tela = Image.new('RGBA', (CW, CH), (0, 0, 0, 0))
    tela.alpha_composite(im, ((CW - im.width) // 2, CH - im.height - 20))
    tela.save(f'{OUT}/{nome}.webp', 'WEBP', quality=86, method=6)
    print(nome, bb, im.size)
