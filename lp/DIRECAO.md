# Direção — Recheados by Bi Confeitaria

> Memória do pacote lp-*. Toda skill lê este arquivo antes de agir. Atualize quando algo mudar.

## Brief

- **Assunto:** Recheados by Bi, confeitaria de Recife (DDD 81). Vende docinhos de pote e de copo (copos da felicidade, tortinhas, mousse, pavê) por delivery e faz bolos por encomenda.
- **Público:** quem chega pelo Instagram (@recheadosbybi, link da bio) ou recebe o link pelo WhatsApp, quase sempre no celular e com vontade de comer doce agora.
- **Trabalho da página:** duas ações, uma em cada parte. Docinhos: **pedir no delivery**. Bolos: **chamar no WhatsApp para encomendar**.
- **Restrições da marca:** logo (serifa fina de alto contraste em caixa-alta, rosa/magenta sobre #ffe8fa, "CONFEITARIA" em arco e um fouet). As fotos dela já têm cenário fixo: parede lilás-rosa (#eda0f2) e mesa magenta (#d20d9a).
- **Conteúdo disponível:** 8 fotos reais de docinhos e 6 de bolos (os nomes das crianças estão pixelados). Ainda não há preços, link do iFood, depoimentos nem endereço.

## Vernáculo

1. O copo transparente de 300 ml com as **camadas aparecendo pela parede**: creme, calda, massa, creme.
2. O pote retangular com tampa (pavê e tortinhas).
3. O bico de confeitar e a espiral de chantilly no topo do copo.
4. O fouet, que já está na logo.
5. A etiqueta redonda de sabor colada na tampa.
6. O disco de papelão debaixo do bolo.
7. A fita de cetim marrom do bolo de laços.
8. A bolsa térmica do motoboy, e o "pra hoje".
9. O cenário de foto da Bi: a parede lilás encontrando a mesa magenta numa linha reta.
10. Palavras do ofício: recheio, cobertura, camada, calda, ganache, copo da felicidade, encomenda, "sai hoje".

**Artefato-âncora:** **o copo da felicidade visto de lado, com as camadas.** Cada sabor é uma pilha de faixas horizontais de cor. Daí saem o fundo de cada "universo" (faixas na cor das camadas daquele sabor), o ritmo vertical da página e a transição entre sabores (as camadas sendo despejadas).

## Plano

### Cor

| nome | hex | papel | de onde veio |
| --- | --- | --- | --- |
| algodão-doce | #FFE8FA | fundo dominante | fundo da logo |
| ganache | #3B1424 | texto | ganache e brownie das fotos |
| magenta-mesa | #D20D9A | ação, identidade | a mesa magenta do cenário das fotos |
| maracujá | #F5B800 | acento raro (selo "sai hoje") | a calda do copo de maracujá |

Cada sabor tem a própria paleta de universo (fundo, camada e tinta), definida em `site/js/sabores.js`: o maracujá em amarelo-calda, o oreo em preto e branco, o limão em verde-raspa, e assim por diante.

### Tipo

- **Display:** Bodoni Moda (opsz, ital) para nomes de sabor gigantes, em itálico, atrás do copo. Conversa com a serifa fina de alto contraste da logo.
- **Texto:** Bricolage Grotesque (wdth, opsz) para corpo, botões e etiquetas. É grotesca popular e calorosa, o tom de pedido rápido e não de boutique.
- **Escala:** 1.333 · **Forma:** redonda (copo, tampa e etiqueta são redondos) · **Densidade:** normal

### Layout

Hero, alternativa A (vitrine em grade):
```
[logo]                         [Docinhos][Bolos]
 Docinhos que saem hoje
 [copo][copo][copo][copo]
 [copo][copo][copo][copo]
```
Hero, alternativa B (o universo do sabor ocupa a tela):
```
[logo]                    [Docinhos · Bolos]
═══════ camada 1 (cor do creme) ═════════════
   M a r a c u j á        (Bodoni itálico gigante)
 ‹        [ COPO RECORTADO ]        ›   ° ° sementes flutuando
═══════ camada 2 (cor da calda) ═════════════
 03/08   Copo da felicidade      [Pedir no delivery]
 ( ) ( ) (●) ( ) ( ) ( ) ( ) ( )  ← miniaturas
═══════ camada 3 ════════════════════════════
```
**Escolha:** B. É a experiência que o pedido descreve (o reel de "universos"), e cada sabor ganha a tela inteira. A grade A fica como fallback sem JavaScript.

Alinhamento: o universo é centrado no copo, porque o produto é o eixo. A seção de bolos e o rodapé são alinhados à esquerda.

### A coisa memorável

**As camadas.** Ao trocar de sabor, o fundo é "despejado" de novo: as faixas horizontais com as cores das camadas daquele copo descem uma a uma, como recheio caindo no copo.

### Princípios

- O produto real aparece sempre recortado e grande. Nada de ilustração no lugar da foto.
- Os ingredientes flutuantes são ilustrações SVG simples, feitas para a página: sementes, biscoito, gota de Nutella, raspa de limão.
- Cada sabor muda só fundo, tinta e ingredientes. O resto da interface fica igual.
- Os bolos ficam no cenário de verdade dela, lilás sobre magenta, sem recorte.

### Proibições deste projeto

- Nenhum gradiente roxo-azul, nenhum glassmorphism, nenhum card com sombra flutuando.
- Nenhum depoimento, nota, número de clientes ou selo inventado.
- Nenhum ícone em quadradinho colorido.
- Nenhum nome de criança visível. Só entram as fotos de `site/img/bolos/`, que já estão pixeladas.

## Teste do genérico

- Outro cliente do mesmo setor chegaria neste plano? Um universo por sabor, talvez. Mas as faixas tiradas das camadas do copo dela, o cenário lilás sobre magenta e a serifa da logo são dela. Mudei o fundo de cor chapada para faixas de camada por causa disso.
- Trocando o logo pelo do concorrente, a página continua servindo? Não. As fotos, o cenário e os sabores são os da Bi.

## Registro

| data | o que foi tentado | ficou? | por quê |
| --- | --- | --- | --- |
| 29/11/2026 | Higgsfield para gerar visuais cinematográficos | não | o MCP só tem leitura e a conta é grátis com 10 créditos; usamos recorte local (rembg) + GSAP |
| 29/11/2026 | Recorte no Canva | não | a API só devolve uma prévia de 150x200 |
| 29/11/2026 | v1: faixas de "camadas" em cores fortes + ingredientes em SVG | não | Almir reprovou. Os copos têm tom rosado (reflexo do fundo magenta das fotos) e brigavam com amarelo, preto e marrom chapados; os SVGs ficaram com cara de clip-art |
| 03/12/2026 | Pedido da Bi em dois áudios de 01/12: o site virou três páginas. A entrada (/) tem a logo e duas portas, Delivery e Encomendas. O /delivery/ é a página cinematográfica com a lista "Todos os docinhos" (foto, e preço quando a planilha tiver). O /encomendas/ tem os tipos (bolos decorados, bolos infantis, doces personalizados, brigadeiros, lembrancinhas), e cada tipo tem galeria de inspiração e ficha com tamanhos, sabores e antecedência. | em avaliação | "para não ficar junto na mesma página". Os dados dos tipos estão em site/js/encomendas.js, e o que falta saber está marcado [PREENCHER]. |
| 03/12/2026 | Revisão de copy (/lp-anti-ia + /lp-secoes). Cortadas afirmações sem fonte (macio/crocante, "uma camada por vez", brigadeiro "enrolado à mão, gourmet", "doces finos", "no cento ou na caixinha", lembrancinha "personalizada com nome", "receba ou retire"); cortado texto que fala do site ("a página muda de cor", "2 jeitos de pedir", "Recife é de onde sai", "um de cada vez"); "8 sabores" virou "8 docinhos"; botões de pedido unificados em "Pedir pelo WhatsApp" (vira "Pedir no iFood" sozinho); tirada a numeração 01–04 das seções, das notas e dos tipos; " · " trocado por frase; concordância de "fotos em breve" corrigida. Nota do detector: 55 → 44, mas a queda vem das duas exceções marcadas abaixo; o detector pesa a regra e não a quantidade, então as correções de texto não mexem na nota. O que sobra é CSS (vidro, hover, raio, colunas). | sim | Exceções justificadas: `destaque-palavra` (o itálico em Bodoni no título é a voz da logo; tirado só onde não marcava nada: "quem", "seu") e `numeracao-falsa` no contador 01/08 do carrossel e nos passos da encomenda, que são sequência real. Pendentes com a Bi: os [PREENCHER] e a descrição "Delicado e elegante." e a etiqueta "Para qualquer dia", que vêm da planilha. |
| 30/11/2026 | v3 "cinematográfica" (skill landing-page-cinematografica): abertura coreografada (UI entra em blur→foco, Replay), copy à esquerda, cluster com 2 cards escuros recortando o próprio copo em canvas, faixa inferior com o seletor, e abaixo a seção editorial (bento de 4 notas, faixa de métricas, FAQ, fechamento). Adicionada a JetBrains Mono. | em avaliação | pedido do Almir. Os cards escuros com sombra quebram a proibição de "card com sombra flutuando", e isso foi aceito por ser a linguagem da skill. As métricas são só fatos (8 sabores, 6 bolos, 2 jeitos de pedir, Recife), sem avatares nem números inventados. A v2 está guardada em versoes/v2/. |
| 29/11/2026 | v2, a partir de uma ideia gerada no Canva: fundos claros em tom pastel do sabor com brilho atrás do copo, entrada em círculo ("calda espalhando"), ingredientes reais gerados no Canva e recortados, nome gigante atrás do copo, ficha embaixo à esquerda, pílulas de sabor embaixo à direita, texto vertical | sim | combina com o rosado dos copos e fica editorial; a coisa memorável agora é o nome gigante atrás do copo com os ingredientes reais flutuando em profundidade (com desfoque) |
