// Página de encomendas. Sem ?tipo= mostra os tipos; com ?tipo=<id> mostra a galeria de
// inspiração e a ficha (tamanhos, sabores, antecedência...). Dados em ../js/encomendas.js.
import { TIPOS, pendente, linkTipo } from '../js/encomendas.js?v=20261203-1328';
import { BOLOS, linkWhats, fotoBolo } from '../js/sabores.js?v=20261203-1328';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// texto "[PREENCHER: ...]" aparece destacado, para a Bi ver o que falta
const texto = (t) => (pendente(t) ? `<span class="pendente">${esc(t)}</span>` : esc(t));
const doisDigitos = (n) => String(n).padStart(2, '0');
const bolosPorId = new Map(BOLOS.map((b) => [b.id, b]));

const tipo = TIPOS.find((t) => t.id === new URLSearchParams(location.search).get('tipo'));

const msgTipo = (t) => `Oi, Bi! Vi "${t.nome}" no site e quero encomendar para o dia ___. A ideia é: `;
const msgGeral = 'Oi, Bi! Quero fazer uma encomenda para o dia ___. A ideia é: ';
$$('[data-encomenda]').forEach((a) => { a.href = linkWhats(tipo ? msgTipo(tipo) : msgGeral); });
$$('[data-whats]').forEach((a) => { a.href = linkWhats('Oi, Bi! '); });

// topo ganha fundo depois que a página rola
const topo = $('.topo');
const marcarTopo = () => topo.classList.toggle('rolado', scrollY > 40);
addEventListener('scroll', marcarTopo, { passive: true });
marcarTopo();

// ---------- visão geral: um card por tipo ----------
function mostrarGeral() {
  const lista = $('.tipos');
  TIPOS.forEach((t, i) => {
    const fotos = t.fotos.filter((id) => bolosPorId.has(id)).slice(0, 3);
    const capa = fotos.length
      ? fotos.map((id) => `<img src="${fotoBolo(id)}" alt="" loading="lazy" decoding="async" width="1000" height="1200">`).join('')
      : `<i class="tipo__inicial">${esc(t.nome[0])}</i>`;
    const li = document.createElement('li');
    li.className = 'tipo';
    li.style.setProperty('--i', i);
    li.innerHTML = `
      <a class="tipo__link" href="${linkTipo(t)}">
        <span class="tipo__capa tipo__capa--${fotos.length}" aria-hidden="true">${capa}</span>
        <span class="tipo__corpo">
          <span class="tipo__n">${doisDigitos(i + 1)}</span>
          <span class="tipo__nome">${esc(t.nome)}</span>
          <span class="tipo__chamada">${esc(t.chamada)}</span>
          <span class="tipo__meta">${fotos.length ? `${fotos.length} fotos de inspiração` : 'Fotos em breve'} <span aria-hidden="true">→</span></span>
        </span>
      </a>`;
    lista.append(li);
  });
  if ('IntersectionObserver' in window && !calmo) {
    lista.classList.add('tipos--espera');
    const obs = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('visto'); obs.unobserve(e.target); }
    }), { threshold: 0.12 });
    $$('.tipo', lista).forEach((li) => obs.observe(li));
  }
}

// ---------- um tipo: galeria + ficha ----------
function mostrarTipo(t) {
  $('.enc-geral').hidden = true;
  $('.enc').hidden = false;
  document.title = `${t.nome} · Encomendas · Recheados by Bi`;
  $('.enc__trilha-nome').textContent = t.nome;
  const [primeira, ...resto] = t.nome.split(' ');
  $('#tipo-titulo').innerHTML = resto.length ? `${esc(primeira)} <em>${esc(resto.join(' '))}</em>` : `<em>${esc(t.nome)}</em>`;
  $('.enc__desc').textContent = t.descricao;
  $('.enc__pedir').href = linkWhats(msgTipo(t));
  $('.ficha-enc__pedir').href = linkWhats(msgTipo(t));

  // pílulas para pular entre tipos
  $('.enc__tipos').innerHTML = TIPOS.map((o) => `<li><a href="${linkTipo(o)}"${o.id === t.id ? ' aria-current="page"' : ''}>${esc(o.nome)}</a></li>`).join('');

  // ficha: só os blocos que têm conteúdo
  const lista = (rotulo, itens) => (itens.length
    ? `<div class="ficha-enc__bloco"><p class="ficha-enc__rotulo">${rotulo}</p><ul>${itens.map((i) => `<li>${texto(i)}</li>`).join('')}</ul></div>` : '');
  const detalhes = t.detalhes.length
    ? `<div class="ficha-enc__bloco"><dl>${t.detalhes.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${texto(v)}</dd>`).join('')}</dl></div>` : '';
  $('.ficha-enc__blocos').innerHTML = lista('Tamanhos', t.tamanhos) + lista('Massas', t.massas)
    + lista(t.massas.length ? 'Recheios' : 'Sabores', t.recheios) + detalhes;

  // galeria de inspiração
  const fotos = t.fotos.map((id) => bolosPorId.get(id)).filter(Boolean);
  const galeria = $('.enc__galeria .vitrine');
  if (!fotos.length) {
    galeria.outerHTML = `<p class="enc__vazio"><strong>Fotos em breve</strong>A Bi está separando fotos de ${esc(t.nome.toLowerCase())} já feitos. Enquanto isso, chame no WhatsApp e peça para ver.</p>`;
    return;
  }
  $('.enc__galeria-dica').innerHTML = '<span class="so-pc">Clique numa foto para ver de perto</span><span class="so-cel">Deslize · toque para ampliar</span>';
  fotos.forEach((b, i) => {
    const li = document.createElement('li');
    li.className = 'bolo';
    li.innerHTML = `
      <button class="bolo__abrir" type="button" aria-haspopup="dialog" aria-label="Ver de perto: ${esc(b.titulo)}">
        <img src="${fotoBolo(b.id)}" alt="${esc(b.alt)}" loading="lazy" decoding="async" width="1000" height="1200">
      </button>
      <div class="bolo__rodape">
        <div><p class="bolo__tipo">${esc(b.tipo)}</p><h3 class="bolo__nome">${esc(b.titulo)}</h3></div>
        <a class="bolo__quero" href="${linkWhats(msgFoto(t, b))}" target="_blank" rel="noopener" aria-label="Quero um assim: ${esc(b.titulo)}">Quero um assim <span aria-hidden="true">↗</span></a>
      </div>`;
    $('.bolo__abrir', li).addEventListener('click', () => abrir(i));
    galeria.append(li);
  });
  prepararZoom(t, fotos);
}

const msgFoto = (t, b) => `Oi, Bi! Vi "${b.titulo}" em ${t.nome} no site e quero um assim para o dia ___. `;

// ---------- foto de perto (dialog) ----------
let abrir = () => {};
function prepararZoom(t, fotos) {
  const zoom = $('.zoom');
  const img = $('.zoom__img');
  let atual = 0;
  const mostrar = (i, dir = 0) => {
    atual = (i + fotos.length) % fotos.length;
    const b = fotos[atual];
    img.src = fotoBolo(b.id);
    img.alt = b.alt;
    $('.zoom__tipo').textContent = t.nome;
    $('.zoom__nome').textContent = b.titulo;
    $('.zoom__desc').textContent = b.descricao;
    $('.zoom__pedir').href = linkWhats(msgFoto(t, b));
    $('.zoom__conta').textContent = `${doisDigitos(atual + 1)} / ${doisDigitos(fotos.length)}`;
    if (dir && !calmo) {
      img.classList.remove('entra-esq', 'entra-dir');
      void img.offsetWidth;
      img.classList.add(dir > 0 ? 'entra-dir' : 'entra-esq');
    }
  };
  abrir = (i) => { mostrar(i); zoom.showModal(); };
  const setas = fotos.length > 1;
  $('.zoom__ant').hidden = !setas;
  $('.zoom__prox').hidden = !setas;
  $('.zoom__fechar').addEventListener('click', () => zoom.close());
  $('.zoom__ant').addEventListener('click', () => mostrar(atual - 1, -1));
  $('.zoom__prox').addEventListener('click', () => mostrar(atual + 1, 1));
  zoom.addEventListener('click', (e) => { if (e.target === zoom) zoom.close(); });
  zoom.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') mostrar(atual - 1, -1);
    if (e.key === 'ArrowRight') mostrar(atual + 1, 1);
  });
  let toqueX = null;
  zoom.addEventListener('touchstart', (e) => { toqueX = e.touches[0].clientX; }, { passive: true });
  zoom.addEventListener('touchend', (e) => {
    if (toqueX === null) return;
    const dx = e.changedTouches[0].clientX - toqueX;
    if (Math.abs(dx) > 50 && setas) mostrar(atual + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
    toqueX = null;
  });
}

// no fim do arquivo: tudo acima (msgFoto, abrir...) já existe quando a página é montada
if (tipo) mostrarTipo(tipo);
else mostrarGeral();
