// Ingredientes que flutuam em volta do copo: recortes de imagens geradas no Canva,
// em img/ingredientes/<pasta>/<n>.webp. PECAS diz quantas peças cada pasta tem.

export const PECAS = { maracuja: 6, nutella: 6, oreo: 5, pacoca: 4, chocolate: 5, biscoito: 5, leite: 6, limao: 6 };

// Lugares em volta do copo, em % da cena: [x, y, largura em vmin, camada, profundidade de parallax]
// camada: 'tras' fica atrás do copo, 'frente' passa na frente; 'longe' e 'perto' ganham desfoque.
export const LUGARES = [
  { x: 22, y: 26, w: 15, camada: 'tras', prof: 0.6 },
  { x: 78, y: 30, w: 17, camada: 'tras', prof: 0.8 },
  { x: 30, y: 68, w: 10, camada: 'tras', prof: 0.4, longe: true },
  { x: 70, y: 70, w: 12, camada: 'tras', prof: 0.5 },
  { x: 62, y: 14, w: 7, camada: 'tras', prof: 0.3, longe: true },
  { x: 95, y: 50, w: 20, camada: 'frente', prof: 1.4, perto: true },
];

export function pecasDe(pasta) {
  const n = PECAS[pasta] || 0;
  if (!n) return []; // produto novo sem pasta de ingredientes: só o copo
  return LUGARES.map((lugar, i) => ({ ...lugar, src: `img/ingredientes/${pasta}/${(i % n) + 1}.webp` }));
}
