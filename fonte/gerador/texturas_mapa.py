# desenha as texturas do mapa numa imagem só (interface/img/paredes.webp): 12 quadros de 512, um embaixo do outro, e os grafites (interface/img/grafite.webp). uso: python3 gerador/texturas_mapa.py
# cinza multiplica a cor da peça (128 = igual); colorido (tijolo aparecendo, ferrugem, musgo) entra por cima com a cor dele. Todas emendam nos quatro lados
import numpy as np, os
from PIL import Image, ImageDraw, ImageFont, ImageFilter
N = 512; raiz = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); R = np.random.default_rng(5)
Y, X = np.mgrid[0:N, 0:N] / N
def ruido(f, fy=None, seed=0):  # ruído macio que emenda, de 0 a 1
    fy = fy or f; r = np.random.default_rng(seed * 977 + f * 31 + fy); g = r.random((fy, f)); u = X * f; v = Y * fy; i = u.astype(int); j = v.astype(int); a = u - i; b = v - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b)
    q = lambda k, l: g[l % fy, k % f]; return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b
def nuvem(f, n=4, seed=0):
    s = t = 0; p = 1
    for k in range(n): s = s + ruido(f * 2 ** k, seed=seed + k) * p; t += p; p *= .5
    return s / t
def degrau(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
cinza = lambda g: np.repeat(np.clip(g, 0, 1)[..., None], 3, 2)
def mistura(a, b, m): return a * (1 - m[..., None]) + b * m[..., None]
def tijolos(nx, ny, seed, junta=.07):  # nx fiadas de lado, ny de altura: número de cada tijolo, massa entre eles, relevo
    v = Y * ny; k = v.astype(int); u = X * nx + .5 * (k % 2); i = u.astype(int) % nx; g = np.random.default_rng(seed).random((ny, nx, 3)); fu = u % 1; fv = v % 1; e = .012 * (nuvem(16, 2, seed) - .5)
    jx = junta * ny / nx * .5 if False else junta * .5; m = np.maximum(1 - degrau(jx * .5, jx, np.minimum(fu, 1 - fu) + e), 1 - degrau(junta, junta * 1.9, np.minimum(fv, 1 - fv) + e)); luz = degrau(.0, .16, 1 - fv) * .5 + .5 - .0; borda = (fv < .22) * .10 - (fv > .80) * .16
    return g[k, i], m, borda
def rachas(n, seed):  # rachaduras finas
    im = Image.new('L', (N * 3, N * 3)); d = ImageDraw.Draw(im); r = np.random.default_rng(seed)
    for _ in range(n):
        x, y = r.random(2) * N; a = r.random() * 6.28; P = [(x, y)]
        for _ in range(r.integers(8, 20)): a += r.normal(0, .55); x += np.cos(a) * 11; y += np.sin(a) * 11; P.append((x, y))
        for q in range(-1, 2):
            for w in range(-1, 2): d.line([(a + (q + 1) * N, b + (w + 1) * N) for a, b in P], fill=255, width=2)
    return np.asarray(im.filter(ImageFilter.GaussianBlur(.6)).crop((N, N, 2 * N, 2 * N))) / 255
def liso(): return cinza(.485 + .035 * nuvem(6, 4, 1))
def tabua():
    n = 10; v = Y * n; k = v.astype(int); r = np.random.default_rng(3); g = r.random((n, 2)); u = (X + g[k, 0]) % 1; meia = (u * 2).astype(int); t = r.random((n, 2))[k, meia]; fv = v % 1; fu = (u * 2) % 1
    fio = ruido(6, 128, 4) * .6 + ruido(12, 256, 5) * .4; onda = .5 + .5 * np.sin((v * 9 + 4 * ruido(5, 20, 6)) * 2.2); c = .40 + .13 * t + .10 * (fio - .5) + .035 * onda
    c = c * (1 - .55 * (1 - degrau(.02, .07, np.minimum(fv, 1 - fv)))) * (1 - .55 * (1 - degrau(.004, .012, np.minimum(fu, 1 - fu)))) + .05 * (fv < .16) * (fv > .06)
    for q in (.035, .965):
        for w in (.27, .73): c = np.where(((fu - q) * N / 2) ** 2 + ((fv - w) * N / n) ** 2 < 5, .20, c)  # pregos
    for _ in range(9):  # nós da madeira
        x, y = r.random() * N, (r.integers(0, n) + .5) * N / n; dx = (X * N - x + N / 2) % N - N / 2; dy = Y * N - y; d = np.sqrt((dx / 1.9) ** 2 + dy ** 2); c = np.where(d < 9, c * (.70 + .25 * (np.sin(d * 1.5) * .5 + .5)), c)
    return cinza(c)
def reboco():
    p = .47 + .07 * nuvem(5, 5, 11) + .03 * (ruido(90, seed=12) - .5); p = p - .035 * degrau(.55, .8, nuvem(3, 3, 13)); p *= 1 - .30 * rachas(5, 14); c = cinza(p); g, m, b = tijolos(16, 32, 15); n = nuvem(3, 5, 17); buraco = degrau(.628, .640, n); perto = degrau(.605, .628, n) * (1 - buraco)
    t = np.array([.72, .36, .24]) * (.80 + .34 * g[..., :1]) + np.array([.10, .05, .0]) * (g[..., 1:2] - .5); t = t * (1 + b[..., None]) * (.93 + .14 * nuvem(40, 2, 18)[..., None]); massa = np.array([.66, .55, .44]) * (.92 + .16 * nuvem(50, 2, 19)[..., None]); t = mistura(t, massa, m)
    borda = degrau(.640, .655, n); t = t * (.62 + .38 * borda[..., None])  # sombra do reboco na beirada do buraco
    c = c * (1 + .12 * perto[..., None]); return mistura(c, t, buraco)
def tijolo(): g, m, b = tijolos(8, 16, 21, .08); c = (.38 + .19 * g[..., 0]) * (1 + b) * (.90 + .20 * nuvem(24, 3, 22)); c = np.where(nuvem(20, 3, 23) > .70, c * .80, c); return cinza(c * (1 - m) + (.62 + .07 * ruido(80, seed=24)) * m)
def onda():
    s = .5 + .5 * np.sin(X * 10 * 2 * np.pi); c = .37 + .17 * s + .03 * (nuvem(5, 4, 31) - .5); r = nuvem(4, 4, 32) * .5 + ruido(40, 3, 33) * .5; f = degrau(.64, .70, r); c = cinza(c * (1 - .10 * degrau(.5, .7, ruido(60, 2, 34)))); return mistura(c, np.array([.56, .25, .08]) * (.62 + .5 * s[..., None]) * (.85 + .3 * ruido(60, seed=35)[..., None]), f)
def telha():
    n = 8; v = Y * n; k = v.astype(int); u = X * n + .5 * (k % 2); i = u.astype(int) % n; t = np.random.default_rng(41).random((n, n))[k, i]; fu = u % 1; fv = v % 1; c = (.38 + .14 * t) * (.84 + .22 * np.sin(fu * np.pi)) * (.92 + .16 * nuvem(24, 3, 42)); ponta = .80 - .26 * (1 - (fu * 2 - 1) ** 2) * 0 + .12 * (1 - (fu * 2 - 1) ** 2) * -1 + .06
    c = c * (1 - .50 * degrau(ponta + .02, ponta + .05, fv) * (1 - .7 * degrau(ponta + .05, 1.0, fv))); c *= 1 - .4 * (1 - degrau(.02, .06, np.minimum(fu, 1 - fu))); c = cinza(c); return mistura(c, np.array([.33, .42, .20]) * (.8 + .4 * nuvem(40, 2, 43)[..., None]), .75 * degrau(.66, .74, nuvem(5, 4, 44)))
def cimento(): c = .46 + .09 * nuvem(4, 5, 51) - .035 + .04 * (ruido(128, seed=52) - .5); c *= 1 - .38 * rachas(7, 53); c -= .05 * degrau(.60, .72, nuvem(4, 4, 54)); return cinza(c)
def pedra(): a = nuvem(5, 5, 61); c = .36 + .24 * a - .14 * degrau(.47, .50, a) * (1 - degrau(.50, .56, a)) + .05 * (ruido(100, seed=62) - .5); c = cinza(c); return mistura(c, np.array([.40, .47, .24]) * (.75 + .5 * ruido(60, seed=63)[..., None]), .7 * degrau(.64, .74, nuvem(4, 4, 64)))
def folha():  # folhinhas umas em cima das outras
    im = Image.new('L', (N, N), 74); d = ImageDraw.Draw(im); r = np.random.default_rng(71)
    for k in range(2600):
        x, y = r.random(2) * N; a = r.random() * 6.28; l = r.uniform(9, 17); w = l * .42; c = int(70 + 105 * (k / 2600) ** .9 * r.uniform(.6, 1.0)); ca, sa = np.cos(a), np.sin(a)
        for ox in (-N, 0, N):
            for oy in (-N, 0, N):
                if not (-20 < x + ox < N + 20 and -20 < y + oy < N + 20): continue
                P = [(x + ox + ca * p * l - sa * q * w, y + oy + sa * p * l + ca * q * w) for p, q in ((-1, 0), (-.3, .9), (.4, .75), (1, 0), (.4, -.75), (-.3, -.9))]; d.polygon(P, fill=c); d.line([P[0], P[3]], fill=int(c * .82), width=1)
    return cinza(np.asarray(im) / 255 * (.90 + .20 * nuvem(4, 3, 72)))
def grama():
    im = Image.new('L', (N, N), 108); d = ImageDraw.Draw(im); r = np.random.default_rng(81)
    for k in range(9000):
        x, y = r.random(2) * N; a = r.normal(-1.57, .5); l = r.uniform(7, 16); c = int(86 + 84 * r.random() * (.4 + .6 * k / 9000))
        for ox in (-N, 0, N):
            for oy in (-N, 0, N):
                if -20 < x + ox < N + 20 and -20 < y + oy < N + 20: d.line([(x + ox, y + oy), (x + ox + np.cos(a) * l, y + oy + np.sin(a) * l)], fill=c, width=2)
    return cinza(np.asarray(im.filter(ImageFilter.GaussianBlur(.5))) / 255 * (.88 + .24 * nuvem(4, 4, 82)))
def terra():
    c = .43 + .14 * nuvem(6, 5, 91) - .0 + .05 * (ruido(128, seed=92) - .5); im = Image.new('L', (N, N), 0); d = ImageDraw.Draw(im); r = np.random.default_rng(93)
    for _ in range(420): x, y = r.random(2) * (N - 12) + 6; s = r.uniform(1, 3.6) * r.random() + 1; d.ellipse((x - s, y - s * .8 + 1, x + s, y + s * .8 + 1), fill=70); d.ellipse((x - s, y - s * .8, x + s, y + s * .8), fill=int(r.uniform(150, 230)))
    p = np.asarray(im) / 255; return cinza(np.where(p > .4, .36 + .32 * p * .9, np.where(p > .1, c * .78, c)))
def casca(): f = ruido(14, 5, 95) * .5 + ruido(28, 9, 96) * .35 + ruido(60, 20, 97) * .15; v = np.abs(f - .5); return cinza(.50 - .26 * (1 - degrau(.0, .055, v)) + .12 * (ruido(90, 24, 98) - .5) + .05 * nuvem(6, 3, 99))
Q = [liso, tabua, reboco, tijolo, onda, telha, cimento, pedra, folha, grama, terra, casca]
tira = np.concatenate([f()[::-1] for f in Q])  # de cabeça para baixo: na placa de vídeo a linha 0 é a de baixo
Image.fromarray((np.clip(tira, 0, 1) * 255).astype(np.uint8)).save(raiz + '/interface/img/paredes.webp', quality=84, method=6)
# ---------- grafites, 4 por 2, 256 cada: letras gordas com contorno, respingo e tinta escorrendo. Tudo desenho nosso ----------
E = 2; W = 256 * E; F = '/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf'; folhaG = Image.new('RGBA', (W * 4, W * 2))
def escreve(txt, c1, c2, tam, giro=0, fundo=None, seed=1):
    r = np.random.default_rng(seed); im = Image.new('RGBA', (W, W)); d = ImageDraw.Draw(im); f = ImageFont.truetype(F, tam * E); larg = [d.textlength(q, font=f) * .86 for q in txt]; x = (W - sum(larg)) / 2; 
    if fundo:
        for _ in range(16): a, b, s = W / 2 + r.normal(0, W * .17), W / 2 + r.normal(0, W * .07), r.uniform(.09, .17) * W; d.ellipse((a - s, b - s * .8, a + s, b + s * .8), fill=fundo + (235,))
    pos = []
    for q, l in zip(txt, larg): pos.append((x + l / 2, W / 2 + r.uniform(-.03, .03) * W, r.uniform(-9, 9), q)); x += l
    for esp, cor in ((13, (250, 250, 245, 255)), (9, (24, 22, 34, 255)), (0, None)):
        for px, py, g, q in pos:
            t = Image.new('RGBA', (W, W)); e = ImageDraw.Draw(t)
            if cor: e.text((W / 2, W / 2), q, font=f, anchor='mm', fill=cor, stroke_width=esp * E, stroke_fill=cor)
            else:
                m = Image.new('L', (W, W)); ImageDraw.Draw(m).text((W / 2, W / 2), q, font=f, anchor='mm', fill=255, stroke_width=3 * E, stroke_fill=255); k = np.linspace(0, 1, W)[:, None, None]; k = np.clip((k - .5) * W / (tam * E) + .5, 0, 1); g2 = np.broadcast_to(np.array(c1) * (1 - k) + np.array(c2) * k, (W, W, 3)).astype(np.uint8); t = Image.fromarray(g2.copy()).convert('RGBA'); t.putalpha(m); e = ImageDraw.Draw(t); 
            t = t.rotate(g); im.alpha_composite(t, (int(px - W / 2) if px >= W / 2 else 0, 0), (0 if px >= W / 2 else int(W / 2 - px), 0)) if False else im.alpha_composite(_move(t, px - W / 2, py - W / 2))
    d = ImageDraw.Draw(im)
    for _ in range(7): a = r.uniform(.16, .84) * W; y0 = W * .5 + tam * E * .30; h = r.uniform(.05, .20) * W; d.line([(a, y0), (a, y0 + h)], fill=tuple(c2) + (255,), width=3 * E); d.ellipse((a - 2.6 * E, y0 + h - 2.6 * E, a + 2.6 * E, y0 + h + 2.6 * E), fill=tuple(c2) + (255,))
    for _ in range(26): a, b, s = r.uniform(.05, .95) * W, W / 2 + r.normal(0, .2) * W, r.uniform(.6, 2.6) * E; d.ellipse((a - s, b - s, a + s, b + s), fill=tuple(c1) + (255,))
    return im.rotate(giro)
def _move(t, dx, dy): o = Image.new('RGBA', t.size); o.paste(t, (int(dx), int(dy))); return o
def forma(P, cor, borda=(24, 22, 34), extra=None):
    im = Image.new('RGBA', (W, W)); d = ImageDraw.Draw(im); Q2 = [(x * W, y * W) for x, y in P]; d.line(Q2 + Q2[:2], fill=(250, 250, 245, 255), width=26 * E, joint='curve'); d.line(Q2 + Q2[:2], fill=borda + (255,), width=17 * E, joint='curve'); d.polygon(Q2, fill=cor + (255,)); d.line(Q2 + Q2[:2], fill=cor + (255,), width=3 * E, joint='curve')
    if extra: extra(d)
    r = np.random.default_rng(len(P))
    for _ in range(5 if len(P) in (7, 39) else 0): a = r.uniform(.25, .75) * W; h = r.uniform(.05, .14) * W; d.line([(a, .76 * W), (a, .78 * W + h)], fill=cor + (255,), width=3 * E)
    return im
def rosto(d): 
    for x in (.38, .62): d.ellipse(((x - .06) * W, .34 * W, (x + .06) * W, .48 * W), fill=(24, 22, 34, 255)); d.ellipse(((x - .02) * W, .36 * W, (x + .02) * W, .40 * W), fill=(255, 255, 255, 255))
    d.arc((.32 * W, .40 * W, .68 * W, .68 * W), 15, 165, fill=(24, 22, 34, 255), width=8 * E)
circ = [(.5 + .32 * np.cos(a), .46 + .31 * np.sin(a)) for a in np.linspace(0, 6.283, 40)[:-1]]; estrela = [(.5 + (.36 if i % 2 == 0 else .16) * np.sin(i * np.pi / 5), .47 - (.36 if i % 2 == 0 else .16) * np.cos(i * np.pi / 5)) for i in range(10)]
A = [escreve('DROP', (255, 214, 60), (240, 84, 40), 92, 5, (60, 130, 210), 2), escreve('ZERO', (120, 240, 220), (30, 120, 210), 92, 4, (232, 70, 120), 3), escreve('DZ', (255, 120, 190), (150, 60, 220), 138, 6, (250, 205, 60), 4), escreve('PAZ', (190, 250, 90), (30, 160, 80), 112, -5, (40, 44, 70), 5),
     forma([(.14, .70), (.10, .30), (.30, .48), (.5, .20), (.70, .48), (.90, .30), (.86, .70)], (250, 200, 50)), forma(circ, (255, 216, 60), extra=rosto), forma([(.60, .08), (.24, .52), (.46, .52), (.36, .88), (.78, .40), (.54, .40)], (60, 210, 240)), forma(estrela, (240, 80, 130))]
for i, a in enumerate(A): folhaG.paste(a, (i % 4 * W, i // 4 * W))
g = np.asarray(folhaG.resize((1024, 512), Image.LANCZOS)).astype(float); H = nuvem(24, 4, 7); H = np.tile(H, (1, 2)); g[..., 3] *= .94 * (1 - .75 * degrau(.60, .72, H))  # tinta gasta
Image.fromarray(g.astype(np.uint8)).save(raiz + '/interface/img/grafite.webp', quality=78, method=6)
for f in ('paredes', 'grafite'): print(f, os.path.getsize(raiz + f'/interface/img/{f}.webp') // 1024, 'KB')
