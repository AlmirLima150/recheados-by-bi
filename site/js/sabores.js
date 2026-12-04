// Contatos e sabores num lugar só. Para mudar link, telefone ou sabor, edite aqui.

export const CONTATO = {
  // [PREENCHER: confirmar com a Bi se o número tem o 9 na frente: (81) 9 7901-6142]
  whatsapp: '5581979016142',
  instagram: 'https://www.instagram.com/recheadosbybi/',
  // [PREENCHER: link da loja no iFood]. Enquanto estiver vazio, o botão de delivery abre o WhatsApp.
  // Ao preencher, os botões passam a dizer "Pedir no iFood" sozinhos, mas revise os textos fixos que
  // falam do WhatsApp: index.html (porta Delivery), delivery/index.html (nota "Pedido" e FAQ "Como faço o pedido?").
  ifood: '',
};

export function linkWhats(mensagem) {
  return `https://wa.me/${CONTATO.whatsapp}?text=${encodeURIComponent(mensagem)}`;
}

export function linkPedido(sabor) {
  return CONTATO.ifood || linkWhats(`Oi, Bi! Quero pedir no delivery: ${sabor} 🍰`);
}

// Os produtos vêm da planilha "Produtos do cardápio" (Google Drive), via site/js/catalogo.js.
// Para mudar sabor, preço, foto ou categoria: edite a planilha e rode
//   python ferramentas/sincronizar_cardapio.py
// Ajustes finos por produto (cores, pasta de ingredientes, texto da mensagem) ficam em dados/ajustes.json.
import { PRODUTOS, ATUALIZADO } from './catalogo.js?v=20261203-2125';

// Fotos com a data da última sincronização no endereço: quando a planilha troca uma foto,
// o endereço muda e o cache do Cloudflare (4 h) não segura a foto antiga.
// `base` é o caminho até a pasta site/ ('' no site, '../' no cardápio).
const vFoto = `?v=${encodeURIComponent(ATUALIZADO)}`;
export const fotoDoce = (id, base = '') => `${base}img/doces/${id}.png${vFoto}`;
export const fotoBolo = (id, base = '') => `${base}img/bolos/recortes/${id}.webp${vFoto}`;

// Carrossel de "universos" do site: docinhos marcados como destaque, com foto.
// fundo: tom claro do universo · brilho: luz atrás do copo · tinta: nome gigante e detalhes
// ingrediente: pasta de recortes em img/ingredientes/<ingrediente>/ (vazio = sem ingredientes flutuando)
export const SABORES = PRODUTOS.filter((p) => !p.bolo && p.destaque && p.foto).map((p) => ({
  id: p.id, rotulo: p.rotulo, nome: p.nome, tipo: p.categoria, descricao: p.descricao,
  fundo: p.fundo, brilho: p.brilho, tinta: p.tinta, ingrediente: p.ingrediente, preco: p.preco,
}));

// Galeria de bolos do site. Recortes em img/bolos/recortes/<id>.webp.
// cardapio: false = "só no site" na planilha (bolos de personagem): fora do cardápio e do PDF.
export const BOLOS = PRODUTOS.filter((p) => p.bolo && p.foto).map((p) => ({
  id: p.id, titulo: p.nome, tipo: p.etiqueta || p.categoria,
  ...(p.mostrar === 'site' ? { cardapio: false } : {}),
  descricao: p.descricao, alt: p.alt,
}));

// Cardápio digital e PDF: tudo que está com "mostrar = sim", agrupado por categoria na ordem da planilha.
export const CARDAPIO = PRODUTOS.filter((p) => p.mostrar === 'sim');

export function porCategoria(lista) {
  const grupos = new Map();
  for (const p of lista) {
    if (!grupos.has(p.categoria)) grupos.set(p.categoria, []);
    grupos.get(p.categoria).push(p);
  }
  return [...grupos].map(([categoria, itens]) => ({ categoria, itens }));
}

export function linkBolo(titulo) {
  return linkWhats(`Oi, Bi! Vi o bolo "${titulo}" no site e quero um assim para o dia ___. `);
}
