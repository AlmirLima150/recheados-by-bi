// ?v= nos imports: muda junto com o index.html (python ferramentas/versao.py) para furar o cache
import { SABORES, BOLOS, CONTATO, linkPedido, linkWhats, linkBolo, fotoDoce, fotoBolo } from './sabores.js?v=20261201-0043';
import { pecasDe } from './ingredientes.js?v=20261201-0043';

window.__recheadosOk = true; // avisa a rede de segurança do <head> que o app rodou

// ================= abertura cinematográfica (skill landing-page-cinematografica) =================
// HERO_VIDEO: caminho de um .mp4 de abertura (ex.: 'video/abertura.mp4'). Vazio = sem vídeo:
//   a foto recortada do sabor faz a abertura (zoom-out 1.038 → 1) e a UI entra logo depois.
const HERO_VIDEO = '';
// Segundo do clipe em que o copo se estabiliza e a UI entra. Só vale quando HERO_VIDEO existir.
const REVEAL_AT = 3.6;
// Sem vídeo: quanto tempo depois da foto carregar a UI entra.
const FALLBACK_REVEAL_MS = 900;
const NO_VIDEO_GUARD_MS = 700;
const HARD_TIMEOUT_MS = 9000;
// Ponto "limpo" do fundo para a captura cromática, em fração da mídia (x, y).
// Nos recortes PNG esse ponto é transparente, então a leitura é ignorada e vale o `fundo` do sabor.
const COLOR_SAMPLE_POINT = { x: 0.94, y: 0.12 };

const gsap = window.gsap;
const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches || !gsap;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

const hero = $('.hero');
const fundos = $('.fundos');
const palco = $('.palco');
const nomeGigante = $('.nome-gigante');
const tras = $('.flutuantes--tras');
const frente = $('.flutuantes--frente');
const copo = $('.copo');
const topo = $('.topo');
const metaTema = $('meta[name="theme-color"]');
const lista = $('.seletor__lista');
const telas = $$('canvas[data-crop]');

let atual = -1;
let animando = false;
let video = null;

// ---------- pré-carrega recortes ----------
const imagens = SABORES.map((s) => {
  const img = new Image();
  img.decoding = 'async';
  img.src = fotoDoce(s.id);
  return img;
});
const precarregar = (s) => pecasDe(s.ingrediente).forEach((p) => { const i = new Image(); i.src = p.src; });
addEventListener('load', () => SABORES.forEach(precarregar), { once: true });

// ---------- seletor de sabores ----------
SABORES.forEach((s, i) => {
  const li = document.createElement('li');
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = s.nome;
  b.setAttribute('aria-label', s.rotulo);
  b.addEventListener('click', () => ir(i));
  li.append(b);
  lista.append(li);
});
const doisDigitos = (n) => String(n).padStart(2, '0');
$('.ficha__total').textContent = doisDigitos(SABORES.length);
$('.prova__n').textContent = `${SABORES.length} sabores`;
$$('[data-n-sabores]').forEach((el) => { el.textContent = SABORES.length; });
$$('[data-n-bolos]').forEach((el) => { el.textContent = BOLOS.length; });

// ---------- links ----------
const pedidoGeral = CONTATO.ifood || linkWhats('Oi, Bi! Quero fazer um pedido no delivery 🍰');
$$('[data-pedir-geral]').forEach((a) => { a.href = pedidoGeral; });
$$('[data-encomenda]').forEach((a) => { a.href = linkWhats('Oi, Bi! Quero encomendar um bolo para o dia ___. A ideia é: '); });
$$('[data-whats]').forEach((a) => { a.href = linkWhats('Oi, Bi! '); });

// ---------- captura cromática: --bg e --ghost a partir da mídia ----------
const hex = (r, g, b) => '#' + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
function rgbDe(cor) {
  const m = cor.replace('#', '');
  return [0, 2, 4].map((i) => parseInt(m.slice(i, i + 2), 16));
}
function aplicarBg(cor) {
  const [r, g, b] = rgbDe(cor);
  const raiz = document.documentElement.style;
  raiz.setProperty('--bg', cor);
  raiz.setProperty('--ghost', hex(r * 0.955, g * 0.955, b * 0.955)); // polaridade darken
}
function capturarCor(midia) {
  try {
    const w = midia.videoWidth || midia.naturalWidth;
    const h = midia.videoHeight || midia.naturalHeight;
    if (!w || !h) return null;
    const c = document.createElement('canvas');
    c.width = c.height = 1;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(midia, Math.floor(w * COLOR_SAMPLE_POINT.x), Math.floor(h * COLOR_SAMPLE_POINT.y), 1, 1, 0, 0, 1, 1);
    const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
    if (a < 250) return null; // ponto transparente (recorte PNG): não serve como fundo
    return hex(r, g, b);
  } catch (_) {
    return null; // file:// ou CORS: fica o token do :root
  }
}

// ---------- thumbnails: recortes quadrados do próprio copo ----------
// data-crop="cx,cy,tamanho": centro em fração da largura/altura e lado em fração do menor lado.
function recortar(fonte) {
  const w = fonte.videoWidth || fonte.naturalWidth;
  const h = fonte.videoHeight || fonte.naturalHeight;
  if (!w || !h) return;
  telas.forEach((tela) => {
    const [cx, cy, t] = tela.dataset.crop.split(',').map(Number);
    const lado = Math.min(w, h) * t;
    const sx = Math.min(Math.max(cx * w - lado / 2, 0), w - lado);
    const sy = Math.min(Math.max(cy * h - lado / 2, 0), h - lado);
    const ctx = tela.getContext('2d');
    ctx.clearRect(0, 0, tela.width, tela.height);
    try { ctx.drawImage(fonte, sx, sy, lado, lado, 0, 0, tela.width, tela.height); } catch (_) { return; }
    if (hero.classList.contains('is-revealed')) tela.classList.add('pronto');
  });
}
const fonteAtual = () => (video && !video.hidden ? video : imagens[Math.max(atual, 0)]);
function esconderThumbs() { telas.forEach((t) => t.classList.remove('pronto')); }

// ---------- revelar / replay ----------
let revelado = false;
function revelar() {
  if (revelado) return;
  revelado = true;
  hero.classList.add('is-revealed');
  const f = fonteAtual();
  const desenhar = () => { recortar(f); telas.forEach((t) => t.classList.add('pronto')); };
  if (f.complete === false) f.addEventListener('load', desenhar, { once: true });
  else desenhar();
}

let timerFallback = 0;
function abertura() {
  clearTimeout(timerFallback);
  if (calmo) { revelar(); return; }
  if (video && !video.hidden) {
    video.currentTime = 0;
    const p = video.play();
    if (p && p.catch) p.catch(revelar);
    return;
  }
  palco.classList.remove('abrindo');
  void palco.offsetWidth; // reinicia a animação CSS
  palco.classList.add('abrindo');
  timerFallback = setTimeout(revelar, FALLBACK_REVEAL_MS);
}

$('.replay').addEventListener('click', () => {
  revelado = false;
  hero.classList.remove('is-revealed');
  esconderThumbs();
  setTimeout(abertura, 250);
});

// ---------- vídeo opcional + engenharia defensiva ----------
function semVideo() {
  if (video) { video.hidden = true; video.pause(); }
  copo.hidden = false;
  if (!revelado) abertura();
}
if (HERO_VIDEO && !calmo) {
  video = document.createElement('video');
  Object.assign(video, { muted: true, playsInline: true, preload: 'auto', src: HERO_VIDEO });
  video.setAttribute('muted', '');
  video.setAttribute('playsinline', '');
  video.setAttribute('aria-hidden', 'true');
  copo.hidden = true;
  palco.prepend(video);
  video.addEventListener('loadeddata', () => { const c = capturarCor(video); if (c) aplicarBg(c); });
  video.addEventListener('timeupdate', () => { if (video.currentTime >= REVEAL_AT) revelar(); });
  video.addEventListener('ended', () => { revelar(); recortar(video); });
  video.addEventListener('error', semVideo);
  if (video.readyState >= 2 && video.currentTime >= REVEAL_AT) revelar();
  if (video.error || video.networkState === 3) semVideo();
  setTimeout(() => { if (video.error || video.networkState === 3 || video.readyState === 0) semVideo(); }, NO_VIDEO_GUARD_MS);
  const p = video.play();
  if (p && p.catch) p.catch(semVideo);
} else {
  const comecar = () => abertura();
  if (copo.complete && copo.naturalWidth) comecar();
  else {
    copo.addEventListener('load', comecar, { once: true });
    copo.addEventListener('error', revelar, { once: true });
  }
}
setTimeout(revelar, HARD_TIMEOUT_MS);

// ---------- vitrine de bolos ----------
const srcBolo = (b) => fotoBolo(b.id);
const vitrine = $('.vitrine');
BOLOS.forEach((b, i) => {
  const li = document.createElement('li');
  li.className = 'bolo';
  li.style.setProperty('--i', i);
  li.innerHTML = `
    <button class="bolo__abrir" type="button" aria-haspopup="dialog" aria-label="Ver de perto: ${b.titulo}">
      <img src="${srcBolo(b)}" alt="${b.alt}" loading="lazy" decoding="async" width="1000" height="1200">
    </button>
    <div class="bolo__rodape">
      <div>
        <p class="bolo__tipo">${b.tipo}</p>
        <h3 class="bolo__nome">${b.titulo}</h3>
      </div>
      <a class="bolo__quero" href="${linkBolo(b.titulo)}" target="_blank" rel="noopener" aria-label="Quero um bolo assim: ${b.titulo}">Quero um assim <span aria-hidden="true">↗</span></a>
    </div>`;
  li.querySelector('.bolo__abrir').addEventListener('click', () => abrirBolo(i));
  vitrine.append(li);
});

// ---------- entrada no scroll ----------
$$('.desenha .traco').forEach((el) => el.setAttribute('pathLength', '1'));
if ('IntersectionObserver' in window && !calmo) {
  vitrine.classList.add('vitrine--espera');
  const obs = new IntersectionObserver((entradas) => {
    entradas.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add('visto');
      if (e.target.matches('.desenha')) e.target.classList.add('desenhado');
      e.target.querySelectorAll('.desenha').forEach((d) => d.classList.add('desenhado'));
      obs.unobserve(e.target);
    });
  }, { threshold: 0.18 });
  $$('.sobe, .bolo').forEach((el) => obs.observe(el));
} else {
  $$('.sobe').forEach((el) => el.classList.add('visto'));
  $$('.desenha').forEach((el) => el.classList.add('desenhado'));
}

// ---------- bolo de perto (dialog) ----------
const zoom = $('.zoom');
const zImg = $('.zoom__img');
let boloAtual = 0;

function mostrarBolo(i, dir = 0) {
  boloAtual = (i + BOLOS.length) % BOLOS.length;
  const b = BOLOS[boloAtual];
  zImg.src = srcBolo(b);
  zImg.alt = b.alt;
  $('.zoom__tipo').textContent = b.tipo;
  $('.zoom__nome').textContent = b.titulo;
  $('.zoom__desc').textContent = b.descricao;
  $('.zoom__pedir').href = linkBolo(b.titulo);
  $('.zoom__conta').textContent = `${doisDigitos(boloAtual + 1)} / ${doisDigitos(BOLOS.length)}`;
  if (dir && !calmo) {
    zImg.classList.remove('entra-esq', 'entra-dir');
    void zImg.offsetWidth;
    zImg.classList.add(dir > 0 ? 'entra-dir' : 'entra-esq');
  }
}
function abrirBolo(i) { mostrarBolo(i); zoom.showModal(); }

$('.zoom__fechar').addEventListener('click', () => zoom.close());
$('.zoom__ant').addEventListener('click', () => mostrarBolo(boloAtual - 1, -1));
$('.zoom__prox').addEventListener('click', () => mostrarBolo(boloAtual + 1, 1));
zoom.addEventListener('click', (e) => { if (e.target === zoom) zoom.close(); });
zoom.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft') mostrarBolo(boloAtual - 1, -1);
  if (e.key === 'ArrowRight') mostrarBolo(boloAtual + 1, 1);
});
let toqueX = null;
zoom.addEventListener('touchstart', (e) => { toqueX = e.touches[0].clientX; }, { passive: true });
zoom.addEventListener('touchend', (e) => {
  if (toqueX === null) return;
  const dx = e.changedTouches[0].clientX - toqueX;
  if (Math.abs(dx) > 50) mostrarBolo(boloAtual + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
  toqueX = null;
});
addEventListener('load', () => BOLOS.forEach((b) => { const im = new Image(); im.src = srcBolo(b); }), { once: true });

// ---------- fundo: o novo se espalha como calda a partir do lado do gesto ----------
function trocarFundo(s, dir) {
  const novo = document.createElement('div');
  novo.className = 'fundo';
  novo.style.setProperty('--f', s.fundo);
  novo.style.setProperty('--b', s.brilho);
  fundos.append(novo);
  const velhos = [...fundos.children].filter((f) => f !== novo);
  if (calmo || !velhos.length) { velhos.forEach((v) => v.remove()); return; }
  const x = dir > 0 ? 100 : 0;
  gsap.fromTo(novo, { clipPath: `circle(0% at ${x}% 55%)` }, {
    clipPath: `circle(150% at ${x}% 55%)`, duration: 1.1, ease: 'power3.inOut',
    onComplete: () => { velhos.forEach((v) => v.remove()); novo.style.clipPath = ''; },
  });
}

// ---------- ingredientes flutuando ----------
const parallax = [];
function trocarIngredientes(s, dir) {
  const velhos = [...tras.children, ...frente.children];
  if (calmo) velhos.forEach((v) => v.remove());
  else {
    gsap.to(velhos, {
      x: () => -dir * gsap.utils.random(160, 320), y: () => gsap.utils.random(-60, 60),
      rotate: () => gsap.utils.random(-40, 40), opacity: 0, duration: 0.5, ease: 'power2.in', stagger: 0.02,
      onComplete: () => velhos.forEach((v) => v.remove()),
    });
  }

  parallax.length = 0;
  pecasDe(s.ingrediente).forEach((p, i) => {
    const el = document.createElement('div');
    el.className = 'flutuante' + (p.longe ? ' flutuante--longe' : '') + (p.perto ? ' flutuante--perto' : '');
    el.style.left = `${p.x}%`;
    el.style.top = `${p.y}%`;
    el.style.width = `${p.w}vmin`;
    el.style.margin = `${-p.w / 2}vmin 0 0 ${-p.w / 2}vmin`;
    el.innerHTML = `<div class="flutuante__dentro"><img src="${p.src}" alt="" draggable="false"></div>`;
    (p.camada === 'frente' ? frente : tras).append(el);
    if (calmo) return;
    const dentro = el.firstElementChild;
    gsap.fromTo(el, { x: dir * 300, y: gsap.utils.random(-80, 80), opacity: 0, scale: 0.5, rotate: gsap.utils.random(-90, 90) },
      { x: 0, y: 0, opacity: 1, scale: 1, rotate: gsap.utils.random(-12, 12), duration: 1.1, ease: 'power3.out', delay: 0.2 + i * 0.05 });
    gsap.to(dentro, {
      y: gsap.utils.random(-18, 18), rotate: gsap.utils.random(-14, 14),
      duration: gsap.utils.random(2.8, 4.4), ease: 'sine.inOut', yoyo: true, repeat: -1, delay: gsap.utils.random(0, 1),
    });
    parallax.push({
      x: gsap.quickTo(dentro, 'x', { duration: 0.9, ease: 'power3.out' }),
      y: gsap.quickTo(dentro, 'yPercent', { duration: 0.9, ease: 'power3.out' }),
      prof: p.prof,
    });
  });
}

if (!calmo) {
  hero.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || animando) return;
    const nx = e.clientX / innerWidth - 0.5;
    const ny = e.clientY / innerHeight - 0.5;
    parallax.forEach((p) => { p.x(nx * -60 * p.prof); p.y(ny * -12 * p.prof); });
  });
}

// ---------- nome gigante ----------
// --letras dimensiona o nome em uma linha (desktop); --palavra usa a maior palavra, para o celular,
// onde o nome quebra linha. --nome-h é a altura real, e o CSS do celular põe o copo logo abaixo dela.
function medirNome() { hero.style.setProperty('--nome-h', `${nomeGigante.offsetHeight}px`); }
function definirNome(s) {
  nomeGigante.textContent = s.nome;
  // potes e tortinhas são baixos e largos: no PC sobem para perto do meio (CSS: [data-forma="pote"])
  hero.dataset.forma = /copo/i.test(s.tipo) ? 'copo' : 'pote';
  hero.dataset.sabor = s.id; // ajustes finos por sabor no CSS
  hero.style.setProperty('--letras', s.nome.length);
  // maior linha da melhor divisão em 2 linhas ("Mousse com / brownie" → 10)
  const p = s.nome.split(/\s+/);
  let linha = s.nome.length;
  for (let k = 1; k < p.length; k++) {
    linha = Math.min(linha, Math.max(p.slice(0, k).join(' ').length, p.slice(k).join(' ').length));
  }
  hero.style.setProperty('--palavra', linha);
  medirNome();
}
addEventListener('resize', medirNome, { passive: true });
if (document.fonts) document.fonts.ready.then(medirNome);

// ---------- trocar de sabor ----------
function aplicarCores(s, i) {
  hero.style.setProperty('--u-fundo', s.fundo);
  hero.style.setProperty('--u-brilho', s.brilho);
  hero.style.setProperty('--u-tinta', s.tinta);
  // Os recortes PNG não têm "fundo limpo" (as bordas guardam restos da parede lilás da foto),
  // então a captura cromática só roda sobre o vídeo de abertura; aqui vale o `fundo` do sabor.
  aplicarBg(s.fundo);
  metaTema.content = s.fundo;
}

function preencherProva(i) {
  const fila = $('.prova__fila');
  fila.replaceChildren();
  for (let k = 1; k <= 4; k++) {
    const s = SABORES[(i + k) % SABORES.length];
    const li = document.createElement('li');
    li.style.setProperty('--c', s.brilho);
    li.innerHTML = `<img src="${fotoDoce(s.id)}" alt="" loading="lazy">`;
    fila.append(li);
  }
}

function preencherFicha(s, i) {
  $('.ficha__n').textContent = doisDigitos(i + 1);
  $('.ficha__tipo').textContent = s.tipo;
  $('.ficha__nome').textContent = s.nome;
  $('.ficha__desc').textContent = s.descricao;
  const pedir = $('.ficha__pedir');
  pedir.href = linkPedido(s.rotulo);
  $('.pilula__txt', pedir).textContent = CONTATO.ifood ? 'Pedir no iFood' : 'Pedir no delivery';
  copo.alt = s.rotulo;
  const mesmaLinha = SABORES.filter((x) => x.tipo === s.tipo).length;
  $('.card__linha-n').textContent = `${mesmaLinha} ${mesmaLinha === 1 ? 'sabor' : 'sabores'}`;
  $('.card__linha-txt').textContent = `de ${s.tipo.toLowerCase()}`;
  preencherProva(i);
  lista.querySelectorAll('button').forEach((b, j) => b.setAttribute('aria-current', j === i ? 'true' : 'false'));
  const botao = lista.children[i];
  if (botao && lista.scrollWidth > lista.clientWidth) {
    const rL = lista.getBoundingClientRect();
    const rB = botao.getBoundingClientRect();
    const alvo = lista.scrollLeft + (rB.left - rL.left) - (lista.clientWidth - rB.width) / 2;
    lista.scrollTo({ left: Math.max(0, alvo), behavior: calmo ? 'auto' : 'smooth' });
  }
}

function atualizarThumbs(i) {
  const img = imagens[i];
  if (!revelado) return; // a abertura desenha quando revelar
  esconderThumbs();
  const desenhar = () => setTimeout(() => recortar(img), 250);
  if (img.complete && img.naturalWidth) desenhar();
  else img.addEventListener('load', desenhar, { once: true });
}

function ir(i, dir) {
  i = (i + SABORES.length) % SABORES.length;
  if (i === atual || animando) return;
  dir = dir ?? (i > atual ? 1 : -1);
  const s = SABORES[i];
  const primeira = atual === -1;
  atual = i;

  trocarFundo(s, dir);
  aplicarCores(s, i);
  preencherFicha(s, i);
  trocarIngredientes(s, dir);

  const novo = imagens[i];
  if (calmo || primeira) {
    copo.src = novo.src;
    definirNome(s);
    if (!calmo) gsap.from(nomeGigante, { yPercent: 18, opacity: 0, duration: 1.4, ease: 'power3.out', delay: 0.15 });
    atualizarThumbs(i);
    return;
  }

  // depois da primeira troca, o vídeo de abertura (se houver) dá lugar aos recortes
  if (video && !video.hidden) { video.hidden = true; video.pause(); copo.hidden = false; }

  animando = true;
  gsap.timeline({ onComplete: () => { animando = false; } })
    .to(copo, { x: -dir * innerWidth * 0.5, rotate: -dir * 12, opacity: 0, duration: 0.45, ease: 'power2.in' }, 0)
    .to(nomeGigante, { xPercent: -dir * 15, opacity: 0, duration: 0.4, ease: 'power2.in' }, 0)
    .add(() => { copo.src = novo.src; definirNome(s); atualizarThumbs(i); })
    .fromTo(copo, { x: dir * innerWidth * 0.5, rotate: dir * 12, opacity: 0 },
      { x: 0, rotate: 0, opacity: 1, duration: 0.9, ease: 'power3.out' })
    .fromTo(nomeGigante, { xPercent: dir * 15, opacity: 0 }, { xPercent: 0, opacity: 1, duration: 0.9, ease: 'power3.out' }, '<0.05')
    .fromTo('.titulo, .sub', { y: 12, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, stagger: 0.06, ease: 'power2.out' }, '<');
}

$('.seta--ant').addEventListener('click', () => ir(atual - 1, -1));
$('.seta--prox').addEventListener('click', () => ir(atual + 1, 1));

// teclado: setas quando o hero está na tela
let heroVisivel = true;
new IntersectionObserver(([e]) => { heroVisivel = e.intersectionRatio > 0.4; }, { threshold: [0, 0.4, 1] }).observe(hero);
addEventListener('keydown', (e) => {
  if (!heroVisivel || zoom.open || e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.target.closest('details, summary')) return;
  if (e.key === 'ArrowRight') { e.preventDefault(); ir(atual + 1, 1); }
  if (e.key === 'ArrowLeft') { e.preventDefault(); ir(atual - 1, -1); }
});

// topo ganha fundo depois que a página rola
const marcarTopo = () => topo.classList.toggle('rolado', scrollY > 40);
addEventListener('scroll', marcarTopo, { passive: true });
marcarTopo();

// arrastar / swipe no palco
let inicio = null;
hero.addEventListener('pointerdown', (e) => {
  if (e.target.closest('a, button, .cluster, .faixa')) return;
  inicio = { x: e.clientX, y: e.clientY, id: e.pointerId };
});
hero.addEventListener('pointermove', (e) => {
  if (!inicio || e.pointerId !== inicio.id || animando || calmo) return;
  const dx = e.clientX - inicio.x;
  if (Math.abs(dx) > Math.abs(e.clientY - inicio.y)) gsap.set(copo, { x: dx * 0.35, rotate: dx * 0.02 });
});
function soltar(e) {
  if (!inicio || e.pointerId !== inicio.id) return;
  const dx = e.clientX - inicio.x;
  const dy = e.clientY - inicio.y;
  inicio = null;
  if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) ir(atual + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
  else if (!calmo) gsap.to(copo, { x: 0, rotate: 0, duration: 0.5, ease: 'back.out(2)' });
}
hero.addEventListener('pointerup', soltar);
hero.addEventListener('pointercancel', soltar);

// começa pelo sabor do link (#oreo) ou pelo primeiro
const inicial = SABORES.findIndex((s) => `#${s.id}` === location.hash);
ir(inicial >= 0 ? inicial : 0, 1);
