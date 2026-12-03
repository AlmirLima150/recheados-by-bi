// Monta as páginas do PDF a partir da planilha (../js/catalogo.js, via ../js/sabores.js).
// Ordem: capa → uma página por destaque → páginas por categoria com o resto → bolos → contato.
import { CARDAPIO, CONTATO, porCategoria, linkPedido, linkWhats, linkBolo } from '../js/sabores.js?v=20261203-1328';
import { PECAS } from '../js/ingredientes.js?v=20261203-1328';

const main = document.querySelector('[data-paginas]');
const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const n2 = (i) => String(i).padStart(2, '0');
const em = (lista, n) => Array.from({ length: Math.ceil(lista.length / n) }, (_, i) => lista.slice(i * n, i * n + n));

const doces = CARDAPIO.filter((p) => !p.bolo);
const destaques = doces.filter((p) => p.destaque);
const resto = porCategoria(doces.filter((p) => !p.destaque));
const bolos = CARDAPIO.filter((p) => p.bolo);
const POR_PAGINA = 6;
const POR_PAGINA_BOLOS = 3;

// (81) 97901-6142 a partir de 5581979016142
const fone = (() => {
  const d = CONTATO.whatsapp.replace(/^55/, '');
  return `(${d.slice(0, 2)}) ${d.slice(2, -4)}-${d.slice(-4)}`;
})();
const semPreco = doces.some((p) => !p.preco);
const logo = (classe = '') => `<span class="logo ${classe}" role="img" aria-label="Recheados by Bi Confeitaria"></span>`;
const cores = (p) => `--fundo:${p.fundo};--brilho:${p.brilho};--tinta:${p.tinta}`;
const inicial = (p, classe) => `<span class="${classe}" aria-hidden="true">${esc(p.nome.trim()[0])}</span>`;

// Ingredientes em volta do copo: [x %, y %, largura px, atrás do copo?]
const LUGARES = [[17, 30, 190, true], [83, 26, 210, true], [86, 62, 150, false], [14, 64, 130, false]];

let html = '';

// 1. Capa. Até 8 docinhos: o copo tem uma camada por sabor e o índice lista os sabores.
//    Mais que isso: as camadas são os destaques e o índice lista as categorias.
const poucos = doces.length <= 8;
const camadas = (poucos ? doces : (destaques.length ? destaques : doces)).slice(0, 8);
const indice = poucos
  ? doces.map((p, i) => `<li><b>${n2(i + 1)}</b>${esc(p.nome)}</li>`)
  : [...porCategoria(doces), ...(bolos.length ? [{ categoria: 'Bolos por encomenda', itens: bolos }] : [])]
    .map((g, i) => `<li><b>${n2(i + 1)}</b>${esc(g.categoria)}<i>${g.itens.length}</i></li>`);
html += `
<section class="pagina capa">
  <header class="capa__topo">${logo()}<span class="capa__insta">@recheadosbybi</span></header>
  <h1 class="capa__titulo">Cardápio</h1>
  <p class="capa__sub">Docinhos no delivery, bolos por encomenda.</p>
  <div class="capa__copo">
    <div class="copo" aria-hidden="true">
      <span class="copo__chantilly"></span>
      ${camadas.map((p) => `<span class="copo__camada" style="--c:${p.brilho}"></span>`).join('')}
    </div>
    <ol class="indice">${indice.join('')}</ol>
  </div>
  <p class="capa__rodape">Deslize para ver ${poucos ? 'cada sabor' : 'o cardápio'} <span aria-hidden="true">→</span></p>
</section>`;

// 2. Uma página por destaque, no "universo" dele
destaques.forEach((p, i) => {
  const n = PECAS[p.ingrediente] || 0;
  const pecas = n ? LUGARES.map(([x, y, w, tras], k) =>
    `<img class="peca ${tras ? 'peca--tras' : 'peca--frente'}" src="../img/ingredientes/${p.ingrediente}/${(k % n) + 1}.webp" alt="" style="left:${x}%;top:${y}%;width:${w}px">`).join('') : '';
  html += `
<section class="pagina sabor" style="${cores(p)}">
  <header class="sabor__topo">${logo('logo--tinta')}<span class="sabor__conta">${n2(i + 1)} / ${n2(destaques.length)}</span></header>
  <p class="sabor__gigante" aria-hidden="true">${esc(p.nome)}</p>
  <div class="sabor__cena">
    ${pecas}
    ${p.foto ? `<img class="sabor__copo" src="../img/doces/${p.id}.png" alt="${esc(p.rotulo)}">` : inicial(p, 'sabor__inicial')}
  </div>
  <div class="ficha">
    <span class="etiqueta">${p.preco ? `<small>R$</small>${esc(p.preco)}` : n2(i + 1)}</span>
    <div class="ficha__texto">
      <p class="ficha__tipo">${esc(p.categoria)}</p>
      <h2 class="ficha__nome">${esc(p.nome)}</h2>
      <p class="ficha__desc">${esc(p.descricao)}</p>
      <a class="pilula" href="${esc(linkPedido(p.rotulo))}">Pedir no WhatsApp <span aria-hidden="true">↗</span></a>
    </div>
  </div>
</section>`;
});

// 3. O resto, por categoria. As categorias se empilham na mesma página enquanto couberem
//    (título + linhas de 2 cartões); uma categoria grande continua na página seguinte.
const ALTURA_UTIL = 1060, ALTURA_TITULO = 110, ALTURA_LINHA = 250, ESPACO = 30;
const paginasGrade = [];
let atual = null, usado = 0;
resto.forEach(({ categoria, itens }) => {
  let fila = itens, continuacao = false;
  while (fila.length) {
    let cabem = Math.floor((ALTURA_UTIL - usado - ALTURA_TITULO + ESPACO) / (ALTURA_LINHA + ESPACO)) * 2;
    if (!atual || cabem < Math.min(2, fila.length)) {
      atual = []; paginasGrade.push(atual); usado = 0;
      cabem = Math.floor((ALTURA_UTIL - ALTURA_TITULO + ESPACO) / (ALTURA_LINHA + ESPACO)) * 2;
    }
    const lote = fila.slice(0, cabem);
    atual.push({ categoria, itens: lote, continuacao });
    usado += ALTURA_TITULO + Math.ceil(lote.length / 2) * (ALTURA_LINHA + ESPACO) + ESPACO;
    fila = fila.slice(cabem);
    continuacao = true;
  }
});
const cartao = (p) => `
      <a class="cartao" href="${esc(linkPedido(p.rotulo))}" style="${cores(p)}">
        <span class="cartao__foto">${p.foto ? `<img src="../img/doces/${p.id}.png" alt="${esc(p.rotulo)}">` : inicial(p, 'cartao__inicial')}</span>
        <span class="cartao__nome">${esc(p.nome)}</span>
        ${p.descricao ? `<span class="cartao__desc">${esc(p.descricao)}</span>` : ''}
        <span class="cartao__pe">${p.preco ? `R$ ${esc(p.preco)}` : 'Pedir'} <span aria-hidden="true">↗</span></span>
      </a>`;
paginasGrade.forEach((blocos, k) => {
  html += `
<section class="pagina grade">
  <header class="sabor__topo">${logo()}<span class="sabor__conta">${destaques.length ? 'Mais sabores' : 'Sabores'}${paginasGrade.length > 1 ? ` · ${k + 1} / ${paginasGrade.length}` : ''}</span></header>
  <div class="grade__fluxo">
    ${blocos.map((g) => `
    <h2 class="grade__titulo">${esc(g.categoria)}${g.continuacao ? ' <small>(continuação)</small>' : ''}</h2>
    <div class="grade__itens">${g.itens.map(cartao).join('')}</div>`).join('')}
  </div>
  ${semPreco && k === paginasGrade.length - 1 ? '<p class="grade__nota">Valores no WhatsApp.</p>' : ''}
</section>`;
});

// 4. Bolos por encomenda: o cenário da Bi, parede lilás e mesa magenta (3 por página)
em(bolos, POR_PAGINA_BOLOS).forEach((lote, k, todas) => {
  html += `
<section class="pagina bolos">
  <header class="sabor__topo">${logo()}<span class="sabor__conta">Por encomenda${todas.length > 1 ? ` · ${k + 1} / ${todas.length}` : ''}</span></header>
  <h2 class="bolos__titulo">O bolo<br>do seu dia</h2>
  <p class="bolos__sub">Feitos sob medida para aniversário, mesversário ou qualquer dia. Combine a data e o tamanho pelo WhatsApp.</p>
  <div class="bolos__mesa">
    ${lote.map((b) => `
      <a class="bolo" href="${esc(linkBolo(b.nome))}">
        ${b.foto ? `<img src="../img/bolos/recortes/${b.id}.webp" alt="${esc(b.alt)}">` : inicial(b, 'bolo__inicial')}
        <span class="bolo__nome">${esc(b.nome)}</span>
        ${b.preco ? `<span class="bolo__preco">a partir de R$ ${esc(b.preco)}</span>` : ''}
      </a>`).join('')}
  </div>
  <a class="pilula pilula--clara bolos__cta" href="${esc(linkWhats('Oi, Bi! Vi o cardápio e quero encomendar um bolo para o dia ___. A ideia é: '))}">Encomendar no WhatsApp <span aria-hidden="true">↗</span></a>
</section>`;
});

// 5. Contato: a base de ganache do copo
html += `
<section class="pagina contato">
  ${logo('logo--clara')}
  <h2 class="contato__titulo">Docinhos no delivery,<br>bolos por encomenda.</h2>
  <ul class="contato__lista">
    <li><span>WhatsApp</span><a href="${esc(linkWhats('Oi, Bi! Vi o cardápio 🍰'))}">${fone}</a></li>
    <li><span>Instagram</span><a href="${esc(CONTATO.instagram)}">@recheadosbybi</a></li>
    ${CONTATO.ifood ? `<li><span>Delivery</span><a href="${esc(CONTATO.ifood)}">Peça no iFood</a></li>` : ''}
  </ul>
  ${semPreco ? '<p class="contato__nota">Valores e pedidos pelo WhatsApp.</p>' : ''}
  <p class="contato__cidade">Feito à mão em Recife</p>
</section>`;

main.innerHTML = html;

// Sinal para quem gera o PDF: fontes e imagens prontas
Promise.all([
  document.fonts.ready,
  ...[...document.images].map((im) => (im.complete ? 1 : new Promise((r) => { im.onload = im.onerror = r; }))),
]).then(() => document.documentElement.setAttribute('data-pronto', ''));
