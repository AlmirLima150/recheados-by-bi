// Carta tipográfica: o cardápio inteiro como texto corrido, por categoria.
// Nome em Bodoni, pontilhado até o preço (ou "pedir ↗", enquanto não há preço). Cada linha é um link do WhatsApp.
// carta.html?fotos = mesma carta, com a foto recortada de cada produto ao lado do nome.
import { CARDAPIO, CONTATO, porCategoria, linkPedido, linkWhats, linkBolo, fotoDoce, fotoBolo } from '../js/sabores.js?v=20261203-2125';

const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fone = (() => {
  const d = CONTATO.whatsapp.replace(/^55/, '');
  return `(${d.slice(0, 2)}) ${d.slice(2, -4)}-${d.slice(-4)}`;
})();

const comFotos = new URLSearchParams(location.search).has('fotos');
const srcFoto = (p) => (p.bolo ? fotoBolo(p.id, '../') : fotoDoce(p.id, '../'));
const foto = (p) => `<span class="item__foto" style="--fundo:${p.fundo};--tinta:${p.tinta}" aria-hidden="true">${
  p.foto ? `<img src="${srcFoto(p)}" alt="">` : `<i>${esc(p.nome.trim()[0])}</i>`}</span>`;

const doces = CARDAPIO.filter((p) => !p.bolo);
const bolos = CARDAPIO.filter((p) => p.bolo);
const semPreco = doces.some((p) => !p.preco);
// O filete de camadas: uma faixa por sabor, nas cores de cada um (no máximo 12)
const filete = `<div class="filete" aria-hidden="true">${doces.slice(0, 12).map((p) => `<i style="--c:${p.brilho}"></i>`).join('')}</div>`;

// Com preço: nome ....... preço. Sem preço: sem pontilhado, e o "pedir ↗" vai no fim da descrição.
const linha = (p, href, preco, acao) => `
    <li class="item">
      <a href="${esc(href)}">
        ${comFotos ? foto(p) : ''}
        <span class="item__corpo">
          <span class="item__linha">
            ${comFotos ? '' : `<span class="item__ponto" style="--c:${p.brilho}" aria-hidden="true"></span>`}
            <span class="item__nome">${esc(p.nome)}</span>
            ${preco ? `<span class="item__guia" aria-hidden="true"></span><span class="item__preco">${preco}</span>` : ''}
          </span>
          <span class="item__desc">${esc(p.descricao)}${preco ? '' : ` <em>${acao} ↗</em>`}</span>
        </span>
      </a>
    </li>`;

const secao = (titulo, itens) => `
  <section class="secao">
    <h2 class="secao__titulo"><span>${esc(titulo)}</span></h2>
    <ul class="itens">${itens}</ul>
  </section>`;

let html = `
  <header class="topo">
    <span class="logo" role="img" aria-label="Recheados by Bi Confeitaria"></span>
    <h1 class="topo__titulo">Cardápio</h1>
    <p class="topo__sub">Docinhos no delivery <span aria-hidden="true">·</span> Bolos por encomenda</p>
    ${filete}
  </header>`;

html += '<div class="colunas">';
porCategoria(doces).forEach(({ categoria, itens }) => {
  html += secao(categoria, itens.map((p) =>
    linha(p, linkPedido(p.rotulo), p.preco && `<b>${esc(p.preco)}</b>`, 'pedir')).join(''));
});

html += '</div>';

const rodape = `
  <footer class="rodape">
    ${filete}
    <p class="rodape__contato">
      <a href="${esc(linkWhats('Oi, Bi! Vi o cardápio 🍰'))}">WhatsApp ${fone}</a>
      <span aria-hidden="true">·</span>
      <a href="${esc(CONTATO.instagram)}">@recheadosbybi</a>
      ${CONTATO.ifood ? `<span aria-hidden="true">·</span><a href="${esc(CONTATO.ifood)}">iFood</a>` : ''}
    </p>
    <p class="rodape__cidade">Feito à mão em Recife</p>
  </footer>`;

// Verso: bolos por encomenda, como pedir e contato (numa página nova, para imprimir frente e verso)
if (bolos.length) {
  html += `
  <div class="verso">
    <p class="verso__sobre">Por encomenda</p>
    <h2 class="verso__titulo">Bolos</h2>
    <ul class="itens itens--bolos">${bolos.map((p) =>
      linha({ ...p, descricao: [p.etiqueta, p.descricao].filter(Boolean).join(' · ') }, linkBolo(p.nome),
        p.preco && `<small>a partir de</small> <b>${esc(p.preco)}</b>`, 'encomendar')).join('')}
    </ul>
    <div class="como">
      <div><b>Docinhos</b><p>Escolha os sabores e chame no WhatsApp${CONTATO.ifood ? ' ou peça no iFood' : ''}. ${semPreco ? 'Os valores a Bi passa por lá.' : ''}</p></div>
      <div><b>Bolos</b><p>Combine com antecedência a data, o tamanho e o sabor. Pode mandar foto de referência.</p></div>
    </div>
    ${rodape}
  </div>`;
} else {
  html += rodape;
}

const carta = document.querySelector('[data-carta]');
carta.classList.toggle('carta--fotos', comFotos);
carta.innerHTML = html;
