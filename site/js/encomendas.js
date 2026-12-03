// Tipos de encomenda: o que aparece na seção "Encomendas" da página inicial e na página
// site/encomendas/?tipo=<id>. Por enquanto é editado à mão aqui; depois pode vir de uma aba
// "Encomendas" na planilha.
//
// Regras:
// - Texto que começa com "[PREENCHER" aparece destacado em amarelo no site, para ninguém esquecer.
// - fotos: ids dos bolos da planilha (recortes em img/bolos/recortes/<id>.webp). Lista vazia
//   mostra "fotos em breve".
// - tamanhos, sabores e detalhes: listas de texto; deixe [] para esconder o bloco.

export const TIPOS = [
  {
    id: 'bolos-decorados',
    nome: 'Bolos decorados',
    chamada: 'Para aniversário, chá, casamento ou só porque sim.',
    descricao: 'Bolo montado do seu jeito: sabor, tamanho, cores e acabamento combinados com a Bi, para a data da sua festa.',
    fotos: ['bolo-chocolate-morangos', 'bolo-lacos', 'bolo-melancia'],
    tamanhos: ['[PREENCHER: tamanhos, por exemplo "P · serve 15 pessoas"]'],
    massas: ['[PREENCHER: sabores de massa]'],
    recheios: ['[PREENCHER: sabores de recheio]'],
    detalhes: [
      ['Antecedência', '[PREENCHER: ex. 5 dias]'],
      ['Preço', '[PREENCHER: a partir de R$ … ou "sob consulta"]'],
    ],
  },
  {
    id: 'bolos-infantis',
    nome: 'Bolos infantis',
    chamada: 'Com o tema que a criança escolher.',
    descricao: 'Personagens, desenhos e festas temáticas: a Bi monta a decoração a partir do tema e das cores da festa.',
    fotos: ['bolo-mickey', 'bolo-carros', 'bolo-shrek'],
    tamanhos: ['[PREENCHER: tamanhos e quantas pessoas cada um serve]'],
    massas: ['[PREENCHER: sabores de massa]'],
    recheios: ['[PREENCHER: sabores de recheio]'],
    detalhes: [
      ['Antecedência', '[PREENCHER: ex. 7 dias]'],
      ['Topo e personagens', '[PREENCHER: inclusos? feitos de quê?]'],
      ['Preço', '[PREENCHER: a partir de R$ … ou "sob consulta"]'],
    ],
  },
  {
    id: 'doces-personalizados',
    nome: 'Doces personalizados',
    chamada: 'Docinhos com a cara da sua festa.',
    descricao: 'Doces finos e decorados nas cores e no tema do evento, para a mesa ou para presentear.',
    fotos: [],
    tamanhos: [],
    massas: [],
    recheios: ['[PREENCHER: quais doces e sabores]'],
    detalhes: [
      ['Quantidade mínima', '[PREENCHER: ex. 50 unidades]'],
      ['Antecedência', '[PREENCHER]'],
      ['Preço', '[PREENCHER: por cento ou por unidade]'],
    ],
  },
  {
    id: 'brigadeiros',
    nome: 'Brigadeiros',
    chamada: 'O clássico, no cento ou na caixinha.',
    descricao: 'Brigadeiros enrolados à mão, em sabores tradicionais e gourmet, para festa ou presente.',
    fotos: [],
    tamanhos: ['[PREENCHER: cento, caixa com 4, caixa com 12…]'],
    massas: [],
    recheios: ['[PREENCHER: sabores de brigadeiro]'],
    detalhes: [
      ['Quantidade mínima', '[PREENCHER]'],
      ['Antecedência', '[PREENCHER]'],
      ['Preço', '[PREENCHER: por cento ou por caixa]'],
    ],
  },
  {
    id: 'lembrancinhas',
    nome: 'Lembrancinhas',
    chamada: 'Para os convidados levarem um docinho para casa.',
    descricao: 'Lembrancinhas doces embaladas e personalizadas com o nome, a data ou o tema da festa.',
    fotos: [],
    tamanhos: [],
    massas: [],
    recheios: ['[PREENCHER: o que pode ir dentro]'],
    detalhes: [
      ['Quantidade mínima', '[PREENCHER]'],
      ['Personalização', '[PREENCHER: nome, data, tema, cores?]'],
      ['Antecedência', '[PREENCHER]'],
      ['Preço', '[PREENCHER: por unidade]'],
    ],
  },
];

export const pendente = (texto) => /^\[PREENCHER/.test(texto);
export const linkTipo = (tipo, base = '') => `${base}encomendas/?tipo=${tipo.id}`;
