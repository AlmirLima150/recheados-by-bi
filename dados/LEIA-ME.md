# Cardápio: como adicionar ou mudar produtos

A planilha **Produtos do cardápio** fica no Google Drive, na pasta *Cardápio Recheados by Bi*. Ela é a fonte de tudo:
- o cardápio digital (`site/cardapio/`);
- o PDF (`entregas/cardapio-recheados-by-bi.pdf`);
- o carrossel e a galeria de bolos do site.

## Para a Bi (pelo celular)

1. Abra a planilha e adicione uma linha. Preencha `nome`, `categoria` e `descrição`. O `preço` é opcional.
2. **Foto:** suba a foto na pasta *Fotos*. No Drive, abra o menu dela, toque em "Copiar link" e cole o link na coluna `foto`. Pode ser uma foto normal: o fundo é tirado automaticamente.
3. **Tirar um sabor do ar sem apagar a linha:** escreva `não` na coluna `mostrar`.
4. Avise o Almir para publicar. A planilha sozinha não muda o site.

## Colunas

| coluna | o que vai |
| --- | --- |
| id | Deixe em branco num produto novo: o comando cria um. **Não mude o id de um produto que já existe**, porque é ele que liga o produto à foto. |
| mostrar | `sim` (ou vazio), `não`, ou `só no site`. Use `só no site` para bolos de personagem, que ficam fora do cardápio e do PDF. |
| destaque | Só para docinhos. `sim` dá ao produto uma página própria no PDF e um lugar no carrossel do site. Use em 4 a 8 produtos; os outros entram em grade por categoria. |
| categoria | Texto livre, por exemplo "Copo da felicidade" ou "Tortinha". As categorias aparecem na ordem da planilha. Se o nome tiver "bolo", o produto vai para encomendas. |
| preço | `12`, `12,5` ou `R$ 12,50` viram "R$ 12,50". Em branco, o preço não aparece. |
| etiqueta | Opcional, por exemplo "Aniversário". Aparece embaixo do nome dos bolos. |
| foto | Link da foto na pasta *Fotos* do Drive, ou o nome de um arquivo na pasta `fotos-cardapio/` do projeto. Em branco, o produto mantém a foto que já tem. |

## Para publicar (Almir)

Rode na pasta do projeto:

```
python ferramentas/sincronizar_cardapio.py
```

O comando faz isto:
- lê a planilha;
- recorta as fotos novas;
- calcula as cores dos produtos novos;
- gera `site/js/catalogo.js` e os dois PDFs em `entregas/`: o carrossel 4:5 (`cardapio-recheados-by-bi.pdf`) e a carta tipográfica em frente e verso, sem fotos (`cardapio-recheados-by-bi-carta.pdf`) e com fotos (`cardapio-recheados-by-bi-carta-com-fotos.pdf`);
- mostra avisos, como produto sem foto ou sem id.

**Antes de publicar, confira as fotos novas que ele listar:** o recorte tem que estar bom e não pode aparecer nome de criança.

- `--verificar` só mostra o relatório, sem mudar nada.
- Se a planilha não abrir, vier com as colunas erradas ou quase vazia, o comando para e não mexe em nada.

**Ajustes finos**, como cores escolhidas à mão, a pasta de ingredientes flutuando ou o texto da mensagem do WhatsApp, ficam em `dados/ajustes.json`, pelo `id` do produto.

**Fotos do iPhone:** fotos em HEIC só funcionam com `pip install pillow-heif`. Sem ele, mande a foto em JPEG (por exemplo, compartilhando pelo WhatsApp e salvando de volta).

**Depois de sincronizar, publique:** faça commit e push na `main`. O Coolify coloca o site no ar em até 2 minutos.

**Cache (Cloudflare guarda CSS, JS e fotos por 4 h):**
- O comando acima já resolve sozinho. Ele troca a versão (`?v=...`) dos links de CSS e JS, e as fotos passam a levar a data da planilha no endereço. Assim, quem abre o site recebe o catálogo e as fotos novas na hora.
- Se você mudar CSS ou JS à mão, rode `python ferramentas/versao.py` antes do commit. Sem isso, a mudança pode levar até 4 horas para aparecer.
- `python ferramentas/versao.py --checar` mostra os links de CSS ou JS que ficaram sem `?v=`.

**Requisito:** a planilha e a pasta *Fotos* precisam estar compartilhadas como "Qualquer pessoa com o link: leitor". Sem isso, o comando não consegue baixar os dados.
