// Cardápio digital. Os produtos vêm da planilha (via ../js/catalogo.js, gerado pelo comando
// python ferramentas/sincronizar_cardapio.py). Contatos e links ficam em ../js/sabores.js.
import { CARDAPIO, CONTATO, porCategoria, linkPedido, linkWhats, linkBolo, fotoDoce, fotoBolo } from '../js/sabores.js?v=20261201-0043';

const el = (tag, attrs = {}, ...filhos) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'style') for (const [p, val] of Object.entries(v)) n.style.setProperty(p, val);
    else n.setAttribute(k, v);
  }
  n.append(...filhos.filter(Boolean));
  return n;
};
const ancora = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const cores = (p) => ({ '--fundo': p.fundo, '--brilho': p.brilho, '--tinta': p.tinta });

// Foto recortada ou, sem foto, a inicial do produto no tom dele
const foto = (p, src, classe, eager) => el('span', { class: classe, style: cores(p) },
  p.foto
    ? el('img', { src, alt: p.bolo ? p.alt : '', loading: eager ? 'eager' : 'lazy', decoding: 'async' })
    : el('span', { class: 'sem-foto', 'aria-hidden': 'true' }, p.nome.trim()[0]));

const doces = porCategoria(CARDAPIO.filter((p) => !p.bolo));
const bolos = CARDAPIO.filter((p) => p.bolo);
const raiz = document.querySelector('[data-categorias]');
const atalhos = document.querySelector('[data-atalhos]');

let n = 0;
doces.forEach(({ categoria, itens }) => {
  const id = ancora(categoria);
  atalhos.append(el('a', { href: `#${id}` }, categoria));
  const lista = el('ol', { class: 'lista' });
  itens.forEach((p) => {
    lista.append(el('li', {},
      el('a', { class: 'item', href: linkPedido(p.rotulo), target: '_blank', rel: 'noopener', style: cores(p) },
        foto(p, fotoDoce(p.id, '../'), 'item__foto', n++ < 3),
        el('span', { class: 'item__texto' },
          p.etiqueta && el('span', { class: 'item__tipo' }, p.etiqueta),
          el('span', { class: 'item__nome' }, p.nome),
          p.descricao && el('span', { class: 'item__desc' }, p.descricao)),
        p.preco
          ? el('span', { class: 'item__preco' }, `R$ ${p.preco}`)
          : el('span', { class: 'item__seta', 'aria-hidden': 'true' }, '↗'),
        el('span', { class: 'sr-only' }, `, pedir ${p.rotulo}`)),
    ));
  });
  raiz.append(el('section', { id, 'aria-labelledby': `t-${id}` },
    el('h2', { class: 'secao', id: `t-${id}` }, el('span', { 'aria-hidden': 'true' }), categoria),
    lista));
});
if (CARDAPIO.some((p) => !p.bolo && !p.preco)) document.querySelector('[data-nota-precos]').hidden = false;

const secaoBolos = document.querySelector('#bolos');
if (bolos.length) {
  atalhos.append(el('a', { href: '#bolos' }, 'Bolos'));
  const grade = document.querySelector('[data-lista-bolos]');
  bolos.forEach((p) => {
    grade.append(el('li', {},
      el('a', { class: 'bolo', href: linkBolo(p.nome), target: '_blank', rel: 'noopener' },
        foto(p, fotoBolo(p.id, '../'), 'bolo__foto'),
        el('span', { class: 'bolo__nome' }, p.nome),
        el('span', { class: 'bolo__tipo' }, [p.etiqueta, p.preco && `a partir de R$ ${p.preco}`].filter(Boolean).join(' · '))),
    ));
  });
} else {
  secaoBolos.remove();
}

const pedidoGeral = CONTATO.ifood || linkWhats('Oi, Bi! Vi o cardápio e quero fazer um pedido no delivery 🍰');
document.querySelectorAll('[data-pedir-geral]').forEach((a) => { a.href = pedidoGeral; });
document.querySelectorAll('[data-encomenda]').forEach((a) => {
  a.href = linkWhats('Oi, Bi! Vi o cardápio e quero encomendar um bolo para o dia ___. A ideia é: ');
});
