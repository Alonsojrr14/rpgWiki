# Como a wiki funciona

Site estático, sem framework e sem dependência. O navegador lê os arquivos como estão.

## Pastas

| Pasta | O que tem | Quem escreve |
|-------|-----------|--------------|
| `livros/`, `Livros - Deuses/`, `LORE.md` | Os textos | Você |
| `locais.js` | Reinos, localidades, lugares, habitantes e rotas | Você |
| `dados/` | Verbetes, linha do tempo, lista de documentos, mapa | Você |
| `dados/ruas/` | Ruas e bairros de cada localidade, em cima e embaixo, e os lugares das cidades de baixo | Você |
| `gerado/` | Índice de busca, citações, dados do mapa por reino, o mundo de baixo e, em `gerado/ruas/`, o que a planta de cada reino usa | `ferramentas/gerar.mjs`, nunca à mão |
| `assets/mapa/`, `assets/simbolos/` | O mapa pintado, as vistas de cada reino e os símbolos | `ferramentas/mapa/` e `ferramentas/simbolos.mjs` |
| `js/`, `css/` | Código e estilos | |
| `ferramentas/`, `testes/` | Gerador, verificador e testes (Node, sem instalar nada) | |

## Depois de mudar qualquer texto ou dado

```
node ferramentas/gerar.mjs
node --test testes/*.test.mjs
```

O primeiro refaz o índice e as citações. O segundo falha se houver link quebrado, relação com verbete que
não existe, nome repetido, travessão, arquivo gerado velho ou `id` duplicado.

Lugar novo de `locais.js` entra também em `livros/apendice-reinos.md`, que repete os mesmos campos por extenso.

Para ver no navegador: `python -m http.server` na raiz e abrir `http://localhost:8000`.

## Verbetes

Cada arquivo de `dados/` chama `Aedros.registrar(tipo, [ ... ])`. Tipos: `personagem`, `deus`,
`organizacao`, `item`, `criatura`, `conceito`. O endereço é `verbete.html?id=tipo/id`.

| Campo | Obrigatório | Para que serve |
|-------|-------------|----------------|
| `id` | sim | Letras minúsculas, números e hífen. Não mude depois de publicado; se um verbete sair ou mudar de `id`, ponha o antigo em `MUDARAM`, em `js/verbete.js`. |
| `nome`, `epiteto`, `resumo` | sim | Epíteto: uma linha curta. Resumo: uma ou duas frases, até 220 letras. |
| `aliases` | não | Outros nomes. Viram link e entram na busca. Não podem repetir nome de outro verbete. |
| `mencoes` | não | Troca a lista de nomes procurados nos textos, quando o nome é palavra comum. |
| `etiquetas` | não | Assuntos do verbete. |
| `ficha` | não | Pares `[rótulo, valor]`, livres. Valor pode ser lista. Aceita negrito. |
| `trechos` | não | Texto trazido do livro: `{ titulo, doc, secao }`, `{ titulo, doc, termo }` ou só `{ titulo, doc }`. |
| `texto` | não | Markdown, só para o que não existe em nenhum livro. |
| `relacoes` | não | `{ com: 'personagem/merlin', como: 'Mestre', inverso: 'Aprendiz' }`: o outro é o mestre deste. Declare de um lado só; o outro lado aparece sozinho. |
| `retrato` | não | Caminho da imagem. Sem ela, aparece o símbolo do verbete. |
| `reino` | não | `reino/surass`. Põe a vista do reino no alto do verbete e o verbete na página do reino. |

- `secao` é o `id` do título no Markdown (texto em minúsculas, sem acento, com hífen).
- `termo` pega o parágrafo que começa com `**Termo**` ou a linha de tabela cuja primeira célula é `**Termo**`.
- Arquivo sem extensão, de texto puro, leva `simples: true` no trecho.

`dados/cronologia.js` guarda as eras: `title`, `livro` (arquivo e seção do livro que conta a era) e `events`,
pares `[data, texto]`. O endereço de um acontecimento é a posição dele na era, então acrescente no lugar
certo sabendo que os seguintes mudam de número. `dados/acervo.js` lista os livros que existem dentro do
mundo; o texto de cada um vem do Livro VIII.

## Símbolos

`dados/simbolos.js` diz qual desenho do [game-icons.net](https://game-icons.net) (CC BY 3.0) cada verbete e
cada reino usa, no formato `autor/desenho`. Verbete novo precisa de uma linha ali. Depois rode
`node ferramentas/simbolos.mjs`: ele baixa o que falta, apaga o que sobrou e refaz `assets/simbolos/CREDITOS.md`.
O crédito no rodapé é exigência da licença.

## Componentes

Nada na tela é componente pronto do navegador ou do celular. O que existe é nosso, em `js/controles.js` e
`css/componentes.css`, e um teste falha se um `<select>`, uma dica `title` ou um link direto para PDF voltar.

| Em vez de | Use |
|-----------|-----|
| `<select>` | `A.escolha({ nome, rotulo, opcoes: [[valor, texto, emblema]], valor, id })`. O valor fica num campo escondido, que dispara `input` e `change`. `A.definirEscolha(campo, valor)` troca por código. |
| `<input type="search">` | `A.entrada({ nome, rotulo, valor, dica })` |
| `<input type="checkbox">` | `<label class="chave">Texto<input type="checkbox" role="switch"></label>` |
| `title="..."` | `data-dica="..."` |
| link para PDF | `ler.html?livro=`, com as páginas feitas por `ferramentas/paginas.py` |

Os sinais `✦`, `⚠`, as setas e os traços de árvore vêm da fonte `sinais.woff2`, desenhada em `ferramentas/sinais.py`.
Sinal novo que as letras do site não tenham precisa entrar ali, senão cada aparelho mostra o seu.

## Mapa

| Arquivo | O que tem |
|---------|-----------|
| `dados/mapa.js` | Contorno do continente, lugares fora dos reinos e, de cada túnel, os reinos (`reinos`), se é de água (`agua`) ou estreito (`estreito`) e o relevo que atravessa (`passa`) |
| `dados/relevo.js` | Nome e ponto de cada mar, serra, rio e mata, com o que ele vira embaixo, e as 26 entradas (`ENTRADAS`) |
| `dados/territorios.js` | Fronteira de cada reino, ponto e divisa de cada localidade |
| `dados/rios.js` | O leito dos rios da superfície, com a largura, saído das mesmas listas que `pintar.py` usa. É o que mantém o rio nítido de perto |
| `dados/tuneis.js` | Traçado dos túneis |
| `dados/estradas.js` | Traçado das estradas e rotas da superfície, em pedaços: `t` é terra, `p` é ponte, `b` é barco e `c` é canal, a via fluvial que a pintura não mostra |
| `dados/fundos.js` | Contorno dos lagos e dos vãos de baixo, como `subsolo.py` os pinta |
| `assets/mapa/superficie.webp`, `subsolo.webp` | Os dois mapas pintados. Os `-p` são a versão leve, trocada pela grande ao aproximar |
| `assets/mapa/fronteiras.webp` | A faixa de cor que acompanha as fronteiras |
| `assets/mapa/reinos/` | Vista de cada reino, por cima e por baixo |
| `assets/mapa/legenda/` | Pedaços da pintura usados na legenda do subterrâneo |

Quando uma localidade muda de nome, entra ou sai de `locais.js`, refaça na pasta `ferramentas/mapa`, nesta ordem
(precisa de Python com numpy, scipy, contourpy e Pillow; leva uns seis minutos):

```
python territorios.py
python fronteiras.py
python pintar.py 4
python rios.py
python lua.py
python chao.py 1
python subsolo.py 4
python subsolo.py fundos
python recortes.py
node estradas.mjs
```

Localidade nova ganha posição pelo texto de `regiao`, ou por `POSTOS`, no começo de `territorios.py`, quando ocupa ilha
ou terra vazia; a que já está em `dados/territorios.js` fica onde está, e se move
editando o ponto ali e rodando `territorios.py` de novo. Serras, rios e lagos estão nas listas do começo de
`pintar.py`. As fronteiras, as divisas e o que não estava no mapa original foram inventados.

As cidades de baixo são lidas de `livros/apendice-mundo-de-baixo.md`: título `### Nome · sob Reino`, os campos em
negrito e, em `**Vilas.**`, uma ficha por vila: `- **Nome** *(sob Localidade, ~população)*: descrição`, seguida de
`*Vive de:*`, `*Costume:*` e `*Quem procurar:*`. Túnel novo entra em `caminhosDeBaixo`, em `dados/mapa.js`, e no apêndice.

O chão de baixo é o de cima virado do avesso. `subsolo.py` lê as serras, os rios, as matas e o mar de `pintar.py` e
troca cada um: água vira rocha, serra vira vão, mata vira raiz, lavoura vira musgo. Os lagos que já estavam escritos
no apêndice são exceção e ficam em `LAGOS`. O nome de cada par está em `dados/relevo.js`. O texto do lado de baixo
fica no mesmo apêndice, em "O relevo ao contrário", e o do lado de cima, em `livros/apendice-relevo.md`.

Tudo o que abre no mapa precisa de descrição: `verificar.mjs` acusa nome sem texto, texto curto demais, texto sem
nome e túnel sem distância.

Os tempos de viagem saem de `dados/viagem.js`: a escala (`kmPorUnidade: 5.2`, que dá 8,7 milhões de km² de terra), a velocidade
e as horas por dia de cada jeito de ir, o quanto cada chão rende e o quanto a estrada faz de curva. `js/viagem.js` procura o
caminho mais rápido por terra sobre `dados/chao.js`, uma grade de 256 por 192 com o tipo de chão que o mapa pinta, e só
atravessa água quando compensa. Os caminhos de baixo medem o próprio traçado, em `dados/tuneis.js`. As tabelas dos dois
apêndices repetem esses números, e um teste acusa se diferirem.

Estradas, rotas entre reinos e o campo `regiao` também dizem o tempo por escrito, sempre com o jeito de ir ("onze dias de
carroça", "um dia de barco"). `testes/tempos.test.mjs` recalcula cada um e acusa o que não bater com o mapa.

### Estrada, ponte e barco

Nenhuma estrada passa por cima da água sem aviso. `ferramentas/mapa/estradas.mjs` traça cada uma sobre o contorno do
mapa e a divide em pedaços, e quem decide é o tempo de viagem que o texto já diz:

| Quando | O que acontece |
|---|---|
| A viagem é a pé e há rio no caminho | Ponte |
| A viagem é a pé e há mar ou lago no caminho | A estrada dá a volta. Se a volta for grande demais, ponte no ponto mais estreito |
| A viagem inclui barco | Estrada até a margem, travessia tracejada em branco com um veleiro, estrada de novo |
| `duracao` da rota começa por "de barco", ou o `tipo` da estrada é marítimo, fluvial ou costeiro | Navega o quanto der |

O mapa grande e a visão de perto leem o mesmo arquivo. De perto, `caminhoEntre`, em `js/planta-tela.js`, emenda o traçado
no portão ou no cais da cidade, e `js/chao-perto.js` afasta a estrada do leito do rio e refaz a divisão sobre a costa
detalhada. Embaixo, a estrada segue o túnel, contorna os lagos e cruza vão e rio por ponte; só o Rio Mudo se navega.
O gerador resume pontes e travessias em `gerado/travessias.js`, que a página dos reinos mostra em "Na água".
Mudou estrada, rota ou posição de localidade, rode `node ferramentas/mapa/estradas.mjs` (perto de um minuto) e depois o
gerador. `testes/estradas.test.mjs` acusa estrada na água, barco em terra e rota cujo texto e traçado discordam.

## Ruas

Toda localidade, em cima e embaixo, tem planta com ruas, casas e lugares, e ela fica **dentro do próprio mapa**, no lugar
da localidade: é aproximar até as ruas aparecerem, ou usar "Ver as ruas", que voa até lá. Não há troca de tela. A câmera é
uma só, a de `js/pagina-mapa.js`, medida em pixels por unidade do mapa:

| Escala | O que se vê |
|---|---|
| até `LONGE` (9) | Só o mapa pintado, com fronteiras, estradas e marcas |
| de `LONGE` a `PERTO` (24) | A pintura vira o chão de perto, e cada marca vira a cidade desenhada |
| de `PERTO` a `FUNDO` (2600) | O chão de perto, com as ruas. Longe de qualquer cidade para em `CAMPO` (60), para sempre haver uma referência à vista |

Com o mapa parado, `chegar` desenha as localidades à vista, uma de cada vez, e abre o painel daquela que está no centro.
`js/chao-perto.js` faz o chão: cores tiradas da pintura já sem o borrão da costa, matas, picos, e uma beira só em volta de
costa, rios, riachos e enseadas. O tamanho da cidade no mapa é maior que o real, como em mapa antigo; dentro dela, a régua
e os caminhos usam metros de verdade.

A planta não é um arquivo: `js/planta.js` a calcula na hora, sempre igual, a
partir da ficha. O sorteio usa a chave da localidade como semente.

| De onde vem | O que decide |
|-------------|--------------|
| `populacao` | Quantas casas e, a partir de mil pessoas, cidade com quarteirões em vez de povoado |
| `arquitetura` | A forma do povoado (em fila, em roda, em cruz, em degraus, sobre estacas, um prédio só), a muralha e a paliçada |
| Posição no mapa | Para que lado fica o mar, o tipo de chão e para onde saem as estradas e os barcos |
| `dados/ruas/<reino>.js` | O nome e a nota de cada rua e bairro. `nomes` guarda nomes de reserva para as ruas que sobram |
| `lugares`, em `locais.js` | Os pinos. `onde` com o nome de uma rua daqui põe o lugar nela; `zona: 'Arredores'` o põe fora das casas |
| `dados/plantas.js` | As categorias dos pinos e o comércio comum (padaria, sapataria...), que aparece conforme a população |

Embaixo, a cidade fica à beira d'água quando a ficha fala em cais, lago ou maré e há um lago perto dela em `dados/relevo.js`.

`js/planta-tela.js` desenha as plantas e os alfinetes por cima desse chão, `js/planta-guia.js` cuida do painel, da busca e do "Como chegar" (70 metros por minuto),
e `js/gestos.js` tem o arrastar e o aproximar que o mapa e a planta usam. `node ferramentas/plantas.mjs` confere todas as
plantas, e aceita um intervalo (`0 160`) para dividir o trabalho; o teste confere uma amostra. `livros/apendice-ruas.md` é
escrito pelo gerador: mude em `dados/ruas/`.

## Moon Island

A forma da ilha segue a fase real da lua, calculada em `js/lua.js`. O painel dela troca de fase, e o texto de cada uma fica em
`dados/lua.js`. Na lua nova a ilha e o nome somem do mapa, mas a busca e o endereço continuam abrindo o painel.
`ferramentas/mapa/lua.py` pinta o mar sem a ilha e o chão dela inteira.

## Mapa dos planos

`planos.html` mostra a roda dos planos nas duas eras. O texto de cada plano mora só em `livros/apendice-planos.md`: o painel
lê a seção pelo título, e os parágrafos que começam com `**Na Era do Multiverso.**` e `**Hoje.**` ganham destaque conforme a era.

| Arquivo | O que tem |
|---------|-----------|
| `dados/planos.js` | Medidas do desenho (`DESENHO_DOS_PLANOS`, em JSON puro, lido também pelo pintor) e a lista de planos (`PLANOS`): título no apêndice, nome no mapa, nome completo, verbete ligado e, nas terras perdidas, o desenho |
| `ferramentas/mapa/planos.py` | Pinta `assets/planos/`. Pede numpy e Pillow. Dá para pintar só uma parte: `python ferramentas/mapa/planos.py roda`, `mundos` ou `aedros` |

Plano novo pede seção no apêndice e linha em `PLANOS`; terra perdida nova troca um `outra` de `mundos` pelo desenho dela.
`testes/planos.test.mjs` acusa o que faltar.

## Mapa em 3D (beta)

`mapa-3d.html`, no menu Beta, é o mapa inteiro em relevo, em cima e embaixo. Usa os mesmos dados e endereços de `mapa.html` e não muda nada nele nem em `planos.html`. Altura, forma das casas e tamanho dos lugares são desenho da página, não são cânone.

- `js/mapa3d-forma.js` calcula as alturas: a costa e os rios vêm de `dados/`, e as montanhas são as mesmas da pintura, uma por uma. Rio sempre desce, e porto fica no nível do mar.
- `js/mapa3d-oficina.js` roda num Web Worker: faz o relevo e a planta de cada localidade, com `js/planta.js`.
- `js/mapa3d-cena.js` tem chão, mar, luz, câmera e gestos; `js/mapa3d-mundo.js` põe as matas, estradas, túneis, marcas e a Ilha da Lua; `js/mapa3d-pecas.js` tem as miniaturas vistas de longe; `js/mapa3d-cidade.js` ergue a cidade de perto; `js/pagina-mapa-3d.js` cuida de letreiros, painel, busca e endereço.
- `js/mapa3d-obras.js` ergue as construções de perto, dentro da oficina: a casa comum de cada região (enxaimel, palha, pedra, taipa, mundo de baixo), o que cada tipo de lugar tem de seu (`TIPOS`: templo, forja, farol, arena...), muralha, castelo, praça e cais. O número da `MATERIA` em cada face diz ao material de `js/mapa3d-cidade.js` se ele desenha telha, bloco, viga ou janela. Tipo de lugar novo cai na loja comum até ganhar linha em `TIPOS`.
- `js/mapa3d-vida.js` dá vida a todas as localidades, em cima e embaixo: na oficina escolhe por onde se anda, navega e pasta; na página move gente, carroças, barcos, rebanhos, fumaça, fonte e pássaros. A quantidade segue o tamanho do lugar. `Ruína` e `Cidade perdida` ficam vazias. Ninguém ali tem nome nem é cânone.
- Edimos é cânone suspensa: a cidade são pontes e plataformas dentro da cratera, sem chão embaixo. `F.CRATERA` e `F.SUSPENSOS`, em `js/mapa3d-forma.js`, dizem o contorno do vão e a altura de cada lugar; `js/mapa3d-suspensa.js` ergue plataformas, pontes e pilares; `js/mapa3d-edimos.js` mostra. A cidade vem pronta em `assets/mapa/3d/edimos.gz`: mudou planta, posição ou código dela, rode `node ferramentas/edimos-3d.mjs`, depois `python ferramentas/mapa/edimos.py ENDEREÇO` (o retrato de cima que `mapa.html` usa) e `python ferramentas/mapa/recortes.py superficie`.
- `gerado/edimos-tabuleiros.js` tem o contorno das plataformas. Em `mapa.html` a planta de um lugar de Edimos só é desenhada em cima delas (`pendurar`, em `js/planta.js`).
- `assets/tres/tres.js` é a Three.js (licença MIT) só com o que a página usa. O comando para refazer está em `ferramentas/tres.mjs`.

### Modelos prontos

Móveis, gente, árvores e texturas das cenas em 3D vêm de `assets/modelos/` (autores e licenças em `assets/modelos/CREDITOS.md`). Antes de desenhar peça nova à mão, procure um modelo pronto de licença livre.

- `ferramentas/modelos.mjs` converte os pacotes baixados: reduz a malha, junta tudo em `*.gz` e faz as texturas em webp. Modelo novo entra na lista de lá, e só o que é usado fica no repositório.
- `js/modelos.js` lê os arquivos. Se não vierem (rede fora, navegador sem `DecompressionStream`), tudo volta às peças desenhadas em código: elas continuam valendo e são as que os testes erguem.
- Nos interiores, `js/dentro-mobilia.js` troca cada móvel de `L` pelo modelo no mesmo lugar e com a mesma barreira, e `js/dentro-gente.js` veste, junta e move as pessoas. `b.modelo(nome, { l, a, p, cor })` põe um modelo solto numa sala. Ninguém ali é cânone.
- `real/` guarda os móveis e plantas escaneados e `gente/` os corpos, roupas e cabelos, um arquivo por peça: cada sala baixa só o que usa. `real.json` é o índice.
- Piscar e falar vêm no atributo `mexe` do rosto (quanto cada ponto anda, em `GESTO_DO_ROSTO`), e o desenho é da placa de vídeo. Quem está de frente e perto vira a cabeça para a visita (`mover` em `dentro-gente.js`).
- O gato da Ordem (`gato-cabeca`, `gato-corpo`) usa o esqueleto da gente. O pelo são cascas repetidas da mesma malha (26 no computador, 15 no celular), com o comprimento de cada ponto em `uv.x`.
- `ferramentas/gente.mjs` tira as peças do MakeHuman; `ferramentas/folhas.py` faz as folhas da copa e da hera, e roda depois de `modelos.mjs`. Peça nova só com licença CC0 ou CC BY, com o autor nos créditos; AGPL não.
- `js/dentro-lente.js` é o acabamento de câmera (sombra dos cantos, clarão, cor final). No celular ele é mais enxuto, as fotos entram menores e a nitidez cai se o aparelho não acompanhar. `&sem-lente` no endereço desliga.
- Nos mapas, `A.trazerMapa()` traz as árvores e a tira que cobre as casas. A distância em que a folha detalhada aparece fica em `js/mapa3d-mundo.js`, menor no celular.

### A bolsa de Marceline

É um segredo do site: não ponha link, menção em texto público nem ponto que leve até ela.

- A entrada é a bolsa largada ao lado dos barris no Espadas e Javalis (`b.segredos`, em `js/dentro-feitas.js`). Não tem rótulo e não aparece na lista da sala. Só o toque nela, ou Enter com ela perto e no meio da vista, abre.
- O toque grava `aedros:bolsa` na sessão. Sem isso, `js/pagina-por-dentro.js` não carrega `js/bolsa-quais.js`, e o endereço direto cai em "Esse lugar não existe".
- `js/bolsa-quais.js` lista as 19 salas. `js/bolsa-salas.js` ergue a planície, a oficina, a escola, o chalé e as casas. `js/bolsa-tesouros.js` ergue a casa Bolsa e os quartos.
- `b.relevo(x, z)` dá a altura do chão. `b.volta = P` faz a sala se repetir de P em P metros: ela precisa ser igual nas três cópias (`b.semear` antes de cada uma). `b.moedas` e `b.relva` são listas de peças soltas, e o celular leva só o começo delas, então embaralhe. `b.firmamento` é o céu da planície. `C.voar` e `C.mergulhar` movem a câmera.
- Nos Tesouros Sagrados, só o Gideon tem medida publicada (9,15 m e 998 kg). As outras são proporção, e a placa de cada peça diz isso.

### Mapa dos planos em 3D (beta)

`planos-3d.html`, também no menu Beta, mostra o mesmo desenho de `planos.html`, com os mesmos dados (`dados/planos.js`), textos (`livros/apendice-planos.md`) e endereços. Não muda nada em `planos.html`.

- `js/planos3d-cena.js` tem mundos, anéis, Astral, rio, céu, câmera, toque e a descida pelo rio; `js/planos3d-obras.js` tem as doze moradas, o Feérico, as Sombras, Caronte e os nove infernos; `js/pagina-planos-3d.js` cuida do painel, dos nomes e dos botões.
- Deus ou inferno novo em `dados/planos.js` precisa também da sua cena em `planos3d-obras.js` (`CENAS`, `NOINF`). O teste avisa.
- Os Caminhos não são um lugar: são os fios de `caminhos`, em pontos da folha, que o pintor e o alvo do toque seguem. Em 3D os fios saem das posições dos próprios planos.
- Terra perdida nova: um lugar em `mundos`, uma linha em `pinturas` (padrão, cor e brilho, lida pelo pintor de `planos.html` e pelo 3D), uma linha em `PLANOS` e o texto no apêndice, com as seis partes na ordem das outras (o teste confere). Depois, `python ferramentas/mapa/planos.py mundos aedros`.
- O ruído das pinturas vem de uma textura feita na hora. Não troque por conta no shader: em Windows a abertura passa de 3 para 18 segundos.
- Mudou a pintura do mapa (serra, mata, costa)? Refaça `assets/mapa/3d/` e `gerado/relevo-3d.js` com `python ferramentas/mapa/relevo3d.py cima PASTA`, `baixo PASTA` e `gravar PASTA`. Mudou só texto, estrada ou localidade, não precisa.

## Citações

Linha do tempo, livros em que aparece, menções nos reinos e "Leia também" são calculados pelo gerador a
partir do nome e dos aliases.

## Código

Scripts clássicos no objeto global `Aedros`, na ordem: `nucleo.js` (no `<head>`), `markdown.js`,
`procura.js`, `dados/documentos.js`, `gerado/indice.js`, `controles.js`, `casca.js` (cabeçalho, menu, busca, rodapé) e
o script da página. `ferramentas/carregar.mjs` carrega os mesmos arquivos no Node.

| Função | Uso |
|--------|-----|
| `A.esc`, `A.slug`, `A.semAcento`, `A.plural` | Texto |
| `A.emblema(v)`, `A.cartao(v)`, `A.capa({ ... })` | Medalhão ou brasão, carta e cabeçalho com paisagem |
| `A.simbolo(nome)`, `A.simboloDe(chave)`, `A.icone(nome)` | Desenhos soltos |
| `A.vista(reino, embaixo)` | Imagem do reino |
| `A.url(chave)`, `A.urlDoc(arquivo, secao)`, `A.link(chave, rotulo)` | Endereços |
| `A.ligarNomes(html, chaveAtual)` | Liga a primeira menção de cada verbete |
| `A.ligarNegritos(html, chaveAtual)` | Liga só nomes em negrito, para texto longo |
| `A.linhaMd(texto)`, `A.markdown(texto, arquivo)` | Markdown |
| `A.catalogo({ alvo, itens, filtros, grupo, cartao, rotulo })` | Página de índice com filtros |
| `A.secoesLigadas(chave)` | Relações, linha do tempo, livros, reinos e "Leia também" de um verbete |
| `A.territorio(REINOS)` | Reinos, localidades, lugares e gente em lista, com as chaves dos endereços |
| `A.subterraneo(md, reinos, caminhos)` | Cidades, vilas e túneis do apêndice, usado pelo gerador |
| `A.desenho(nome)`, `A.desenhoDoTipo(tipo)` | Casinha, castelo, ruína: os desenhos de localidade do mapa |
| `A.planta(A.contextoDaPlanta(ficha, posicao))` | Planta de uma localidade: ruas, casas, pinos e saídas |
| `A.trajetoNaPlanta(planta, de, ate)` | Caminho a pé por dentro da planta, com os trechos |
| `A.trilha([[nome, url], [nome]])` | Caminho de navegação |
| `A.procurar(texto, { tipos, limite })` | Busca |
| `A.visitar(titulo, url, tipo)` | Vistos há pouco |

## Estilo

O site é escuro sempre. As cores, fontes e espaços são variáveis em `css/base.css`; use as variáveis.
Títulos em Almendra, marca e nomes no mapa em Metamorphous, texto em Literata, interface em Alegreya Sans. Cada tipo de verbete tem sua cor por `data-tipo`. Peças comuns ficam em
`css/componentes.css`; o que é de uma página só fica no arquivo dela.

## Endereços

| Página | Parâmetros |
|--------|------------|
| `verbete.html` | `?id=tipo/id` |
| `locais.html` | `?reino=surass`, mais `&em=` (localidade), `&ver=` (lugar ou pessoa), `&aba=gente\|estradas\|saidas\|ganchos`, ou `?q=` para buscar em tudo. O antigo `#Surass` ainda abre. |
| `mapa.html` | `?reino=`, com `&em=` para a localidade, ou `?lugar=` (fora dos reinos). `?nivel=subterraneo`, com `&cidade=`. `?relevo=`, `?caminho=` e `?entrada=` (com `nivel=subterraneo` para vê-la de baixo). `&ruas=sim` abre a planta da localidade, e `&ver=` um lugar dela. `&lua=` (`nova`, `cheia`, `quarto-minguante`...) escolhe a fase em `?lugar=moon-island`. `&camadas=rotas.original.sem-fronteiras.sem-relevo.sem-entradas`. O antigo `camadas=baixo` abre o subterrâneo. |
| `mapa-3d.html` | Os mesmos de `mapa.html` (`reino`, `em`, `lugar`, `nivel`, `cidade`, `relevo`, `caminho`, `entrada`, `lua`, `ver`), mais `&hora=amanhecer\|entardecer\|noite`. |
| `planos-3d.html` | `era=multiverso`, `plano`, iguais aos de `planos.html`. |
| `planos.html` | `?plano=` (`id` do título no apêndice) e `?era=multiverso`. |
| `timeline.html` | `?q=`, `#era` e `#era-n` |
| `ler.html` | `?livro=` (título do Acervo em minúsculas, com hífen) e `#p3` para a página |
| `livros.html` | `?doc=caminho/do/arquivo.md#secao` |
